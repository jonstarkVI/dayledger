/* Weekly class timetable — works across all themes (Interstellar, Aurora, Beta).
   Handles storage, auto-logging (no duplicates/overlaps/backfill/resurrection),
   editor UI, voice parsing, "Repeat every week", "Skip today", and "Repeat last <weekday>'s classes?". */
const TT_KEY='dl_tt';
const TT_SUG_DISMISS='dl_tt_sug_dismiss';
const TT_DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const TT_FULL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const TT_CAL_ICO='<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M9 10v10M14.5 10v10M8 3v4M16 3v4"/></svg>';
const TT_MIC_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const TT_COPY_ICO='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
const TT_PEN_ICO='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
const TT_X_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>';

let ttData={v:1,u:0,since:'',items:[],skips:{}};
let ttDay=0,ttEditId=null,ttForm={days:[0],s:840,e:930,n:''},ttCopyOpen=false,ttCopySel=new Set(),ttVoice=null,ttVoiceMsg='';

const ttDow=k=>(pk(k).getDay()+6)%7; /* 0=Mon .. 6=Sun */
const ttNewId=()=>'tt_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ttFmtTime=m=>{const t=t12(m);return t.h+':'+pad(t.m)+' '+(t.p?'PM':'AM')};
const ttFmtRange=(s,e)=>ttFmtTime(s)+' – '+ttFmtTime(e);

/* Fallback category if the user deleted or renamed "Classes". */
function ttCategory(rule){
  if(rule&&rule.c&&CN.includes(rule.c))return rule.c;
  if(CN.includes('Classes'))return'Classes';
  if(CN.includes('Study'))return'Study';
  if(CN.includes('Work'))return'Work';
  return CN[0]||'Other';
}

function cleanTimetable(raw){
  const out={v:1,u:0,since:'',items:[],skips:{}};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
  if(Number.isFinite(raw.u)&&raw.u>0)out.u=raw.u;
  if(typeof raw.since==='string'&&/^\d{4}-\d\d-\d\d$/.test(raw.since))out.since=raw.since;
  const seen=new Set();
  if(Array.isArray(raw.items)){
    raw.items.forEach(x=>{
      if(!x||typeof x!=='object'||typeof x.id!=='string'||!/^[\w-]{1,64}$/.test(x.id)||seen.has(x.id))return;
      const days=Array.isArray(x.days)?[...new Set(x.days.map(Number).filter(d=>Number.isInteger(d)&&d>=0&&d<=6))].sort((a,b)=>a-b):[];
      const s=Math.round(+x.s),e=Math.round(+x.e);
      if(!days.length||!Number.isFinite(s)||!Number.isFinite(e)||s<0||e>1440||e<=s)return;
      seen.add(x.id);
      const item={id:x.id,days,s,e,n:String(x.n==null?'':x.n).trim().slice(0,80)};
      if(typeof x.c==='string'&&cleanName(x.c))item.c=cleanName(x.c);
      if(typeof x.since==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.since))item.since=x.since;
      out.items.push(item);
    });
  }
  if(raw.skips&&typeof raw.skips==='object'&&!Array.isArray(raw.skips)){
    Object.keys(raw.skips).forEach(k=>{
      if(!/^\d{4}-\d\d-\d\d$/.test(k)||!Array.isArray(raw.skips[k]))return;
      const ids=[...new Set(raw.skips[k].filter(id=>typeof id==='string'&&/^[\w-]{1,64}$/.test(id)))];
      if(ids.length)out.skips[k]=ids;
    });
  }
  return out;
}

function loadTimetable(){
  try{const raw=localStorage.getItem(TT_KEY);ttData=raw?cleanTimetable(JSON.parse(raw)):cleanTimetable(null)}
  catch(e){ttData=cleanTimetable(null)}
}

function saveTimetable(silent){
  if(!silent)ttData.u=Date.now();
  let ok=true;
  try{
    if(!silent&&typeof track==='function'){track();saveSyncState()}
    localStorage.setItem(TT_KEY,JSON.stringify(ttData));
  }catch(e){ok=false}
  if(typeof flagStorage==='function')flagStorage(ok);
  return ok;
}

function timetableExport(){
  return{v:1,u:ttData.u||0,since:ttData.since||'',items:ttData.items.map(x=>({...x,days:[...x.days]})),skips:Object.fromEntries(Object.entries(ttData.skips).map(([k,v])=>[k,[...v]]))};
}

function mergeTimetableBackup(raw){
  const inc=cleanTimetable(raw);
  if(!inc.items.length&&!Object.keys(inc.skips).length)return 0;
  let added=0;
  const have=new Set(ttData.items.map(x=>x.id));
  inc.items.forEach(x=>{if(!have.has(x.id)){ttData.items.push(x);have.add(x.id);added++}});
  Object.keys(inc.skips).forEach(d=>{
    const curS=new Set(ttData.skips[d]||[]);
    inc.skips[d].forEach(id=>curS.add(id));
    ttData.skips[d]=[...curS];
  });
  if(inc.since&&(!ttData.since||inc.since<ttData.since))ttData.since=inc.since;
  saveTimetable();
  return added;
}

function mergeTimetableSync(remoteRaw){
  if(!remoteRaw)return;
  const r=cleanTimetable(remoteRaw);
  const skips={};
  [ttData.skips,r.skips].forEach(src=>Object.keys(src).forEach(d=>{
    const set=new Set(skips[d]||[]);
    src[d].forEach(id=>set.add(id));
    skips[d]=[...set];
  }));
  const win=r.u>(ttData.u||0)?r:ttData;
  const since=(ttData.since&&r.since)?(ttData.since<r.since?ttData.since:r.since):(ttData.since||r.since||'');
  ttData={v:1,u:Math.max(ttData.u||0,r.u||0),since,items:win.items.map(x=>({...x,days:[...x.days]})),skips};
  saveTimetable(true);
}

/* Auto-log timetable classes from rule.since (never before setup) up to today.
   Never duplicates, never overlaps, never resurrects skipped or deleted classes. */
function applyTimetable(){
  if(!ttData.items.length)return false;
  const today=key(new Date());
  const d0=pk(today);d0.setDate(d0.getDate()-13);
  const floor=key(d0);
  let added=false;
  for(let i=0;i<14;i++){
    const dObj=pk(floor);dObj.setDate(dObj.getDate()+i);
    const d=key(dObj);
    if(d>today)break;
    const dow=ttDow(d);
    const skipped=new Set(ttData.skips[d]||[]);
    const dayList=entries.filter(e=>e.d===d);
    ttData.items.forEach(rule=>{
      const since=rule.since||ttData.since||today;
      if(d<since)return;
      if(!rule.days.includes(dow))return;
      if(skipped.has(rule.id))return;
      if(dayList.some(e=>e.tt===rule.id))return;
      if(dayList.some(e=>e.s<rule.e&&e.e>rule.s))return;
      const rec={
        id:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
        d,s:rule.s,e:rule.e,c:ttCategory(rule),n:rule.n||'',tt:rule.id
      };
      entries.push(rec);dayList.push(rec);added=true;
    });
  }
  if(added)persist();
  return added;
}

function noteTimetableSkip(entry){
  if(!entry||!entry.tt)return;
  const set=new Set(ttData.skips[entry.d]||[]);
  if(!set.has(entry.tt)){
    set.add(entry.tt);
    ttData.skips[entry.d]=[...set];
    saveTimetable();
  }
}

function undoTimetableSkip(entry){
  if(!entry||!entry.tt||!ttData.skips[entry.d])return;
  ttData.skips[entry.d]=ttData.skips[entry.d].filter(id=>id!==entry.tt);
  if(!ttData.skips[entry.d].length)delete ttData.skips[entry.d];
  saveTimetable();
}

function skipTimetableEntry(id){
  const gone=entries.find(x=>x.id===id);if(!gone)return;
  entries=entries.filter(x=>x.id!==id);
  noteTimetableSkip(gone);
  if(editId===id)editId=null;
  msg='';persist();render();
  const old=$('toast');if(old)old.remove();
  const d=document.createElement('div');d.id='toast';d.setAttribute('role','status');
  d.innerHTML='<span>Skipped for today</span><button type="button">Undo</button>';
  d.querySelector('button').onclick=()=>{
    if(!entries.some(x=>x.id===gone.id)){
      if(!CN.includes(gone.c))gone.c='Other';
      entries.push(gone);undoTimetableSkip(gone);persist();render();
    }
    d.remove();
  };
  document.body.appendChild(d);setTimeout(()=>{if(d.isConnected)d.remove()},6000);
}

/* ---------- "Repeat every week" toggle in entry editor ---------- */
function entryRepeatHTML(ex){
  const on=!!(ex&&ex.tt&&ttData.items.some(x=>x.id===ex.tt));
  return '<button type="button" class="tt-rep" id="tt-rep" role="switch" aria-checked="'+(on?'true':'false')+'" data-tt-rep>'
    +'<span><b>Repeat every week</b><small>Adds this class to your timetable</small></span>'
    +'<span class="tt-sw'+(on?' on':'')+'" aria-hidden="true"></span>'
    +'</button>';
}

function handleEntryRepeat(rec,wantOn,prevTtId){
  const dow=ttDow(rec.d);
  if(wantOn){
    let rule=prevTtId&&ttData.items.find(x=>x.id===prevTtId);
    if(!rule)rule=ttData.items.find(x=>x.s===rec.s&&x.e===rec.e&&(x.n||'')===(rec.n||'')&&ttCategory(x)===rec.c);
    if(rule){
      rule.s=rec.s;rule.e=rec.e;rule.n=rec.n||'';rule.c=rec.c;
      if(!rule.days.includes(dow)){rule.days.push(dow);rule.days.sort((a,b)=>a-b)}
    }else{
      const today=key(new Date());
      if(!ttData.since)ttData.since=today;
      rule={id:ttNewId(),days:[dow],s:rec.s,e:rec.e,n:rec.n||'',c:rec.c,since:rec.d<today?today:rec.d};
      ttData.items.push(rule);
    }
    rec.tt=rule.id;
    undoTimetableSkip(rec);
    saveTimetable();
  }else if(prevTtId){
    const idx=ttData.items.findIndex(x=>x.id===prevTtId);
    if(idx>=0){
      const r=ttData.items[idx];
      r.days=r.days.filter(d=>d!==dow);
      if(!r.days.length)ttData.items.splice(idx,1);
      saveTimetable();
    }
    delete rec.tt;
  }
}

/* ---------- "Repeat last <weekday>'s classes?" suggestion on Day ---------- */
function ttSugDismissed(){
  try{return localStorage.getItem(TT_SUG_DISMISS)||''}catch(e){return''}
}
function ttDismissSug(k){
  try{localStorage.setItem(TT_SUG_DISMISS,k)}catch(e){}
}

function repeatLastClassesInfo(k){
  if(ttSugDismissed()===k)return null;
  const cat=ttCategory();
  const todayList=forDay(k);
  if(todayList.some(e=>e.c===cat))return null;
  if(ttData.skips[k]&&ttData.skips[k].length)return null;
  const prevD=pk(k);prevD.setDate(prevD.getDate()-7);
  const prevK=key(prevD);
  const prevList=forDay(prevK).filter(e=>e.c===cat);
  if(!prevList.length)return null;
  const minS=Math.min(...prevList.map(e=>e.s)),maxE=Math.max(...prevList.map(e=>e.e));
  const wName=TT_FULL[ttDow(k)];
  return{prevK,wName,list:prevList,count:prevList.length,range:ttFmtRange(minS,maxE),cat};
}

function repeatLastStripHTML(k){
  const info=repeatLastClassesInfo(k);
  if(!info)return'';
  return '<div class="tt-strip" data-tt-sug="'+k+'">'
    +'<div class="tt-st"><b>Repeat last '+esc(info.wName)+'’s classes?</b>'
    +'<small>'+info.count+' '+(info.count===1?'class':'classes')+' · '+esc(info.range)+'</small></div>'
    +'<button type="button" class="btn sm pri tt-sgo" data-tt-repeat="'+k+'">Add</button>'
    +'<button type="button" class="tt-sx" data-tt-sugx="'+k+'" aria-label="Dismiss">'+TT_X_ICO+'</button>'
    +'</div>';
}

function applyRepeatLast(k){
  const info=repeatLastClassesInfo(k);if(!info)return;
  const existing=forDay(k);
  let added=0;
  info.list.forEach(src=>{
    if(existing.some(e=>e.s<src.e&&e.e>src.s))return;
    const rec={id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),d:k,s:src.s,e:src.e,c:src.c,n:src.n||''};
    entries.push(rec);existing.push(rec);added++;
  });
  if(added){persist();render();if(typeof savedToast==='function')savedToast('Added '+added+(added===1?' class.':' classes.'))}
  else{ttDismissSug(k);render();if(typeof savedToast==='function')savedToast('Those times already have entries.')}
}

/* ---------- Settings row ---------- */
function timetableSettingsRowHTML(){
  const n=ttData.items.length;
  const sub=n?(n+(n===1?' class':' classes')+' set · filled in automatically'):'Your weekly classes, filled in automatically';
  return '<div class="slist tt-srow-wrap"><button type="button" class="srow tt-srow" data-tt-open>'
    +'<span class="xi c-acc">'+TT_CAL_ICO+'</span>'
    +'<span>Timetable<small>'+esc(sub)+'</small></span>'
    +'<span class="ch">'+SI.chev+'</span>'
    +'</button></div>';
}

/* ---------- Timetable Voice Parser ---------- */
const TT_DAY_PAT=/\b(mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun|weekdays?|weekends?|every\s*day|daily)\b/gi;
const TT_DAY_MAP={mon:0,monday:0,mondays:0,tue:1,tues:1,tuesday:1,tuesdays:1,wed:2,wednesday:2,wednesdays:2,thu:3,thur:3,thurs:3,thursday:3,thursdays:3,fri:4,friday:4,fridays:4,sat:5,saturday:5,saturdays:5,sun:6,sunday:6,sundays:6};

function ttParseDays(str){
  const out=new Set();
  const s=str.toLowerCase();
  if(/\b(every\s*day|daily)\b/.test(s)){for(let i=0;i<7;i++)out.add(i)}
  if(/\bweekdays?\b/.test(s)){for(let i=0;i<5;i++)out.add(i)}
  if(/\bweekends?\b/.test(s)){out.add(5);out.add(6)}
  /* Day ranges: "monday to friday", "mon - thu", "mon through fri" */
  const rangeRe=/\b(mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\s*(?:to|through|thru|-|–|—)\s*(mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\b/gi;
  let m;
  while((m=rangeRe.exec(s))){
    const a=TT_DAY_MAP[m[1].toLowerCase()],b=TT_DAY_MAP[m[2].toLowerCase()];
    if(a!=null&&b!=null){
      if(a<=b){for(let i=a;i<=b;i++)out.add(i)}
      else{for(let i=a;i<7;i++)out.add(i);for(let i=0;i<=b;i++)out.add(i)}
    }
  }
  const singleRe=/\b(mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\b/gi;
  while((m=singleRe.exec(s))){
    const idx=TT_DAY_MAP[m[1].toLowerCase()];
    if(idx!=null)out.add(idx);
  }
  return[...out].sort((a,b)=>a-b);
}

function ttParseTimeRange(str){
  const re=/\b(?:from\s+)?(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\s*(?:to|till|until|-|–|—)\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\b/i;
  const m=re.exec(str);
  if(!m)return null;
  let h1=+m[1],m1=+(m[2]||0),p1=m[3]?m[3].toLowerCase()[0]:null;
  let h2=+m[4],m2=+(m[5]||0),p2=m[6]?m[6].toLowerCase()[0]:null;
  if(h1>23||h2>23||m1>59||m2>59)return null;
  const toMin=(h,mi,p)=>{
    if(p==='a')return(h===12?0:h)*60+mi;
    if(p==='p')return(h===12?12:h<12?h+12:h)*60+mi;
    return h*60+mi;
  };
  let s,e;
  if(h1>12||h2>12){s=h1*60+m1;e=h2*60+m2}
  else if(p1&&p2){s=toMin(h1,m1,p1);e=toMin(h2,m2,p2)}
  else if(p2&&!p1){
    e=toMin(h2,m2,p2);
    const sSame=toMin(h1,m1,p2),sOpp=toMin(h1,m1,p2==='p'?'a':'p');
    s=(sSame<e&&(e-sSame)<=360)?sSame:sOpp;
  }else if(p1&&!p2){
    s=toMin(h1,m1,p1);
    const eSame=toMin(h2,m2,p1),eOpp=toMin(h2,m2,p1==='p'?'a':'p');
    e=eSame>s?eSame:eOpp;
  }else{
    /* No AM/PM given: college-friendly heuristic (7..11 AM, 12..6 PM) */
    const guessP=h=>(h>=7&&h<=11)?'a':'p';
    s=toMin(h1,m1,guessP(h1));
    e=toMin(h2,m2,guessP(h2));
    if(e<=s)e=toMin(h2,m2,guessP(h1)==='a'?'p':'a');
  }
  if(e<=s||s<0||e>1440)return null;
  return{s,e,match:m[0]};
}

function ttCleanSubject(str){
  let s=str;
  s=s.replace(/\b(mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\s*(?:to|through|thru|-|–|—)\s*(mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\b/gi,' ');
  s=s.replace(TT_DAY_PAT,' ');
  s=s.replace(/\b(?:every|on|from|at|between|then|also|add|my|class|classes|lecture|lectures|and)\b/gi,' ');
  s=s.replace(/[,;:\-–—]+/g,' ').replace(/\s+/g,' ').trim();
  if(!s)return'';
  /* Keep acronyms uppercase, capitalize first letter if all-lowercase */
  return s===s.toLowerCase()?s.charAt(0).toUpperCase()+s.slice(1):s;
}

function parseTimetableSpeech(raw){
  if(!raw||typeof raw!=='string')return[];
  const text=raw.replace(/\s+/g,' ').trim();
  if(!text)return[];
  /* Split into clauses by comma, semicolon, "then", or "and" when followed by a class with time */
  const chunks=text.split(/\s*(?:,|;|\bthen\b)\s*/i).filter(Boolean);
  const out=[];
  let lastDays=[];
  chunks.forEach(chunk=>{
    const days=ttParseDays(chunk);
    const tr=ttParseTimeRange(chunk);
    if(!tr){
      if(days.length)lastDays=days;
      return;
    }
    const useDays=days.length?days:(lastDays.length?lastDays:[ttDay]);
    if(days.length)lastDays=days;
    const withoutTime=chunk.replace(tr.match,' ');
    const subj=ttCleanSubject(withoutTime);
    out.push({days:[...useDays],s:tr.s,e:tr.e,n:subj.slice(0,80)});
  });
  return out;
}

function stopTtVoice(){
  if(ttVoice){ttVoice.abort();ttVoice=null}
}

function startTtVoice(){
  if(ttVoice){ttVoice.stop();return}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){ttVoiceMsg='Voice input isn’t supported in this browser. Try Chrome.';renderTimetableSheet();return}
  if(!navigator.onLine){ttVoiceMsg='Voice input needs an internet connection.';renderTimetableSheet();return}
  let r=new SR(),heard='',want=true;
  r.lang=/^en/i.test(navigator.language)?navigator.language:'en-IN';
  r.continuous=true;r.interimResults=true;
  const setStatus=t=>{ttVoiceMsg=t;const el=$('tt-vstatus');if(el)el.textContent=t};
  const setBtn=on=>{const b=document.querySelector('#ttsh .tt-voice');if(b){b.classList.toggle('listening',on);b.setAttribute('aria-pressed',on?'true':'false')}};
  const finish=()=>{
    if(!ttVoice)return;
    ttVoice=null;setBtn(false);
    const said=heard.trim();
    if(!said){setStatus('I didn’t hear anything. Tap again and try “DSA Monday 9 to 10 AM”.');return}
    const parsed=parseTimetableSpeech(said);
    if(!parsed.length){setStatus('Heard “'+said+'” — couldn’t find a day and time range.');return}
    const today=key(new Date());
    if(!ttData.since)ttData.since=today;
    let added=0;
    parsed.forEach(p=>{
      const dup=ttData.items.find(x=>x.s===p.s&&x.e===p.e&&(x.n||'').toLowerCase()===(p.n||'').toLowerCase());
      if(dup){
        p.days.forEach(d=>{if(!dup.days.includes(d))dup.days.push(d)});
        dup.days.sort((a,b)=>a-b);
        added++;
      }else{
        ttData.items.push({id:ttNewId(),days:p.days,s:p.s,e:p.e,n:p.n,c:ttCategory(),since:today});
        added++;
      }
    });
    saveTimetable();applyTimetable();render();
    ttDay=parsed[0].days[0];
    ttVoiceMsg='✓ Added '+added+(added===1?' class':' classes')+' from “'+said+'”.';
    renderTimetableSheet();
  };
  r.onresult=e=>{
    let txt='';
    for(const res of e.results)txt+=(txt?' ':'')+(res[0].transcript||'').trim();
    heard=txt.trim();
    setStatus('Listening… “'+heard+'” · tap to finish');
  };
  r.onerror=e=>{
    if(e.error==='no-speech'||e.error==='aborted')return;
    want=false;
    setStatus(e.error==='not-allowed'?'Microphone is blocked. Allow it in site settings.':'Voice input failed. Try again.');
  };
  r.onend=()=>{if(want&&ttVoice){want=false;finish()}else if(ttVoice){ttVoice=null;setBtn(false)}};
  ttVoice={stop(){want=false;try{r.stop()}catch(e){finish()}},abort(){want=false;ttVoice=null;setBtn(false);try{r.abort()}catch(e){}}};
  setBtn(true);setStatus('Listening… say e.g. “Monday to Friday, Maths 9 to 10 AM”');
  try{r.start()}catch(e){ttVoice=null;setBtn(false);setStatus('Couldn’t start the microphone. Try again.')}
}

/* ---------- Timetable editor sheet ---------- */
function closeTimetable(){
  stopTtVoice();
  const d=$('ttsh');if(d)d.remove();
  ttEditId=null;ttCopyOpen=false;ttCopySel.clear();ttVoiceMsg='';
}

function openTimetable(){
  closeTimetable();
  if($('st'))closeSettings();
  ttDay=ttDow(key(cur));
  ttEditId=null;ttCopyOpen=false;ttCopySel.clear();ttVoiceMsg='';
  ttForm={days:[ttDay],s:840,e:930,n:''};
  const d=document.createElement('div');d.id='ttsh';
  d.innerHTML='<div class="scrim" data-tt-close></div><div class="sheet tt-sheet" id="ttsb" role="dialog" aria-modal="true" aria-label="Timetable"></div>';
  document.body.appendChild(d);
  renderTimetableSheet();
}

function renderTimetableSheet(){
  const sb=$('ttsb');if(!sb)return;
  const top=sb.firstChild?sb.scrollTop:0;
  const counts=TT_DAYS.map((_,i)=>ttData.items.filter(x=>x.days.includes(i)).length);
  const list=ttData.items.filter(x=>x.days.includes(ttDay)).slice().sort((a,b)=>a.s-b.s);
  const dayTabs=TT_DAYS.map((nm,i)=>'<button type="button" class="'+(i===ttDay?'on':'')+'" data-tt-day="'+i+'" aria-pressed="'+(i===ttDay)+'">'+nm+'<b>'+counts[i]+'</b></button>').join('');
  const listHTML=list.length
    ?list.map(r=>'<div class="tt-item" data-tt-edit="'+r.id+'">'
      +'<span class="tt-sj"><b>'+esc(r.n||ttCategory(r))+'</b><small>'+esc(ttFmtRange(r.s,r.e))+'</small></span>'
      +'<span class="tt-repdays">'+esc(r.days.map(i=>TT_DAYS[i]).join(', '))+'</span>'
      +'<button type="button" class="tt-pen" data-tt-edit="'+r.id+'" aria-label="Edit '+esc(r.n||'class')+'">'+TT_PEN_ICO+'</button>'
      +'</div>').join('')
    :'<div class="tt-empty">No classes on '+TT_FULL[ttDay]+' yet.</div>';

  const copyPanel=ttCopyOpen
    ?'<div class="tt-copypanel"><div class="tt-copyhd">Copy '+TT_FULL[ttDay]+'’s classes to:</div>'
      +'<div class="tt-dl">'+TT_DAYS.map((nm,i)=>i===ttDay
        ?'<button type="button" disabled class="dis">'+nm+'</button>'
        :'<button type="button" class="'+(ttCopySel.has(i)?'on':'')+'" data-tt-cpday="'+i+'">'+nm+'</button>').join('')+'</div>'
      +'<div class="tt-copyact"><button type="button" class="btn sm" data-tt-cpcancel>Cancel</button>'
      +'<button type="button" class="btn sm pri" data-tt-cpdo'+(ttCopySel.size?'':' disabled')+'>Copy</button></div></div>'
    :'';

  const qaDays=TT_DAYS.map((nm,i)=>'<button type="button" class="'+(ttForm.days.includes(i)?'on':'')+'" data-tt-qday="'+i+'" aria-pressed="'+ttForm.days.includes(i)+'">'+nm+'</button>').join('');
  const isEdit=!!ttEditId;

  sb.innerHTML='<div class="grab"></div>'
    +'<div class="tt-hd"><h2>Timetable</h2></div>'
    +'<button type="button" class="link tt-close" data-tt-close aria-label="Close">×</button>'
    +'<button type="button" class="tt-voice'+(ttVoice?' listening':'')+'" data-tt-voice aria-pressed="'+(ttVoice?'true':'false')+'">'
      +'<span class="mic" aria-hidden="true">'+TT_MIC_ICO+'</span>'
      +'<span class="tt-vtxt"><b>Speak your timetable</b><small>Try “DSA Monday 9 to 10 AM, DBMS Tuesday…”</small></span>'
      +'<svg class="tt-vgo" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
    +'</button>'
    +'<div class="msg tt-vstatus" id="tt-vstatus" role="status">'+esc(ttVoiceMsg)+'</div>'
    +'<div class="tt-days">'+dayTabs+'</div>'
    +'<div class="tt-dayhd"><span>'+TT_FULL[ttDay]+' classes</span>'
      +(list.length?'<button type="button" class="btn sm tt-copybtn" data-tt-copy>'+TT_COPY_ICO+'Copy day</button>':'')
    +'</div>'
    +copyPanel
    +'<div class="tt-list">'+listHTML+'</div>'
    +'<div class="tt-sec"><span>'+(isEdit?'Edit class':'Quick add')+'</span>'+(isEdit?'<button type="button" class="link tt-qcancel" data-tt-qcancel>Cancel</button>':'')+'</div>'
    +'<div class="tt-qa">'
      +'<div class="tt-dl">'+qaDays+'</div>'
      +'<div class="tt-tr">'
        +'<label class="tt-tf"><small>Starts</small><b>'+esc(ttFmtTime(ttForm.s))+'</b><input type="time" class="tt-tinp" data-tt-time="s" value="'+hm(ttForm.s)+'" aria-label="Start time"></label>'
        +'<label class="tt-tf"><small>Ends</small><b>'+esc(ttFmtTime(ttForm.e))+'</b><input type="time" class="tt-tinp" data-tt-time="e" value="'+hm(ttForm.e)+'" aria-label="End time"></label>'
      +'</div>'
      +'<input class="fin tt-subj" id="tt-subj" maxlength="80" placeholder="Subject (optional)" value="'+esc(ttForm.n)+'">'
      +'<div class="msg tt-qmsg" id="tt-qmsg" role="status"></div>'
      +'<div class="tt-qbtns">'
        +'<button type="button" class="btn pri tt-add" data-tt-save>'+(isEdit?'Save class':'Add class')+'</button>'
        +(isEdit?'<button type="button" class="btn tt-del" data-tt-del="'+ttEditId+'">Delete</button>':'')
      +'</div>'
    +'</div>';
  if(top)sb.scrollTop=top;
}

document.addEventListener('change',e=>{
  const t=e.target;
  if(!t||!t.dataset||!t.dataset.ttTime)return;
  if(!t.value)return;
  const val=tm(t.value);
  if(t.dataset.ttTime==='s'){ttForm.s=val;if(ttForm.e<=ttForm.s)ttForm.e=Math.min(1440,ttForm.s+60)}
  else ttForm.e=val||1440;
  const nEl=$('tt-subj');if(nEl)ttForm.n=nEl.value;
  renderTimetableSheet();
});

document.addEventListener('input',e=>{
  if(e.target&&e.target.id==='tt-subj')ttForm.n=e.target.value;
});

document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;
  /* Skip today button inside History row (stop propagation so Edit sheet doesn't open) */
  const sk=t.closest('[data-tt-skip]');
  if(sk){e.stopPropagation();e.preventDefault();skipTimetableEntry(sk.dataset.ttSkip);return}
  /* Repeat last weekday's classes strip */
  const rp=t.closest('[data-tt-repeat]');
  if(rp){applyRepeatLast(rp.dataset.ttRepeat);return}
  const rpx=t.closest('[data-tt-sugx]');
  if(rpx){ttDismissSug(rpx.dataset.ttSugx);render();return}
  /* Repeat every week switch inside entry editor */
  const sw=t.closest('[data-tt-rep]');
  if(sw){
    const next=sw.getAttribute('aria-checked')!=='true';
    sw.setAttribute('aria-checked',next?'true':'false');
    sw.querySelector('.tt-sw')?.classList.toggle('on',next);
    return;
  }
  /* Open / close Timetable sheet */
  if(t.closest('[data-tt-open]')){openTimetable();return}
  if(t.closest('[data-tt-close]')){closeTimetable();return}
  if(t.closest('[data-tt-voice]')){startTtVoice();return}
  /* Day tab */
  const dy=t.closest('[data-tt-day]');
  if(dy){
    ttDay=+dy.dataset.ttDay;ttCopyOpen=false;ttCopySel.clear();
    if(!ttEditId)ttForm.days=[ttDay];
    renderTimetableSheet();return;
  }
  /* Copy day flow */
  if(t.closest('[data-tt-copy]')){ttCopyOpen=!ttCopyOpen;ttCopySel.clear();renderTimetableSheet();return}
  if(t.closest('[data-tt-cpcancel]')){ttCopyOpen=false;ttCopySel.clear();renderTimetableSheet();return}
  const cpd=t.closest('[data-tt-cpday]');
  if(cpd){
    const d=+cpd.dataset.ttCpday;
    if(ttCopySel.has(d))ttCopySel.delete(d);else ttCopySel.add(d);
    renderTimetableSheet();return;
  }
  if(t.closest('[data-tt-cpdo]')){
    const targets=[...ttCopySel];
    const src=ttData.items.filter(x=>x.days.includes(ttDay));
    src.forEach(r=>{targets.forEach(d=>{if(!r.days.includes(d))r.days.push(d)});r.days.sort((a,b)=>a-b)});
    ttCopyOpen=false;ttCopySel.clear();
    saveTimetable();applyTimetable();render();
    ttVoiceMsg='Copied '+src.length+(src.length===1?' class':' classes')+' to '+targets.map(i=>TT_DAYS[i]).join(', ')+'.';
    renderTimetableSheet();return;
  }
  /* Edit existing class */
  const ed=t.closest('[data-tt-edit]');
  if(ed){
    const r=ttData.items.find(x=>x.id===ed.dataset.ttEdit);if(!r)return;
    ttEditId=r.id;ttForm={days:[...r.days],s:r.s,e:r.e,n:r.n||''};
    renderTimetableSheet();return;
  }
  if(t.closest('[data-tt-qcancel]')){
    ttEditId=null;ttForm={days:[ttDay],s:840,e:930,n:''};
    renderTimetableSheet();return;
  }
  /* Quick add day chip */
  const qd=t.closest('[data-tt-qday]');
  if(qd){
    const d=+qd.dataset.ttQday;
    const idx=ttForm.days.indexOf(d);
    if(idx>=0){if(ttForm.days.length>1)ttForm.days.splice(idx,1)}
    else{ttForm.days.push(d);ttForm.days.sort((a,b)=>a-b)}
    const nEl=$('tt-subj');if(nEl)ttForm.n=nEl.value;
    renderTimetableSheet();return;
  }
  /* Save / Add class */
  if(t.closest('[data-tt-save]')){
    const nEl=$('tt-subj');if(nEl)ttForm.n=nEl.value.trim();
    const qm=$('tt-qmsg');
    if(!ttForm.days.length){if(qm)qm.textContent='Pick at least one day.';return}
    if(ttForm.e<=ttForm.s){if(qm)qm.textContent='End time must be after start time.';return}
    const today=key(new Date());
    if(!ttData.since)ttData.since=today;
    if(ttEditId){
      const r=ttData.items.find(x=>x.id===ttEditId);
      if(r){r.days=[...ttForm.days];r.s=ttForm.s;r.e=ttForm.e;r.n=ttForm.n.slice(0,80)}
      ttEditId=null;
    }else{
      ttData.items.push({id:ttNewId(),days:[...ttForm.days],s:ttForm.s,e:ttForm.e,n:ttForm.n.slice(0,80),c:ttCategory(),since:today});
    }
    ttDay=ttForm.days[0];
    ttForm={days:[ttDay],s:840,e:930,n:''};
    saveTimetable();applyTimetable();render();renderTimetableSheet();
    return;
  }
  /* Delete class */
  const dl=t.closest('[data-tt-del]');
  if(dl){
    const id=dl.dataset.ttDel;
    ttData.items=ttData.items.filter(x=>x.id!==id);
    ttEditId=null;ttForm={days:[ttDay],s:840,e:930,n:''};
    saveTimetable();render();renderTimetableSheet();
    return;
  }
});
