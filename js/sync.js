/* =====================================================================
   Day Ledger: Google sign-in + Drive appDataFolder sync (client-side only)

   Loaded BEFORE app.js. This file only declares things; it reaches into
   app.js globals (entries, phone, cats, persist, render...) when called.

   SETUP: paste your OAuth client ID below (see README, "Google sign-in").
   ===================================================================== */
const GOOGLE_CLIENT_ID='705191553124-2spvapdr0aei22u7pr25bt7dgnk8ks0j.apps.googleusercontent.com';

const SYNC_CONFIGURED=!/^YOUR_/.test(GOOGLE_CLIENT_ID);
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.appdata';
const SCOPE=DRIVE_SCOPE+' openid email profile';   /* openid/email/profile only tell us WHICH account signed in */
const FILE_NAME='dayledger.json';
const DEBOUNCE_MS=3000;                 /* wait this long after the last change before writing to Drive */
const TOMB_TTL=90*864e5;                /* forget "this entry was deleted" markers after 90 days */
const API='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';

class SyncErr extends Error{constructor(k,m){super(m);this.k=k}}   /* k: auth | scope | net | data | drive */

const sanitizeCats=l=>l.filter(x=>x&&typeof x.n==='string'&&cleanName(x.n)).map(x=>({n:cleanName(x.n),...(hexOk(x.c)?{c:x.c}:{})}));

/* ---------- state ---------- */
let tomb={};                 /* {entryId: deletedAtMs} so a delete on one device reaches the others */
let cu=0;                    /* when the category list last changed (whole list: newest wins) */
let chg=0;                   /* counts local edits; lets a sync notice "something changed while I was uploading" */
let ready=false;             /* change tracking starts once the stored data has been loaded */
const SIG={e:new Map(),p:new Map(),c:'',tt:''};   /* what each record looked like at the last snapshot */
let meta={signed:false,owner:null,email:'',fileId:null,last:0,dirty:false};
const S={state:'out',err:'',msg:'',mode:'main',pending:null,confirmWipe:false,bad:false,busy:false,again:false,t:null,gAt:0,firstTime:false};
let gTok=null,tokExp=0,tokP=null,tc=null,tcWait=null,gsiP=null;

/* ---------- local persistence of sync bookkeeping ---------- */
function saveMeta(){try{localStorage.setItem('dl_sync',JSON.stringify(meta))}catch(e){}}
function saveSyncState(){   /* called from persist(), inside its try/catch */
  localStorage.setItem('dl_tomb',JSON.stringify(tomb));
  localStorage.setItem('dl_cu',String(cu));
  localStorage.setItem('dl_sync',JSON.stringify(meta));
}
function loadSyncState(){
  try{const t=JSON.parse(localStorage.getItem('dl_tomb'));if(t&&typeof t==='object'&&!Array.isArray(t))tomb=t}catch(e){}
  try{const c=+localStorage.getItem('dl_cu');if(Number.isFinite(c))cu=c}catch(e){}
  try{const m=JSON.parse(localStorage.getItem('dl_sync'));if(m&&typeof m==='object')meta={...meta,...m}}catch(e){}
  try{const t=JSON.parse(localStorage.getItem('dl_tok'));if(t&&typeof t.t==='string'&&t.x>Date.now()){gTok=t.t;tokExp=t.x}}catch(e){}
}
function storeTok(){
  try{if(gTok)localStorage.setItem('dl_tok',JSON.stringify({t:gTok,x:tokExp}));else localStorage.removeItem('dl_tok')}catch(e){}
}

/* ---------- change tracking ----------
   persist() and saveCats() call track(). It compares every record with its last-seen
   signature, stamps changed ones with an update time (u), turns removals into tombstones,
   marks the data "dirty" and schedules a debounced upload. app.js needs no other changes
   for sync to notice an edit. */
const eSig=e=>e.d+'|'+e.s+'|'+e.e+'|'+e.c+'|'+e.n+'|'+(e.tt||'');
const pSig=p=>JSON.stringify([p.t||0,(p.apps||[]).map(a=>[a.n,a.m,!!a.s])]);
function snapSync(){
  SIG.e=new Map(entries.map(e=>[e.id,{s:eSig(e),u:e.u||0}]));
  SIG.p=new Map(Object.keys(phone).map(k=>[k,{s:pSig(phone[k]),u:phone[k].u||0}]));
  SIG.c=JSON.stringify(cats);
  SIG.tt=typeof timetableExport==='function'?JSON.stringify(timetableExport()):'';
  ready=true;
}
function track(){
  if(!ready)return;
  const now=Date.now(),seen=new Set();let ch=false;
  entries.forEach(e=>{
    seen.add(e.id);const s=eSig(e),o=SIG.e.get(e.id);
    if(!o||o.s!==s){e.u=now;SIG.e.set(e.id,{s,u:now});delete tomb[e.id];ch=true}
    else if(e.u!==o.u)e.u=o.u;
  });
  Array.from(SIG.e.keys()).forEach(id=>{if(!seen.has(id)){SIG.e.delete(id);tomb[id]=now;ch=true}});
  Object.keys(phone).forEach(k=>{
    const p=phone[k],s=pSig(p),o=SIG.p.get(k);
    if(!o||o.s!==s){p.u=now;SIG.p.set(k,{s,u:now});ch=true}
    else if(p.u!==o.u)p.u=o.u;
  });
  const cs=JSON.stringify(cats);
  if(cs!==SIG.c){SIG.c=cs;cu=now;ch=true}
  const tts=typeof timetableExport==='function'?JSON.stringify(timetableExport()):'';
  if(tts&&tts!==SIG.tt){SIG.tt=tts;ch=true}
  if(ch){chg++;meta.dirty=true;scheduleSync()}
}

/* ---------- the data file ---------- */
const payload=()=>({app:'dayledger',v:3,journal:!!meta.journalDone,saved:new Date().toISOString(),entries,phone,cats,cu,tomb,...(typeof timetableExport==='function'?{timetable:timetableExport()}:{})});
/* a stable text form, so "did anything differ?" is a string comparison */
const canon=d=>JSON.stringify([
  d.entries.map(e=>[e.id,e.d,e.s,e.e,e.c,e.n,e.tt||'',e.u||0]).sort((a,b)=>a[0]<b[0]?-1:1),
  Object.keys(d.phone).sort().map(k=>[k,d.phone[k].t||0,(d.phone[k].apps||[]).map(a=>[a.n,a.m,!!a.s]),d.phone[k].u||0]),
  d.cats.map(c=>[c.n,c.c||'']),d.cu||0,
  Object.keys(d.tomb).sort().map(k=>[k,d.tomb[k]]),d.timetable||null]);

/* validate whatever came back from Drive: never trust it */
function cleanRemote(j){
  if(!j||typeof j!=='object'||!Array.isArray(j.entries))throw 0;
  const ids=new Set(),es=[],P={},T={};
  j.entries.forEach(x=>{
    if(!x||typeof x!=='object'||typeof x.id!=='string'||!/^[\w-]{1,128}$/.test(x.id)||ids.has(x.id)||!/^\d{4}-\d\d-\d\d$/.test(x.d)||!Number.isFinite(x.s)||!Number.isFinite(x.e)||x.s<0||x.e>1440||x.e<=x.s)return;
    ids.add(x.id);
    es.push({id:x.id,d:x.d,s:x.s,e:x.e,c:cleanName(x.c==null?'':x.c)||'Other',n:String(x.n==null?'':x.n).slice(0,120),u:Number.isFinite(x.u)?x.u:0,...(typeof x.tt==='string'&&/^[\w-]{1,64}$/.test(x.tt)?{tt:x.tt}:{})});
  });
  if(j.phone&&typeof j.phone==='object'&&!Array.isArray(j.phone))Object.keys(j.phone).forEach(k=>{
    const p=j.phone[k];if(!/^\d{4}-\d\d-\d\d$/.test(k)||!p||typeof p!=='object')return;
    P[k]={t:Math.max(0,Math.round(+p.t)||0),apps:(Array.isArray(p.apps)?p.apps:[]).filter(a=>a&&typeof a.n==='string'&&+a.m>0).map(a=>({n:a.n.slice(0,40),m:Math.round(+a.m),s:!!a.s})),u:Number.isFinite(p.u)?p.u:0};
  });
  if(j.tomb&&typeof j.tomb==='object'&&!Array.isArray(j.tomb))Object.keys(j.tomb).forEach(k=>{if(Number.isFinite(j.tomb[k]))T[k]=j.tomb[k]});
  return{entries:es,phone:P,cats:Array.isArray(j.cats)?sanitizeCats(j.cats):null,cu:Number.isFinite(j.cu)?j.cu:0,tomb:T,timetable:j.timetable&&typeof cleanTimetable==='function'?cleanTimetable(j.timetable):null};
}

/* Merge Drive's copy into this device's data. Runs synchronously, so nothing the user types
   can slip in between reading and writing local state.
   - entries: matched by id, newest update wins; a tombstone newer than the entry deletes it
   - phone days: newest update per day wins
   - categories: the newer list wins as a whole, then any category still used by an entry is restored */
function mergeData(r){
  const now=Date.now();
  const T={...tomb};
  Object.keys(r.tomb).forEach(id=>{if(!(id in T)||r.tomb[id]>T[id])T[id]=r.tomb[id]});
  Object.keys(T).forEach(id=>{if(now-T[id]>TOMB_TTL)delete T[id]});
  const M=new Map();entries.forEach(e=>M.set(e.id,e));
  r.entries.forEach(e=>{const l=M.get(e.id);if(!l||e.u>(l.u||0))M.set(e.id,e)});
  M.forEach((e,id)=>{if(id in T&&T[id]>=(e.u||0))M.delete(id)});
  const P={...phone};
  Object.keys(r.phone).forEach(k=>{const a=P[k];if(!a||r.phone[k].u>(a.u||0))P[k]=r.phone[k]});
  let C=cats,CU=cu;if(r.cats&&r.cu>cu){C=r.cats;CU=r.cu}
  C=C.map(x=>({...x}));
  if(!cu)cats.forEach(x=>{if(!C.some(y=>y.n.toLowerCase()===x.n.toLowerCase()))C.push({...x})});   /* never-synced list: keep both */
  if(!C.some(x=>x.n==='Other'))C.push({n:'Other'});
  const pool=[...(r.cats||[]),...cats];
  M.forEach(e=>{
    const hit=C.find(x=>x.n.toLowerCase()===e.c.toLowerCase());
    if(hit){e.c=hit.n;return}
    const src=pool.find(x=>x.n.toLowerCase()===e.c.toLowerCase());
    C.splice(Math.max(0,C.findIndex(x=>x.n==='Other')),0,src?{...src}:{n:e.c});
  });
  entries=Array.from(M.values());phone=P;cats=C;cu=CU;tomb=T;
  if(r.timetable&&typeof mergeTimetableSync==='function')mergeTimetableSync(r.timetable);
  rebuildCats();snapSync();persist();saveCats();
}

/* ---------- Google auth (Identity Services, token model) ---------- */
const gsiReady=()=>!!(window.Capacitor?.isNativePlatform?.()||(window.google&&google.accounts&&google.accounts.oauth2));   /* the app signs in through Android */
const tokValid=()=>!!gTok&&Date.now()<tokExp-60000;
function loadGsi(){
  if(gsiReady())return Promise.resolve();
  if(gsiP)return gsiP;
  gsiP=new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
    s.onload=()=>res();
    s.onerror=()=>{gsiP=null;s.remove();rej(new SyncErr('net','Couldn’t reach Google. Check your connection.'))};
    document.head.appendChild(s);
  });
  return gsiP;
}
function tokenClient(){
  if(tc)return tc;
  const done=()=>{const w=tcWait;tcWait=null;if(w)clearTimeout(w.to);return w};
  tc=google.accounts.oauth2.initTokenClient({
    client_id:GOOGLE_CLIENT_ID,scope:SCOPE,
    callback:r=>{
      const w=done();if(!w)return;
      if(r.error)return w.rej(new SyncErr('auth',r.error_description||'Sign-in failed.'));
      /* the consent screen lets people untick individual permissions: check Drive was really granted */
      if(!google.accounts.oauth2.hasGrantedAllScopes(r,DRIVE_SCOPE))return w.rej(new SyncErr('scope','Google Drive access wasn’t allowed. Sign in again and keep the Drive box ticked.'));
      gTok=r.access_token;tokExp=Date.now()+(+r.expires_in||3600)*1000;storeTok();w.res(gTok);
    },
    error_callback:e=>{
      const w=done();if(!w)return;
      w.rej(new SyncErr('auth',e&&e.type==='popup_closed'?'The Google window was closed.':e&&e.type==='popup_failed_to_open'?'The Google window was blocked. Tap again.':'Sign-in failed.'));
    }
  });
  return tc;
}
/* prompt: ''  = no UI if the person already approved this app (a quick flash of the Google window)
           'select_account' = always show the account chooser (explicit sign-in) */
function requestToken(prompt){
  if(tokP)return tokP;
  tokP=loadGsi().then(()=>new Promise((res,rej)=>{
    const to=setTimeout(()=>{if(tcWait){tcWait=null;rej(new SyncErr('auth','Google didn’t answer. Try again.'))}},60000);
    tcWait={res,rej,to};
    const o={prompt};if(!prompt&&meta.email)o.hint=meta.email;
    try{tokenClient().requestAccessToken(o)}catch(e){clearTimeout(to);tcWait=null;rej(new SyncErr('auth','Couldn’t open Google sign-in.'))}
  }));
  tokP.then(()=>{tokP=null},()=>{tokP=null});
  return tokP;
}
/* Background work (timers, "back online") can't open a Google window: browsers block pop-ups that
   aren't caused by a tap. So it only ever uses a token that is still valid; otherwise it parks in
   the "reauth" state and the next tap refreshes the token (see the click handler near the bottom). */
function getToken(){if(tokValid())return gTok;throw new SyncErr('auth','')}
async function userInfo(t){
  let r;try{r=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+t}})}catch(e){throw new SyncErr('net','Network error.')}
  if(!r.ok)throw new SyncErr('auth','Couldn’t read your Google account.');
  const j=await r.json();if(!j.sub)throw new SyncErr('auth','Couldn’t read your Google account.');
  return{sub:j.sub,email:j.email||''};
}

/* ---------- Drive calls ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function gfetch(url,opt,tries){
  tries=tries||0;opt=opt||{};
  const t=getToken();let r;
  try{r=await fetch(url,{...opt,headers:{...(opt.headers||{}),Authorization:'Bearer '+t}})}
  catch(e){throw new SyncErr('net','Network error.')}
  if(r.status===401){gTok=null;tokExp=0;storeTok();throw new SyncErr('auth','')}   /* token revoked or expired early */
  if((r.status===429||r.status>=500)&&tries<3){await sleep(700*Math.pow(2,tries));return gfetch(url,opt,tries+1)}
  if(r.status===403&&tries<2){   /* Drive reports rate limiting as 403 */
    let j=null;try{j=await r.clone().json()}catch(e){}
    const why=j&&j.error&&j.error.errors&&j.error.errors[0]&&j.error.errors[0].reason;
    if(/rateLimit/i.test(why||'')){await sleep(1200*(tries+1));return gfetch(url,opt,tries+1)}
  }
  return r;
}
async function must(r){
  if(r.ok)return r;
  let m='Google Drive error '+r.status+'.';try{const j=await r.json();if(j.error&&j.error.message)m=j.error.message}catch(e){}
  throw new SyncErr('drive',m);
}
async function findFile(){
  const q=encodeURIComponent("name='"+FILE_NAME+"' and trashed=false");
  const r=await must(await gfetch(API+'?spaces=appDataFolder&q='+q+'&orderBy=createdTime&pageSize=10&fields=files(id)'));
  const j=await r.json();return j.files&&j.files[0]?j.files[0].id:null;   /* oldest wins if two devices created one at once */
}
async function readFile(id){
  const r=await gfetch(API+'/'+id+'?alt=media');
  if(r.status===404)return undefined;
  await must(r);return r.text();
}
async function createFile(body){
  const b='dl'+Math.random().toString(36).slice(2);
  const data='--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:FILE_NAME,parents:['appDataFolder'],mimeType:'application/json'})+'\r\n--'+b+'\r\nContent-Type: application/json\r\n\r\n'+body+'\r\n--'+b+'--';
  const r=await must(await gfetch(UPLOAD+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:data}));
  return (await r.json()).id;
}
async function updateFile(id,body){
  const r=await gfetch(UPLOAD+'/'+id+'?uploadType=media&fields=id',{method:'PATCH',headers:{'Content-Type':'application/json'},body});
  if(r.status===404)return false;
  await must(r);return true;
}

/* ---------- one sync pass: pull, merge, push ---------- */
/* Read-only import of the change records written by the last (journal) version of the app.
   They stay in Drive untouched; the result is merged once into dayledger.json. */
const JOURNAL='dayledger-android-op-';
async function importJournal(){
  const files=[];let page='';
  do{const q=encodeURIComponent("trashed=false and name contains '"+JOURNAL+"'");
    const j=await(await must(await gfetch(API+'?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,createdTime,appProperties)&q='+q+(page?'&pageToken='+page:'')))).json();
    files.push(...(j.files||[]));page=j.nextPageToken||''}while(page);
  if(!files.length)return true;
  const main=await findFile();let base=null;
  try{if(main){const t=await readFile(main);if(t)base=JSON.parse(t)}
    if(base&&base.journal)return true;
    let skipped=0,why='';
    const R=cleanRemote(base||{entries:[]});
    const E=new Map(R.entries.map(e=>[e.id,e])),C=new Map((R.cats||[]).map(c=>[c.n.toLowerCase(),c])),gone=new Set(Object.keys(R.tomb));
    const apply=(op,at)=>{
      if(op.type==='entry'){const e=cleanRemote({entries:[op.entry]}).entries[0];if(e&&!gone.has(e.id))E.set(e.id,{...e,u:at})}
      else if(op.type==='delete'){E.delete(op.entryId);gone.add(op.entryId);R.tomb[op.entryId]=at}
      else if(op.type==='category'){const n=cleanName(op.name);if(n)C.set(n.toLowerCase(),{n,...(hexOk(op.color)?{c:op.color}:{})})}
      else if(op.type==='remove-category'){const n=String(op.name).toLowerCase();if(n==='other')return;C.delete(n);E.forEach(e=>{if(e.c.toLowerCase()===n){e.c='Other';e.u=at}})}
      else if(op.type==='usage'){const p=cleanRemote({entries:[],phone:{[op.date]:op.usage}}).phone[op.date];if(p)R.phone[op.date]={...p,u:at}}
      else if(op.type==='import'&&op.data){const d=cleanRemote(op.data);d.entries.forEach(e=>{if(!gone.has(e.id)&&!E.has(e.id))E.set(e.id,{...e,u:at})});
        (d.cats||[]).forEach(c=>{if(!C.has(c.n.toLowerCase()))C.set(c.n.toLowerCase(),c)});Object.keys(d.phone).forEach(k=>{if(!R.phone[k])R.phone[k]=d.phone[k]})}
    };
    files.sort((a,b)=>a.createdTime.localeCompare(b.createdTime)||a.id.localeCompare(b.id));
    for(const f of files){
      let op=null;const a=f.appProperties||{};
      if(a.op00){try{const s=Object.keys(a).filter(k=>/^op\d\d$/.test(k)).sort().map(k=>a[k]).join('');op=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))))}catch(e){}}
      try{
        if(!op||!op.type){const t=await readFile(f.id);if(!t)continue;op=JSON.parse(t)}
        apply(op,Date.parse(f.createdTime)||1);
      }catch(e){if(e instanceof SyncErr&&e.k!=='drive')throw e;skipped++;why=String(e&&e.message||'unexpected format')}
    }
    mergeData({entries:[...E.values()],phone:R.phone,cats:C.size?[...C.values()]:null,cu:R.cu||(C.size?1:0),tomb:R.tomb});
    showMerged();
    if(skipped)S.msg=skipped+' older Drive record(s) couldn’t be read ('+why+'). They are still in Drive.';
    return !skipped;
  }catch(e){if(e instanceof SyncErr)throw e;console.error(e);throw new SyncErr('data','Older Drive records couldn’t be read, so nothing was uploaded. Reason: '+(e&&e.message||'unexpected format'))}
}
async function syncOnce(force){
  if(!meta.journalDone)meta.journalDone=await importJournal();
  let id=meta.fileId||await findFile();
  for(let n=0;n<3;n++){
    if(!id){   /* first-time user (or the file was deleted): create it from this device's data */
      id=await createFile(JSON.stringify(payload()));
      const first=await findFile();
      if(first&&first!==id){gfetch(API+'/'+id,{method:'DELETE'}).catch(()=>{});id=first}   /* lost a race with another device */
      else{meta.fileId=id;S.firstTime=true;return}
    }
    if(force){
      if(!(await updateFile(id,JSON.stringify(payload())))){id=null;meta.fileId=null;continue}
      meta.fileId=id;return;
    }
    const txt=await readFile(id);
    if(txt===undefined){id=null;meta.fileId=null;continue}
    meta.fileId=id;
    let remote;
    try{const body=txt.replace(/^\uFEFF/,'').trim();remote=cleanRemote(body?JSON.parse(body):{entries:[]})}
    catch(e){throw new SyncErr('data','The file in Google Drive couldn’t be read, so nothing was changed. Reason: '+(e&&e.message||'unexpected format'))}
    const before=canon(payload());
    mergeData(remote);
    const after=payload(),ca=canon(after);
    if(ca!==before)showMerged();
    if(ca!==canon({entries:remote.entries,phone:remote.phone,cats:remote.cats||[],cu:remote.cu,tomb:remote.tomb})){
      if(!(await updateFile(id,JSON.stringify(after)))){id=null;meta.fileId=null;continue}
    }
    return;
  }
  throw new SyncErr('drive','Couldn’t find or create the file in Google Drive.');
}
function showMerged(){   /* pulled changes from another device: redraw, but not under someone's finger */
  const go=()=>{if($('tp')||(typeof saving!=='undefined'&&saving))setTimeout(go,1500);else render()};go();
}
async function syncNow(force){
  clearTimeout(S.t);
  if(!meta.signed)return;
  if(S.busy){S.again=true;return}
  if(!navigator.onLine){setState('offline');return}
  S.busy=true;setState('syncing');
  const c0=chg;
  try{
    S.firstTime=false;
    await syncOnce(force);
    if(chg===c0)meta.dirty=false;   /* something was edited mid-upload: stay dirty, go round again */
    meta.last=Date.now();S.bad=false;saveMeta();
    setState('idle');
    if(chg!==c0)scheduleSync();
  }catch(e){
    if(e instanceof SyncErr){
      if(e.k==='auth'||e.k==='scope')setState('reauth',e.message);
      else if(e.k==='net'){setState('offline');S.t=setTimeout(()=>syncNow(),30000)}
      else{S.bad=e.k==='data';setState('error',e.message)}
    }else{console.error(e);setState('error','Sync failed. Your data is safe on this phone.')}
    saveMeta();
  }finally{S.busy=false;if(S.again){S.again=false;scheduleSync()}}
}
function scheduleSync(){
  if(!meta.signed)return;
  clearTimeout(S.t);S.t=setTimeout(()=>syncNow(),DEBOUNCE_MS);
}

/* ---------- status shown under the title + in Settings ---------- */
const ago=t=>{if(!t)return'never';const s=Math.max(0,(Date.now()-t)/1000);return s<45?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':Math.round(s/86400)+' d ago'};
function cloudLine(){
  if(!meta.signed)return null;
  const w=meta.dirty?' · changes waiting':'';
  switch(S.state){
    case'syncing':return{t:'Syncing with Google Drive…',cls:''};
    case'offline':return{t:'Offline · '+(meta.dirty?'changes will sync when you’re back':'synced '+ago(meta.last)),cls:meta.dirty?'warn':''};
    case'reauth':return{t:'Sync paused'+w+' · tap here to reconnect',cls:'warn',tap:true};
    case'error':return{t:(S.err||'Sync problem')+w,cls:'bad'};
    default:return{t:meta.last?'Synced '+ago(meta.last)+w:'Signed in'+w,cls:''};
  }
}
const renderAcct=()=>{if(typeof renderSettings==='function'&&$('stb'))renderSettings()};
function setState(st,err){S.state=st;S.err=err||'';if(typeof setSync==='function'&&$('sync'))setSync();renderAcct()}
function acctMsg(m){S.msg=m;renderAcct()}

function acctHTML(){
  const head=typeof sgh==='function'?sgh(SI.cloud,'Google sync'):'<div class="sgh">Google sync</div>';
  if(!SYNC_CONFIGURED)return head+'<div class="shint">Cloud sync isn’t set up yet. Add your Google client ID at the top of js/sync.js (steps are in the README).</div>';
  const msg=S.msg?`<div class="msg">${esc(S.msg)}</div>`:'';
  const row=(a,t,s,c)=>`<button type="button" class="srow${c?' '+c:''}" data-acct="${a}"><span>${t}${s?`<small>${s}</small>`:''}</span></button>`;
  if(S.mode==='choose'&&S.pending)
    return head+`<div class="shint" style="margin:0 0 4px">This phone still holds data from ${esc(meta.email||'another account')}. You’re signing in as ${esc(S.pending.email)}. What should happen to that data?</div><div class="slist">${row('adopt','Add it to this Google account','The entries are merged into this account’s Drive')}${row('discard','Discard it and load this account’s data','Removes the data from this phone','dng')}${row('cancel','Cancel')}</div>`+msg;
  if(!meta.signed)
    return head+`<div class="slist">${row('in','Sign in with Google','Back up and sync across your devices')}</div>`+msg+`<div class="shint">${meta.owner?'Data on this phone was last synced with '+esc(meta.email)+'. ':''}Saved in a private, hidden folder in your own Google Drive. There is no other server.</div>`;
  if(S.mode==='signout')
    return head+`<div class="shint" style="margin:0 0 4px">Signing out stops syncing on this phone. ${meta.dirty?'Some changes haven’t reached Drive yet.':'Everything is saved to Drive.'} What should happen to the data stored here?</div><div class="slist">${row('keep','Keep the data on this phone','You can keep using the app. Sign in again to resume syncing')}${row('wipe',S.confirmWipe?'Tap again: remove it and lose the unsynced changes':'Remove the data from this phone','Your copy in Google Drive isn’t touched','dng')}${row('cancel','Cancel')}</div>`+msg;
  const cl=cloudLine();
  return head+`<div class="slist"><div class="srow" style="cursor:default"><span>${esc(meta.email||'Signed in')}<small>${esc(cl?cl.t:'')}</small></span></div>${row('now','Sync now')}${S.bad?row('force','Replace the Drive copy with this phone’s data','Only if the Drive file is damaged','dng'):''}${row('out','Sign out')}</div>`+msg+`<div class="shint">Your data is saved in a private, hidden folder in your own Google Drive that only this app can open.</div>`;
}
function acctPreload(){if(SYNC_CONFIGURED&&navigator.onLine)loadGsi().catch(()=>{})}   /* so the Google window can open the instant you tap */

/* ---------- sign in / out ---------- */
async function signIn(){
  if(!SYNC_CONFIGURED)return;
  S.msg='';S.mode='main';
  if(!navigator.onLine)return acctMsg('You’re offline. Connect to the internet to sign in.');
  if(!gsiReady()){loadGsi().catch(()=>{});return acctMsg('Getting ready… tap again in a moment.')}
  acctMsg('Opening Google…');
  try{
    const t=await requestToken('select_account');
    const u=await userInfo(t);
    if(meta.owner&&meta.owner!==u.sub&&(entries.length||Object.keys(phone).length)){   /* leftover data from a different account */
      S.pending=u;S.mode='choose';S.msg='';return renderAcct();
    }
    await finishSignIn(u,false);
  }catch(e){gTok=null;tokExp=0;storeTok();S.msg=e.message||'Sign-in failed.';renderAcct()}
}
async function finishSignIn(u,wipe){
  if(wipe)wipeLocal();
  if(meta.owner!==u.sub){meta.fileId=null;meta.journalDone=false}
  meta.owner=u.sub;meta.email=u.email;meta.signed=true;saveMeta();
  S.pending=null;S.mode='main';S.msg='Signed in. Syncing…';setState('syncing');
  await syncNow();
  if(S.state==='idle'&&!/older Drive/.test(S.msg))S.msg=S.firstTime?'All set. Your data is now backed up to your Google Drive.':'Signed in. Your data is in sync with Google Drive.';
  else if(S.state!=='idle')S.msg='';
  renderAcct();
}
function wipeLocal(){
  entries=[];phone={};tomb={};cu=0;
  cats=Object.keys(PAL.beta).filter(n=>n!=='Social').map(n=>({n}));selNew=null;
  ['dl_lastbackup'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
  rebuildCats();snapSync();persist();saveCats();render();
}
function signOutLocal(wipe){
  clearTimeout(S.t);gTok=null;tokExp=0;storeTok();
  meta.signed=false;meta.fileId=null;                 /* owner + email stay, so a different account is noticed next time */
  if(wipe){wipeLocal();meta.owner=null;meta.email='';meta.dirty=false;meta.last=0}
  saveMeta();setState('out');
}
async function acctAction(a){
  S.msg='';
  if(a==='in')return signIn();
  if(a==='now'){S.mode='main';try{if(!tokValid())await requestToken('')}catch(e){return setState('reauth',e.message)}return syncNow()}
  if(a==='force'){try{if(!tokValid())await requestToken('')}catch(e){return setState('reauth',e.message)}return syncNow(true)}
  if(a==='out'){S.mode='signout';S.confirmWipe=false;return renderAcct()}
  if(a==='cancel'){
    if(S.pending){gTok=null;tokExp=0;storeTok();S.pending=null}
    S.mode='main';S.confirmWipe=false;return renderAcct();
  }
  if(a==='adopt')return finishSignIn(S.pending,false);
  if(a==='discard')return finishSignIn(S.pending,true);
  if(a==='keep'||a==='wipe'){
    if(meta.dirty&&tokValid())await syncNow();             /* one last push before leaving */
    if(a==='wipe'&&meta.dirty&&!S.confirmWipe){S.confirmWipe=true;return renderAcct()}
    signOutLocal(a==='wipe');S.mode='main';S.confirmWipe=false;
    S.msg=a==='wipe'?'Signed out. The data was removed from this phone.':'Signed out. Your data is still on this phone.';
    renderAcct();
  }
}

/* ---------- when to sync ---------- */
function syncStart(){
  setInterval(()=>{if(meta.signed&&typeof setSync==='function')setSync()},60000);
  if(!meta.signed)return setState('out');
  if(!navigator.onLine)return setState('offline');
  const afterPaint=f=>requestAnimationFrame(()=>setTimeout(f,0));   /* let the Day screen show first */
  if(tokValid()){setState('syncing');return afterPaint(()=>{if(meta.signed&&!S.busy)syncNow()})}
  setState('reauth');   /* no usable token yet: the first tap anywhere asks Google for a fresh one */
  afterPaint(acctPreload);
}
/* A token lasts about an hour and the browser-only flow has no refresh token. Asking Google for a new
   one needs a pop-up, and pop-ups only open from a tap, so the first tap after expiry does it.
   Google shows its window for a moment and closes it again if nothing needs approving. */
function refreshNow(){
  if(tokP)return;
  S.gAt=Date.now();setState('syncing');
  requestToken('').then(()=>syncNow()).catch(er=>setState('reauth',er&&er.k==='auth'?er.message:''));
}
document.addEventListener('click',e=>{
  if(!meta.signed||tokValid()||tokP||!navigator.onLine)return;
  const el=e.target.closest?e.target:null;if(!el)return;
  if(el.closest('#sync')){if(!gsiReady()){loadGsi().catch(()=>{});return}return refreshNow()}
  const a=el.closest('[data-acct]');if(a&&a.dataset.acct!=='now'&&a.dataset.acct!=='force')return;
  if(Date.now()-S.gAt<45000)return;
  if(!gsiReady()){loadGsi().catch(()=>{});return}
  refreshNow();
},true);
addEventListener('online',()=>{if(meta.signed)syncNow()});
addEventListener('offline',()=>{if(meta.signed)setState('offline')});
document.addEventListener('visibilitychange',()=>{if(meta.signed&&tokValid())syncNow()});   /* pull other devices' changes on return; push before leaving */
