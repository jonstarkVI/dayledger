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

function usageLanes(tracks) {
  return tracks.map(track => {
    return `<div class="usage-lane"><span>${esc(track.label)}${track.zone?' · '+esc(track.zone):''}</span>
      <div class="strip usage-strip" aria-hidden="true">${track.intervals.map(item =>
        `<i style="left:${item.start / 14.4}%;width:${(item.end - item.start) / 14.4}%"></i>`).join('')}</div></div>`;
  }).join('');
}

function intersectUsage(session, entry) {
  const s = Math.max(session.start, entry.s), e = Math.min(session.end, entry.e);
  return e > s ? {s,e} : null;
}

function usageHistory(tracks, entries) {
  return tracks.flatMap(track => track.intervals.map(item => {
    const activities = [...new Set(entries.filter(entry => intersectUsage(item, entry)).map(entry => entry.c))];
    const {during,outside} = usageTotals(entries,[item]);
    const description = !activities.length?'Outside logged activities':outside
      ?usageDuration(during)+' during '+activities.join(', ')+' · '+usageDuration(outside)+' outside'
      :'During '+activities.join(', ');
    return {start: item.start, html: `<div class="row usage-row"><span class="dot"></span>
      <div class="m"><b>${esc(item.app)}</b>
      <small>Phone usage · ${esc(track.label)} · ${fmtT(Math.floor(item.start))} – ${fmtT(Math.floor(item.end))}</small>
      <small class="usage-context">${esc(description)}</small></div>
      <div class="d">${usageDuration(item.seconds)}</div></div>`};
  }));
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
    ${tracks.map(track=>`<div class="msg">${esc(track.label)} · ${usageDuration(track.intervals.reduce((n,item)=>n+item.seconds,0))}</div>`).join('')}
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
