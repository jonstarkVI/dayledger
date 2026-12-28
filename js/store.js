const PAL={
beta:{Work:'#0A84FF',Classes:'#FFD60A',Study:'#BF5AF2',Exercise:'#30D158',Meals:'#FF9F0A',Sleep:'#5E5CE6',Commute:'#66D4CF',Leisure:'#F472B6',Social:'#C79A6B',"Social Media":'#FF453A',Chores:'#A3E635',Other:'#8E8E93'},
aurora:{Work:'#5AA9FF',Classes:'#4FF0B4',Study:'#A78BFA',Exercise:'#7CFF6B',Meals:'#FFC15A',Sleep:'#6B7AA8',Commute:'#3CC7E8',Leisure:'#FF7ED1',Social:'#FF9A5C',"Social Media":'#FF4D6D',Chores:'#2DD4BF',Other:'#9AA7C0'},
gamma:{Work:'#6EA8FF',Classes:'#F2CF66',Study:'#B794F6',Exercise:'#6FD59A',Meals:'#FFA266',Sleep:'#8C8FF0',Commute:'#6AD3D8',Leisure:'#F58FC2',Social:'#D3AC85',"Social Media":'#FF7D7D',Chores:'#B5D56A',Other:'#A6A9C4'}};
const CATS={};
let CN=[];
let cats=[],pendDel=null,selNew=null,curPal='gamma',newColor='#0A84FF';
const SW=['#FF453A','#FF9F0A','#FFD60A','#30D158','#66D4CF','#0A84FF','#5E5CE6','#BF5AF2','#F472B6','#A3E635','#C79A6B','#8E8E93'];
const cleanName=v=>String(v).replace(/[<>&"'`]/g,'').trim().slice(0,24);
function loadCats(){
  try{const l=JSON.parse(localStorage.getItem('dl_cats'));if(Array.isArray(l)){const seen=new Set();
    cats=l.filter(x=>x&&typeof x.n==='string').map(x=>({n:cleanName(x.n),c:x.c})).filter(x=>x.n&&!seen.has(x.n.toLowerCase())&&seen.add(x.n.toLowerCase()));
    cats.forEach(x=>{if(!hexOk(x.c))delete x.c})}}catch(e){}
  if(!cats.length)cats=Object.keys(PAL.beta).map(n=>({n}));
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
function paintCats(){
  const r=document.documentElement.style,pal=PAL[curPal]||PAL.gamma;
  cats.forEach(x=>r.setProperty('--'+KID[x.n],hexOk(x.c)?x.c:(pal[x.n]||'#8E8E93')));
}
const defCat=()=>selNew&&CN.includes(selNew)?selNew:(CN.includes('Work')?'Work':CN[0]);
function openCats(){closeCats();newColor=SW[5];pendDel=null;const d=document.createElement('div');d.id='cs';d.innerHTML='<div class="scrim" data-cx="close"></div><div class="sheet" id="csb"></div>';document.body.appendChild(d);renderSheet()}
function closeCats(){const d=$('cs');if(d)d.remove();pendDel=null}
function renderSheet(){
  const keep=$('cn')?$('cn').value:'';
  const rows=cats.map((x,i)=>{const k=entries.filter(e=>e.c===x.n).length,pend=pendDel===x.n;
    return`<div class="crow" style="--cc:${CATS[x.n]}"><i style="background:${CATS[x.n]}"></i><span class="cname">${x.n}<small>${k?k+(k>1?' entries':' entry'):'No entries'}</small></span>${x.n==='Other'?'<small class="mutl">Default</small>':`<button class="cdel" data-cdel="${i}">${pend?'Tap again: move '+k+' to Other':'Delete'}</button>`}</div>`}).join('');
  $('csb').innerHTML=`<div class="grab"></div><div class="shd"><b>Categories</b><button class="btn pri" data-cx="close">Done</button></div><div class="cgrid">${rows}</div><div class="cnew"><span class="lb">New category</span><input id="cn" maxlength="24" placeholder="e.g. Gym, Reading, Project" value="${esc(keep)}"><div class="sw">${SW.map(c=>`<button type="button" class="swb${c===newColor?' on':''}" data-cc="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div><button class="btn pri" data-cx="add">Add category</button><div class="msg" id="cmsg"></div></div>`;
}
function addCat(){
  const n=cleanName($('cn').value);if(!n){$('cmsg').textContent='Type a name first.';return}
  if(cats.some(x=>x.n.toLowerCase()===n.toLowerCase())){$('cmsg').textContent='That category already exists.';return}
  cats.splice(cats.findIndex(x=>x.n==='Other'),0,{n,c:newColor});selNew=n;saveCats();rebuildCats();$('cn').value='';renderSheet();
}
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
const forDay=k=>entries.filter(e=>e.d===k).sort((a,b)=>a.s-b.s);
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
  el.textContent=t;el.className='sync'+(cls?' '+cls:'');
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
  try{const lp=localStorage.getItem('daytracker_phone');if(lp){const p=JSON.parse(lp);phone=cleanPhone(p);if(JSON.stringify(phone)!==JSON.stringify(p))stash('daytracker_phone_rejected_'+Date.now(),lp)}}catch(e){}
}
function init(){
  loadSyncState();loadStored();
  if(entries.some(e=>!e.u)){entries.forEach(e=>{if(!e.u)e.u=Date.now()});persist()}   /* this device's copy wins the first merge */
  snapSync();setSync();render();syncStart();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
}