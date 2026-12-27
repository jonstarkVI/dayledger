const PAL={
dark:{Work:'#0A84FF',Classes:'#FFD60A',Study:'#BF5AF2',Exercise:'#30D158',Meals:'#FF9F0A',Sleep:'#5E5CE6',Commute:'#66D4CF',Leisure:'#F472B6',Social:'#C79A6B',"Social Media":'#FF453A',Chores:'#A3E635',Other:'#8E8E93'},
aurora:{Work:'#5AA9FF',Classes:'#4FF0B4',Study:'#A78BFA',Exercise:'#7CFF6B',Meals:'#FFC15A',Sleep:'#6B7AA8',Commute:'#3CC7E8',Leisure:'#FF7ED1',Social:'#FF9A5C',"Social Media":'#FF4D6D',Chores:'#2DD4BF',Other:'#9AA7C0'},
desert:{Work:'#4F6D7A',Classes:'#7A8F4E',Study:'#D49A4A',Exercise:'#5E8C61',Meals:'#E8B86D',Sleep:'#6E5A4E',Commute:'#A88B6B',Leisure:'#C06C84',Social:'#D9822B',"Social Media":'#B3261E',Chores:'#8C7A3F',Other:'#A8957F'}};
PAL.beta=PAL.dark;
const CATS={};
let CN=[];
let cats=[],pendDel=null,selNew=null,curPal='dark',newColor='#0A84FF';
const SW=['#FF453A','#FF9F0A','#FFD60A','#30D158','#66D4CF','#0A84FF','#5E5CE6','#BF5AF2','#F472B6','#A3E635','#C79A6B','#8E8E93'];
const cleanName=v=>String(v).replace(/[<>&"'`]/g,'').trim().slice(0,24);
function loadCats(){
  try{const l=JSON.parse(localStorage.getItem('dl_cats'));if(Array.isArray(l)){const seen=new Set();
    cats=l.filter(x=>x&&typeof x.n==='string').map(x=>({n:cleanName(x.n),c:x.c})).filter(x=>x.n&&!seen.has(x.n.toLowerCase())&&seen.add(x.n.toLowerCase()));
    cats.forEach(x=>{if(!hexOk(x.c))delete x.c})}}catch(e){}
  if(!cats.length)cats=Object.keys(PAL.dark).map(n=>({n}));
  if(!cats.some(x=>x.n==='Other'))cats.push({n:'Other'});
}
function saveCats(){let ok=true;try{localStorage.setItem('dl_cats',JSON.stringify(cats))}catch(e){ok=false}flagStorage(ok);return ok}
const KID={};let kn=0;
const hexOk=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
function rebuildCats(){
  CN=cats.map(x=>x.n);Object.keys(CATS).forEach(k=>delete CATS[k]);
  cats.forEach(x=>{if(!(x.n in KID))KID[x.n]='k'+(kn++);CATS[x.n]='var(--'+KID[x.n]+')'});
  paintCats();
}
function paintCats(){
  const r=document.documentElement.style,pal=PAL[curPal]||PAL.dark;
  cats.forEach(x=>r.setProperty('--'+KID[x.n],hexOk(x.c)?x.c:(pal[x.n]||'#8E8E93')));
}
const defCat=()=>selNew&&CN.includes(selNew)?selNew:(CN.includes('Work')?'Work':CN[0]);
function openCats(){closeCats();newColor=SW[5];pendDel=null;const d=document.createElement('div');d.id='cs';d.innerHTML='<div class="scrim" data-cx="close"></div><div class="sheet" id="csb"></div>';document.body.appendChild(d);renderSheet()}
function closeCats(){const d=$('cs');if(d)d.remove();pendDel=null}
function renderSheet(){
  const keep=$('cn')?$('cn').value:'';
  const rows=cats.map((x,i)=>{const k=entries.filter(e=>e.c===x.n).length,pend=pendDel===x.n;
    return`<div class="crow"><i style="background:${CATS[x.n]}"></i><span class="cn">${x.n}<small>${k?k+(k>1?' entries':' entry'):'No entries'}</small></span>${x.n==='Other'?'<small class="mutl">Default</small>':`<button class="cdel" data-cdel="${i}">${pend?'Tap again: move '+k+' to Other':'Delete'}</button>`}</div>`}).join('');
  $('csb').innerHTML=`<div class="grab"></div><div class="shd"><b>Categories</b><button class="btn pri" data-cx="close">Done</button></div>${rows}<div class="cnew"><span class="lb">New category</span><input id="cn" maxlength="24" placeholder="e.g. Gym, Reading, Project" value="${esc(keep)}"><div class="sw">${SW.map(c=>`<button type="button" class="swb${c===newColor?' on':''}" data-cc="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div><button class="btn pri" data-cx="add">Add category</button><div class="msg" id="cmsg"></div></div>`;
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
function totals(ks){const t={};CN.forEach(c=>t[c]=0);entries.filter(e=>ks.includes(e.d)).forEach(e=>{t[CN.includes(e.c)?e.c:'Other']+=e.e-e.s});return t}
const sum=t=>Object.values(t).reduce((a,b)=>a+b,0);

let storageFail=false,loadWarn='';
function flagStorage(ok){if(storageFail===ok){storageFail=!ok;if(typeof setSync==='function'&&$('sync'))setSync()}}
function persist(){
  let ok=true;
  try{localStorage.setItem('daytracker',JSON.stringify(entries));localStorage.setItem('daytracker_phone',JSON.stringify(phone))}catch(e){ok=false}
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
  el.textContent=t;el.className='sync'+(cls?' '+cls:'');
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
    entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c,n:String(e.n==null?'':e.n).slice(0,120)});
  });
  if(rejected.length){stash('daytracker_rejected_'+Date.now(),JSON.stringify(rejected));changed=true;loadWarn=rejected.length+(rejected.length>1?' saved entries were':' saved entry was')+' invalid and kept aside, not shown.'}
  if(catsChanged)saveCats();
  if(changed||catsChanged)persist();
  try{const lp=localStorage.getItem('daytracker_phone');if(lp){const p=JSON.parse(lp);if(p&&typeof p==='object'&&!Array.isArray(p))phone=p}}catch(e){}
}
function init(){
  loadStored();
  setSync();render();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
}

function donut(t,cap){
  const tot=sum(t),R=48,C=2*Math.PI*R,cs=CN.filter(c=>t[c]);
  let off=0,segs='';
  cs.forEach((c,i)=>{const l=t[c]/tot*C,d=Math.max(.6,l-(cs.length>1?1.8:0));
    segs+=`<circle class="seg" r="${R}" cx="60" cy="60" transform="rotate(-90 60 60)" style="--i:${i};--C:${C.toFixed(2)};stroke:${CATS[c]};stroke-dasharray:${d.toFixed(2)} ${(C-d).toFixed(2)};stroke-dashoffset:${(-off).toFixed(2)}"/>`;off+=l});
  const mid=tot?`<b>${dur(tot).trim()}</b><span>${cap?Math.round(tot/14.4)+'% '+cap:'logged'}</span>`:'<b>0m</b><span>Nothing logged yet</span>';
  const leg=cs.slice().sort((a,b)=>t[b]-t[a]).map(c=>`<div class="lg" data-cat="${c}" role="button" tabindex="0" aria-label="${c}, ${dur(t[c]).trim()}. Show sessions"><i style="background:${CATS[c]}"></i><span class="ln">${c}</span><span class="lt">${dur(t[c]).trim()}</span><span class="lp">${Math.round(t[c]/tot*100)}%</span></div>`).join('');
  return`<div class="donut"><div class="ringw"><svg viewBox="0 0 120 120" role="img" aria-label="Category split"><circle class="trk" r="${R}" cx="60" cy="60"/>${segs}</svg><div class="ringc">${mid}</div></div>${tot?`<div class="leg">${leg}</div><p class="lghint">Tap a category to see its sessions</p>`:''}</div>`;
}
/* ---------- category detail sheet: tap a row under the donut ---------- */
function closeCat(){const d=$('cds');if(d)d.remove()}
function openCat(c){
  closeCat();
  const ks=days(),sc=view,tk=key(new Date());
  const list=entries.filter(e=>e.c===c&&ks.includes(e.d)).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.s-b.s);
  if(!list.length)return;
  const all=sum(totals(ks)),tot=list.reduce((a,e)=>a+e.e-e.s,0),pct=all?Math.round(tot/all*100):0;
  const longest=Math.max(...list.map(e=>e.e-e.s)),avg=Math.round(tot/list.length),Cr=2*Math.PI*22;
  const ring=`<svg viewBox="0 0 56 56" aria-hidden="true"><circle class="cd-track" r="22" cx="28" cy="28"/><circle class="cd-prog" r="22" cx="28" cy="28" transform="rotate(-90 28 28)" style="--C:${Cr.toFixed(2)};stroke-dasharray:${(Cr*pct/100).toFixed(2)} ${Cr.toFixed(2)}"/></svg><b>${pct}%</b>`;
  let vis;
  if(ks.length===1){   /* a 24-hour strip: this category lit up, everything else faint */
    const seg=(e,k)=>`<i class="${k}" style="left:${(e.s/14.4).toFixed(2)}%;width:${Math.max(.8,(e.e-e.s)/14.4).toFixed(2)}%"></i>`;
    const others=entries.filter(e=>e.d===ks[0]&&e.c!==c);
    vis=`<div class="cd-sec">Where it fell in the day</div><div class="cd-tk">${others.map(e=>seg(e,'o')).join('')}${list.map(e=>seg(e,'m')).join('')}</div><div class="cd-ax"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>12a</span></div>`;
  }else{               /* one bar per day; tap a bar to jump to that day */
    const per=ks.map(k=>list.filter(e=>e.d===k).reduce((a,e)=>a+e.e-e.s,0)),mx=Math.max(...per);
    vis=`<div class="cd-sec">${sc==='week'?'Day by day':'Through the month'}</div><div class="cd-bars${ks.length>8?' tight':''}">${ks.map((k,i)=>{
      const d=pk(k),lab=sc==='week'?fmt(d,{weekday:'narrow'}):(i===0||(i+1)%5===0?d.getDate():'');
      return`<div class="cd-b${per[i]?'':' z'}${k===tk?' t':''}"${per[i]?` data-go="${k}" title="${esc(fmt(d,{weekday:'short',day:'numeric',month:'short'}))}: ${dur(per[i]).trim()}"`:''}><div class="cd-bw"><i style="height:${per[i]?Math.max(10,per[i]/mx*100).toFixed(1):0}%"></i></div><small>${lab}</small></div>`}).join('')}</div>`;
  }
  let rows='',last='';
  list.forEach((e,i)=>{
    if(ks.length>1&&e.d!==last){last=e.d;const dt=pk(e.d),ds=list.filter(x=>x.d===e.d).reduce((a,x)=>a+x.e-x.s,0);
      rows+=`<div class="cd-day"><b>${fmt(dt,{weekday:'long'})}</b><span>${fmt(dt,{day:'numeric',month:'short'})}</span><em>${dur(ds).trim()}</em></div>`}
    rows+=`<button type="button" class="cd-c" data-cedit="${e.id}" style="--i:${Math.min(i,10)}"><div class="cd-tm"><div><small>From</small><b>${fmtT(e.s)}</b></div><span class="cd-ln"></span><div><small>To</small><b>${fmtT(e.e)}</b></div><span class="cd-d">${dur(e.e-e.s).trim()}</span></div>${e.n?`<p class="cd-n">${esc(e.n)}</p>`:''}</button>`;
  });
  const d=document.createElement('div');d.id='cds';
  d.innerHTML=`<div class="scrim" data-cdx="close"></div><div class="sheet cd-sheet" style="--cc:${CATS[c]}" role="dialog" aria-modal="true" aria-label="${c} sessions"><div class="grab"></div>
    <div class="cd-hero"><div class="cd-badge">${ring}</div><div class="cd-txt"><span class="cd-k">${esc($('label').textContent)}</span><h3>${c}</h3><p>${dur(tot).trim()} · ${list.length} ${list.length===1?'session':'sessions'}</p></div><button type="button" class="link" data-cdx="close">Done</button></div>
    <div class="cd-st"><div><b>${list.length}</b><span>${list.length===1?'Session':'Sessions'}</span></div><div><b>${dur(longest).trim()}</b><span>Longest</span></div><div><b>${dur(avg).trim()}</b><span>Average</span></div></div>
    ${vis}<div class="cd-sec">Sessions</div><div class="cd-list">${rows}</div><p class="cd-hint">Tap a session to edit it</p></div>`;
  document.body.appendChild(d);
}
function stats(ks,t){
  const ph=ks.reduce((a,k)=>a+pTot(k),0),tot=sum(t),act=ks.filter(k=>forDay(k).length).length;
  const top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  return`<div class="stats"><div><b>${dur(tot)||'0m'}</b><span>logged</span></div><div><b>${act}/${ks.length}</b><span>days with entries</span></div>${act?`<div><b>${dur(Math.round(tot/act))}</b><span>avg per active day</span></div>`:''}${tot?`<div><b>${top}</b><span>top category</span></div>`:''}${t['Social Media']?`<div><b>${dur(t['Social Media'])}</b><span>social media</span></div>`:''}</div>`;
}
/* ---------- time entry: wheel / clock ---------- */
const WHEEL_GAIN={h:1.7,m:2.4,p:1};   /* finger distance multiplier: bigger = faster */
const FLING_TAU=300;                  /* momentum: bigger = keeps spinning longer */
const modn=(a,n)=>((a%n)+n)%n;
const wcol=(w,c)=>document.querySelector('.wheel[data-w="'+w+'"] .wcol[data-col="'+c+'"]');
const colLoop=c=>c.dataset.loop==='1';
const colN=c=>+c.dataset.n;
const colVal=c=>colLoop(c)?modn(Math.round(c._p),colN(c)):Math.max(0,Math.min(colN(c)-1,Math.round(c._p)));
const colLabel=(c,i)=>c.dataset.col==='h'?String(i+1):c.dataset.col==='m'?pad(i):(i?'PM':'AM');
function colDraw(c){
  const n=colN(c),loop=colLoop(c),base=Math.round(c._p),els=c.children;
  for(let k=-3;k<=3;k++){
    const el=els[k+3],i=base+k,dist=i-c._p,a=Math.abs(dist);
    if(!loop&&(i<0||i>=n)){el.style.opacity=0;continue}
    const t=colLabel(c,modn(i,n));if(el._t!==t){el.textContent=t;el._t=t}
    el.style.transform='translateY('+(dist*WH)+'px) scale('+(1-Math.min(a,3)*.06)+')';
    el.style.opacity=Math.max(.08,1-a*.4);
  }
}
function colStop(c){if(c._a){cancelAnimationFrame(c._a);c._a=0}}
function colMove(c,p,silent){
  if(!colLoop(c))p=Math.max(0,Math.min(colN(c)-1,p));
  c._p=p;colDraw(c);
  const v=colVal(c);
  if(v!==c._v){c._v=v;if(!silent)c.dispatchEvent(new CustomEvent('wchange',{bubbles:true}))}
}
function colAnim(c,target,ms,silent){
  colStop(c);const p0=c._p,t0=performance.now();
  const step=now=>{const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);colMove(c,p0+(target-p0)*e,silent);if(k<1&&c.isConnected)c._a=requestAnimationFrame(step);else c._a=0};
  c._a=requestAnimationFrame(step);
}
function colGoto(c,idx,smooth,silent){
  const n=colN(c);let target=idx;
  if(colLoop(c)){const d=modn(idx-Math.round(c._p),n);target=Math.round(c._p)+(d>n/2?d-n:d)}
  if(smooth)colAnim(c,target,260,silent);else{colStop(c);colMove(c,target,true)}
}
function colFling(c,v){
  colStop(c);let last=performance.now();const n=colN(c),loop=colLoop(c);
  const step=now=>{
    const dt=Math.min(40,now-last);last=now;
    let p=c._p+v*dt;v*=Math.exp(-dt/FLING_TAU);
    if(!loop&&(p<0||p>n-1)){p=Math.max(0,Math.min(n-1,p));colMove(c,p);return colAnim(c,Math.round(p),120)}
    colMove(c,p);
    if(Math.abs(v)>.006&&c.isConnected)c._a=requestAnimationFrame(step);
    else{c._a=0;colAnim(c,Math.round(c._p),180)}
  };
  c._a=requestAnimationFrame(step);
}
/* ---------- clock dial (lives inside the time pop-up) ---------- */
const CK_R=84;
const tick=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const SUN='<svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9"/></svg>';
const MOON='<svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const clockHTML=w=>{
  const face=(cls,labels)=>`<div class="face ${cls}">${labels.map((l,i)=>{const a=i*Math.PI/6;return`<span class="cn" style="--x:${(Math.sin(a)*CK_R).toFixed(1)}px;--y:${(-Math.cos(a)*CK_R).toFixed(1)}px">${l}</span>`}).join('')}</div>`;
  const hrs=[12,1,2,3,4,5,6,7,8,9,10,11],mins=Array.from({length:12},(_,i)=>pad(i*5));
  const ticks=Array.from({length:60},(_,i)=>`<i class="tk${i%5?'':' mj'}" style="--r:${i*6}deg"></i>`).join('');
  return`<div class="clk" data-w="${w}" data-mode="h" data-sky="day" style="--ang:0deg;--wang:0deg">
    <div class="ckhead"><button type="button" class="ckh" data-ckm="h"></button><b>:</b><button type="button" class="ckm" data-ckm="m"></button><span class="ap" data-ap="${w}"><button type="button" data-apw="${w}" data-apv="0">AM</button><button type="button" data-apw="${w}" data-apv="1">PM</button></span></div>
    <div class="clk-dial"><i class="sky dawn"></i><i class="sky day"></i><i class="sky dusk"></i><i class="sky night"></i><div class="arc"></div>${ticks}${face('fh',hrs)}${face('fm',mins)}<div class="skyc">${SUN}${MOON}<span class="skyl"></span></div><div class="clk-hand"><i class="knob"><span></span></i></div><b class="clk-dot"></b></div></div>`;
};
const clkEl=w=>document.querySelector('.clk[data-w="'+w+'"]');
function clockApply(el){
  el.style.setProperty('--ang',el._cur.toFixed(2)+'deg');
  el.style.setProperty('--wang',(((el._cur%360)+360)%360).toFixed(2)+'deg');
}
function clockRun(el){
  if(el._run)return;el._run=true;let last=performance.now();
  const step=now=>{
    const dt=Math.min(50,now-last);last=now;
    el._cur+=(el._tgt-el._cur)*(1-Math.exp(-dt/(el.classList.contains('drag')?34:80)));
    if(Math.abs(el._tgt-el._cur)<.04||!el.isConnected){el._cur=el._tgt;clockApply(el);el._run=false;return}
    clockApply(el);requestAnimationFrame(step);
  };
  clockApply(el);requestAnimationFrame(step);
}
function clockPaint(w,instant){
  const el=clkEl(w);if(!el)return;
  const m=tm($(w==='s'?'fs':'fe').value),t=t12(m),mode=el.dataset.mode,hr=Math.floor(m/60);
  const target=mode==='h'?(t.h%12)*30:t.m*6;
  if(el._cur==null){el._cur=el._tgt=target}else el._tgt+=(((target-el._tgt)%360)+540)%360-180;   /* short way round */
  if(instant)el._cur=el._tgt;
  el.querySelector('.knob span').textContent=mode==='h'?t.h:pad(t.m);
  el.querySelector('.ckh').textContent=t.h;el.querySelector('.ckm').textContent=pad(t.m);
  el.querySelectorAll('[data-ckm]').forEach(b=>b.classList.toggle('on',b.dataset.ckm===mode));
  const sky=hr<5||hr>=20?'night':hr<8?'dawn':hr<17?'day':'dusk';
  if(el.dataset.sky!==sky)el.dataset.sky=sky;
  el.querySelector('.skyl').textContent=hr<5||hr>=20?'Night':hr<12?'Morning':hr<17?'Afternoon':'Evening';
  const lit=mode==='h'?(t.h%12)*5:t.m;
  if(el._lit!==lit||el._litMode!==mode){
    el._lit=lit;el._litMode=mode;
    (el._tk||(el._tk=el.querySelectorAll('.tk'))).forEach((x,i)=>x.classList.toggle('lit',i<=lit&&(mode==='m'||i%5===0)));
  }
  clockRun(el);
}
function clockMode(el,m){if(!el)return;el.dataset.mode=m;clockPaint(el.dataset.w)}
function clockPick(el,e){
  const r=el.querySelector('.clk-dial').getBoundingClientRect();
  let a=Math.atan2(e.clientX-(r.left+r.width/2),-(e.clientY-(r.top+r.height/2)))*180/Math.PI;if(a<0)a+=360;
  const w=el.dataset.w,fld=$(w==='s'?'fs':'fe'),before=fld.value,cur=tm(before),t=t12(cur),h=el.dataset.mode==='h';
  setTimeVal(w,h?((Math.round(a/30)%12)+(t.p?12:0))*60+t.m:Math.floor(cur/60)*60+Math.round(a/6)%60,true);
  if(fld.value!==before&&(h||tm(fld.value)%5===0))tick(5);
}
const dialOf=e=>e.target.closest&&e.target.closest('.clk-dial');
document.addEventListener('pointerdown',e=>{
  const dl=dialOf(e);if(!dl||e.button>0)return;
  const el=dl.closest('.clk');el.classList.add('drag');dl._on=true;
  try{dl.setPointerCapture(e.pointerId)}catch(_){}
  clockPick(el,e);
});
document.addEventListener('pointermove',e=>{const dl=dialOf(e);if(dl&&dl._on)clockPick(dl.closest('.clk'),e)});
function dialEnd(e){
  const dl=dialOf(e);if(!dl||!dl._on)return;dl._on=false;
  const el=dl.closest('.clk');el.classList.remove('drag');
  if(el.dataset.mode==='h')setTimeout(()=>clockMode(el,'m'),260);   /* hour set → slide on to the minutes */
}
document.addEventListener('pointerup',dialEnd);document.addEventListener('pointercancel',dialEnd);

/* ---------- the small time box ---------- */
let tsnap=null;
function openTime(w){
  closeTime(true);
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  tsnap=[fs.value,fe.value];
  const d=document.createElement('div');d.id='tp';d.dataset.w=w;
  d.style.setProperty('--ckc',CATS[$('fc').value]||'var(--acc)');   /* the clock wears the colour of the category being logged */
  d.innerHTML=`<div class="scrim" data-tpx="cancel"></div><div class="tpbox"><div class="tptop"><b>${w==='s'?'Starts':'Ends'}</b><span id="tpd"></span></div>${tmode==='clock'?clockHTML(w):wheelHTML(w)}<div class="tpbtn"><button type="button" class="btn" data-tpx="cancel">Cancel</button><button type="button" class="btn pri" data-tpx="set">Set</button></div></div>`;
  document.body.appendChild(d);
  const box=d.querySelector('.tpbox'),pill=$(w==='s'?'ts':'te').getBoundingClientRect(),bx=box.getBoundingClientRect();
  box.style.transformOrigin=(pill.left+pill.width/2-bx.left)+'px '+(pill.top+pill.height/2-bx.top)+'px';   /* grows out of the time you tapped */
  d.querySelectorAll('.wcol').forEach(c=>{c._p=0;c._v=-1;colDraw(c)});
  wheelSet(w,tm($(w==='s'?'fs':'fe').value));
  const el=clkEl(w);if(el){el.dataset.mode='h';clockPaint(w,true)}
  paintTimes();
  requestAnimationFrame(()=>d.classList.add('in'));
}
function closeTime(now){
  const d=$('tp');if(!d)return;
  if(now){d.remove();return}
  d.id='tp-out';d.classList.remove('in');d.classList.add('out');setTimeout(()=>d.remove(),220);
}
function cancelTime(){if(tsnap){$('fs').value=tsnap[0];$('fe').value=tsnap[1];paintTimes()}tsnap=null;closeTime()}
function setTime(){if($('tp')&&$('tpd').classList.contains('bad'))return;tsnap=null;closeTime()}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if($('tp'))cancelTime();else if($('cds'))closeCat();else if($('cs')){closeCats();render()}else if($('st'))closeSettings();else if($('fso'))closeFs()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('div[data-go]')){e.preventDefault();e.target.click()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-cat]')){e.preventDefault();openCat(e.target.dataset.cat)}
});


function wheelRead(w){
  const g=k=>{const el=wcol(w,k);return el?colVal(el):0};
  return(((g('h')+1)%12)+(g('p')?12:0))*60+g('m');
}
function wheelSet(w,m,smooth){
  const t=t12(m),idx={h:t.h-1,m:t.m,p:t.p};
  ['h','m','p'].forEach(k=>{const el=wcol(w,k);if(el)colGoto(el,idx[k],smooth,true)});
}
function apPaint(w,m){
  const p=t12(m).p;
  document.querySelectorAll('[data-ap="'+w+'"] button').forEach(b=>b.classList.toggle('on',+b.dataset.apv===p));
}
function paintTimes(){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  const s=tm(fs.value),e=tm(fe.value),ok=e!==s,d=$('dur');
  if($('ts'))$('ts').textContent=fmtT(s);if($('te'))$('te').textContent=fmtT(e);
  apPaint('s',s);apPaint('e',e);clockPaint('s');clockPaint('e');
  d.textContent=ok?spanText(s,e):SAME;d.classList.toggle('bad',!ok);
  const pd=$('tpd');if(pd){pd.textContent=ok?'Duration '+spanText(s,e):SAME;pd.classList.toggle('bad',!ok);const sb=document.querySelector('[data-tpx="set"]');if(sb)sb.disabled=!ok}
}
function setTimeVal(w,m,fromControl){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  m=modn(Math.round(m),1440);
  let s=tm(fs.value),e=tm(fe.value);
  if(w==='s'){const d=modn(e-s,1440);s=m;e=modn(m+d,1440)}else e=m;   /* moving Start keeps the duration, like iOS Calendar */
  fs.value=hm(s);fe.value=hm(e);paintTimes();
  if(!fromControl)wheelSet(w,w==='s'?s:e,true);
  if(w==='s')wheelSet('e',e);
}
function bump(id){const el=$(id);if(!el)return;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
function initForm(){
  const f=$('fs'),card=f&&f.closest('.card');if(!card||card.dataset.ready)return;
  card.dataset.ready='1';paintTimes();
}
const wheelHTML=w=>{
  const c=(k,n,l)=>`<div class="wcol" data-col="${k}" data-n="${n}" data-loop="${l}">${'<div class="wi"></div>'.repeat(7)}</div>`;
  return`<div class="wheel" data-w="${w}"><div class="wsel"></div>${c('h',12,1)}${c('m',60,1)}${c('p',2,0)}</div>`;
};
const SAME='Start and end are the same';
const spanText=(s,e)=>dur(modn(e-s,1440)).trim()+(e&&e<s?' · ends next day':'');
function timeRows(s,e){
  const durRow=`<div class="trow static"><span class="tl">Duration</span><span class="tv" id="dur">${e!==s?spanText(s,e):SAME}</span></div>`;
  return`<div class="tgrp" id="tg"><button type="button" class="trow" data-tr="s"><span class="tl">Starts</span><span class="tv" id="ts">${fmtT(s)}</span></button><button type="button" class="trow" data-tr="e"><span class="tl">Ends</span><span class="tv" id="te">${fmtT(e)}</span></button>${durRow}</div>`;
}

function form(k){
  const ex=editId&&entries.find(e=>e.id===editId);
  const list=forDay(k),last=list.length?list[list.length-1].e:540;
  const s=ex?ex.s:Math.min(last,1380),e=(ex?ex.e:s+60)%1440,c=ex?ex.c:defCat();
  const fk=[k,editId||'',list.length,last,CN.join(','),defCat(),msg,tmode].join('|');
  return`<div class="card" data-fk="${esc(fk)}" data-dk="${k}|${editId||''}" data-s0="${hm(s)}" data-e0="${hm(e)}" data-c0="${esc(c)}"><h2>${ex?'Edit entry':'Add entry'}</h2>
    ${timeRows(s,e)}
    <input type="hidden" id="fs" value="${hm(s)}"><input type="hidden" id="fe" value="${hm(e)}">
    <div class="qlen"><div class="chips">${[[10,'10 min'],[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'1 hr'],[90,'1h 30m'],[120,'2 hr']].map(q=>`<button type="button" class="qchip" data-ql="${q[0]}">${q[1]}</button>`).join('')}</div></div>
    <div class="fld"><div class="lbrow"><span class="lb">Category</span><button type="button" class="link" data-cm>Manage</button></div><input type="hidden" id="fc" value="${esc(c)}"><div class="chips">${CN.map(n=>`<button type="button" class="chip${n===c?' on':''}" data-c="${n}" style="--cc:${CATS[n]}"><i></i>${n}</button>`).join('')}<button type="button" class="chip add" data-cm>+ New</button></div></div>
    <div class="fld"><span class="lb">Note</span><input id="fn" class="fin" maxlength="120" placeholder="Optional, e.g. course or lecture" value="${ex?esc(ex.n):''}"></div>
    <div class="frow"><button class="btn pri" id="save">${ex?'Save changes':'Add entry'}</button>${ex?'<button class="btn" id="cancel">Cancel</button>':''}</div><div class="msg" id="msg">${esc(msg)}</div></div>`;
}
const pTot=k=>{const p=phone[k];return p?(p.t||(p.apps||[]).reduce((a,x)=>a+x.m,0)):0};
const pSoc=k=>((phone[k]||{}).apps||[]).filter(x=>x.s).reduce((a,x)=>a+x.m,0);
function phoneCard(k){
  const p=phone[k]||{t:0,apps:[]},apps=p.apps||[],sm=totals([k])['Social Media'],ps=pSoc(k);
  const list=apps.map((a,i)=>`<div class="row" style="cursor:default"><div class="m"><b>${esc(a.n)}</b><small>${a.s?'social / procrastination':'other'}</small></div><div class="d">${dur(a.m)}</div><button class="x" data-pdel="${i}" aria-label="Remove">×</button></div>`).join('');
  return`<div class="card"><h2>Phone screen time</h2><div class="form">
   <label>Total hours<input type="number" id="ph" min="0" max="24" value="${Math.floor((p.t||0)/60)}"></label>
   <label>Total minutes<input type="number" id="pm" min="0" max="59" value="${(p.t||0)%60}"></label>
   <label class="w" style="justify-content:flex-end"><button class="btn pri" id="psave">Save total</button></label></div>
   <div class="form" style="margin-top:12px"><label class="w">App<input id="an" maxlength="40" placeholder="e.g. Instagram"></label><label>Minutes<input type="number" id="am" min="1" max="1440"></label><label style="flex-direction:row;align-items:center;gap:6px;color:var(--ink);justify-content:flex-end"><input type="checkbox" id="as" style="width:auto"> Social</label></div>
   <div style="margin-top:10px"><button class="btn" id="padd">+ Add app</button></div>
   <div style="margin-top:8px">${list}</div>
   ${(p.t||apps.length)?`<div class="msg">Phone total: ${dur(pTot(k))||'0m'}${ps||sm?` · social apps on phone ${dur(ps)||'0m'} vs Social Media logged here ${dur(sm)||'0m'}`:''}</div>`:'<div class="msg">Copy the numbers from Digital Wellbeing on your phone.</div>'}</div>`;
}
function covered(k){let end=0,m=0;forDay(k).forEach(e=>{m+=Math.max(0,e.e-Math.max(e.s,end));end=Math.max(end,e.e)});return m}
function dayTiles(t,k){
  const tot=sum(t),top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  const it=[['Top category',tot?top:'–'],['Unlogged',dur(Math.max(0,1440-covered(k))).trim()||'0m']];
  if(t['Social Media'])it.push(['Social media',dur(t['Social Media']).trim()]);
  return`<div class="tiles">${it.map(x=>`<div class="tile"><b>${esc(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div>`;
}
function dayView(k){
  const list=forDay(k),t=totals([k]),isT=k===key(new Date()),n=new Date(),nowM=n.getHours()*60+n.getMinutes();
  const strip=list.map(e=>`<i title="${e.c}" style="left:${e.s/14.4}%;width:${(e.e-e.s)/14.4}%;background:${CATS[e.c]}"></i>`).join('')+(isT?`<u class="now" style="left:${nowM/14.4}%"></u>`:'');
  const rows=list.length?list.map(e=>`<div class="row${e.id===justAdded?' new':''}" data-edit="${e.id}"><div class="dot" style="background:${CATS[e.c]}"></div><div class="m"><b>${e.c}</b><small>${fmtR(e.s,e.e)}${e.n?' · '+esc(e.n):''}</small></div><div class="d">${dur(e.e-e.s)}</div><button class="x" data-del="${e.id}" aria-label="Delete">×</button></div>`).join(''):'<div class="empty">No entries yet. Add your first block above.</div>';
  return form(k)
    +`<div class="card"><div class="chd"><h2>${isT?'Today’s split':'Day split'}</h2></div>${donut(t,'of the day')}${dayTiles(t,k)}</div>`
    +`<div class="card"><div class="chd"><h2>History</h2><span class="cnt">${list.length?list.length+(list.length>1?' entries':' entry'):''}</span></div><div class="strip${freshDay?' in':''}">${strip}</div><div class="scale"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div><div class="hlist" id="hlist">${rows}</div></div>`;
}
/* a duration in two forms: one line ("1h 25m") for wide tables, two stacked lines (1h / 25m) for the narrow portrait table */
const dual=m=>{const h=Math.floor(m/60),r=m%60;return`<span class="pl">${dur(m).trim()}</span><span class="pc">${h?`<span>${h}h</span>`:''}${r||!h?`<span>${r}m</span>`:''}</span>`};
function tableHTML(ks,t){
  const cs=CN.filter(c=>t[c]);if(!cs.length)return'';
  const tk=key(new Date()),dts=ks.map(k=>totals([k])),mx={};
  cs.forEach(c=>mx[c]=Math.max(...dts.map(x=>x[c])));
  const head=`<tr><th class="sticky">Day</th>${cs.map(c=>`<th><span class="hw"><i style="background:${CATS[c]}"></i><span class="hn">${c}</span></span></th>`).join('')}<th class="tot">Total</th></tr>`;
  const body=ks.map((k,i)=>{const dt=dts[i],d=pk(k);
    return`<tr data-go="${k}"${k===tk?' class="today"':''}><td class="sticky">${fmt(d,{weekday:'short'})} ${d.getDate()}</td>${cs.map(c=>dt[c]?`<td><span class="pill" style="--cc:${CATS[c]};--r:${(dt[c]/mx[c]).toFixed(3)}">${dual(dt[c])}</span></td>`:'<td class="z">–</td>').join('')}<td class="tot"><b>${sum(dt)?dual(sum(dt)):'–'}</b></td></tr>`}).join('');
  const foot=`<tr><td class="sticky">Total</td>${cs.map(c=>`<td><b>${dual(t[c])}</b></td>`).join('')}<td class="tot"><b>${dual(sum(t))}</b></td></tr>`;
  return`<div class="tbl"><table style="--n:${cs.length}"><thead>${head}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div>`;
}
function tableCard(ks,t){
  const h=tableHTML(ks,t);if(!h)return'';
  return`<div class="card"><div class="chd"><h2>Day-by-day table</h2><button class="btn sm" data-fs>⤢ Full screen</button></div>${h}<div class="msg">Tap a row to open that day. Shading marks your busiest day for each category.</div></div>`;
}
const fsrLabel=f=>f.classList.contains('rot')?'▯ Portrait':'⟳ Landscape';
function openFs(){
  const ks=days(),tt=totals(ks),h=tableHTML(ks,tt);if(!h)return;closeFs();
  const d=document.createElement('div');d.id='fso';d.className='fsov';
  if(innerHeight>innerWidth&&innerWidth<700)d.classList.add('rot');   /* phone held upright: open the table sideways (landscape) first */
  d.innerHTML=`<div class="fsbar"><div><b>${esc($('label').textContent)}</b><small>Tap a day to open it</small></div><div class="fsbtns"><button class="btn sm" data-fsr>${fsrLabel(d)}</button><button class="btn pri sm" data-fsx>Done</button></div></div><div class="fsb">${h}</div>`;
  document.body.appendChild(d);document.body.style.overflow='hidden';
}
function closeFs(){const d=$('fso');if(d)d.remove();document.body.style.overflow=''}
function weekView(ks){
  const t=totals(ks);
  return`<div class="card"><h2>Week summary</h2>${stats(ks,t)}${donut(t)}</div>${tableCard(ks,t)}`;
}
function monthView(ks){
  const t=totals(ks),first=pk(ks[0]),off=(first.getDay()+6)%7,mx=Math.max(60,...ks.map(k=>sum(totals([k]))));
  let cells='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:11px;color:var(--mut)">'+['M','T','W','T','F','S','S'].map(x=>`<div>${x}</div>`).join('')+'</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:4px">'+'<div></div>'.repeat(off);
  ks.forEach(k=>{const m=sum(totals([k])),a=m?.15+.4*Math.min(1,m/mx):0;cells+=`<div data-go="${k}" role="button" tabindex="0" aria-label="${fmt(pk(k),{day:'numeric',month:'long'})}, ${dur(m)}" style="aspect-ratio:1;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;cursor:pointer;border:1px solid var(--line);background:${m?`color-mix(in srgb,var(--acc) ${Math.round(a*100)}%,transparent)`:'transparent'}" title="${dur(m)}">${pk(k).getDate()}</div>`});
  return`<div class="card"><h2>Activity calendar</h2>${cells}</div></div><div class="card"><h2>Month summary</h2>${stats(ks,t)}${donut(t)}</div>${tableCard(ks,t)}`;
}

const seenList=new WeakSet();
function listScroll(){
  const hl=$('hlist');if(!hl||seenList.has(hl))return;seenList.add(hl);
  const nr=hl.querySelector('.row.new');
  hl.scrollTop=nr?Math.max(0,nr.offsetTop-(hl.clientHeight-nr.offsetHeight)/2):hl.scrollHeight;
}
let lastView=-1,lastSig='',freshDay=true,justAdded=null;
function render(){
  const ks=days(),a=pk(ks[0]),b=pk(ks[ks.length-1]);
  $('label').textContent=view==='day'?fmt(a,{weekday:'short',day:'numeric',month:'short'}):view==='week'?fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'}):fmt(a,{month:'long',year:'numeric'});
  document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x.dataset.v===view));
  $('tabs').style.setProperty('--i',['day','week','month'].indexOf(view));
  const host=$('app'),sig=view+'|'+ks[0];freshDay=sig!==lastSig;lastSig=sig;
  const old=host.querySelector('.card[data-dk]');let draft=null;
  if(old&&!justAdded){const q=i=>old.querySelector('#'+i),fs=q('fs').value,fe=q('fe').value,fn=q('fn'),fc=q('fc').value;
    draft={dk:old.dataset.dk,t:fs!==old.dataset.s0||fe!==old.dataset.e0?[fs,fe]:null,n:fn.value!==fn.defaultValue?fn.value:null,c:fc!==old.dataset.c0?fc:null}}
  const html=(view==='day'?dayView(ks[0]):view==='week'?weekView(ks):monthView(ks));
  if(lastView===['day','week','month'].indexOf(view)&&host.children.length){
    /* beta: patch only the cards that changed instead of rebuilding everything */
    const tpl=document.createElement('template');tpl.innerHTML=html;const nk=Array.from(tpl.content.children),ok=Array.from(host.children);
    if(nk.length===ok.length){nk.forEach((n,i)=>{if(n.dataset.fk&&ok[i].dataset.fk===n.dataset.fk)return;if(ok[i].outerHTML!==n.outerHTML)ok[i].replaceWith(n)})}else host.innerHTML=html;
  }else host.innerHTML=html;
  $('today').classList.toggle('ontoday',ks.includes(key(new Date())));
  lastView=['day','week','month'].indexOf(view);
  initForm();restoreDraft(draft);listScroll();justAdded=null;setSync();
}

function restoreDraft(d){
  const card=document.querySelector('.card[data-dk]');if(!d||!card||card.dataset.dk!==d.dk)return;
  if(d.t){$('fs').value=d.t[0];$('fe').value=d.t[1];paintTimes()}
  if(d.n!==null)$('fn').value=d.n;
  if(d.c&&CN.includes(d.c)){$('fc').value=d.c;card.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x.dataset.c===d.c))}
}
function csv(rows){return'\ufeff'+rows.map(r=>r.map(v=>{v=String(v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n')}
async function exportCsv(kind,sc){
  sc=sc||view;const ks=days(sc),tag=sc==='day'?ks[0]:sc==='week'?ks[0]+'_to_'+ks[6]:ks[0].slice(0,7);
  let rows;
  if(kind==='phone'){
    rows=[['Date','App','Minutes','Social / procrastination']];
    ks.forEach(k=>{const p=phone[k];if(!p)return;(p.apps||[]).forEach(a=>rows.push([k,a.n,a.m,a.s?'yes':'no']));rows.push([k,'TOTAL',pTot(k),''])});
  }else if(kind==='entries'){
    rows=[['Date','Weekday','Start','End','Minutes','Hours','Category','Note']];
    ks.forEach(k=>forDay(k).forEach(e=>rows.push([k,fmt(pk(k),{weekday:'long'}),hm(e.s),hm(e.e),e.e-e.s,hrs(e.e-e.s),e.c,e.n||''])));
  }else{
    rows=[['Date',...CN,'Total hours']];
    ks.forEach(k=>{const t=totals([k]);rows.push([k,...CN.map(c=>hrs(t[c])),hrs(sum(t))])});
    const t=totals(ks),tot=sum(t);
    rows.push(['TOTAL',...CN.map(c=>hrs(t[c])),hrs(tot)]);
    rows.push(['% OF LOGGED',...CN.map(c=>tot?(t[c]/tot*100).toFixed(1):'0'),'100']);
  }
  const x=$('xmsg');
  try{await dl.save({filename:`timetracker_${kind}_${sc}_${tag}.csv`,data:csv(rows)});x.textContent='Saved.'}
  catch(e){x.textContent=e&&e.code==='declined'?'Download cancelled.':'Couldn’t save the file.'}
}

function saveEntry(quiet){
  const s=tm($('fs').value||'00:00'),end=tm($('fe').value||'00:00'),k=key(cur);
  if(end===s){msg=SAME+'.';return render()}
  const e=end||1440,next=pk(k);next.setDate(next.getDate()+1);
  const parts=e>s?[[k,s,e]]:[[k,s,1440],[key(next),0,e]];   /* overnight blocks are split at midnight */
  const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const c=$('fc').value,n=$('fn').value.trim();
  let o;parts.forEach(([d,a,b])=>{o=o||forDay(d).find(x=>x.id!==editId&&x.s<b&&x.e>a)});
  const recs=parts.map(([d,a,b],i)=>({id:!i&&editId?editId:newId(),d,s:a,e:b,c,n}));
  entries=entries.filter(x=>x.id!==editId).concat(recs);selNew=c;justAdded=recs[0].id;
  msg=o?`Saved. Overlaps with ${o.c} (${fmtR(o.s,o.e)}).`:parts.length>1?'Saved as two entries, split at midnight.':'Saved.';
  editId=null;if(!persist())msg='Couldn’t save to this device (storage full or blocked). Save a backup in Settings.';
  if(quiet)return true;render();
}
let saving=false;
async function celebrateSave(b){
  if(saving)return;
  const valid=tm($('fe').value||'00:00')!==tm($('fs').value||'00:00');
  if(!valid||editId)return saveEntry();
  saving=true;
  const label=b.textContent,bg=b.style.background,col=b.style.color,tr=b.style.transition;
  saveEntry(true);render();b=$('save')||b;
  b.style.transition='background .35s ease,color .35s ease,transform .35s cubic-bezier(.3,1.4,.5,1)';
  b.style.background='#30d158';b.style.color='#06210f';b.style.transform='scale(1.04)';b.textContent='✓ Added';
  setTimeout(()=>{b.style.transform=''},180);
  setTimeout(()=>{b.style.background=bg;b.style.color=col;b.textContent=label;setTimeout(()=>{b.style.transition=tr;saving=false},360)},1100);
}
function undoToast(rec){
  const old=$('toast');if(old)old.remove();
  const d=document.createElement('div');d.id='toast';d.setAttribute('role','status');
  d.innerHTML='<span>Entry deleted</span><button type="button">Undo</button>';
  d.querySelector('button').onclick=()=>{if(!entries.some(x=>x.id===rec.id)){entries.push(rec);persist();render()}d.remove()};
  document.body.appendChild(d);setTimeout(()=>d.remove(),6000);
}
function move(n){
  if(view==='month'){cur.setDate(1);cur.setMonth(cur.getMonth()+n)}else cur.setDate(cur.getDate()+(view==='week'?7*n:n));
  editId=null;msg='';render();
}
document.addEventListener('click',ev=>{
  const t=ev.target;
  if(t.id==='save')return celebrateSave(t);
  if(t.id==='cancel'){editId=null;msg='';return render()}
  const del=t.closest('[data-del]');
  if(del){
    const id=del.dataset.del,row=del.closest('.row');if(row&&row.classList.contains('out'))return;
    const go=()=>{const gone=entries.find(x=>x.id===id);entries=entries.filter(x=>x.id!==id);if(editId===id)editId=null;msg='';persist();render();if(gone)undoToast(gone)};
    if(row&&!matchMedia('(prefers-reduced-motion:reduce)').matches){row.classList.add('out');setTimeout(go,230)}else go();
    return;
  }
  const ed=t.closest('[data-edit]');
  if(ed){editId=ed.dataset.edit;msg='';render();return window.scrollTo({top:0,behavior:'smooth'})}
  const cdx=t.closest('[data-cdx]');if(cdx)return closeCat();
  const ce=t.closest('[data-cedit]');
  if(ce){const e=entries.find(x=>x.id===ce.dataset.cedit);if(!e)return closeCat();closeCat();cur=pk(e.d);view='day';editId=e.id;msg='';render();return window.scrollTo({top:0,behavior:'smooth'})}
  const lgc=t.closest('[data-cat]');if(lgc)return openCat(lgc.dataset.cat);
  const go=t.closest('[data-go]');
  if(go){closeFs();closeCat();cur=pk(go.dataset.go);view='day';return render()}
  if(t.closest('[data-fs]'))return openFs();
  if(t.closest('[data-fsx]'))return closeFs();
  if(t.closest('[data-fsr]')){const f=$('fso');f.classList.toggle('rot');f.querySelector('[data-fsr]').textContent=fsrLabel(f);return}
  if(t.closest('[data-cm]'))return openCats();
  const cx=t.closest('[data-cx]');if(cx){if(cx.dataset.cx==='add')return addCat();closeCats();return render()}
  const cd=t.closest('[data-cdel]');if(cd)return delCat(+cd.dataset.cdel);
  const cc=t.closest('[data-cc]');if(cc){newColor=cc.dataset.cc;return renderSheet()}
  const bk=t.closest('[data-b]');if(bk){const b=bk.dataset.b;return b==='save'?doBackup():b==='share'?shareBackup():$('rf').click()}
  const ql=t.closest&&t.closest('[data-ql]');if(ql){const f=$('fs');if(f&&f.value){setTimeVal('e',tm(f.value)+Number(ql.dataset.ql));bump('te')}return}
  const tr=t.closest('[data-tr]');if(tr)return openTime(tr.dataset.tr);
  const tpx=t.closest('[data-tpx]');if(tpx)return tpx.dataset.tpx==='set'?setTime():cancelTime();
  const ch=t.closest('[data-c]');if(ch){$('fc').value=ch.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===ch));return}
  if(t.id==='psave'){const k=key(cur),p=phone[k]||{t:0,apps:[]};p.t=(+$('ph').value||0)*60+(+$('pm').value||0);phone[k]=p;persist();return render()}
  if(t.id==='padd'){const n=$('an').value.trim(),m=Math.round(+$('am').value);if(!n||!(m>0))return;const k=key(cur),p=phone[k]||{t:0,apps:[]};p.apps=p.apps||[];p.apps.push({n,m,s:$('as').checked});phone[k]=p;persist();return render()}
  const pd=t.closest('[data-pdel]');if(pd){const k=key(cur);phone[k].apps.splice(+pd.dataset.pdel,1);persist();return render()}
  if(t.closest('#gear'))return openSettings();
  if(t.closest('[data-sx]'))return closeSettings();
  const th=t.closest('[data-th]');if(th)return setPal(th.dataset.th);
  const tmb=t.closest('[data-tm]');if(tmb)return setTmode(tmb.dataset.tm);
  const scb=t.closest('[data-sc]');if(scb){xscope=scb.dataset.sc;return renderSettings()}
  const ckm=t.closest('[data-ckm]');if(ckm)return clockMode(ckm.closest('.clk'),ckm.dataset.ckm);
  const apb=t.closest('[data-apv]');
  if(apb){const w=apb.dataset.apw,c0=tm($(w==='s'?'fs':'fe').value),p=+apb.dataset.apv;if(t12(c0).p!==p)setTimeVal(w,c0+(p?720:-720));return}
  const x=t.closest('[data-x]');if(x)return exportCsv(x.dataset.x,xscope);
  const v=t.closest('#tabs button');if(v){view=v.dataset.v;editId=null;msg='';render()}
});
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('today').onclick=()=>{cur=new Date();cur.setHours(12,0,0,0);editId=null;msg='';render()};
let tmode=(()=>{let v=null;try{v=localStorage.getItem('dl_tmode')}catch(e){}return/^(clock|wheel)$/.test(v)?v:'wheel'})(),xscope='day';
const THEMES=[['dark','Dark','linear-gradient(135deg,#3a3a42,#0a0a0c)'],['aurora','Aurora','linear-gradient(135deg,#3B1E8A,#4FF0B4)'],['desert','Desert','linear-gradient(135deg,#F4D6A0,#B5674D)'],['beta','Beta','#000']];
const ICO={dl:'<svg class="si" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',ul:'<svg class="si" viewBox="0 0 24 24"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 19h14"/></svg>'};
function scopeLabel(sc){
  const ks=days(sc),a=pk(ks[0]),b=pk(ks[ks.length-1]);
  return sc==='day'?fmt(a,{weekday:'short',day:'numeric',month:'short'}):sc==='week'?fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'}):fmt(a,{month:'long',year:'numeric'});
}
function setTmode(m){tmode=m;try{localStorage.setItem('dl_tmode',m)}catch(e){}renderSettings();render()}
function openSettings(){
  closeSettings();xscope=view;
  const d=document.createElement('div');d.id='st';
  d.innerHTML='<div class="scrim" data-sx="close"></div><div class="sheet" id="stb"></div>';
  document.body.appendChild(d);renderSettings();
}
function closeSettings(){const d=$('st');if(d)d.remove()}
function renderSettings(){
  const sb=$('stb');if(!sb)return;const top=sb.scrollTop;
  const seg=(attr,cur,items)=>`<div class="segm">${items.map(x=>`<button type="button" class="${x[0]===cur?'on':''}" ${attr}="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const hints={clock:'Opens a small round clock. Pick the hour, then the minutes.',wheel:'Opens small scroll wheels. Drag or flick; the numbers cycle round.'};
  const lbl=scopeLabel(xscope);
  sb.innerHTML=`<div class="grab"></div><div class="shd"><b>Settings</b><button type="button" class="link" data-sx="close">Done</button></div>
  <div class="sgh">Theme</div>
  <div class="themes">${THEMES.map(x=>`<button type="button" class="th${x[0]===curPal?' on':''}" data-th="${x[0]}"><i style="background:${x[2]}">${x[0]==='beta'?'β':''}</i><span>${x[1]}</span></button>`).join('')}</div>
  <div class="sgh">Time entry</div>
  ${seg('data-tm',tmode,[['clock','Clock'],['wheel','Wheel']])}<div class="shint">${hints[tmode]}</div>
  <div class="sgh">Export CSV</div>
  ${seg('data-sc',xscope,[['day','Day'],['week','Week'],['month','Month']])}
  <div class="slist"><button type="button" class="srow" data-x="entries"><span>Entries<small>${lbl}</small></span>${ICO.dl}</button><button type="button" class="srow" data-x="summary"><span>Summary by category<small>${lbl}</small></span>${ICO.dl}</button></div>
  <div class="msg" id="xmsg"></div>
  <div class="sgh">Backup &amp; restore</div>
  <div class="slist"><button type="button" class="srow" data-b="save"><span>Save backup<small>One file with all entries and categories</small></span>${ICO.dl}</button>${shareable('{}')?`<button type="button" class="srow" data-b="share"><span>Share backup<small>Send to Drive, email or another app</small></span>${ICO.ul}</button>`:''}<button type="button" class="srow" data-b="load"><span>Restore from backup<small>Adds entries that aren’t on this phone yet</small></span>${ICO.ul}</button></div>
  <input type="file" id="rf" accept=".json,application/json" hidden>
  <div class="msg" id="bmsg">Your data lives only on this phone. Save a backup now and then (to Drive, or send it to yourself).</div>`;
  sb.scrollTop=top;
}
function setPal(p){
  curPal=PAL[p]?p:'dark';
  document.documentElement.dataset.pal=curPal;
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content={dark:'#0A0A0C',aurora:'#0B1033',desert:'#FFF5E1',beta:'#09090B'}[curPal];
  try{localStorage.setItem('dl_pal',curPal)}catch(e){}
  rebuildCats();
  document.querySelectorAll('.th').forEach(b=>b.classList.toggle('on',b.dataset.th===curPal));
}
loadCats();setPal((()=>{let p=null;try{p=localStorage.getItem('dl_pal')}catch(e){}return PAL[p]?p:'dark'})());
const backupJSON=()=>JSON.stringify({app:'dayledger',v:2,saved:new Date().toISOString(),entries,phone,cats});
const backupName=()=>`dayledger_backup_${key(new Date())}.json`;
const shareable=data=>{try{const f=new File([data],backupName(),{type:'application/json'});return navigator.canShare&&navigator.canShare({files:[f]})?f:null}catch(e){return null}};
function stampBackup(){try{localStorage.setItem('dl_lastbackup',new Date().toISOString())}catch(e){}setSync()}
async function doBackup(){
  const m=$('bmsg'),n=entries.length;
  try{
    await DL.save({filename:backupName(),data:backupJSON()});stampBackup();
    if(m)m.textContent='Backup started ('+n+(n===1?' entry':' entries')+'). Open your Downloads and check that '+backupName()+' is there. If it isn’t, use Share backup.';
  }catch(e){if(m)m.textContent='Couldn’t create the backup file. Try Share backup instead.'}
}
async function shareBackup(){
  const m=$('bmsg'),f=shareable(backupJSON());
  if(!f){if(m)m.textContent='Sharing files isn’t available here. Use Save backup.';return}
  try{await navigator.share({files:[f],title:'Day Ledger backup'});stampBackup();if(m)m.textContent='Backup shared. Make sure you chose somewhere safe, like Drive.'}
  catch(e){if(m)m.textContent=e&&e.name==='AbortError'?'Share cancelled. No backup was made.':'Couldn’t share the backup. Try Save backup instead.'}
}
document.addEventListener('change',async ev=>{
  if(ev.target.id!=='rf')return;const f=ev.target.files[0];if(!f)return;
  try{
    const j=JSON.parse(await f.text());if(!j||!Array.isArray(j.entries))throw 0;
    (Array.isArray(j.cats)?j.cats:[]).forEach(x=>{if(!x||typeof x.n!=='string')return;const n=cleanName(x.n);if(!n||cats.some(c=>c.n.toLowerCase()===n.toLowerCase()))return;const o={n};if(typeof x.c==='string'&&/^#[0-9a-f]{6}$/i.test(x.c))o.c=x.c;else if(!PAL.dark[n])o.c='#8E8E93';cats.splice(cats.findIndex(c=>c.n==='Other'),0,o)});
    saveCats();rebuildCats();
    const have=new Set(entries.map(e=>e.id));   /* also blocks repeats inside one file */let n=0;
    j.entries.forEach(e=>{if(e&&typeof e.id==='string'&&/^[\w-]{1,64}$/.test(e.id)&&!have.has(e.id)&&Number.isFinite(e.s)&&Number.isFinite(e.e)&&e.s>=0&&e.e<=1440&&e.e>e.s&&/^\d{4}-\d\d-\d\d$/.test(e.d)){entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c:CN.find(x=>x.toLowerCase()===cleanName(e.c).toLowerCase())||'Other',n:String(e.n||'').slice(0,120)});have.add(e.id);n++}});
    if(j.phone&&typeof j.phone==='object')Object.keys(j.phone).forEach(k=>{const p=j.phone[k];if(!/^\d{4}-\d\d-\d\d$/.test(k)||phone[k]||!p||typeof p!=='object')return;phone[k]={t:Math.max(0,Math.round(+p.t)||0),apps:(Array.isArray(p.apps)?p.apps:[]).filter(a=>a&&typeof a.n==='string'&&+a.m>0).map(a=>({n:a.n.slice(0,40),m:Math.round(+a.m),s:!!a.s}))}});
    persist();render();$('bmsg').textContent='Restored '+n+' new entries.';
  }catch(err){$('bmsg').textContent='That file isn’t a Day Ledger backup.'}
});
addEventListener('resize',()=>{const d=$('fso');if(d&&innerWidth>innerHeight)d.classList.remove('rot')});
const wcolOf=e=>e.target.closest&&e.target.closest('.wcol');
document.addEventListener('pointerdown',e=>{
  const c=wcolOf(e);if(!c||e.button>0)return;
  colStop(c);try{c.setPointerCapture(e.pointerId)}catch(_){}
  c._d={y:e.clientY,p:c._p,moved:false,h:[[e.timeStamp,e.clientY]],id:e.pointerId};
});
document.addEventListener('pointermove',e=>{
  const c=wcolOf(e),d=c&&c._d;if(!d||d.id!==e.pointerId)return;
  const dy=e.clientY-d.y;if(Math.abs(dy)>4)d.moved=true;if(!d.moved)return;
  colMove(c,d.p-dy/WH*(WHEEL_GAIN[c.dataset.col]||1));
  d.h.push([e.timeStamp,e.clientY]);while(d.h.length>2&&e.timeStamp-d.h[0][0]>90)d.h.shift();
});
function wheelEnd(e){
  const c=wcolOf(e),d=c&&c._d;if(!d||d.id!==e.pointerId)return;c._d=null;
  if(!d.moved){const r=c.getBoundingClientRect();colAnim(c,Math.round(c._p+(e.clientY-(r.top+r.height/2))/WH),220);return}
  const a=d.h[0],b=d.h[d.h.length-1];
  let v=e.timeStamp-b[0]>80?0:-(b[1]-a[1])/Math.max(1,b[0]-a[0])/WH*(WHEEL_GAIN[c.dataset.col]||1);
  v=Math.max(-.4,Math.min(.4,v));
  if(Math.abs(v)<.004)colAnim(c,Math.round(c._p),160);else colFling(c,v);
}
document.addEventListener('pointerup',wheelEnd);document.addEventListener('pointercancel',wheelEnd);
document.addEventListener('wheel',e=>{
  const c=wcolOf(e);if(!c)return;e.preventDefault();
  colStop(c);colMove(c,c._p+e.deltaY/WH*.8*(WHEEL_GAIN[c.dataset.col]||1));
  clearTimeout(c._wt);c._wt=setTimeout(()=>colAnim(c,Math.round(c._p),140),110);
},{passive:false});
document.addEventListener('wchange',e=>{const w=e.target.closest('.wheel').dataset.w;setTimeVal(w,wheelRead(w),true)});
let tx=0,ty=0,tt=0,tok=false;
document.addEventListener('touchstart',e=>{const p=e.touches[0];tx=p.clientX;ty=p.clientY;tt=Date.now();tok=e.touches.length===1&&!e.target.closest('.tbl,input,.sheet,.scrim,.fsov,.wheel,.clk')&&tx>24&&tx<innerWidth-24},{passive:true});
document.addEventListener('touchend',e=>{
  if(!tok)return;tok=false;const p=e.changedTouches[0],dx=p.clientX-tx,dy=p.clientY-ty;
  if(Date.now()-tt>700||Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.6)return;
  const V=['day','week','month'],i=V.indexOf(view)+(dx<0?1:-1);if(i<0||i>2)return;
  view=V[i];editId=null;msg='';render();try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
},{passive:true});

let seenDay=key(new Date());
document.addEventListener('visibilitychange',()=>{
  const now=key(new Date());if(document.hidden||now===seenDay)return;
  if(key(cur)===seenDay&&!editId){cur=pk(now);msg=''}
  seenDay=now;render();
});
init();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));