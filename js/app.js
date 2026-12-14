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
  try{const l=JSON.parse(localStorage.getItem('dl_cats'));if(Array.isArray(l))cats=l.filter(x=>x&&typeof x.n==='string'&&cleanName(x.n)===x.n&&x.n)}catch(e){}
  if(!cats.length)cats=Object.keys(PAL.dark).map(n=>({n}));
  if(!cats.some(x=>x.n==='Other'))cats.push({n:'Other'});
}
function saveCats(){try{localStorage.setItem('dl_cats',JSON.stringify(cats))}catch(e){}}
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
const t12=m=>{const h=Math.floor(m/60);return{h:h%12||12,m:m%60,p:h>=12?1:0}};
const fmtT=m=>{const t=t12(m);return t.h+':'+pad(t.m)+' '+(t.p?'PM':'AM')};
const fmtR=(s,e)=>{const a=t12(s),b=t12(e);return a.p===b.p?a.h+':'+pad(a.m)+' – '+fmtT(e):fmtT(s)+' – '+fmtT(e)};

function days(){
  const d=new Date(cur),out=[];
  if(view==='day')return[key(d)];
  if(view==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7));for(let i=0;i<7;i++){out.push(key(d));d.setDate(d.getDate()+1)}return out}
  const m=d.getMonth();d.setDate(1);while(d.getMonth()===m){out.push(key(d));d.setDate(d.getDate()+1)}return out;
}
const forDay=k=>entries.filter(e=>e.d===k).sort((a,b)=>a.s-b.s);
function totals(ks){const t={};CN.forEach(c=>t[c]=0);entries.filter(e=>ks.includes(e.d)).forEach(e=>t[e.c]+=e.e-e.s);return t}
const sum=t=>Object.values(t).reduce((a,b)=>a+b,0);

async function persist(){
  try{localStorage.setItem('daytracker',JSON.stringify(entries));localStorage.setItem('daytracker_phone',JSON.stringify(phone))}catch(e){}
}
function setSync(){
  let b=null;try{b=localStorage.getItem('dl_lastbackup')}catch(e){}
  let t='Stored on this device · no backup yet';
  if(b){const full=b.length>10,d=new Date(full?b:b+'T00:00');
    t=isNaN(d)?'Last backup: '+b:'Last backup: '+d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})+(full?', '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'')}
  $('sync').textContent=t;
}
function init(){
  try{const l=localStorage.getItem('daytracker');if(l)entries=JSON.parse(l);const lp=localStorage.getItem('daytracker_phone');if(lp)phone=JSON.parse(lp)}catch(e){}
  setSync();render();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
}

function donut(t,cap){
  const tot=sum(t),R=48,C=2*Math.PI*R,cs=CN.filter(c=>t[c]);
  let off=0,segs='';
  cs.forEach((c,i)=>{const l=t[c]/tot*C,d=Math.max(.6,l-(cs.length>1?1.8:0));
    segs+=`<circle class="seg" r="${R}" cx="60" cy="60" transform="rotate(-90 60 60)" style="--i:${i};--C:${C.toFixed(2)};stroke:${CATS[c]};stroke-dasharray:${d.toFixed(2)} ${(C-d).toFixed(2)};stroke-dashoffset:${(-off).toFixed(2)}"/>`;off+=l});
  const mid=tot?`<b>${dur(tot).trim()}</b><span>${cap?Math.round(tot/14.4)+'% '+cap:'logged'}</span>`:'<b>0m</b><span>Nothing logged yet</span>';
  const leg=cs.slice().sort((a,b)=>t[b]-t[a]).map(c=>`<div class="lg"><i style="background:${CATS[c]}"></i><span class="ln">${c}</span><span class="lt">${dur(t[c]).trim()}</span><span class="lp">${Math.round(t[c]/tot*100)}%</span></div>`).join('');
  return`<div class="donut"><div class="ringw"><svg viewBox="0 0 120 120" role="img" aria-label="Category split"><circle class="trk" r="${R}" cx="60" cy="60"/>${segs}</svg><div class="ringc">${mid}</div></div>${tot?`<div class="leg">${leg}</div>`:''}</div>`;
}
function stats(ks,t){
  const ph=ks.reduce((a,k)=>a+pTot(k),0),tot=sum(t),act=ks.filter(k=>forDay(k).length).length;
  const top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  return`<div class="stats"><div><b>${dur(tot)||'0m'}</b><span>logged</span></div><div><b>${act}/${ks.length}</b><span>days with entries</span></div>${act?`<div><b>${dur(Math.round(tot/act))}</b><span>avg per active day</span></div>`:''}${tot?`<div><b>${top}</b><span>top category</span></div>`:''}${t['Social Media']?`<div><b>${dur(t['Social Media'])}</b><span>social media (procrastination)</span></div>`:''}</div>`;
}
/* ---------- iOS-style time wheels ---------- */
const wcol=(w,c)=>document.querySelector('.wheel[data-w="'+w+'"] .wcol[data-col="'+c+'"]');
function wheelRead(w){
  const g=c=>{const el=wcol(w,c);return el?Math.round(el.scrollTop/WH):0};
  return(((Math.min(11,g('h'))+1)%12)+(Math.min(1,g('p'))?12:0))*60+Math.min(59,g('m'));
}
function paintCol(c){
  const i=Math.round(c.scrollTop/WH);
  Array.prototype.forEach.call(c.children,(x,j)=>{const d=String(Math.min(3,Math.abs(j-i)));if(x.dataset.d!==d)x.dataset.d=d});
}
function wheelSet(w,m){
  const t=t12(m),idx={h:t.h-1,m:t.m,p:t.p};
  ['h','m','p'].forEach(c=>{const el=wcol(w,c);if(el){el.scrollTop=idx[c]*WH;paintCol(el)}});
}
function paintTimes(){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  const s=tm(fs.value),e=tm(fe.value),ok=e>s,d=$('dur');
  $('ts').textContent=fmtT(s);$('te').textContent=fmtT(e);
  d.textContent=ok?dur(e-s).trim():'End must be after start';d.classList.toggle('bad',!ok);
}
function setTimeVal(w,m,fromWheel){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  m=Math.max(0,Math.min(1439,Math.round(m)));
  let s=tm(fs.value),e=tm(fe.value);
  if(w==='s'){const d=e-s;s=m;if(d>0)e=Math.min(1439,m+d)}else e=m;   /* moving Start keeps the duration, like iOS Calendar */
  fs.value=hm(s);fe.value=hm(e);paintTimes();
  if(!fromWheel)wheelSet(w,w==='s'?s:e);
  if(w==='s')wheelSet('e',e);
}
function bump(id){const el=$(id);if(!el)return;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
function initForm(){
  const f=$('fs'),card=f&&f.closest('.card');if(!card||card.dataset.ready)return;
  card.dataset.ready='1';wheelSet('s',tm($('fs').value));wheelSet('e',tm($('fe').value));paintTimes();
}
const wheelHTML=w=>`<div class="wheel" data-w="${w}"><div class="wsel"></div>`+
  `<div class="wcol" data-col="h">${Array.from({length:12},(_,i)=>`<div class="wi">${i+1}</div>`).join('')}</div>`+
  `<div class="wcol" data-col="m">${Array.from({length:60},(_,i)=>`<div class="wi">${pad(i)}</div>`).join('')}</div>`+
  `<div class="wcol" data-col="p"><div class="wi">AM</div><div class="wi">PM</div></div></div>`;

function form(k){
  const ex=editId&&entries.find(e=>e.id===editId);
  const list=forDay(k),last=list.length?list[list.length-1].e:540;
  const s=ex?ex.s:Math.min(last,1438),e=ex?ex.e:Math.min(last+60,1439),c=ex?ex.c:defCat();
  const fk=[k,editId||'',list.length,last,CN.join(','),defCat(),msg].join('|');
  return`<div class="card" data-fk="${esc(fk)}"><h2>${ex?'Edit entry':'Add entry'}</h2>
    <div class="tgrp" id="tg" data-open="">
      <button type="button" class="trow" data-tr="s"><span class="tl">Starts</span><span class="tv" id="ts">${fmtT(s)}</span></button>
      <div class="wrapx"><div class="wrapin">${wheelHTML('s')}</div></div>
      <button type="button" class="trow" data-tr="e"><span class="tl">Ends</span><span class="tv" id="te">${fmtT(e)}</span></button>
      <div class="wrapx"><div class="wrapin">${wheelHTML('e')}</div></div>
      <div class="trow static"><span class="tl">Duration</span><span class="tv" id="dur">${e>s?esc(dur(e-s).trim()):'End must be after start'}</span></div>
    </div>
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
function dayTiles(t){
  const tot=sum(t),top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  const it=[['Top category',tot?top:'–'],['Unlogged',dur(1440-tot).trim()||'0m']];
  if(t['Social Media'])it.push(['Social media',dur(t['Social Media']).trim()]);
  return`<div class="tiles">${it.map(x=>`<div class="tile"><b>${esc(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div>`;
}
function dayView(k){
  const list=forDay(k),t=totals([k]),isT=k===key(new Date()),n=new Date(),nowM=n.getHours()*60+n.getMinutes();
  const strip=list.map(e=>`<i title="${e.c}" style="left:${e.s/14.4}%;width:${(e.e-e.s)/14.4}%;background:${CATS[e.c]}"></i>`).join('')+(isT?`<u class="now" style="left:${nowM/14.4}%"></u>`:'');
  const rows=list.length?list.map(e=>`<div class="row${e.id===justAdded?' new':''}" data-edit="${e.id}"><div class="dot" style="background:${CATS[e.c]}"></div><div class="m"><b>${e.c}</b><small>${fmtR(e.s,e.e)}${e.n?' · '+esc(e.n):''}</small></div><div class="d">${dur(e.e-e.s)}</div><button class="x" data-del="${e.id}" aria-label="Delete">×</button></div>`).join(''):'<div class="empty">No entries yet. Add your first block above.</div>';
  return form(k)
    +`<div class="card"><div class="chd"><h2>${isT?'Today’s split':'Day split'}</h2></div>${donut(t,'of the day')}${dayTiles(t)}</div>`
    +`<div class="card"><div class="chd"><h2>History</h2><span class="cnt">${list.length?list.length+(list.length>1?' entries':' entry'):''}</span></div><div class="strip${freshDay?' in':''}">${strip}</div><div class="scale"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div><div class="hlist">${rows}</div></div>`;
}
function tableHTML(ks,t){
  const cs=CN.filter(c=>t[c]);if(!cs.length)return'';
    const tk=key(new Date()),dts=ks.map(k=>totals([k])),mx={};
  cs.forEach(c=>mx[c]=Math.max(...dts.map(x=>x[c])));
  const head=`<tr><th class="sticky">Day</th>${cs.map(c=>`<th><i style="background:${CATS[c]}"></i>${c}</th>`).join('')}<th>Total</th></tr>`;
  const body=ks.map((k,i)=>{const dt=dts[i],d=pk(k);
    return`<tr data-go="${k}"${k===tk?' class="today"':''}><td class="sticky">${fmt(d,{weekday:'short'})} ${d.getDate()}</td>${cs.map(c=>dt[c]?`<td><span class="pill" style="--cc:${CATS[c]};--r:${(dt[c]/mx[c]).toFixed(3)}">${dur(dt[c])}</span></td>`:'<td class="z">–</td>').join('')}<td><b>${sum(dt)?dur(sum(dt)):'–'}</b></td></tr>`}).join('');
  const foot=`<tr><td class="sticky">Total</td>${cs.map(c=>`<td><b>${dur(t[c])}</b></td>`).join('')}<td><b>${dur(sum(t))}</b></td></tr>`;
  return`<div class="tbl"><table><thead>${head}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div>`;
}
function tableCard(ks,t){
  const h=tableHTML(ks,t);if(!h)return'';
  return`<div class="card"><div class="chd"><h2>Day-by-day table</h2><button class="btn sm" data-fs>⤢ Full screen</button></div>${h}<div class="msg">Tap a row to open that day. Shading marks your busiest day for each category.</div></div>`;
}
function openFs(){
  const ks=days(),h=tableHTML(ks,totals(ks));if(!h)return;closeFs();
  const d=document.createElement('div');d.id='fs';d.className='fsov';
  if(innerHeight>innerWidth&&innerWidth<700)d.classList.add('rot');
  d.innerHTML=`<div class="fsbar"><div><b>${esc($('label').textContent)}</b><small>Turn your phone sideways · tap a row to open that day</small></div><div class="fsbtns"><button class="btn sm" data-fsr>⟳ Rotate</button><button class="btn pri sm" data-fsx>Done</button></div></div><div class="fsb">${h}</div>`;
  document.body.appendChild(d);document.body.style.overflow='hidden';
}
function closeFs(){const d=$('fs');if(d)d.remove();document.body.style.overflow=''}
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
function exportCard(){
  return`<div class="card"><h2>Export this ${view} for analysis</h2><div class="exp"><button class="btn" data-x="entries">⬇ Entries (CSV)</button><button class="btn" data-x="summary">⬇ Summary by category (CSV)</button><button class="btn" data-x="phone">⬇ Phone usage (CSV)</button></div><div class="msg" id="xmsg"></div></div>`;
}

let lastView=-1,lastSig='',freshDay=true,justAdded=null;
function render(){
  const ks=days(),a=pk(ks[0]),b=pk(ks[ks.length-1]);
  $('label').textContent=view==='day'?fmt(a,{weekday:'short',day:'numeric',month:'short'}):view==='week'?fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'}):fmt(a,{month:'long',year:'numeric'});
  document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x.dataset.v===view));
  $('tabs').style.setProperty('--i',['day','week','month'].indexOf(view));
  const host=$('app'),sig=view+'|'+ks[0];freshDay=sig!==lastSig;lastSig=sig;
  const html=(view==='day'?dayView(ks[0]):view==='week'?weekView(ks):monthView(ks))+exportCard()+backupCard();
  if(lastView===['day','week','month'].indexOf(view)&&host.children.length){
    /* beta: patch only the cards that changed instead of rebuilding everything */
    const tpl=document.createElement('template');tpl.innerHTML=html;const nk=Array.from(tpl.content.children),ok=Array.from(host.children);
    if(nk.length===ok.length){nk.forEach((n,i)=>{if(n.dataset.fk&&ok[i].dataset.fk===n.dataset.fk)return;if(ok[i].outerHTML!==n.outerHTML)ok[i].replaceWith(n)})}else host.innerHTML=html;
  }else host.innerHTML=html;
  $('today').classList.toggle('ontoday',ks.includes(key(new Date())));
  lastView=['day','week','month'].indexOf(view);
  initForm();justAdded=null;
}

function csv(rows){return'\ufeff'+rows.map(r=>r.map(v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n')}
async function exportCsv(kind){
  const ks=days(),tag=view==='day'?ks[0]:view==='week'?ks[0]+'_to_'+ks[6]:ks[0].slice(0,7);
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
  try{await dl.save({filename:`timetracker_${kind}_${view}_${tag}.csv`,data:csv(rows)});x.textContent='Saved.'}
  catch(e){x.textContent=e&&e.code==='declined'?'Download cancelled.':'Couldn’t save the file.'}
}

function saveEntry(quiet){
  const s=tm($('fs').value||'00:00'),e=tm($('fe').value||'00:00'),k=key(cur);
  if(!(e>s)){msg='End time must be after start time. Split overnight blocks (e.g. sleep) at midnight.';return render()}
  const o=forDay(k).find(x=>x.id!==editId&&x.s<e&&x.e>s);
  const rec={id:editId||Date.now().toString(36)+Math.random().toString(36).slice(2,6),d:k,s,e,c:$('fc').value,n:$('fn').value.trim()};
  entries=entries.filter(x=>x.id!==editId);entries.push(rec);selNew=null;justAdded=rec.id;
  msg=o?`Saved. Note: overlaps with ${o.c} (${hm(o.s)}–${hm(o.e)}).`:'Saved.';editId=null;persist();if(quiet){const m=$('msg');if(m)m.textContent=msg;return true}render();
}
let saving=false;
async function celebrateSave(b){
  if(saving)return;
  const valid=tm($('fe').value||'00:00')>tm($('fs').value||'00:00');
  if(!valid||editId)return saveEntry();
  saving=true;
  const label=b.textContent,bg=b.style.background,col=b.style.color,tr=b.style.transition;
  saveEntry(true);render();b=$('save')||b;
  b.style.transition='background .35s ease,color .35s ease,transform .35s cubic-bezier(.3,1.4,.5,1)';
  b.style.background='#30d158';b.style.color='#06210f';b.style.transform='scale(1.04)';b.textContent='✓ Added';
  setTimeout(()=>{b.style.transform=''},180);
  setTimeout(()=>{b.style.background=bg;b.style.color=col;b.textContent=label;setTimeout(()=>{b.style.transition=tr;saving=false},360)},1100);
}
function move(n){
  if(view==='month'){cur.setDate(1);cur.setMonth(cur.getMonth()+n)}else cur.setDate(cur.getDate()+(view==='week'?7*n:n));
  editId=null;msg='';render();
}
document.addEventListener('click',ev=>{
  const t=ev.target;
  if(t.matches&&t.matches('input[type="time"]')&&t.showPicker){try{t.showPicker()}catch(_){}}
  if(t.id==='save')return celebrateSave(t);
  if(t.id==='cancel'){editId=null;msg='';return render()}
  const del=t.closest('[data-del]');
  if(del){
    const id=del.dataset.del,row=del.closest('.row');if(row&&row.classList.contains('out'))return;
    const go=()=>{entries=entries.filter(x=>x.id!==id);if(editId===id)editId=null;msg='Deleted.';persist();render()};
    if(row&&!matchMedia('(prefers-reduced-motion:reduce)').matches){row.classList.add('out');setTimeout(go,230)}else go();
    return;
  }
  const ed=t.closest('[data-edit]');
  if(ed){editId=ed.dataset.edit;msg='';render();return window.scrollTo({top:0,behavior:'smooth'})}
  const go=t.closest('[data-go]');
  if(go){closeFs();cur=pk(go.dataset.go);view='day';return render()}
  if(t.closest('[data-fs]'))return openFs();
  if(t.closest('[data-fsx]'))return closeFs();
  if(t.closest('[data-fsr]')){$('fs').classList.toggle('rot');return}
  if(t.closest('[data-cm]'))return openCats();
  const cx=t.closest('[data-cx]');if(cx){if(cx.dataset.cx==='add')return addCat();closeCats();return render()}
  const cd=t.closest('[data-cdel]');if(cd)return delCat(+cd.dataset.cdel);
  const cc=t.closest('[data-cc]');if(cc){newColor=cc.dataset.cc;return renderSheet()}
  const bk=t.closest('[data-b]');if(bk)return bk.dataset.b==='save'?doBackup():$('rf').click();
  const ql=t.closest&&t.closest('[data-ql]');if(ql){const f=$('fs');if(f&&f.value){setTimeVal('e',tm(f.value)+Number(ql.dataset.ql));bump('te')}return}
  const tr=t.closest('[data-tr]');if(tr){const g=$('tg'),w=tr.dataset.tr;g.dataset.open=g.dataset.open===w?'':w;if(g.dataset.open){const m=tm($(w==='s'?'fs':'fe').value);requestAnimationFrame(()=>wheelSet(w,m))}return}
  const wi=t.closest('.wi');if(wi){const c=wi.parentElement;c.scrollTo({top:Array.from(c.children).indexOf(wi)*WH,behavior:'smooth'});return}
  const ch=t.closest('[data-c]');if(ch){$('fc').value=ch.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===ch));return}
  if(t.id==='psave'){const k=key(cur),p=phone[k]||{t:0,apps:[]};p.t=(+$('ph').value||0)*60+(+$('pm').value||0);phone[k]=p;persist();return render()}
  if(t.id==='padd'){const n=$('an').value.trim(),m=Math.round(+$('am').value);if(!n||!(m>0))return;const k=key(cur),p=phone[k]||{t:0,apps:[]};p.apps=p.apps||[];p.apps.push({n,m,s:$('as').checked});phone[k]=p;persist();return render()}
  const pd=t.closest('[data-pdel]');if(pd){const k=key(cur);phone[k].apps.splice(+pd.dataset.pdel,1);persist();return render()}
  const pb=t.closest('#pal button');if(pb)return setPal(pb.dataset.p);
  const x=t.closest('[data-x]');if(x)return exportCsv(x.dataset.x);
  const v=t.closest('#tabs button');if(v){view=v.dataset.v;editId=null;msg='';render()}
});
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('today').onclick=()=>{cur=new Date();cur.setHours(12,0,0,0);editId=null;msg='';render()};
function setPal(p){
  curPal=PAL[p]?p:'dark';
  document.documentElement.dataset.pal=curPal;
  try{localStorage.setItem('dl_pal',curPal)}catch(e){}
  rebuildCats();
  document.querySelectorAll('#pal button').forEach(b=>b.classList.toggle('on',b.dataset.p===curPal));
}
loadCats();setPal((()=>{let p=null;try{p=localStorage.getItem('dl_pal')}catch(e){}return PAL[p]?p:'dark'})());
function backupCard(){return`<div class="card"><h2>Backup &amp; restore</h2><div class="exp"><button class="btn" data-b="save">⬇ Save backup</button><button class="btn" data-b="load">⬆ Restore from file</button></div><input type="file" id="rf" accept=".json,application/json" hidden><div class="msg" id="bmsg">Your data lives only on this phone. Save a backup now and then (to Drive, or send it to yourself).</div></div>`}
async function doBackup(){const d=key(new Date());try{await DL.save({filename:`dayledger_backup_${d}.json`,data:JSON.stringify({app:'dayledger',v:2,entries,phone,cats})});localStorage.setItem('dl_lastbackup',new Date().toISOString())}catch(e){}setSync();$('bmsg').textContent='Backup file created. Check your Downloads and keep a copy somewhere safe.'}
document.addEventListener('change',async ev=>{
  if(ev.target.id!=='rf')return;const f=ev.target.files[0];if(!f)return;
  try{
    const j=JSON.parse(await f.text());if(!j||!Array.isArray(j.entries))throw 0;
    (Array.isArray(j.cats)?j.cats:[]).forEach(x=>{if(!x||typeof x.n!=='string')return;const n=cleanName(x.n);if(!n||cats.some(c=>c.n.toLowerCase()===n.toLowerCase()))return;const o={n};if(typeof x.c==='string'&&/^#[0-9a-f]{6}$/i.test(x.c))o.c=x.c;else if(!PAL.dark[n])o.c='#8E8E93';cats.splice(cats.findIndex(c=>c.n==='Other'),0,o)});
    saveCats();rebuildCats();
    const have=new Set(entries.map(e=>e.id));let n=0;
    j.entries.forEach(e=>{if(e&&typeof e.id==='string'&&!have.has(e.id)&&typeof e.s==='number'&&typeof e.e==='number'&&e.e>e.s&&/^\d{4}-\d\d-\d\d$/.test(e.d)){entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c:CN.includes(e.c)?e.c:'Other',n:String(e.n||'').slice(0,120)});n++}});
    if(j.phone&&typeof j.phone==='object')Object.keys(j.phone).forEach(k=>{const p=j.phone[k];if(!/^\d{4}-\d\d-\d\d$/.test(k)||phone[k]||!p||typeof p!=='object')return;phone[k]={t:Math.max(0,Math.round(+p.t)||0),apps:(Array.isArray(p.apps)?p.apps:[]).filter(a=>a&&typeof a.n==='string'&&+a.m>0).map(a=>({n:a.n.slice(0,40),m:Math.round(+a.m),s:!!a.s}))}});
    persist();render();$('bmsg').textContent='Restored '+n+' new entries.';
  }catch(err){$('bmsg').textContent='That file isn’t a Day Ledger backup.'}
});
addEventListener('resize',()=>{const d=$('fs');if(d&&innerWidth>innerHeight)d.classList.remove('rot')});
document.addEventListener('scroll',ev=>{
  const c=ev.target;if(!c||!c.classList||!c.classList.contains('wcol')||c._r)return;
  c._r=requestAnimationFrame(()=>{c._r=0;paintCol(c);const w=c.closest('.wheel').dataset.w;setTimeVal(w,wheelRead(w),true)});
},{capture:true,passive:true});
let tx=0,ty=0,tt=0,tok=false;
document.addEventListener('touchstart',e=>{const p=e.touches[0];tx=p.clientX;ty=p.clientY;tt=Date.now();tok=e.touches.length===1&&!e.target.closest('.tbl,input,.sheet,.scrim,.fsov,.wheel')&&tx>24&&tx<innerWidth-24},{passive:true});
document.addEventListener('touchend',e=>{
  if(!tok)return;tok=false;const p=e.changedTouches[0],dx=p.clientX-tx,dy=p.clientY-ty;
  if(Date.now()-tt>700||Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.6)return;
  const V=['day','week','month'],i=V.indexOf(view)+(dx<0?1:-1);if(i<0||i>2)return;
  view=V[i];editId=null;msg='';render();try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
},{passive:true});

init();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));