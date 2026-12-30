const PAL={
beta:{Work:'#0A84FF',Classes:'#FFD60A',Study:'#BF5AF2',Exercise:'#30D158',Meals:'#FF9F0A',Sleep:'#5E5CE6',Commute:'#66D4CF',Leisure:'#F472B6',Social:'#C79A6B',"Social Media":'#FF453A',Chores:'#A3E635',Other:'#8E8E93'},
pop:{Work:'#2563C7',Classes:'#F3CB4D',Study:'#B9A8F6',Exercise:'#73B85A',Meals:'#FF8052',Sleep:'#4650D8',Commute:'#58BDB2',Leisure:'#E98DB9',Social:'#C99B70',"Social Media":'#E55748',Chores:'#C6DA55',Other:'#96918A'},
aurora:{Work:'#5AA9FF',Classes:'#4FF0B4',Study:'#A78BFA',Exercise:'#7CFF6B',Meals:'#FFC15A',Sleep:'#6B7AA8',Commute:'#3CC7E8',Leisure:'#FF7ED1',Social:'#FF9A5C',"Social Media":'#FF4D6D',Chores:'#2DD4BF',Other:'#9AA7C0'},
gamma:{Work:'#6EA8FF',Classes:'#F2CF66',Study:'#B794F6',Exercise:'#6FD59A',Meals:'#FFA266',Sleep:'#7670E8',Commute:'#6AD3D8',Leisure:'#F58FC2',Social:'#D3AC85',"Social Media":'#FF7D7D',Chores:'#B5D56A',Other:'#A6A9C4'},
interstellar:{Work:'#A9D4F5',Classes:'#F6B544',Study:'#E9D3AC',Exercise:'#5FC3B4',Meals:'#F07A3A',Sleep:'#5B6FD6',Commute:'#86B3C9',Leisure:'#D98A86',Social:'#C9A27A',"Social Media":'#C2453A',Chores:'#B9A24E',Other:'#8E877C'}};
const CATS={};
let CN=[];
let cats=[],pendDel=null,selNew=null,curPal='interstellar',newColor='#0A84FF';
const SW=['#FF453A','#FF9F0A','#FFD60A','#30D158','#66D4CF','#0A84FF','#5E5CE6','#BF5AF2','#F472B6','#A3E635','#C79A6B','#8E8E93'];
const cleanName=v=>String(v).replace(/[<>&"'`]/g,'').trim().slice(0,24);
function loadCats(){
  try{const l=JSON.parse(localStorage.getItem('dl_cats'));if(Array.isArray(l)){const seen=new Set();
    cats=l.filter(x=>x&&typeof x.n==='string').map(x=>({n:cleanName(x.n),c:x.c})).filter(x=>x.n&&!seen.has(x.n.toLowerCase())&&seen.add(x.n.toLowerCase()));
    cats.forEach(x=>{if(!hexOk(x.c))delete x.c})}}catch(e){}
  if(!cats.length)cats=Object.keys(PAL.beta).filter(n=>n!=='Social').map(n=>({n}));
  if(!cats.some(x=>x.n==='Other'))cats.push({n:'Other'});
}
function saveCats(){let ok=true;try{if(typeof track==='function'){track();saveSyncState()}localStorage.setItem('dl_cats',JSON.stringify(cats))}catch(e){ok=false}flagStorage(ok);return ok}
const KID={};let kn=0;
const hexOk=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
function rebuildCats(){
  CN=cats.map(x=>x.n);Object.keys(CATS).forEach(k=>delete CATS[k]);
  cats.forEach(x=>{if(!(x.n in KID))KID[x.n]='k'+(kn++);CATS[x.n]='var(--'+KID[x.n]+')'});
  paintCats();
  if(typeof customIcons==='function')customIcons();
}
const SHOWN={};let editCat=null;
const rgbC=new Map(),rgb=h=>{let v=rgbC.get(h);if(!v){v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));rgbC.set(h,v)}return v};
const gap=(a,b)=>{const x=rgb(a),y=rgb(b),m=(x[0]+y[0])/2,r=x[0]-y[0],g=x[1]-y[1],bl=x[2]-y[2];return Math.sqrt((2+m/256)*r*r+4*g*g+(2+(255-m)/256)*bl*bl)};
const clash=(c,skip)=>Object.keys(SHOWN).find(n=>n!==skip&&gap(c,SHOWN[n])<60);
const hsl=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
function freeColors(n,skip){
  const out=[],ok=c=>!clash(c,skip)&&!out.some(o=>gap(o,c)<60);
  SW.forEach(c=>{if(out.length<n&&ok(c))out.push(c)});
  for(let i=0;out.length<n&&i<200;i++){const c=hsl(i*137.5%360,.7,[.62,.45,.76][i%3]);if(ok(c))out.push(c)}
  return out;
}
/* chosen colours go first; a default that looks like one already in use is swapped */
function paintCats(){
  const r=document.documentElement.style,pal=PAL[curPal]||PAL.interstellar;
  Object.keys(SHOWN).forEach(k=>delete SHOWN[k]);
  cats.slice().sort((a,b)=>hexOk(b.c)-hexOk(a.c)).forEach(x=>{
    let c=(hexOk(x.c)?x.c:(pal[x.n]||'#8E8E93')).toLowerCase();
    if(clash(c))c=(freeColors(1)[0]||c).toLowerCase();
    SHOWN[x.n]=c;r.setProperty('--'+KID[x.n],c);
  });
}
const defCat=()=>selNew&&CN.includes(selNew)?selNew:(CN.includes('Work')?'Work':CN[0]);
/* pinned shortcuts. Two separate lists, kept in dl_pinsets = {dial:[...], add:[...]}:
   dial = the quick-start buttons around the Day pie chart (up to 4), add = the fast-access chips in the + sheet (up to 5).
   A list that was never set falls back to the older shared pins (dl_pins), and with none of those the automatic picks stay as before. */
const PINMAX={dial:4,add:5};
function oldPins(){let p=[];try{p=JSON.parse(localStorage.getItem('dl_pins'))||[]}catch(e){}return Array.isArray(p)?p:[]}
function pinSets(){let s=null;try{s=JSON.parse(localStorage.getItem('dl_pinsets'))}catch(e){}return s&&typeof s==='object'&&!Array.isArray(s)?s:{}}
function getPins(which){
  which=which==='add'?'add':'dial';
  const s=pinSets(),p=Array.isArray(s[which])?s[which]:oldPins();
  return [...new Set(p.filter(n=>typeof n==='string'&&CN.includes(n)&&!(which==='dial'&&n==='Other')))].slice(0,PINMAX[which]);
}
function savePins(which,list){const s=pinSets();s[which]=list;try{localStorage.setItem('dl_pinsets',JSON.stringify(s))}catch(e){}}
const PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 6 3 4H7l3-4zM12 14v6"/></svg>';
const PINTXT={dial:'Around the day chart',add:'In the + sheet'};
/* Manage categories: drag categories into the Day chart and + sheet slots */
let addOpen=false,catPop=null,ncDone=null,ncFresh=null;
const PLUSI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const DIALI='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v9h9"/></svg>';
const SHEETI='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
const PICON={dial:DIALI,add:SHEETI},PNAME={dial:'Day chart',add:'+ sheet'};
/* the + sheet may be open behind the categories sheet (Manage), so redraw its chips too */
function refreshPinViews(){
  if(typeof drawTimer==='function')drawTimer();
  const b=$('esb');if(!b||typeof fillSheet!=='function')return;
  const v=['fs','fe','fc','fn'].map(i=>$(i)?$(i).value:'');
  fillSheet();
  if($('fs')){$('fs').value=v[0];$('fe').value=v[1];$('fn').value=v[3];if(CN.includes(v[2]))$('fc').value=v[2]}
  b.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===$('fc').value));if(typeof paintTimes==='function')paintTimes();
  if(typeof applyAddPins==='function')applyAddPins(!editId);
}
let pinRaf=0;
function laterPinViews(){if(pinRaf)return;pinRaf=requestAnimationFrame(()=>setTimeout(()=>{pinRaf=0;refreshPinViews()}))}
function rerenderCats(msg){renderSheet();if(msg&&$('cpmsg')){$('cpmsg').textContent=msg;$('cpmsg').classList.add('alert')}laterPinViews()}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-pin],[data-pinreset]');if(!t||!$('csb'))return;
  if(t.dataset.pinreset){savePins(t.dataset.pinreset,[]);return rerenderCats('Back to automatic.')}
  const w=t.dataset.pin,n=t.dataset.n;let p=getPins(w),m='';
  if(p.includes(n))p=p.filter(x=>x!==n);else if(p.length<PINMAX[w])p.push(n);else m=PNAME[w]+' is full ('+PINMAX[w]+'). Unpin one first.';
  if(!m){savePins(w,p);catPop=w+':'+n}
  rerenderCats(m);
});
const TRASH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
const onColor=h=>{const[r,g,b]=rgb(h);return(r*299+g*587+b*114)/1000>125?'#10130c':'#fff'};
function openCats(){closeCats();editCat=null;addOpen=false;stripT='dial';stripEdit=false;pendDel=null;const d=document.createElement('div');d.id='cs';d.innerHTML='<div class="scrim" data-cx="close"></div><div class="sheet" id="csb"></div>';document.body.appendChild(d);d.addEventListener('touchmove',e=>{if((dg&&dg.on)||nxDrag){if(typeof pull!=='undefined')pull=null;if(e.cancelable)e.preventDefault()}},{passive:false});renderSheet()}
function closeCats(){if(dg){clearTimeout(dg.t);if(dg.gh)dg.gh.remove();dg=null}nxDrag=false;const d=$('cs');if(d)d.remove();pendDel=null;editCat=null;addOpen=false}
function renderSheet(){
  const keep=$('cn')?$('cn').value:'',top=$('csb').firstChild?$('csb').scrollTop:0;
  if(editCat&&!CN.includes(editCat)){editCat=null;newColor=freeColors(1)[0]||SW[0]}
  if(dg&&dg.on){clearTimeout(dg.t);if(dg.gh)dg.gh.remove();dg=null;$('csb').classList.remove('dragging')}
  nxDrag=false;
  const sw=editCat?freeColors(10,editCat).map(c=>c.toLowerCase()):[];
  let body;
  if(editCat||addOpen){
    const ei=editCat?cats.findIndex(x=>x.n===editCat):-1,pend=!!editCat&&pendDel===editCat,k=pend?entries.reduce((n,e)=>n+(e.c===editCat),0):0;
    const del=editCat&&editCat!=='Other'?`<div class="mdelrow${pend?' pend':''}">${pend?`<span>Move ${k} ${k===1?'entry':'entries'} to Other?</span><button type="button" class="mkeep" data-ckeep>Keep</button>`:''}<button type="button" class="cdel" data-cdel="${ei}" aria-label="${pend?'Confirm delete':'Delete'} ${esc(editCat)}">${TRASH}<span>${pend?'Delete':'Delete category'}</span></button></div>`:'';
    if(!editCat)body=newCatView(keep,sw);else body=`<div class="cnew">${editCat?`<div class="mhead" data-tgo="${esc(editCat)}" style="--cc:${newColor}"><span class="mmini"><i style="background:${newColor}"></i></span><span class="lb">${esc(editCat)}</span><small>Tap a colour to apply</small></div>`:`<span class="lb">New category</span><input id="cn" maxlength="24" enterkeyhint="done" placeholder="e.g. Gym, Reading, Project" value="${esc(keep)}">`}<div class="sw">${sw.map(c=>`<button type="button" class="swb${c===newColor.toLowerCase()?' on':''}" ${editCat?'data-cfast':'data-cc'}="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div><div class="cpick"><input type="color" id="cpk" value="${newColor.toLowerCase()}" aria-label="Colour picker"><input id="chx" maxlength="7" value="${newColor.toUpperCase()}" aria-label="Hex code" autocomplete="off" spellcheck="false"></div><div class="msg" id="cmsg"></div><div class="macts"><button type="button" class="btn" ${editCat?'data-cback':'data-madd="0"'}>Cancel</button><button class="btn pri" data-cx="add">${editCat?'Save colour':'Add category'}</button></div>${del}</div>`;
  }else{
    body=stripView();
  }
  $('csb').innerHTML=`<div class="grab"></div><div class="shd"><b>Categories</b><button type="button" class="link sx" data-cx="close" aria-label="Close">×</button></div>${body}`;
  catPop=null;
  if(top)$('csb').scrollTop=top;
  const sb=$('csb');sb.classList.toggle('dscroll',sb.scrollHeight>sb.clientHeight+2);
  if($('nccell'))ncPaint();
}
function addCat(){
  const say=t=>{$('cmsg').textContent=t},typed=$('chx').value.trim().replace(/^#?/,'#');
  if(!hexOk(typed))return say('Enter a 6-digit hex code, such as #3A86FF.');
  const used=clash(typed,editCat);
  if(used)return say('Too close to '+used+'. Pick another colour.');
  if(editCat){cats.find(x=>x.n===editCat).c=typed.toLowerCase();editCat=null}
  else{
    const n=cleanName($('cn').value);if(!n)return say('Type a name first.');
    if(cats.some(x=>x.n.toLowerCase()===n.toLowerCase()))return say('That category already exists.');
    cats.splice(cats.findIndex(x=>x.n==='Other'),0,{n,c:typed.toLowerCase()});selNew=n;$('cn').value='';ncDone=n;
  }
  addOpen=false;pendDel=null;saveCats();rebuildCats();
  if(ncDone){const n=ncDone;ncDone=null;ncFresh=n;stripEdit=false;renderSheet();return laterPinViews()}
  renderSheet();laterPinViews();
}
document.addEventListener('click',e=>{
  const p=e.target.closest&&e.target.closest('[data-cpick]');
  if(p){const x=cats[+p.dataset.cpick];if(!x)return;editCat=x.n;pendDel=null;addOpen=false;newColor=SHOWN[editCat];renderSheet();$('csb').scrollTop=0;return}
  const cf=e.target.closest&&e.target.closest('[data-cfast]');
  if(cf&&editCat){newColor=cf.dataset.cfast;$('chx').value=newColor.toUpperCase();return addCat()}
  const ma=e.target.closest&&e.target.closest('[data-madd]');
  if(ma){addOpen=ma.dataset.madd==='1';pendDel=null;newColor=freeColors(1)[0]||SW[0];renderSheet();$('csb').scrollTop=0;const n=$('cn');if(n)n.focus({preventScroll:true});return}
  if(e.target.closest&&e.target.closest('[data-ckeep]')){pendDel=null;return renderSheet()}
  if(e.target.closest&&e.target.closest('[data-cback]')){editCat=null;pendDel=null;newColor=freeColors(1)[0]||SW[0];renderSheet()}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='cn'&&!e.isComposing){e.preventDefault();addCat()}});
document.addEventListener('input',e=>{
  const t=e.target;if(t.id!=='cpk'&&t.id!=='chx')return;
  const v=t.value.trim().replace(/^#?/,'#').toLowerCase();if(!hexOk(v))return;
  newColor=v;$(t.id==='cpk'?'chx':'cpk').value=t.id==='cpk'?v.toUpperCase():v;
  document.querySelectorAll('#csb .swb').forEach(b=>b.classList.toggle('on',(b.dataset.cfast||b.dataset.cc)===v));
  const mh=document.querySelector('#csb .mhead');if(mh){mh.style.setProperty('--cc',v);mh.querySelector('i').style.background=v}
  const u=clash(v,editCat);$('cmsg').textContent=u?'Too close to '+u+'. Pick another colour.':'';
});
function delCat(i){
  const x=cats[i];if(!x||x.n==='Other')return;const k=entries.filter(e=>e.c===x.n).length;
  if(k&&pendDel!==x.n){pendDel=x.n;return renderSheet()}
  entries.forEach(e=>{if(e.c===x.n)e.c='Other'});cats.splice(i,1);if(selNew===x.n)selNew=null;pendDel=null;saveCats();persist();rebuildCats();renderSheet();laterPinViews();
}
const DL={save:async({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type:filename.endsWith('.json')?'application/json':'text/csv'}));a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}};
let entries=[],phone={},view='day',cur=new Date(),editId=null,msg='',dbDoc=null,dl=DL,synced=false;
cur.setHours(12,0,0,0);
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pk=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c,12)};
const hm=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const tm=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};
const dur=m=>(m>=60?Math.floor(m/60)+'h ':'')+(m%60||m<60?m%60+'m':'');
const hrs=m=>(m/60).toFixed(2);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Date names: one formatter per pattern, and the launch-screen names are remembered between launches
   because the first locale lookup is slow on phones. */
const FMT_LOC=(navigator.languages&&navigator.languages.join(',')||navigator.language||'')+'|'+new Date().getTimezoneOffset();
let fmtMem={},fmtSave=0;
try{const j=JSON.parse(localStorage.getItem('dl_fmt'));if(j&&j.l===FMT_LOC&&j.m&&typeof j.m==='object')fmtMem=j.m}catch(e){}
function fmtKeep(){if(fmtSave)return;fmtSave=setTimeout(()=>{fmtSave=0;try{const k=Object.keys(fmtMem);if(k.length>240)k.slice(0,k.length-240).forEach(x=>delete fmtMem[x]);localStorage.setItem('dl_fmt',JSON.stringify({l:FMT_LOC,m:fmtMem}))}catch(e){}},1500)}
function fmtCached(k,make){let v=fmtMem[k];if(typeof v==='string')return v;v=fmtMem[k]=make();fmtKeep();return v}
const FMT_KEEP=[{weekday:'short',day:'numeric',month:'short'},{weekday:'long',day:'numeric',month:'long'},{weekday:'short'},{day:'numeric',month:'short',year:'numeric'}];
const fmtKeepKeys=new Set(FMT_KEEP.map(o=>JSON.stringify(o))),fmtF=new Map();
function fmt(d,o){
  const ok=JSON.stringify(o);
  const make=()=>{let f=fmtF.get(ok);if(!f){f=new Intl.DateTimeFormat(undefined,o);fmtF.set(ok,f)}return isNaN(d)?d.toLocaleDateString(undefined,o):f.format(d)};
  return fmtKeepKeys.has(ok)?fmtCached(key(d)+ok,make):make();
}
/* after launch, prepare the coming days' names so the next launch skips the lookup too */
function fmtWarm(){
  const d=pk(key(new Date()));d.setDate(d.getDate()-7);
  for(let i=0;i<22;i++){for(let j=0;j<3;j++)fmt(d,FMT_KEEP[j]);d.setDate(d.getDate()+1)}
}
const WH=36;
const t12=m=>{const h=Math.floor(m/60)%24;return{h:h%12||12,m:m%60,p:h>=12?1:0}};
const fmtT=m=>{const t=t12(m);return t.h+':'+pad(t.m)+' '+(t.p?'PM':'AM')};
const fmtR=(s,e)=>{const a=t12(s),b=t12(e);return a.p===b.p?a.h+':'+pad(a.m)+' – '+fmtT(e):fmtT(s)+' – '+fmtT(e)};

function days(sc){
  sc=sc||view;const d=new Date(cur),out=[];
  if(sc==='day')return[key(d)];
  if(sc==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7));for(let i=0;i<7;i++){out.push(key(d));d.setDate(d.getDate()+1)}return out}
  const m=d.getMonth();d.setDate(1);while(d.getMonth()===m){out.push(key(d));d.setDate(d.getDate()+1)}return out;
}
let dayIdx=null;   /* filled only while a screen is being drawn, so long histories draw quickly */
const forDay=k=>dayIdx?(dayIdx.get(k)||[]).slice():entries.filter(e=>e.d===k).sort((a,b)=>a.s-b.s);
function indexDays(){const m=new Map();entries.forEach(e=>{const l=m.get(e.d);if(l)l.push(e);else m.set(e.d,[e])});m.forEach(l=>l.sort((a,b)=>a.s-b.s));return m}
function withIdx(f){if(dayIdx)return f();dayIdx=indexDays();totMemo=new Map();try{return f()}finally{dayIdx=null;totMemo=null}}
let totMemo=null;
function totals(ks){
  if(totMemo&&ks.length===1){let m=totMemo.get(ks[0]);if(!m){m=totalsRaw(ks);totMemo.set(ks[0],m)}return {...m}}
  return totalsRaw(ks);
}
function totalsRaw(ks){const t={};CN.forEach(c=>t[c]=0);ks.forEach(k=>{let end=0;forDay(k).forEach(e=>{t[CN.includes(e.c)?e.c:'Other']+=Math.max(0,e.e-Math.max(e.s,end));end=Math.max(end,e.e)})});   /* overlapping time counts once */return t}
const sum=t=>Object.values(t).reduce((a,b)=>a+b,0);

let storageFail=false,loadWarn='';
function flagStorage(ok){if(storageFail===ok){storageFail=!ok;if(typeof setSync==='function'&&$('sync'))setSync()}}
function persist(){
  let ok=true;
  try{if(typeof track==='function'){track();saveSyncState()}localStorage.setItem('daytracker',JSON.stringify(entries));localStorage.setItem('daytracker_phone',JSON.stringify(phone))}catch(e){ok=false}
  flagStorage(ok);return ok;
}
function stash(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}}   /* keep unreadable data aside instead of overwriting it */
function setSync(){
  const el=$('sync');if(!el)return;
  let b=null;try{b=localStorage.getItem('dl_lastbackup')}catch(e){}
  let t='Stored on this device · no backup yet',cls='';
  if(b){const full=b.length>10,d=new Date(full?b:b+'T00:00');
    t=isNaN(d)?'Last backup: '+b:'Last backup: '+fmt(d,{day:'numeric',month:'short',year:'numeric'})+(full?', '+fmtCached('t'+d.getTime(),()=>d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})):'');
    const age=isNaN(d)?0:Math.floor((Date.now()-d)/864e5);
    if(entries.length&&age>=7){t='Last backup was '+age+' days ago · save a new one in Settings';cls='warn'}}
  else if(entries.length){t='Not backed up yet · save a backup in Settings';cls='warn'}
  if(loadWarn){t=loadWarn;cls='warn'}
  if(storageFail){t='Couldn’t save to this device. Save a backup now (Settings).';cls='bad'}
  const cl=typeof cloudLine==='function'&&cloudLine();if(cl&&!loadWarn&&!storageFail){t=cl.t;cls=cl.cls}
  const wasOpen=el.classList.contains('open');el.textContent=t;el.className='sync'+(cls?' '+cls:'')+(wasOpen?' open':'');
}
function cleanPhone(p){
  const out={};if(!p||typeof p!=='object'||Array.isArray(p))return out;
  const min=v=>Math.max(0,Math.min(1440,Math.round(+v)||0));
  Object.keys(p).forEach(k=>{const d=p[k];if(!/^\d{4}-\d\d-\d\d$/.test(k)||!d||typeof d!=='object')return;
    out[k]={t:min(d.t),apps:(Array.isArray(d.apps)?d.apps:[]).filter(a=>a&&typeof a.n==='string'&&+a.m>0).map(a=>({n:a.n.slice(0,40),m:min(a.m),s:!!a.s}))};if(Number.isFinite(d.u))out[k].u=d.u});
  return out;
}
function loadStored(){
  let raw=null,changed=false,catsChanged=false,rejected=[],list=[];
  try{const lp=localStorage.getItem('daytracker_phone');if(lp){const p=JSON.parse(lp);phone=cleanPhone(p);if(JSON.stringify(phone)!==JSON.stringify(p))stash('daytracker_phone_rejected_'+Date.now(),lp)}}catch(e){}   /* read before anything is re-saved */
  try{raw=localStorage.getItem('daytracker')}catch(e){}
  if(raw){
    try{const p=JSON.parse(raw);if(!Array.isArray(p))throw 0;list=p}
    catch(e){stash('daytracker_unreadable_'+Date.now(),raw);loadWarn='Some saved entries couldn’t be read. A copy was kept aside.'}
  }
  const ids=new Set();
  list.forEach(e=>{
    const good=e&&typeof e==='object'&&typeof e.id==='string'&&e.id&&!ids.has(e.id)&&/^\d{4}-\d\d-\d\d$/.test(e.d)&&Number.isFinite(e.s)&&Number.isFinite(e.e)&&e.s>=0&&e.e<=1440&&e.e>e.s;
    if(!good){rejected.push(e);return}
    ids.add(e.id);
    let c=typeof e.c==='string'?cleanName(e.c):'';
    if(c&&!CN.includes(c)){   /* a category that exists on entries but not in the list: bring it back rather than lose it */
      const m=cats.find(x=>x.n.toLowerCase()===c.toLowerCase());
      if(m)c=m.n;else{cats.splice(cats.findIndex(x=>x.n==='Other'),0,{n:c});rebuildCats();catsChanged=true}
    }
    if(!c)c='Other';
    if(c!==e.c)changed=true;
    entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c,n:String(e.n==null?'':e.n).slice(0,120),u:Number.isFinite(e.u)?e.u:0,...(typeof e.tt==='string'&&/^[\w-]{1,64}$/.test(e.tt)?{tt:e.tt}:{})});
  });
  if(rejected.length){stash('daytracker_rejected_'+Date.now(),JSON.stringify(rejected));changed=true;loadWarn=rejected.length+(rejected.length>1?' saved entries were':' saved entry was')+' invalid and kept aside, not shown.'}
  if(catsChanged)saveCats();
  if(changed||catsChanged)persist();
}
function init(){
  loadSyncState();loadStored();if(typeof loadTimetable==='function'){loadTimetable()}
  if(entries.some(e=>!e.u)){entries.forEach(e=>{if(!e.u)e.u=Date.now()});persist()}   /* this device's copy wins the first merge */
  snapSync();render();syncStart();
  const later=()=>{try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
    setTimeout(()=>{try{fmtWarm()}catch(e){}},1200)};
  requestAnimationFrame(()=>setTimeout(later,0));
}


let stripT='dial',stripEdit=false,dropAt=null;
function stripView(){
  const strip=w=>{const p=getPins(w),act=!stripEdit&&stripT===w;
    const slots=Array.from({length:PINMAX[w]},(_,k)=>{const n=p[k],at=' data-slot="'+w+'" data-k="'+k+'"';
      return n?'<button type="button" class="slot pfull iico'+(dropAt===w+':'+n?' pop':'')+'"'+at+' data-drag="'+esc(n)+'" data-from="'+w+'" data-tgo="'+esc(n)+'" data-pin="'+w+'" data-n="'+esc(n)+'" style="--cc:'+SHOWN[n]+'" aria-label="Remove '+esc(n)+'"><i style="background:'+SHOWN[n]+'"></i><span>'+esc(n)+'</span><b aria-hidden="true">×</b></button>'
        :'<button type="button" class="slot empty"'+at+' data-st="'+w+'" aria-label="Add to '+PNAME[w]+'">'+PLUSI+'</button>'}).join('');
    return '<div class="pstrip'+(act?' act':'')+'" data-strip="'+w+'"><div class="sh"><button type="button" class="stitle" data-st="'+w+'"><span class="fki">'+PICON[w]+'</span><b>'+PNAME[w]+'</b><small>'+(p.length?p.length+'/'+PINMAX[w]:'Auto')+'</small></button>'+(p.length?'<button type="button" class="link" data-pinreset="'+w+'">Reset</button>':'')+'</div><div class="slots" style="grid-template-columns:repeat('+PINMAX[w]+',minmax(0,1fr))">'+slots+'</div></div>'};
  const p=getPins(stripT);
  const hint=stripEdit?'Tap a category to edit it':'Drag into a slot, or tap to add to '+PNAME[stripT];
  const cells=cats.map((x,i)=>{const n=esc(x.n),c=SHOWN[x.n],inner='<i style="background:'+c+'"></i><span>'+n+'</span>',st='style="--cc:'+c+';--onc:'+onColor(c)+'"';
    if(stripEdit)return '<button type="button" class="icell" data-tgo="'+n+'" data-cpick="'+i+'" '+st+'>'+inner+'</button>';
    if(stripT==='dial'&&x.n==='Other')return '<button type="button" class="icell na" data-drag="'+n+'" data-nodial data-tgo="'+n+'" '+st+'>'+inner+'</button>';
    const k=p.indexOf(x.n);
    return '<button type="button" class="icell'+(k>=0?' on':'')+(catPop===stripT+':'+x.n||ncFresh===x.n?' pop':'')+'" data-drag="'+n+'" data-tgo="'+n+'" data-pin="'+stripT+'" data-n="'+n+'" '+st+' aria-pressed="'+(k>=0)+'">'+inner+(k>=0?'<em>'+(k+1)+'</em>':'')+'</button>'}).join('');
  dropAt=null;ncFresh=null;
  return strip('dial')+strip('add')+'<div class="srow2"><span class="mpmsg" id="cpmsg" role="status">'+hint+'</span><button type="button" class="link" data-sedit>'+(stripEdit?'Done':'Edit')+'</button></div><div class="igrid">'+cells+'<button type="button" class="icell new" data-madd="1" aria-label="New category">'+PLUSI+'<span>New</span></button></div>';
}
document.addEventListener('click',e=>{
  const s=e.target.closest&&e.target.closest('[data-st]');if(s){stripT=s.dataset.st;stripEdit=false;return renderSheet()}
  if(e.target.closest&&e.target.closest('[data-sedit]')){stripEdit=!stripEdit;return renderSheet()}
  if(e.target.closest&&e.target.closest('[data-nodial]')){const m=$('cpmsg');m.textContent='Other can only go in the + sheet';m.classList.add('alert')}
});

/* ---------- drag and drop for pinned shortcuts ---------- */
let dg=null,dgClick=0;
const dgOk=(w,n)=>!(w==='dial'&&n==='Other');
function dgBegin(){
  const g=dg;if(!g||g.on)return;
  if(!g.el.isConnected||!$('cs')||!SHOWN[g.n]){dg=null;return}
  g.on=true;if(typeof pull!=='undefined')pull=null;
  const r=g.el.getBoundingClientRect(),c=SHOWN[g.n];
  const gh=document.createElement('div');gh.className='dghost iico';gh.dataset.tgo=g.n;gh.style.setProperty('--cc',c);
  gh.innerHTML='<i style="background:'+c+'"></i><span>'+esc(g.n)+'</span><u>Remove</u>';
  $('cs').appendChild(gh);g.gh=gh;g.w=gh.offsetWidth;g.h=gh.offsetHeight;
  g.el.classList.add('dsrc');$('csb').classList.add('dragging');
  document.querySelectorAll('#csb .pstrip').forEach(s=>s.classList.toggle('dno',!dgOk(s.dataset.strip,g.n)));
  g.strips=[...document.querySelectorAll('#csb .pstrip')].map(s=>({el:s,w:s.dataset.strip,p:getPins(s.dataset.strip),r:s.getBoundingClientRect(),slots:[...s.querySelectorAll('.slot')].map(x=>({el:x,k:+x.dataset.k,r:x.getBoundingClientRect()}))}));
  try{g.el.setPointerCapture(g.id)}catch(_){}
  if(navigator.vibrate)try{navigator.vibrate(8)}catch(_){}
  dgMove(g.x,g.y);
}
function dgMove(x,y){
  const g=dg;g.x=x;g.y=y;
  g.gh.style.transform='translate('+(x-g.w/2)+'px,'+(y-g.h/2-g.lift)+'px)';
  const px=x,py=y;
  let st=g.strips.find(s=>px>=s.r.left-6&&px<=s.r.right+6&&py>=s.r.top-4&&py<=s.r.bottom+4),sl=null;
  if(st&&dgOk(st.w,g.n)){sl=st.slots.reduce((a,b)=>Math.abs(px-(b.r.left+b.r.width/2))<Math.abs(px-(a.r.left+a.r.width/2))?b:a);
    const len=st.p.length;if(sl.k>len)sl=st.slots[len]||sl;}
  if(g.tgt!==(sl&&sl.el)){if(g.tgt)g.tgt.classList.remove('dtgt');g.tgt=sl&&sl.el;if(g.tgt)g.tgt.classList.add('dtgt')}
  g.strips.forEach(s=>s.el.classList.toggle('dover',!!sl&&s===st));
  g.hit=sl?{w:st.w,k:sl.k}:null;g.out=!st;
  const rm=!!g.from&&!st;g.gh.classList.toggle('rm',rm);
  const m=$('cpmsg');if(m){const t=rm?'Release to remove '+g.n:sl?(g.from===st.w?'Release to move here':st.p[sl.k]&&st.p[sl.k]!==g.n&&!st.p.includes(g.n)?'Release to replace '+st.p[sl.k]:'Release to add to '+PNAME[st.w]):st?'Other can only go in the + sheet':'Drop into a slot above';if(m.textContent!==t)m.textContent=t;m.classList.add('alert')}
}
function dgEnd(commit){
  const g=dg;if(!g)return;dg=null;clearTimeout(g.t);
  if(!g.on)return;
  dgClick=performance.now()+400;
  g.gh.remove();
  if(!$('csb'))return;
  $('csb').classList.remove('dragging');
  if(!commit)return renderSheet();
  const n=g.n;
  if(g.hit){
    const {w,k}=g.hit,list=getPins(w),i=list.indexOf(n);
    if(i>=0){list.splice(i,1);list.splice(Math.min(k,list.length),0,n)}
    else if(k<list.length)list[k]=n;
    else list.push(n);
    savePins(w,list);stripT=w;dropAt=w+':'+n;
    return rerenderCats();
  }
  if(g.from&&g.out){savePins(g.from,getPins(g.from).filter(x=>x!==n));return rerenderCats()}
  renderSheet();
}
document.addEventListener('pointerdown',e=>{
  if(dg||!e.isPrimary||e.button>0||stripEdit)return;
  const el=e.target.closest&&e.target.closest('#csb [data-drag]');if(!el)return;
  const s=$('csb'),scrolls=s.scrollHeight>s.clientHeight+2,touch=e.pointerType!=='mouse';
  dg={el,n:el.dataset.drag,from:el.dataset.from||null,id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,on:false,hold:touch&&scrolls,lift:touch?52:0};
  if(dg.hold)dg.t=setTimeout(dgBegin,220);
},true);
document.addEventListener('pointermove',e=>{
  if(!dg||e.pointerId!==dg.id)return;
  if(dg.on){e.preventDefault();return dgMove(e.clientX,e.clientY)}
  dg.x=e.clientX;dg.y=e.clientY;
  if(Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0)>8){if(dg.hold){clearTimeout(dg.t);dg=null}else dgBegin()}
},true);
document.addEventListener('pointerup',e=>{if(dg&&e.pointerId===dg.id)dgEnd(true)},true);
document.addEventListener('pointercancel',e=>{if(dg&&e.pointerId===dg.id)dgEnd(false)},true);
window.addEventListener('touchstart',e=>{if(dg&&!dg.hold&&typeof pull!=='undefined')pull=null},{passive:true});
window.addEventListener('click',e=>{if(dgClick&&performance.now()<dgClick){dgClick=0;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#csb [data-drag]'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('#csb'))e.preventDefault()});

/* ---------- New category ---------- */
const BUILTIN=['Work','Classes','Study','Exercise','Meals','Sleep','Commute','Leisure','Social','Social Media','Chores','Other'];
const KICONS=[
 [/gym|fit|workout|run|yoga|sport|walk|cycl|swim|train/,'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'],
 [/read|book|novel|learn/,'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>'],
 [/code|coding|project|dev|program|hack/,'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'],
 [/game|gaming|play/,'<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M17.5 13.5h.01"/>'],
 [/music|guitar|piano|sing|song/,'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'],
 [/cook|food|eat|coffee|tea|lunch|dinner|breakfast/,'<path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3"/>'],
 [/meditat|pray|relax|calm|mind|journal|self/,'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>'],
 [/family|friend|kid|call|meet|date|people/,'<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3 6"/>'],
 [/shop|grocer|buy|errand|money|bank/,'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>'],
 [/travel|trip|drive|flight|vacation/,'<path d="M3 13l18-8-6 16-3-7z"/>'],
 [/movie|film|tv|watch|netflix|series|video/,'<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8M10 9l5 2.5-5 2.5z"/>'],
 [/art|draw|design|paint|writ|creat|photo/,'<path d="M4 20l4-1 11-11-3-3L5 16zM14 7l3 3"/>'],
 [/nap|rest|bed/,'<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>'],
 [/pet|dog|cat/,'<circle cx="7" cy="9" r="1.8"/><circle cx="11" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5-2 3-4 2-4 1-4-2z"/>'],
];
const KDEF='<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>';
const KMASK=new Map();
function kMask(n){const s=n.toLowerCase(),f=KICONS.find(([re])=>re.test(s)),k=f?f[1]:KDEF;if(KMASK.has(k))return KMASK.get(k);const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(f?f[1]:KDEF)+'</svg>';const m='url("data:image/svg+xml,'+encodeURIComponent(svg)+'") center/contain no-repeat';KMASK.set(k,m);return m}
function customIcons(){
  const list=CN.filter(n=>!BUILTIN.includes(n));
  let st=document.getElementById('kicons');if(!st&&!list.length)return;if(!st){st=document.createElement('style');st.id='kicons';document.head.appendChild(st)}
  const t=list.map(n=>{const q=CSS.escape(n),m=kMask(n);return ':root[data-pal] .leg .lg[data-cat='+q+'] i,:root[data-pal] .chip[data-c='+q+'] i,:root[data-pal] [data-tgo='+q+'] i{width:16px;height:16px;flex:none;border-radius:0;box-shadow:none;-webkit-mask:'+m+';mask:'+m+'}'}).join('');
  if(st.textContent!==t)st.textContent=t;
}
const hueOf=h=>{const[r,g,b]=rgb(h).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;const x=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return Math.round((x*60+360)%360)};
function ncSet(c,bump){newColor=c.toLowerCase();$('cpk').value=newColor;$('chx').value=newColor.toUpperCase();const u=clash(newColor),m=$('cmsg'),t=u?'Too close to '+u+'. Pick another colour.':'';if(m.textContent!==t)m.textContent=t;ncPaint(bump)}
document.addEventListener('input',e=>{if(e.target.id==='cn'){$('cmsg').textContent='';ncPaint()}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#csb [data-ncc]');if(t)ncSet(t.dataset.ncc,true)});
const hid=c=>'<div hidden><input id="cpk" value="'+c+'"><input id="chx" value="'+c.toUpperCase()+'"></div><div class="msg" id="cmsg" role="status"></div>';
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function ncPaint(bump){
  const f=document.querySelector('#csb .nx');if(!f)return;
  const c=newColor.toLowerCase(),n=cleanName($('cn').value),cell=$('nccell'),i=cell.querySelector('i');
  f.style.setProperty('--cc',c);f.style.setProperty('--onc',onColor(c));i.style.background=c;
  if(cell.dataset.nm!==n){cell.dataset.nm=n;const b=BUILTIN.includes(n);cell.dataset.tgo=b?n:'';
    cell.querySelector('span').textContent=n||'Name';const m=b?'':kMask(n);i.style.webkitMask=m;i.style.mask=m}
  nxPaint(c);
  if(bump){cell.classList.remove('pop');void cell.offsetWidth;cell.classList.add('pop')}
}
const nxHue=h=>hsl(((h%360)+360)%360,.82,.6);
const nxGrad='conic-gradient('+Array.from({length:25},(_,i)=>nxHue(i*15)+' '+(i*15)+'deg').join(',')+')';
let nxMode=(()=>{try{return localStorage.getItem('dl_cpick')==='preset'?'preset':'grad'}catch(e){return 'grad'}})();
let nxCols=[];
function nxNear(c){const h=hueOf(c);for(let o=0;o<180;o+=3)for(const s of [1,-1]){const x=nxHue(h+s*o);if(!clash(x))return x}return c}
function nxPreset(c){if(!nxCols.length)return c;const h=hueOf(c);return nxCols.slice().sort((a,b)=>{const f=x=>{const d=Math.abs(hueOf(x)-h);return Math.min(d,360-d)};return f(a)-f(b)})[0]}
function nxRingHtml(){
  if(nxMode==='grad')return '<div class="nxring nxg" role="slider" tabindex="0" aria-label="Colour" aria-valuemin="0" aria-valuemax="359"><div class="nxband" style="background:'+nxGrad+'"></div><div class="nxknob"></div></div>';
  const N=nxCols.length,R=104,C=2*Math.PI*R,seg=C/N;
  return '<svg viewBox="0 0 260 260" class="nxring">'+nxCols.map((x,k)=>'<circle class="nxarc" data-ncc="'+x+'" cx="130" cy="130" r="'+R+'" stroke="'+x+'" stroke-dasharray="'+(seg-7)+' '+(C-seg+7)+'" stroke-dashoffset="'+(-k*seg)+'" transform="rotate(-90 130 130)"/>').join('')+'</svg>';
}
function newCatView(keep,sw){
  nxCols=freeColors(12).map(x=>x.toLowerCase()).sort((a,b)=>hueOf(a)-hueOf(b));if(!nxCols.length)nxCols=[newColor.toLowerCase()];
  let c=newColor.toLowerCase();
  if(nxMode==='grad'){if(c!==nxHue(hueOf(c)))c=nxNear(c)}else if(!nxCols.includes(c))c=nxPreset(c);
  newColor=c;
  const tb=(m,l,ic)=>'<button type="button" role="radio" data-nxm="'+m+'" aria-checked="'+(nxMode===m)+'" class="'+(nxMode===m?'on':'')+'">'+ic+l+'</button>';
  return '<div class="nx nxb" style="--cc:'+c+';--onc:'+onColor(c)+'"><div class="nxmode" role="radiogroup" aria-label="Colour picker">'
   +tb('grad','Gradient','<i class="nxig" style="background:'+nxGrad+'"></i>')+tb('preset','Presets','<i class="nxip"></i>')+'</div>'
   +'<div class="nxdial">'+nxRingHtml()+'<div id="nccell" class="nxbt"><i></i><span>Name</span></div></div>'
   +'<div class="nxbrow"><button type="button" class="nxx" data-madd="0" aria-label="Cancel">×</button><input id="cn" maxlength="24" enterkeyhint="done" autocomplete="off" placeholder="Name your category" aria-label="Category name" value="'+esc(keep)+'"><button type="button" class="nxgo" data-cx="add" aria-label="Add category">'+CHECK+'</button></div>'+hid(c)+'</div>';
}
function nxPaint(c){
  const g=document.querySelector('#csb .nxg');
  if(g){const h=hueOf(c),a=h*Math.PI/180,k=g.querySelector('.nxknob');k.style.translate=(104*Math.sin(a)).toFixed(1)+'px '+(104*-Math.cos(a)).toFixed(1)+'px';g.setAttribute('aria-valuenow',h);return}
  document.querySelectorAll('#csb .nxarc').forEach(a=>a.classList.toggle('on',a.dataset.ncc===c))}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-nxm]');if(!t||t.dataset.nxm===nxMode)return;
  nxMode=t.dataset.nxm;try{localStorage.setItem('dl_cpick',nxMode)}catch(_){}
  document.querySelectorAll('#csb [data-nxm]').forEach(b=>{const on=b.dataset.nxm===nxMode;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
  document.querySelector('#csb .nxring').outerHTML=nxRingHtml();
  ncSet(nxMode==='grad'?nxNear(newColor):nxPreset(newColor),true)});
document.addEventListener('keydown',e=>{if(!e.target.classList||!e.target.classList.contains('nxg'))return;const s={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key];if(s){e.preventDefault();ncSet(nxHue(hueOf(newColor)+s))}});
let nxDrag=false;
let nxR=null;
function nxPick(e){const s=document.querySelector('#csb .nxring');if(!s)return;const r=nxR||s.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const a=(Math.atan2(x,-y)*180/Math.PI+360)%360;
  if(nxMode==='grad'){const col=nxHue(Math.round(a));if(col!==newColor.toLowerCase())ncSet(col);return}
  const arcs=s.children;if(!arcs.length)return;const k=Math.floor(a/360*arcs.length)%arcs.length,col=arcs[k].dataset.ncc;if(col!==newColor.toLowerCase())ncSet(col)}
let nxId=0;
document.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button>0)return;const s=e.target.closest&&e.target.closest('#csb .nxring');if(!s)return;const r=s.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)/r.width*260;if(d<78)return;nxDrag=true;nxId=e.pointerId;nxR=r;try{s.setPointerCapture(e.pointerId)}catch(_){}s.classList.add('drag');if(typeof pull!=='undefined')pull=null;nxPick(e)},true);
document.addEventListener('pointermove',e=>{if(nxDrag&&e.pointerId===nxId)nxPick(e)},true);
const nxEnd=e=>{if(!nxDrag||e.pointerId!==nxId)return;nxDrag=false;const s=document.querySelector('#csb .nxring.drag');if(s)s.classList.remove('drag')};
document.addEventListener('pointerup',nxEnd,true);document.addEventListener('pointercancel',nxEnd,true);
window.addEventListener('touchstart',e=>{if(nxDrag&&typeof pull!=='undefined')pull=null},{passive:true});


