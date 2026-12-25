'use strict';

let usageAccess = null;
let autoUsageBusy = false;
let lastUsageSync = 0;
let usageNotice = '';

function cleanTrack(raw) {
  if (!plainObject(raw) || !validId(raw.device) || !Array.isArray(raw.intervals) || raw.intervals.length > 15000) return null;
  const intervals = [];
  for (const item of raw.intervals) {
    if (!plainObject(item) || !Number.isFinite(item.start) || !Number.isFinite(item.end)
      || item.start < 0 || item.end > 1440 || item.start >= item.end
      || !Number.isInteger(item.seconds) || item.seconds < 1 || item.seconds > 90000
      || typeof item.app !== 'string') return null;
    intervals.push({start:item.start,end:item.end,seconds:item.seconds,app:item.app.slice(0,100)});
  }
  return {device:raw.device,label:String(raw.label || 'Android device').slice(0,80),
    zone:String(raw.zone || '').slice(0,80),intervals};
}

function usageTracks(date) {
  return [...(drive.tracks.get(date)?.values() || [])].filter(track => track.intervals.length);
}

function usageDuration(seconds) {
  return seconds < 60 ? seconds + 's' : dur(Math.round(seconds / 60)).trim();
}

function intersectUsage(session, entry) {
  const s = Math.max(session.start, entry.s), e = Math.min(session.end, entry.e);
  return e > s ? {s,e} : null;
}

// Groups are display-only. Keep all the original boundaries for strips and totals.
function phoneGroups(sessions) {
  const latest = new Map(), groups = [];
  for (const item of [...sessions].sort((a,b)=>a.start-b.start)) {
    const key = JSON.stringify([item.device,item.app]);
    let group = latest.get(key);
    if (!group || item.start-group.end>2) {
      group = {...item, parts:[]};
      groups.push(group);
      latest.set(key,group);
    }
    group.end=Math.max(item.end,group.end);
    group.parts.push({s:item.start,e:item.end});
  }
  return groups.filter(g=>Math.round(coveredMinutes(g.parts)*60)>=120);
}

function phoneBars(groups,s,e) {
  return groups.flatMap(g=>g.parts.map(p=>
    `<i class="phone-mark" style="left:${100*(p.s-s)/(e-s)}%;width:${100*(p.e-p.s)/(e-s)}%"></i>`
  )).join('');
}

function gapSuggestions(list,sessions) {
  const gaps=[];
  let cursor=0;
  for(const entry of [...list,{s:1440,e:1440}]) {
    if(entry.s>cursor) gaps.push({s:cursor,e:entry.s});
    cursor=Math.max(cursor,entry.e);
  }
  const result=[];
  for(const gap of gaps) {
    const groups=phoneGroups(clipSessions(sessions,gap));
    const pieces=groups.flatMap(g=>g.parts.map(p=>({...p,app:g.app}))).sort((a,b)=>a.s-b.s);
    let block;
    for(const part of pieces) {
      if(!block || part.s>block.e) {
        block={s:part.s,e:part.e,apps:new Set()};
        result.push(block);
      }
      block.e=Math.max(block.e,part.e);
      block.apps.add(part.app);
    }
  }
  return result.map(b=>({s:Math.round(b.s),e:Math.round(b.e),name:[...b.apps].join(', ')}))
    .filter(b=>b.e-b.s>=2);
}

function clipSessions(sessions,entry) {
  return sessions.flatMap(item=>{
    const part=intersectUsage(item,entry);
    return part?[{...item,start:part.s,end:part.e}]:[];
  });
}

function activityBlock(entry,sessions) {
  const {s,e,c,n,id}=entry;
  const clipped=clipSessions(sessions,entry);
  const groups=phoneGroups(clipped);
  const used=usageDuring(entry,clipped);
  const mins=Math.round(used/60);
  const summary=groups.map(g=>fmtT(Math.floor(g.start))+' · '+esc(g.app)+' · '+usageDuration(Math.round(60*coveredMinutes(g.parts))));
  const detail=clipped.map(item=>
    `<div class="app-detail"><b>${esc(item.app)}</b> · ${usageDuration(Math.round((item.end-item.start)*60))}
    <small>${fmtR(Math.floor(item.start),Math.ceil(item.end))} · ${esc(item.label)}</small></div>`).join('');
  return {start:s,html:`<div class="activity-block${id===justAdded?' new':''}" style="--activity:${CATS[c]||CATS.Other}">
    <details><summary>
      <span class="activity-title"><b>${esc(c)}</b><strong>${dur(e-s)}</strong></span>
      <small>${fmtR(s,e)}${n?' · '+esc(n):''}</small>
      <span class="activity-band">${phoneBars(groups,s,e)}</span>
      ${summary.length?`<span class="app-caption">${summary.slice(0,2).join('　')}${summary.length>2?' +'+(summary.length-2):''}</span>`:''}
      ${mins?`<span class="focus-time">Focus ${dur(e-s-mins).trim()} · Phone ${dur(mins).trim()}</span>`:''}
    </summary>
    ${detail?`<div class="phone-breakdown">All phone sessions · Focus excludes phone time, including brief opens.${detail}</div>`:''}
    <div class="activity-actions"><button class="link" data-edit="${id}">Edit entry</button><button class="link" data-del="${id}">Delete</button></div>
    </details></div>`};
}

function suggestionBlock(gap,date) {
  return {start:gap.s,html:`<div class="phone-suggestion"><div><small>Suggested · Other</small>
    <b>${esc(gap.name)}</b><small>${fmtR(gap.s,gap.e)} · ${dur(gap.e-gap.s)}</small></div>
    <button class="btn" data-accept="${date}" data-start="${gap.s}" data-end="${gap.e}">Accept</button>
    <small role="status"></small></div>`};
}

async function acceptGap(button) {
  const d=button.dataset.accept;
  const sessions=daySessions(d);
  const gap=gapSuggestions(forDay(d),sessions).find(x=>x.s===+button.dataset.start&&x.e===+button.dataset.end);
  if(!gap||key(cur)!==d||view!=='day') return render();
  button.disabled=true;
  try {
    const id=button.dataset.id ||= crypto.randomUUID();
    const entry={id,d,s:gap.s,e:gap.e,c:'Other',n:gap.name.slice(0,120)};
    await commitDrive({type:'entry',entry});
    if(view==='day'&&key(cur)===d){
      const draft=hasEntryDraft()?['fs','fe','fc','fn'].map(k=>$(k).value):null;
      justAdded=id;
      render();
      if(draft){
        ['fs','fe','fc','fn'].forEach((k,i)=>$(k).value=draft[i]);
        document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x.dataset.c===draft[2]));
        paintTimes();
      }
    }
  } catch(error) { button.nextElementSibling.textContent=error.message; }
  finally { button.disabled=false; }
}

function daySessions(date) {
  return usageTracks(date).flatMap(t=>t.intervals.map(i=>({...i,label:t.label,device:t.device})))
    .sort((a,b)=>a.start-b.start);
}


function usageDuring(entry, sessions) {
  const overlaps = sessions.map(session => intersectUsage(session, entry)).filter(Boolean);
  return Math.round(coveredMinutes(overlaps) * 60);
}

function usageTotals(entries, sessions) {
  const union = coveredMinutes(sessions.map(session => ({s:session.start,e:session.end})));
  const overlaps = sessions.flatMap(session => entries.map(entry => intersectUsage(session, entry)).filter(Boolean));
  const during = coveredMinutes(overlaps);
  return {during:Math.round(during*60),outside:Math.max(0,Math.round((union-during)*60))};
}

function phoneCard(date) {
  const saved = phone[date];
  const tracks = usageTracks(date);
  if (!android && !saved && !tracks.length) return '';
  const label = usageNotice || (android ? 'Phone usage syncs when you open the app with Usage Access and Drive connected.' : '');
  return `<div class="card"><h2>Phone usage</h2>
    ${android?`<div class="frow phone-controls">
      ${usageAccess!==true?'<button class="btn" data-usage="settings">Enable Usage Access</button>':''}
      ${usageAccess!==false&&drive.ready?'<button class="btn" data-usage="sync">Sync this day</button>':''}</div>`:''}
    <div class="msg" id="usage-status" aria-live="polite">${esc(label)}</div>
    ${tracks.map(track=>`<div class="msg">${esc(track.label)} · ${usageDuration(Math.round(60*coveredMinutes(track.intervals.map(i=>({s:i.start,e:i.end})))))}</div>`).join('')}
    ${saved&&!tracks.length?`<div class="msg">Earlier usage total: ${dur(pTot(date))}</div>
      ${saved.apps.map(app=>`<div class="row"><div class="m"><b>${esc(app.n)}</b></div><div class="d">${dur(app.m)}</div></div>`).join('')}`:''}
    </div>`;
}

async function usageAction(action) {
  try {
    if (action === 'settings') { await nativeCall('usageSettings'); return; }
    if (action === 'sync') await autoSyncUsage({force:true,dates:[key(cur)]});
  } catch (error) { setUsageNotice(error.message); }
}

function setUsageNotice(message) {
  usageNotice = message;
  if ($('usage-status')) $('usage-status').textContent = message;
}

function retainedTrack(previous, captured) {
  if (!previous || previous.zone !== captured.zone || !captured.intervals.length) return captured;
  // A date near Android's usage retention limit can return only its latest sessions.
  const first = captured.intervals.reduce((earliest,item)=>Math.min(earliest,item.start),1440);
  const retained = previous.intervals.filter(item => item.end <= first);
  return {...captured,intervals:[...retained,...captured.intervals]};
}

async function autoSyncUsage({force=false,dates=null}={}) {
  if (!android || drive.busy || autoUsageBusy || document.hidden
      || (!force && Date.now() - lastUsageSync < 600000)) return;
  autoUsageBusy = true;
  lastUsageSync = Date.now();
  const previousAccess = usageAccess;
  const owner = drive.owner;
  let found = false, saved = false;
  try {
    if (androidBridgeVersion >= 4) usageAccess = await nativeCall('usageAccess');
    if (usageAccess === false && (androidBridgeVersion >= 4 || !force)) {
      setUsageNotice('Enable Usage Access once to sync phone usage automatically.');
      return;
    }
    if (!drive.ready || !drive.token || drive.owner !== owner) {
      setUsageNotice('Connect Google Drive to sync phone usage automatically.');
      return;
    }
    if (navigator.onLine === false) {
      setUsageNotice('Offline. Phone usage will sync when you reconnect.');
      return;
    }
    const recentDates = dates || [0,1,2].map(offset=>{
      const date = new Date();
      date.setDate(date.getDate()-offset);
      return key(date);
    });
    setUsageNotice('Checking Android phone usage…');
    const canContinue=()=>!document.hidden&&drive.token&&drive.owner===owner&&!drive.busy;
    for (const date of recentDates) {
      if (!canContinue()) return;
      const captured = cleanTrack(await nativeCall('usage',{date}));
      if (!canContinue()) return;
      usageAccess = true;
      if (!captured?.intervals.length) continue;
      found = true;
      const previous = drive.tracks.get(date)?.get(captured.device);
      const track = retainedTrack(previous,captured);
      if (JSON.stringify(track) === JSON.stringify(previous)) continue;
      await commitDrive({type:'usage-track',date,track});
      saved = true;
    }
    setUsageNotice(saved?'Phone usage synced to Drive.':found?'Phone usage is up to date.':
      dates?'Android returned no app sessions for this day.':'No recent phone usage reported by Android yet.');
  } catch (error) {
    if (/Usage Access/.test(error.message)) usageAccess = false;
    setUsageNotice(error.message);
  } finally {
    autoUsageBusy = false;
    if (saved || usageAccess !== previousAccess) render();
  }
}
