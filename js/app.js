const PAL={
dark:{Work:'#0A84FF',Classes:'#FFD60A',Study:'#BF5AF2',Exercise:'#30D158',Meals:'#FF9F0A',Sleep:'#5E5CE6',Commute:'#66D4CF',Leisure:'#F472B6',Social:'#C79A6B',"Social Media":'#FF453A',Chores:'#A3E635',Other:'#8E8E93'},
aurora:{Work:'#5AA9FF',Classes:'#4FF0B4',Study:'#A78BFA',Exercise:'#7CFF6B',Meals:'#FFC15A',Sleep:'#6B7AA8',Commute:'#3CC7E8',Leisure:'#FF7ED1',Social:'#FF9A5C',"Social Media":'#FF4D6D',Chores:'#2DD4BF',Other:'#9AA7C0'},
desert:{Work:'#4F6D7A',Classes:'#7A8F4E',Study:'#D49A4A',Exercise:'#5E8C61',Meals:'#E8B86D',Sleep:'#6E5A4E',Commute:'#A88B6B',Leisure:'#C06C84',Social:'#D9822B',"Social Media":'#B3261E',Chores:'#8C7A3F',Other:'#A8957F'}};
PAL.beta=PAL.dark;
const CATS=Object.create(null);
let CN=[];
let cats=[],pendDel=null,selNew=null,curPal='dark',newColor='#0A84FF';
const SW=['#FF453A','#FF9F0A','#FFD60A','#30D158','#66D4CF','#0A84FF','#5E5CE6','#BF5AF2','#F472B6','#A3E635','#C79A6B','#8E8E93'];
const cleanName=v=>String(v).replace(/[<>&"'`]/g,'').trim().slice(0,24);
function sanitizeCats(l){
  const seen=new Set(),a=l.filter(x=>x&&typeof x.n==='string').map(x=>({n:cleanName(x.n),c:x.c})).filter(x=>x.n&&!seen.has(x.n.toLowerCase())&&seen.add(x.n.toLowerCase()));
  a.forEach(x=>{if(!hexOk(x.c))delete x.c});return a;
}
const KID=Object.create(null);let kn=0;
const hexOk=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
function rebuildCats(){
  CN=cats.map(x=>x.n);Object.keys(CATS).forEach(k=>delete CATS[k]);
  cats.forEach(x=>{if(!(x.n in KID))KID[x.n]='k'+(kn++);CATS[x.n]='var(--'+KID[x.n]+')'});
  paintCats();
}
function paintCats(){
  const r=document.documentElement.style,pal=PAL[curPal]||PAL.dark;
  cats.forEach(x=>r.setProperty('--'+KID[x.n],hexOk(x.c)?x.c:(Object.hasOwn(pal,x.n)?pal[x.n]:'#8E8E93')));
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
async function addCat(){
  const input=$('cn'), n=cleanName(input.value);
  if(!n){$('cmsg').textContent='Type a name first.';return}
  if(cats.some(x=>x.n.toLowerCase()===n.toLowerCase())){$('cmsg').textContent='That category already exists.';return}
  try {
    await commitDrive({type:'category',name:n,color:newColor});
    selNew=n;
    if ($('cn')) {$('cn').value='';renderSheet()}
    render();
  } catch (error) {if ($('cmsg')) $('cmsg').textContent=error.message}
}
async function delCat(i){
  const category=cats[i];
  if (!category || category.n==='Other') return;
  if (pendDel!==category.n) {pendDel=category.n;renderSheet();return}
  try {
    await commitDrive({type:'remove-category',name:category.n});
    if(selNew===category.n)selNew=null;
    pendDel=null;
    if ($('csb')) renderSheet();
    render();
  } catch (error) {if ($('cmsg')) $('cmsg').textContent=error.message}
}
let entries=[],phone={},view='day',cur=new Date(),editId=null,msg='';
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
const fmtT=m=>{if(m===1440)return'Midnight';const t=t12(m);return t.h+':'+pad(t.m)+' '+(t.p?'PM':'AM')};
const fmtR=(s,e)=>{const a=t12(s),b=t12(e);return a.p===b.p?a.h+':'+pad(a.m)+' – '+fmtT(e):fmtT(s)+' – '+fmtT(e)};

function days(sc){
  sc=sc||view;const d=new Date(cur),out=[];
  if(sc==='day')return[key(d)];
  if(sc==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7));for(let i=0;i<7;i++){out.push(key(d));d.setDate(d.getDate()+1)}return out}
  const m=d.getMonth();d.setDate(1);while(d.getMonth()===m){out.push(key(d));d.setDate(d.getDate()+1)}return out;
}
const forDay=k=>entries.filter(e=>e.d===k).sort((a,b)=>a.s-b.s);
function totals(ks){
  const t=Object.create(null), dates=new Set(ks);
  CN.forEach(c=>t[c]=0);
  entries.forEach(e=>{if(dates.has(e.d))t[CN.includes(e.c)?e.c:'Other']+=e.e-e.s});
  return t;
}
function coveredMinutes(list){
  let total=0,end=0;
  for(const entry of list.slice().sort((a,b)=>a.s-b.s)){
    total+=Math.max(0,entry.e-Math.max(end,entry.s));
    end=Math.max(end,entry.e);
  }
  return total;
}
const sum=t=>Object.values(t).reduce((a,b)=>a+b,0);

function setSync(){
  const el=$('sync');
  if(el) el.textContent=drive.message;
  const cta=$('drive-cta');
  if(cta)cta.hidden=!!(drive.ready&&drive.token);
}

function donut(t){
  const tot=sum(t),R=48,C=2*Math.PI*R,cs=CN.filter(c=>t[c]);
  let off=0,segs='';
  cs.forEach((c,i)=>{const l=t[c]/tot*C,d=Math.max(.6,l-(cs.length>1?1.8:0));
    segs+=`<circle class="seg" r="${R}" cx="60" cy="60" transform="rotate(-90 60 60)" style="--i:${i};--C:${C.toFixed(2)};stroke:${CATS[c]};stroke-dasharray:${d.toFixed(2)} ${(C-d).toFixed(2)};stroke-dashoffset:${(-off).toFixed(2)}"/>`;off+=l});
  const mid=tot?`<b>${dur(tot).trim()}</b><span>logged</span>`:'<b>0m</b><span>Nothing logged yet</span>';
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
  const tot=sum(t),act=ks.filter(k=>forDay(k).length).length;
  const top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  return`<div class="stats"><div><b>${dur(tot)||'0m'}</b><span>logged</span></div><div><b>${act}/${ks.length}</b><span>days with entries</span></div>${act?`<div><b>${dur(Math.round(tot/act))}</b><span>avg per active day</span></div>`:''}${tot?`<div><b>${top}</b><span>top category</span></div>`:''}${t['Social Media']?`<div><b>${dur(t['Social Media'])}</b><span>social media (procrastination)</span></div>`:''}</div>`;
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
  setTimeVal(w,h?((Math.round(a/30)%12)+(t.p?12:0))*60+t.m:(Math.floor(cur/60)%24)*60+Math.round(a/6)%60,true);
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
  if(e.key==='Escape'){if($('tp'))cancelTime();else if($('cds'))closeCat()}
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
  const s=tm(fs.value),e=tm(fe.value),ok=e>s,d=$('dur');
  if($('ts'))$('ts').textContent=fmtT(s);if($('te'))$('te').textContent=fmtT(e);
  apPaint('s',s);apPaint('e',e);clockPaint('s');clockPaint('e');
  d.textContent=ok?dur(e-s).trim():'End must be after start';d.classList.toggle('bad',!ok);
  const pd=$('tpd');if(pd){pd.textContent=ok?'Duration '+dur(e-s).trim():'End must be after start';pd.classList.toggle('bad',!ok);const sb=document.querySelector('[data-tpx="set"]');if(sb)sb.disabled=!ok}
}
function setTimeVal(w,m,fromControl){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  m=Math.max(0,Math.min(w==='e'?1440:1439,Math.round(m)));
  let s=tm(fs.value),e=tm(fe.value);
  if(w==='s'){const d=e-s;s=m;if(d>0)e=Math.min(1440,m+d)}else e=m;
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
function timeRows(s,e){
  const durRow=`<div class="trow static"><span class="tl">Duration</span><span class="tv" id="dur">${e>s?esc(dur(e-s).trim()):'End must be after start'}</span></div>`;
  return`<div class="tgrp" id="tg"><button type="button" class="trow" data-tr="s"><span class="tl">Starts</span><span class="tv" id="ts">${fmtT(s)}</span></button><button type="button" class="trow" data-tr="e"><span class="tl">Ends</span><span class="tv" id="te">${fmtT(e)}</span></button>${durRow}</div>`;
}

function form(k){
  const ex=editId&&entries.find(e=>e.id===editId);
  const list=forDay(k),last=list.length?list[list.length-1].e:540;
  const s=ex?ex.s:Math.min(last,1439),e=ex?ex.e:Math.min(last+60,1440),c=ex?ex.c:defCat();
  const fk=JSON.stringify([k,ex,list.length,last,cats,defCat(),msg,tmode]);
  return`<div class="card" data-fk="${esc(fk)}" data-fd="${esc(JSON.stringify([hm(s),hm(e),c,ex?.n||'']))}"><h2>${ex?'Edit entry':'Add entry'}</h2>
    ${android?`<div class="frow"><button class="btn" id="voice">🎙 Speak entry</button></div>
    <div class="msg" id="voice-status" aria-live="polite">Try “From 9 AM to 10 AM, category Study, note maths revision.”</div>`:''}
    ${timeRows(s,e)}
    <input type="hidden" id="fs" value="${hm(s)}"><input type="hidden" id="fe" value="${hm(e)}">
    <div class="qlen"><div class="chips">${[[10,'10 min'],[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'1 hr'],[90,'1h 30m'],[120,'2 hr']].map(q=>`<button type="button" class="qchip" data-ql="${q[0]}">${q[1]}</button>`).join('')}<button class="qchip" id="midnight">End at midnight</button></div></div>
    <div class="fld"><div class="lbrow"><span class="lb">Category</span><button type="button" class="link" data-cm>Manage</button></div><input type="hidden" id="fc" value="${esc(c)}"><div class="chips">${CN.map(n=>`<button type="button" class="chip${n===c?' on':''}" data-c="${n}" style="--cc:${CATS[n]}"><i></i>${n}</button>`).join('')}<button type="button" class="chip add" data-cm>+ New</button></div></div>
    <div class="fld"><span class="lb">Note</span><input id="fn" class="fin" maxlength="120" placeholder="Optional, e.g. course or lecture" value="${ex?esc(ex.n):''}"></div>
    <div class="frow"><button class="btn pri" id="save">${ex?'Save changes':'Add entry'}</button>${ex?'<button class="btn" id="cancel">Cancel</button>':''}</div><div class="msg" id="msg" aria-live="polite">${esc(msg)}</div></div>`;
}
const pTot=k=>{const p=phone[k];return p?(p.t||(p.apps||[]).reduce((a,x)=>a+x.m,0)):0};
function hasEntryDraft(){
  const initial=$('fs')?.closest('[data-fd]')?.dataset.fd;
  return initial && initial!==JSON.stringify(['fs','fe','fc','fn'].map(id=>$(id)?.value));
}
function dayTiles(t,coverage){
  const tot=sum(t),top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  const it=[['Top category',tot?top:'–'],['Unlogged',dur(1440-coverage).trim()]];
  if(t['Social Media'])it.push(['Social media',dur(t['Social Media']).trim()]);
  return`<div class="tiles">${it.map(x=>`<div class="tile"><b>${esc(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div>`;
}
function dayView(k){
  const list=forDay(k),t=totals([k]),isT=k===key(new Date()),n=new Date(),nowM=n.getHours()*60+n.getMinutes();
  const tracks=usageTracks(k),sessions=tracks.flatMap(track=>track.intervals);
  const usage=sessions.length?usageTotals(list,sessions):null;
  const strip=list.map(e=>`<i title="${e.c}" style="left:${e.s/14.4}%;width:${(e.e-e.s)/14.4}%;background:${CATS[e.c]}"></i>`).join('')+(isT?`<u class="now" style="left:${nowM/14.4}%"></u>`:'');
  const rows=list.map(e=>{
    const during=usageDuring(e,sessions);
    return {start:e.s,html:`<div class="row${e.id===justAdded?' new':''}" data-edit="${e.id}"><div class="dot" style="background:${CATS[e.c]}"></div><div class="m"><b>${e.c}</b><small>${fmtR(e.s,e.e)}${e.n?' · '+esc(e.n):''}</small>${during?`<small class="usage-context">${usageDuration(during)} of phone use during this activity</small>`:''}</div><div class="d">${dur(e.e-e.s)}</div><button class="x" data-del="${e.id}" aria-label="Delete">×</button></div>`};
  });
  rows.push(...usageHistory(tracks,list));rows.sort((a,b)=>a.start-b.start);
  const history=rows.map(row=>row.html).join('')||'<div class="empty">No entries yet. Add your first block above.</div>';
  return form(k)
    +`<div class="card"><div class="chd"><h2>${isT?'Today’s split':'Day split'}</h2></div>${donut(t)}${dayTiles(t,coveredMinutes(list))}</div>`
    +`<div class="card"><div class="chd"><h2>Timeline &amp; history</h2><span class="cnt">${list.length?list.length+(list.length>1?' activity entries':' activity entry'):''}</span></div><div class="strip${freshDay?' in':''}">${strip}</div>${usageLanes(tracks)}<div class="scale"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>${usage?`<div class="msg usage-context">Phone use: ${usageDuration(usage.during)} during activities · ${usageDuration(usage.outside)} outside activities</div>`:''}<div class="hlist" id="hlist">${history}</div></div>`
    +phoneCard(k);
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
  ks.forEach(k=>{const m=sum(totals([k])),a=m?.2+.8*m/mx:0;cells+=`<div data-go="${k}" style="aspect-ratio:1;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;cursor:pointer;border:1px solid var(--line);background:${m?`color-mix(in srgb,var(--acc) ${Math.round(a*100)}%,transparent)`:'transparent'}" title="${dur(m)}">${pk(k).getDate()}</div>`});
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
  const html=(view==='day'?dayView(ks[0]):view==='week'?weekView(ks):monthView(ks));
  if(lastView===['day','week','month'].indexOf(view)&&host.children.length){
    /* beta: patch only the cards that changed instead of rebuilding everything */
    const tpl=document.createElement('template');tpl.innerHTML=html;const nk=Array.from(tpl.content.children),ok=Array.from(host.children);
    if(nk.length===ok.length){nk.forEach((n,i)=>{if(n.dataset.fk&&ok[i].dataset.fk===n.dataset.fk)return;if(ok[i].outerHTML!==n.outerHTML)ok[i].replaceWith(n)})}else host.innerHTML=html;
  }else host.innerHTML=html;
  $('today').classList.toggle('ontoday',ks.includes(key(new Date())));
  lastView=['day','week','month'].indexOf(view);
  initForm();listScroll();justAdded=null;setSync();
}

let draftId=null;
async function saveEntry(){
  const s=tm($('fs').value),e=tm($('fe').value),date=key(cur);
  const status=$('msg'),button=$('save');
  if(!Number.isInteger(s)||!Number.isInteger(e)||s<0||e>1440||e<=s){
    status.textContent='End time must be after start. Split overnight blocks at midnight.';return;
  }
  const overlap=forDay(date).find(x=>x.id!==editId&&x.s<e&&x.e>s);
  const id=editId || (draftId?.date===date ? draftId.id : crypto.randomUUID());
  if(!editId)draftId={date,id};
  const record={id,d:date,s,e,c:$('fc').value,n:$('fn').value.trim().slice(0,120)};
  if(!CN.includes(record.c)){status.textContent='Choose a category.';return}
  button.disabled=true;
  status.textContent='Saving to Drive…';
  try{
    await commitDrive({type:'entry',entry:record});
    selNew=null;justAdded=id;draftId=null;
    if(view==='day'&&key(cur)===date){
      editId=null;
      msg=overlap?`Saved to Drive. This overlaps with ${overlap.c}.`:'Saved to Drive.';
    }
    render();
  }catch(error){if(status.isConnected)status.textContent=error.message}
  finally{button.disabled=false}
}
function move(n){
  if(view==='month'){cur.setDate(1);cur.setMonth(cur.getMonth()+n)}else cur.setDate(cur.getDate()+(view==='week'?7*n:n));
  editId=null;msg='';render();
}
document.addEventListener('click',async ev=>{
  const t=ev.target;
  if(t.id==='save')return saveEntry();
  if(t.id==='voice')return fillFromVoice(t);
  if(t.id==='midnight')return setTimeVal('e',1440);
  if(t.id==='cancel'){editId=null;msg='';return render()}
  const del=t.closest('[data-del]');
  if(del){
    const id=del.dataset.del,status=$('msg');
    if(del.dataset.confirm!=='true'){
      del.dataset.confirm='true';del.textContent='Delete?';
      del.setAttribute('aria-label','Confirm delete');
      return;
    }
    del.disabled=true;
    try{await commitDrive({type:'delete',entryId:id});msg='Deleted from Day Ledger.';render()}
    catch(error){if(status?.isConnected)status.textContent=error.message}
    finally{del.disabled=false}
    return;
  }
  const ed=t.closest('[data-edit]');
  if(ed){editId=ed.dataset.edit;msg='';render();return window.scrollTo({top:0,behavior:'smooth'})}
  const cdx=t.closest('[data-cdx]');if(cdx)return closeCat();
  const ce=t.closest('[data-cedit]');
  if(ce){const e=entries.find(x=>x.id===ce.dataset.cedit);if(!e)return closeCat();closeCat();cur=pk(e.d);view='day';editId=e.id;msg='';render();return window.scrollTo({top:0,behavior:'smooth'})}
  const lgc=t.closest('[data-cat]');if(lgc)return openCat(lgc.dataset.cat);
  const go=t.closest('[data-go]');
  if(go){closeFs();closeCat();cur=pk(go.dataset.go);view='day';editId=null;msg='';return render()}
  if(t.closest('[data-fs]'))return openFs();
  if(t.closest('[data-fsx]'))return closeFs();
  if(t.closest('[data-fsr]')){const f=$('fso');f.classList.toggle('rot');f.querySelector('[data-fsr]').textContent=fsrLabel(f);return}
  if(t.closest('[data-cm]'))return openCats();
  const cx=t.closest('[data-cx]');if(cx){if(cx.dataset.cx==='add')return addCat();closeCats();return render()}
  const cd=t.closest('[data-cdel]');if(cd)return delCat(+cd.dataset.cdel);
  const cc=t.closest('[data-cc]');if(cc){newColor=cc.dataset.cc;return renderSheet()}
  const ql=t.closest&&t.closest('[data-ql]');if(ql){const f=$('fs');if(f&&f.value){setTimeVal('e',tm(f.value)+Number(ql.dataset.ql));bump('te')}return}
  const tr=t.closest('[data-tr]');if(tr)return openTime(tr.dataset.tr);
  const tpx=t.closest('[data-tpx]');if(tpx)return tpx.dataset.tpx==='set'?setTime():cancelTime();
  const ch=t.closest('[data-c]');if(ch){$('fc').value=ch.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===ch));return}
  const usage=t.closest('[data-usage]');if(usage)return usageAction(usage.dataset.usage);
  const ac=t.closest('[data-acct]');if(ac)return acctAction(ac.dataset.acct);
  const backup=t.closest('[data-import]');if(backup)return restoreBackup(backup.dataset.import);
  if(t.closest('[data-download-backup]'))return downloadEntriesBackup();
  const exportChoice=t.closest('[data-export-scope]');
  if(exportChoice){exportScope=exportChoice.dataset.exportScope;return renderSettings()}
  const csvButton=t.closest('[data-export]');if(csvButton)return exportCsv(csvButton.dataset.export);
  if(t.closest('#gear,#connect-drive'))return openSettings();
  if(t.closest('[data-sx]'))return closeSettings();
  const th=t.closest('[data-th]');if(th)return setPal(th.dataset.th);
  const tmb=t.closest('[data-tm]');if(tmb)return setTmode(tmb.dataset.tm);
  const ckm=t.closest('[data-ckm]');if(ckm)return clockMode(ckm.closest('.clk'),ckm.dataset.ckm);
  const apb=t.closest('[data-apv]');
  if(apb){const w=apb.dataset.apw,c0=tm($(w==='s'?'fs':'fe').value),p=+apb.dataset.apv;if(t12(c0).p!==p)setTimeVal(w,c0+(p?720:-720));return}
  const v=t.closest('#tabs button');if(v){view=v.dataset.v;editId=null;msg='';render()}
});
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('today').onclick=()=>{cur=new Date();cur.setHours(12,0,0,0);editId=null;msg='';render()};
const THEMES=[
  ['dark','Dark','linear-gradient(135deg,#3a3a42,#0a0a0c)'],
  ['aurora','Aurora','linear-gradient(135deg,#3B1E8A,#4FF0B4)'],
  ['desert','Desert','linear-gradient(135deg,#D49A4A,#4F6D7A)'],
  ['beta','Beta','#000']
];
let tmode=(()=>{let v=null;try{v=localStorage.getItem('dl_tmode')}catch(e){}return /^(clock|wheel)$/.test(v)?v:'wheel'})();
let exportScope='day';
const canDownloadExports=!android||androidBridgeVersion>=3;
let exportInProgress=false;
async function downloadFile(content,name,type){
  if(android){
    if(!canDownloadExports)throw new Error('Update the Android app to save files.');
    await nativeCall('exportStart',{name,length:content.length});
    for(let start=0;start<content.length;){
      let end=Math.min(content.length,start+32768);
      const last=content.charCodeAt(end-1);
      if(end<content.length&&last>=0xd800&&last<=0xdbff)end--;
      await nativeCall('exportChunk',{chunk:content.slice(start,end)});
      start=end;
    }
    return nativeCall('exportSave');
  }
  const file=new Blob([content],{type});
  const url=URL.createObjectURL(file),link=document.createElement('a');
  link.href=url;link.download=name;
  document.body.append(link);
  try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  return true;
}
async function saveExport(content,name,type,statusId){
  const tell=message=>{const status=$(statusId);if(status)status.textContent=message};
  if(exportInProgress){tell('Finish the current export first.');return}
  exportInProgress=true;
  try{
    tell(android?'Opening Android’s save picker…':'Preparing download…');
    const saved=await downloadFile(content,name,type);
    tell(saved?(android?'File saved.':'Download started.'):'Save cancelled.');
  }catch(error){tell('Could not save the file. '+error.message)}
  finally{exportInProgress=false}
}
function downloadEntriesBackup(){
  const status=$('download-status');
  try{
    if(!drive.ready&&!hasLocalBackup()){
      status.textContent='Connect Google Drive to load the entries you want to back up.';
      return;
    }
    const data=drive.ready?{entries,cats}:locallySavedBackup();
    const backup={app:'dayledger',v:2,saved:new Date().toISOString(),entries:data.entries,cats:data.cats};
    const content=JSON.stringify(backup);
    if(new Blob([content]).size>2*1024*1024){
      status.textContent='This backup is too large to re-import. Use CSV export for selected dates.';
      return;
    }
    return saveExport(content,'dayledger_backup_'+key(new Date())+'.json','application/json','download-status');
  }catch(error){status.textContent='Could not download the backup. '+error.message}
}
function exportCsv(kind){
  if(!drive.ready){
    $('export-status').textContent='Connect Google Drive to load entries before exporting.';
    return;
  }
  const dates=days(exportScope);
  const rows=kind==='entries'
    ? [['Date','Start','End','Minutes','Category','Note'],
      ...dates.flatMap(date=>forDay(date).map(e=>[date,hm(e.s),hm(e.e),e.e-e.s,e.c,e.n]))]
    : [['Date',...CN,'Total hours'],
      ...dates.map(date=>{
        const t=totals([date]);return [date,...CN.map(category=>hrs(t[category])),hrs(sum(t))];
      })];
  const cell=value=>{
    let text=String(value);
    if(typeof value==='string' && /^[\s]*[=+@-]/.test(text))text="'"+text;
    return /[",\r\n]/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;
  };
  const csv='\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n');
  return saveExport(csv,'dayledger_'+kind+'_'+exportScope+'_'+dates[0]+'.csv','text/csv','export-status');
}
function setTmode(m){tmode=m;try{localStorage.setItem('dl_tmode',m)}catch(e){}renderSettings();render()}
function openSettings(){
  closeSettings();
  exportScope=view;
  preloadGoogle();
  const d=document.createElement('div');d.id='st';
  d.innerHTML='<div class="scrim" data-sx="close"></div><div class="sheet" id="stb"></div>';
  document.body.appendChild(d);renderSettings();
}
function closeSettings(){const d=$('st');if(d)d.remove()}
function renderSettings(){
  const sb=$('stb');if(!sb)return;
  const top=sb.scrollTop;
  sb.innerHTML=`<div class="grab"></div><div class="shd"><b>Settings</b><button type="button" class="link" data-sx="close">Done</button></div>
    <div class="sgh">Themes</div>
    <div class="themes">${THEMES.map(x=>`<button type="button" class="th${x[0]===curPal?' on':''}" data-th="${x[0]}"><i style="background:${x[2]}"></i><span>${x[1]}</span></button>`).join('')}</div>
    <div class="sgh">Time entry</div>
    <div class="segm">${['clock','wheel'].map(mode=>`<button type="button" class="${tmode===mode?'on':''}" data-tm="${mode}">${mode==='clock'?'Clock':'Wheel'}</button>`).join('')}</div>
    ${acctHTML()}
    <div class="sgh">Import existing entries</div>
    <div class="slist"><button class="srow" data-import="pick">Choose Day Ledger JSON</button>
    ${hasLocalBackup()?'<button class="srow" data-import="local">Review entries from this browser</button>':''}
    ${backupDraft?'<button class="srow" data-import="save">Import into Google Drive</button>':''}</div>
    <div class="msg" id="import-status" aria-live="polite">${esc(backupNotice)}</div>
    ${canDownloadExports?`<div class="sgh">Backup</div>
    <div class="slist"><button type="button" class="srow" data-download-backup>Download entries backup (JSON)</button></div>
    <div class="msg" id="download-status" aria-live="polite"></div>
    <div class="sgh">Export CSV</div>
    <div class="segm">${['day','week','month'].map(scope=>`<button type="button" class="${scope===exportScope?'on':''}" data-export-scope="${scope}">${scope[0].toUpperCase()+scope.slice(1)}</button>`).join('')}</div>
    <div class="slist"><button class="srow" data-export="entries">Entries CSV</button><button class="srow" data-export="summary">Category summary CSV</button></div>
    <div class="msg" id="export-status" aria-live="polite"></div>`:''}`;
  sb.scrollTop=top;
}
function setPal(p){
  curPal=Object.hasOwn(PAL,p)?p:'dark';
  document.documentElement.dataset.pal=curPal;
  try{localStorage.setItem('dl_pal',curPal)}catch(e){}
  rebuildCats();
  document.querySelectorAll('.th').forEach(b=>b.classList.toggle('on',b.dataset.th===curPal));
}
cats=Object.keys(PAL.dark).map(n=>({n}));
setPal((()=>{let p=null;try{p=localStorage.getItem('dl_pal')}catch(e){}return Object.hasOwn(PAL,p)?p:'dark'})());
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

render();
preloadGoogle();
if(android)void syncForeground(true);
