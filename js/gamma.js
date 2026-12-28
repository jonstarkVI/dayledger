/* Gamma theme: new Day screen, entry sheet and swipe actions.
   Beta and Aurora never run the layout code here. */
const gam=()=>curPal==='gamma';
const nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};

function gamWeek(k){
  const d=pk(k);d.setDate(d.getDate()-((d.getDay()+6)%7));
  let h='';
  for(let i=0;i<7;i++){const x=key(d);h+=`<button type="button" class="${x===k?'on':''}${x===key(new Date())?' td':''}" data-go="${x}" aria-label="${fmt(d,{weekday:'long',day:'numeric',month:'long'})}">${fmt(d,{weekday:'short'})}<b>${d.getDate()}</b></button>`;d.setDate(d.getDate()+1)}
  return`<div class="ewk">${h}</div>`;
}
/* 24-hour dial: midnight at the top, one full turn is one day */
function gamDial(k,list){
  const td=key(new Date()),isT=k===td,past=isT?nowMin():(k<td?1440:0);
  const arc=(cls,s,len,extra)=>`<circle class="${cls}" r="50" cx="60" cy="60" pathLength="1440" transform="rotate(-90 60 60)" stroke-dasharray="${len} ${1440-len}" stroke-dashoffset="${-s}" ${extra||''}/>`;
  let h='<circle class="dtrk" r="50" cx="60" cy="60"/>',end=0;
  list.concat({s:past,e:past}).forEach(e=>{const to=Math.min(e.s,past);if(to-end>=30)h+=arc('egap',end+3,to-end-6,`data-gs="${end}" data-ge="${to}" role="button" tabindex="0" aria-label="Empty ${fmtR(end,to)}. Add entry"`);end=Math.max(end,e.e)});
  let drawn=0;
  list.forEach(e=>{const s=Math.max(e.s,drawn);drawn=Math.max(drawn,e.e);if(e.e>s)h+=arc('dseg',s,Math.max(2,e.e-s-3),`style="stroke:${CATS[e.c]}" data-edit="${e.id}" role="button" tabindex="0" aria-label="Edit ${e.c}, ${fmtR(e.s,e.e)}"`)});
  h+=[['12 am',60,24],['6 am',92,62],['12 pm',60,99],['6 pm',28,62]].map(x=>`<text x="${x[1]}" y="${x[2]}">${x[0]}</text>`).join('');
  if(isT)h+=`<line class="dnow" x1="60" y1="1" x2="60" y2="19" transform="rotate(${past/4} 60 60)"/>`;
  return`<svg class="dial" viewBox="0 0 120 120" role="group" aria-label="24 hour view">${h}</svg>`;
}
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.dial [role=button]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
});
function gamTimeline(k,list){
  const isT=k===key(new Date()),past=isT?nowMin():(k<key(new Date())?1440:0),pc=m=>(m/14.4).toFixed(2)+'%';
  let gaps='',end=0;
  list.concat({s:past,e:past}).forEach(e=>{const to=Math.min(e.s,past);if(to-end>=30)gaps+=`<button type="button" class="egap" data-gs="${end}" data-ge="${to}" style="left:${pc(end)};width:${pc(to-end)}" aria-label="Empty ${fmtR(end,to)}. Add entry"></button>`;end=Math.max(end,e.e)});
  let drawn=0;   /* overlapping entries are trimmed so colours never paint over each other */
  const blocks=list.map(e=>{const s=Math.max(e.s,drawn);drawn=Math.max(drawn,e.e);return e.e>s?`<i style="left:${pc(s)};width:${pc(e.e-s)};background:${CATS[e.c]}"></i>`:''}).join('');
  return`<div class="card"><div class="chd"><h2>Timeline</h2><span class="cnt">${isT?'Now '+fmtT(past):''}</span></div><div class="etl"><span class="epast" style="width:${pc(past)}"></span>${blocks}${gaps}${isT?`<u style="left:${pc(past)}"></u>`:''}</div><div class="scale"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div></div>`;
}
const PEN='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
function gamDay(k){
  const list=forDay(k),t=totals([k]);
  const rows=list.map(e=>`<div class="esw" data-id="${e.id}"><span class="el">Repeat</span><span class="er">Delete</span><div class="erow${e.id===justAdded?' new':''}"><i style="background:${CATS[e.c]}"></i><div><b>${e.c}</b><small>${fmtR(e.s,e.e)}${e.n?' · '+esc(e.n):''}</small></div><span>${dur(e.e-e.s)}</span><button type="button" data-edit="${e.id}" aria-label="Edit ${e.c}">${PEN}</button></div></div>`).join('')||'<div class="empty">No entries yet. Tap + to add one.</div>';
  return gamWeek(k)
    +`<div class="card edonut">${donut(t).replace(/<svg[\s\S]*?<\/svg>/,()=>gamDial(k,list))}</div>`
    +gamTimeline(k,list)
    +`<div class="card${freshDay?' fresh':''}"><div class="chd"><h2>History</h2><span class="cnt">${list.length?list.length+(list.length>1?' entries':' entry'):''}</span></div><div class="ehist" id="hlist">${rows}</div></div>`;
}

/* ---------- slim category bar that replaces the donut after scrolling ---------- */
const ebar=document.createElement('div');ebar.id='ebar';ebar.setAttribute('aria-hidden','true');document.body.appendChild(ebar);
function gamScroll(){
  const d=document.querySelector('.edonut');
  ebar.classList.toggle('show',!!d&&gam()&&view==='day'&&d.getBoundingClientRect().bottom<150);
}
/* motion: the total rolls to its new value, the week strip slides in */
let gDay='',gTot=0,gWeek='',gRoll=0;
const gCalm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function gamMotion(){
  const k=key(cur),tot=sum(totals([k])),b=document.querySelector('.edonut .ringc b');
  const from=k===gDay?gTot:0;gDay=k;gTot=tot;
  if(b&&tot!==from&&!gCalm()){
    const id=++gRoll,t0=performance.now();
    const step=t=>{if(id!==gRoll)return;const p=Math.max(0,Math.min(1,(t-t0)/800)),v=Math.round(from+(tot-from)*(1-Math.pow(1-p,3)));b.textContent=dur(v).trim()||'0m';gamUnits();if(p<1)requestAnimationFrame(step)};
    step(t0);requestAnimationFrame(step);
  }
  const wk=document.querySelector('.ewk');
  if(wk){const m=wk.querySelector('button').dataset.go;if(gWeek&&m!==gWeek)wk.classList.add(m>gWeek?'from-r':'from-l');gWeek=m}
}
let gMore=false;
const todayBtn=document.createElement('button');todayBtn.id='etoday';todayBtn.type='button';todayBtn.textContent='Today';document.body.appendChild(todayBtn);
todayBtn.onclick=()=>{cur=new Date();render()};
function gamLegend(){
  const leg=document.querySelector('#app .donut .leg');if(!leg)return;
  const rows=leg.querySelectorAll('.lg');let b=leg.querySelector('.emore');
  if(rows.length<=6){if(b)b.remove();return}
  if(!b){b=document.createElement('button');b.type='button';b.className='emore';b.onclick=()=>{gMore=!gMore;gamLegend()};leg.appendChild(b)}
  rows.forEach((r,i)=>r.hidden=!gMore&&i>=6);
  b.textContent=gMore?'Show less':'+'+(rows.length-6)+' more';
}
/* the view name shows briefly after a switch, since the bottom line has no labels */
const vname=document.createElement('div');vname.id='evname';vname.setAttribute('role','status');document.body.appendChild(vname);
let gView='',gViewT=0;
function gamViewName(){
  if(gam()&&gView&&gView!==view){
    vname.textContent=view[0].toUpperCase()+view.slice(1);vname.classList.add('show');
    clearTimeout(gViewT);gViewT=setTimeout(()=>vname.classList.remove('show'),900);
  }
  gView=gam()?view:'';
}
function gamAfterRender(){
  gamViewName();
  todayBtn.hidden=!(gam()&&view==='day'&&key(cur)!==key(new Date()));
  if(gam())gamLegend();
  document.body.classList.toggle('eday',gam()&&view==='day');
  if(gam()&&view==='day'){
    const t=totals([key(cur)]),tot=sum(t),cs=CN.filter(c=>t[c]).sort((a,b)=>t[b]-t[a]);
    ebar.innerHTML=`<b>${$('label').textContent}</b><div class="eb">${cs.map(c=>`<i style="flex:${t[c]};background:${CATS[c]}"></i>`).join('')}</div><div class="ep">${cs.slice(0,5).map(c=>`<span><i style="background:${CATS[c]}"></i>${Math.round(t[c]/tot*100)}%</span>`).join('')}</div>`;
  }
  if(gam()&&view==='day')gamMotion();else gDay='';
  gamPolish();gamUnits();gamScroll();gamRefresh();
}
addEventListener('scroll',gamScroll,{passive:true});

/* ---------- entry sheet (reuses the normal entry form) ---------- */
function closeSheet(){const d=$('es');if(d)d.remove();editId=null;msg=''}
function fillSheet(){
  const k=key(cur),ex=editId&&entries.find(e=>e.id===editId),b=$('esb');
  b.innerHTML='<div class="grab"></div>'+form(k)+(ex?`<button type="button" class="btn edel" data-del="${ex.id}">Delete entry</button>`:'')+'<button type="button" class="link" data-esx aria-label="Close">×</button>';
  b.dataset.cats=CN.join('|');initForm();
  /* show the five most used categories (plus the selected one), the rest behind More */
  const n={};entries.forEach(e=>n[e.c]=(n[e.c]||0)+1);
  const top=CN.slice().sort((a,b)=>(n[b]||0)-(n[a]||0)).slice(0,5),chips=[...b.querySelectorAll('.chip[data-c]')];
  chips.forEach(c=>{c.classList.toggle('xtra',!top.includes(c.dataset.c));});
  if(chips.length>5){
    const m=document.createElement('button');m.type='button';m.className='chip';m.textContent='More';
    m.onclick=()=>{b.classList.remove('few');m.remove()};
    chips[chips.length-1].after(m);b.classList.add('few');
  }
}
function openSheet(preset){
  const old=$('es');if(old)old.remove();
  const d=document.createElement('div');d.id='es';d.innerHTML='<div class="scrim" data-esx></div><div class="sheet" id="esb"></div>';
  document.body.appendChild(d);fillSheet();
  if(editId)return;
  let p=preset||{};
  if(p.s==null&&key(cur)===key(new Date())){   /* default: from the last entry until now */
    const list=forDay(key(cur)),last=list.length?Math.max(...list.map(e=>e.e)):null;
    if(last!=null&&nowMin()>last)p={...p,s:last,e:nowMin()};
  }
  if(p.s!=null){$('fs').value=hm(p.s);$('fe').value=hm(p.e%1440);paintTimes()}
  if(p.c&&CN.includes(p.c)){$('fc').value=p.c;d.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===p.c))}
  if(p.n)$('fn').value=p.n;
}
function gamRefresh(){   /* categories changed while the sheet was open: redraw, keep what was typed */
  const b=$('esb');if(!b||b.dataset.cats===CN.join('|'))return;
  const v=['fs','fe','fc','fn'].map(i=>$(i).value);fillSheet();
  $('fs').value=v[0];$('fe').value=v[1];$('fn').value=v[3];if(CN.includes(v[2]))$('fc').value=v[2];
  b.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===$('fc').value));paintTimes();
}
function gamSave(){
  if(saveEntry(true)){const m=msg;closeSheet();msg=m;render();msg=''}
  else if($('msg'))$('msg').textContent=msg;
}
const fab=document.createElement('button');fab.id='efab';fab.type='button';fab.textContent='+';fab.setAttribute('aria-label','Add entry');document.body.appendChild(fab);
fab.onclick=()=>{editId=null;msg='';openSheet()};
function deleteWithUndo(id){
  const gone=entries.find(x=>x.id===id);if(!gone)return;
  entries=entries.filter(x=>x.id!==id);msg='';persist();render();undoToast(gone);
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;
  const g=t.closest('.egap');if(g){editId=null;msg='';return openSheet({s:+g.dataset.gs,e:+g.dataset.ge})}
  if(t.closest('[data-esx]')||t.closest('#es [data-del]'))closeSheet();
});

/* ---------- swipes: history rows, week strip, sheet ---------- */
let sw=null,swiped=-1e9;
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest)return;
  const row=e.target.closest('.esw'),wk=e.target.closest('.ewk'),sh=e.target.closest('#esb');
  if(row||wk||sh&&sh.scrollTop<=0&&!e.target.closest('.wheel,.clk,input'))sw={row,wk,sh,x:e.clientX,y:e.clientY,dx:0,dy:0,id:e.pointerId};
});
document.addEventListener('pointermove',e=>{
  if(!sw||e.pointerId!==sw.id)return;
  sw.dx=e.clientX-sw.x;sw.dy=e.clientY-sw.y;
  if(sw.row&&Math.abs(sw.dx)>10&&Math.abs(sw.dx)>Math.abs(sw.dy)){
    sw.row.classList.toggle('r',sw.dx>0);sw.row.classList.toggle('l',sw.dx<0);
    sw.row.querySelector('.erow').style.transform=`translateX(${Math.max(-120,Math.min(120,sw.dx))}px)`;
  }
});
function swipeEnd(e){
  if(!sw||e.pointerId!==sw.id)return;
  const{row,wk,sh,dx,dy}=sw;sw=null;
  const flat=Math.abs(dx)>Math.abs(dy)*1.4,ok=e.type==='pointerup';
  if(row){
    row.querySelector('.erow').style.transform='';row.classList.remove('r','l');
    if(Math.abs(dx)>10)swiped=e.timeStamp;
    if(!ok||!flat||Math.abs(dx)<80)return;
    const x=entries.find(v=>v.id===row.dataset.id);if(!x)return;
    if(dx<0)return deleteWithUndo(x.id);
    editId=null;msg='';return openSheet({c:x.c,n:x.n});
  }
  if(wk&&ok&&flat&&Math.abs(dx)>60){swiped=e.timeStamp;cur.setDate(cur.getDate()+(dx<0?7:-7));return render()}
  if(sh&&ok&&dy>90&&dy>Math.abs(dx)*1.4)closeSheet();
}
document.addEventListener('pointerup',swipeEnd);document.addEventListener('pointercancel',swipeEnd);
document.addEventListener('click',e=>{if(e.timeStamp-swiped<250&&e.target.closest&&e.target.closest('.esw,.ewk')){e.stopPropagation();e.preventDefault()}},true);

/* Week and Month polish (Gamma only) */
function gamPolish(){
  if(!gam())return;
  document.querySelectorAll('#app .stats>div').forEach(d=>d.classList.toggle('wide',d.querySelector('span').textContent==='social media'));
  if(view==='month')document.querySelectorAll('#app [role=button][data-go]:not(.lg)').forEach(c=>{
    const m=sum(totals([c.dataset.go])),lv=m?Math.min(4,1+Math.floor(m/360)):0;   /* steps at 6h, 12h, 18h */
    c.classList.add('gday','h'+lv);c.classList.toggle('now',c.dataset.go===key(new Date()));
  });
  document.querySelectorAll('#app .card .tbl').forEach(t=>{
    const f=()=>t.classList.toggle('more',t.scrollWidth-t.clientWidth-t.scrollLeft>4);t.onscroll=f;requestAnimationFrame(f);
  });
}

/* smaller, softer "h" and "m" beside the numbers */
function gamUnits(){
  if(!gam())return;
  document.querySelectorAll('#app .ringc b,#app .stats b,#app .erow>span,#app .lg .lt').forEach(el=>{
    if(!el.querySelector('small')&&/^[\dhm ]+$/.test(el.textContent))el.innerHTML=el.textContent.replace(/(\d)([hm])/g,'$1<small class="u">$2</small>');
  });
}