const PAL={
beta:{Work:'#0A84FF',Classes:'#FFD60A',Study:'#BF5AF2',Exercise:'#30D158',Meals:'#FF9F0A',Sleep:'#5E5CE6',Commute:'#66D4CF',Leisure:'#F472B6',Social:'#C79A6B',"Social Media":'#FF453A',Chores:'#A3E635',Other:'#8E8E93'},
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
}
const SHOWN={};let editCat=null;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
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
function pinSection(){
  const grp=w=>{const p=getPins(w),names=CN.filter(n=>!(w==='dial'&&n==='Other'));
    return '<div class="pingrp"><div class="pinhd"><b>'+PINTXT[w]+'</b><span>'+(p.length?p.length+' of '+PINMAX[w]+' pinned':'Automatic')+'</span>'+(p.length?'<button type="button" class="link" data-pinreset="'+w+'">Reset</button>':'')+'</div><div class="pinchips">'+names.map(n=>{const i=p.indexOf(n);return '<button type="button" class="pinchip'+(i<0?'':' on')+'" data-pin="'+w+'" data-n="'+esc(n)+'" style="--cc:'+SHOWN[n]+'" aria-pressed="'+(i>=0)+'" aria-label="'+(i<0?'Pin':'Unpin')+' '+esc(n)+' '+(w==='dial'?'around the day chart':'in the + sheet')+'">'+(i<0?'':'<em>'+(i+1)+'</em>')+esc(n)+'</button>'}).join('')+'</div></div>'};
  return '<div class="pinsets"><div class="pintitle">'+PIN+'<b>Shortcuts</b></div><div class="msg">Tap categories to choose what shows around the day chart and in the + sheet. With none pinned, the most used ones show.</div>'+grp('dial')+grp('add')+'<div class="msg" id="cpmsg" role="status"></div></div>';
}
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
function rerenderCats(msg){const y=$('csb').scrollTop;renderSheet();$('csb').scrollTop=y;if(msg)$('cpmsg').textContent=msg;refreshPinViews()}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-pin],[data-pinreset]');if(!t||!$('csb'))return;
  if(t.dataset.pinreset){savePins(t.dataset.pinreset,[]);return rerenderCats('Back to automatic.')}
  const w=t.dataset.pin,n=t.dataset.n;let p=getPins(w),m='';
  if(p.includes(n))p=p.filter(x=>x!==n);else if(p.length<PINMAX[w])p.push(n);else m=PINMAX[w]+' are pinned already for "'+PINTXT[w]+'". Unpin one first.';
  if(!m)savePins(w,p);
  rerenderCats(m);
});
const TRASH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
const onColor=h=>{const[r,g,b]=rgb(h);return(r*299+g*587+b*114)/1000>125?'#10130c':'#fff'};
function openCats(){closeCats();editCat=null;pendDel=null;newColor=freeColors(1)[0]||SW[0];const d=document.createElement('div');d.id='cs';d.innerHTML='<div class="scrim" data-cx="close"></div><div class="sheet" id="csb"></div>';document.body.appendChild(d);renderSheet()}
function closeCats(){const d=$('cs');if(d)d.remove();pendDel=null;editCat=null}
function renderSheet(){
  const keep=$('cn')?$('cn').value:'',top=$('csb').scrollTop;
  if(editCat&&!CN.includes(editCat))editCat=null;
  const rows=cats.map((x,i)=>{const k=entries.filter(e=>e.c===x.n).length,pend=pendDel===x.n;
    return`<div class="crow${editCat===x.n?' sel':''}" style="--cc:${SHOWN[x.n]};background:${SHOWN[x.n]};color:${onColor(SHOWN[x.n])}"><button type="button" class="cname" data-cpick="${i}" aria-label="Change colour of ${x.n}">${pend?'Move '+k+' to Other?':x.n}</button>${x.n==='Other'?'':`<button type="button" class="cdel" data-cdel="${i}" aria-label="${pend?'Confirm delete':'Delete'} ${x.n}">${TRASH}</button>`}</div>`}).join('');
  const sw=freeColors(10,editCat).map(c=>c.toLowerCase());
  $('csb').innerHTML=`<div class="grab"></div><div class="shd"><b>Categories</b><button type="button" class="link sx" data-cx="close" aria-label="Close">×</button></div><div class="cgrid">${rows}</div><div class="msg">Tap a name to change its colour.</div>${pinSection()}<div class="cnew"><span class="lb">${editCat?'Colour for '+editCat:'New category'}</span>${editCat?'':`<input id="cn" maxlength="24" placeholder="e.g. Gym, Reading, Project" value="${esc(keep)}">`}<div class="sw">${sw.map(c=>`<button type="button" class="swb${c===newColor.toLowerCase()?' on':''}" data-cc="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div><div class="cpick"><input type="color" id="cpk" value="${newColor.toLowerCase()}" aria-label="Colour picker"><input id="chx" maxlength="7" value="${newColor.toUpperCase()}" aria-label="Hex code" autocomplete="off" spellcheck="false"></div><button class="btn pri" data-cx="add">${editCat?'Save colour':'Add category'}</button>${editCat?'<button type="button" class="btn" data-cback>Cancel</button>':''}<div class="msg" id="cmsg"></div></div>`;
  $('csb').scrollTop=top;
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
    cats.splice(cats.findIndex(x=>x.n==='Other'),0,{n,c:typed.toLowerCase()});selNew=n;$('cn').value='';
  }
  saveCats();rebuildCats();newColor=freeColors(1)[0]||SW[0];renderSheet();
}
document.addEventListener('click',e=>{
  const p=e.target.closest&&e.target.closest('[data-cpick]');
  if(p){editCat=cats[+p.dataset.cpick].n;pendDel=null;newColor=SHOWN[editCat];renderSheet();return $('chx').scrollIntoView({block:'center'})}
  if(e.target.closest&&e.target.closest('[data-cback]')){editCat=null;newColor=freeColors(1)[0]||SW[0];renderSheet()}
});
document.addEventListener('input',e=>{
  const t=e.target;if(t.id!=='cpk'&&t.id!=='chx')return;
  const v=t.value.trim().replace(/^#?/,'#').toLowerCase();if(!hexOk(v))return;
  newColor=v;$(t.id==='cpk'?'chx':'cpk').value=t.id==='cpk'?v.toUpperCase():v;
  document.querySelectorAll('#csb .swb').forEach(b=>b.classList.toggle('on',b.dataset.cc===v));
  const u=clash(v,editCat);$('cmsg').textContent=u?'Too close to '+u+'. Pick another colour.':'';
});
function delCat(i){
  const x=cats[i];if(!x||x.n==='Other')return;const k=entries.filter(e=>e.c===x.n).length;
  if(k&&pendDel!==x.n){pendDel=x.n;return renderSheet()}
  entries.forEach(e=>{if(e.c===x.n)e.c='Other'});cats.splice(i,1);if(selNew===x.n)selNew=null;pendDel=null;saveCats();persist();rebuildCats();renderSheet();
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
const fmt=(d,o)=>d.toLocaleDateString(undefined,o);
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
function totals(ks){const t={};CN.forEach(c=>t[c]=0);ks.forEach(k=>{let end=0;forDay(k).forEach(e=>{t[CN.includes(e.c)?e.c:'Other']+=Math.max(0,e.e-Math.max(e.s,end));end=Math.max(end,e.e)})});   /* overlapping time counts once */return t}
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
    t=isNaN(d)?'Last backup: '+b:'Last backup: '+d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})+(full?', '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'');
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
    entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c,n:String(e.n==null?'':e.n).slice(0,120),u:Number.isFinite(e.u)?e.u:0});
  });
  if(rejected.length){stash('daytracker_rejected_'+Date.now(),JSON.stringify(rejected));changed=true;loadWarn=rejected.length+(rejected.length>1?' saved entries were':' saved entry was')+' invalid and kept aside, not shown.'}
  if(catsChanged)saveCats();
  if(changed||catsChanged)persist();
}
function init(){
  loadSyncState();loadStored();
  if(entries.some(e=>!e.u)){entries.forEach(e=>{if(!e.u)e.u=Date.now()});persist()}   /* this device's copy wins the first merge */
  snapSync();setSync();render();syncStart();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
}

