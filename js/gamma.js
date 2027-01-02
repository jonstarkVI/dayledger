/* Gamma theme: new Day screen, entry sheet and swipe actions.
   Beta and Aurora never run the layout code here. */
const gam=()=>true;   /* every theme uses the Gamma layout; themes differ only in colour */
const nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};

function gamWeek(k){
  const d=pk(k);d.setDate(d.getDate()-((d.getDay()+6)%7));
  let h='';
  for(let i=0;i<7;i++){const x=key(d);h+=`<button type="button" class="${x===k?'on':''}${x===key(new Date())?' td':''}" data-go="${x}" aria-label="${fmt(d,{weekday:'long',day:'numeric',month:'long'})}">${fmt(d,{weekday:'short'})}<b>${d.getDate()}</b></button>`;d.setDate(d.getDate()+1)}
  return`<div class="ewk">${h}</div>`;
}
/* 24-hour dial: midnight at the top, one full turn is one day */
function gamDial(k,list){
  if(document.documentElement.dataset.pal==='pop'&&typeof popDial==='function')return popDial(k,list);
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
const PEN='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
function gamDay(k){
  const list=forDay(k),t=totals([k]);
  /* History as a compact timeline (Option A): time + node on a rail, short blocks, thin one-line markers for free gaps */
  const hm12=m=>{const t=t12(m);return t.h+':'+pad(t.m)};
  const duH=m=>dur(m).trim().replace(/(\d+)([hm])/g,'$1<small class="u">$2</small>');
  const isToday=k===key(new Date()),nowM=nowMin();
  const gapRow=(a,b)=>'<div class="hgap"><span></span><div class="hrail"></div><button type="button" class="hg egap" data-gs="'+a+'" data-ge="'+b+'" aria-label="Free '+fmtR(a,b)+'. Add entry">'+dur(b-a).trim()+' free</button></div>';
  const nowRow='<div class="hnow" aria-label="Now"><span class="nt">'+hm12(nowM)+'</span><div class="hrail"><i></i></div><div class="nl"><span></span><b>Now '+fmtT(nowM)+'</b></div></div>';
  let rows='',prevEnd=null,nowDone=!isToday;
  list.forEach((e,ix)=>{
    if(prevEnd!=null&&e.s-prevEnd>=5){if(!nowDone&&nowM>=prevEnd&&nowM<e.s){rows+=nowRow;nowDone=true}rows+=gapRow(prevEnd,e.s)}
    if(!nowDone&&nowM<e.s){rows+=nowRow;nowDone=true}
    const t=t12(e.s),mins=Math.max(0,e.e-e.s),mh=50+Math.round(12*Math.min(1,mins/240));
    const inside=!nowDone&&nowM>=e.s&&nowM<e.e;
    const inNow=(inside?'<div class="hinow"><i></i><span></span><b>Now · '+fmtT(nowM)+'</b></div>':'');
    const hblk=e.tt
      ?'<div class="hblk tt-class" style="min-height:'+mh+'px"><div class="hr1"><span class="tt-title"><b>'+esc(e.c)+'</b><span class="tt-tag">Timetable</span></span><span class="hdu">'+duH(mins)+'</span></div><div class="hmeta">'+fmtR(e.s,e.e)+(e.n?' · <span class="nt">'+esc(e.n)+'</span>':'')+'</div>'+inNow+'</div>'
      :'<div class="hblk" style="min-height:'+mh+'px"><div class="hr1"><b>'+esc(e.c)+'</b><span class="hdu">'+duH(mins)+'</span></div><div class="hmeta">'+fmtR(e.s,e.e)+(e.n?' · <span class="nt">'+esc(e.n)+'</span>':'')+'</div>'+inNow+'</div>';
    rows+='<div class="esw htev'+(ix===0?' first':'')+(ix===list.length-1?' last':'')+'" data-id="'+e.id+'" style="--c:'+CATS[e.c]+'"><span class="el">Repeat</span><span class="er">Delete</span><div class="erow'+(e.id===justAdded?' new':'')+'"><div class="htt">'+hm12(e.s)+'<small>'+(t.p?'PM':'AM')+'</small></div><div class="hrail"><span class="hnode"><i data-cat="'+esc(e.c)+'" style="background:'+CATS[e.c]+'"></i></span></div>'+hblk+'<button type="button" class="hedit" data-edit="'+e.id+'" aria-label="Edit '+esc(e.c)+'">'+PEN+'</button></div></div>';
    if(inside)nowDone=true;
    prevEnd=prevEnd==null?e.e:Math.max(prevEnd,e.e);
  });
  if(list.length&&!nowDone){rows+=nowRow;nowDone=true}
  rows=rows||'<div class="empty">No entries yet. Tap + to add one.</div>';
  const strips=(typeof recapStripHTML==='function'?recapStripHTML(k):'')+(typeof repeatLastStripHTML==='function'?repeatLastStripHTML(k):'');
  return gamWeek(k)+strips
    +`<div class="card edonut">${donut(t).replace(/<svg[\s\S]*?<\/svg>/,()=>gamDial(k,list))}</div>`
    +`<div class="card${freshDay?' fresh':''} hcard"><div class="chd"><h2>History</h2><span class="cnt">${list.length?list.length+(list.length>1?' entries':' entry'):''}</span></div><div class="ehist htl" id="hlist">${rows}</div></div>`;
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
    const id=++gRoll,t0=performance.now(),len=booting?320:400;let shown='';
    const step=t=>{if(id!==gRoll)return;const p=Math.max(0,Math.min(1,(t-t0)/len)),v=Math.round(from+(tot-from)*(1-Math.pow(1-p,3))),x=dur(v).trim()||'0m';if(x!==shown){shown=x;b.innerHTML=unitHTML(x)}if(p<1)requestAnimationFrame(step)};
    step(t0);requestAnimationFrame(step);
  }
  const wk=document.querySelector('.ewk');
  if(wk){const m=wk.querySelector('button').dataset.go;if(gWeek&&m!==gWeek)wk.classList.add(m>gWeek?'from-r':'from-l');gWeek=m}
}
let gMore=false;
const todayBtn=document.createElement('button');todayBtn.id='etoday';todayBtn.type='button';todayBtn.hidden=true;todayBtn.textContent='Today';document.body.appendChild(todayBtn);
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
/* + and the view marks step aside while scrolling down, so they never sit on what you're reading */
let gY=0;
addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-gY)<8)return;document.body.classList.toggle('dock-away',gam()&&y>gY&&y>60);gY=y},{passive:true});
function gamDates(){
  const now=key(new Date());document.body.classList.toggle('efuture',gam()&&key(cur)>now);
  if(gam())document.querySelectorAll('.ewk [data-go]').forEach(b=>b.classList.toggle('fut',b.dataset.go>now));
}
function gamAfterRender(){
  document.getElementById('app').classList.toggle('qa-fresh',freshDay);
  document.body.classList.remove('dock-away');gamDates();
  gamExtras();
  gamViewName();
  todayBtn.hidden=!(gam()&&view==='day'&&key(cur)!==key(new Date()));document.body.classList.toggle('has-today',!todayBtn.hidden);
  if(gam())gamLegend();
  document.body.classList.toggle('eday',gam()&&view==='day');
  if(gam()&&view==='day'){
    const t=totals([key(cur)]),tot=sum(t),cs=CN.filter(c=>t[c]).sort((a,b)=>t[b]-t[a]);
    const eh=`<b>${$('label').textContent}</b><div class="eb">${cs.map(c=>`<i style="flex:${t[c]};background:${CATS[c]}"></i>`).join('')}</div><div class="ep">${cs.slice(0,5).map(c=>`<span><i style="background:${CATS[c]}"></i>${Math.round(t[c]/tot*100)}%</span>`).join('')}</div>`;
    if(ebar._h!==eh){ebar._h=eh;ebar.innerHTML=eh}
  }
  if(gam()&&view==='day')gamMotion();else gDay='';
  const dl=document.querySelector('#app .dial');if(dl&&!dl._h){dl._h=1;dl.addEventListener('touchmove',holdTouch,{passive:false})}
  gamPolish();gamUnits();gamScroll();gamRefresh();
  if(typeof drawTimer==='function')drawTimer();
}
addEventListener('scroll',gamScroll,{passive:true});

/* ---------- entry sheet (reuses the normal entry form) ---------- */
function closeSheet(){const d=$('es');if(d){if(typeof stopVoice==='function')stopVoice();d.remove()}editId=null;msg=''}
function fillSheet(){
  const k=key(cur),ex=editId&&entries.find(e=>e.id===editId),b=$('esb');
  b.innerHTML='<div class="grab"></div>'+form(k)+(ex?`<button type="button" class="btn edel" data-del="${ex.id}">Delete entry</button>`:'')+'<button type="button" class="link" data-esx aria-label="Close">×</button>';
  if(typeof entryRepeatHTML==='function'){const fr=b.querySelector('.frow');if(fr)fr.insertAdjacentHTML('beforebegin',entryRepeatHTML(ex))}
  b.dataset.cats=CN.join('|');initForm();
  if(!editId&&typeof mountTtFill==='function')mountTtFill(b,k);
  /* pinned ones come first (in pin order), then the rest by how often they are used */
  const n={};entries.forEach(e=>n[e.c]=(n[e.c]||0)+1);
  const pins=getPins('add'),rest=CN.filter(c=>!pins.includes(c)).sort((a,b)=>(n[b]||0)-(n[a]||0)),ord=[...pins,...rest];
  b.querySelectorAll('.chip[data-c]').forEach(c=>{c.style.order=ord.indexOf(c.dataset.c);c.classList.toggle('pinned',pins.includes(c.dataset.c))});
  applyAddPins();
}
/* With + sheet shortcuts pinned, the + sheet shows only those categories (Manage stays, to reach the others).
   The category already chosen stays visible too, so editing an entry, a timer, a swipe-copy or a voice pick
   with an unpinned category still shows it. A new entry whose default category is not pinned starts on the first pinned one. */
function applyAddPins(fresh){
  const b=$('esb');if(!b)return;
  const pins=getPins('add'),fc=$('fc');if(!fc)return;
  if(fresh&&!editId&&pins.length&&!pins.includes(fc.value)){fc.value=pins[0];b.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===fc.value))}
  b.querySelectorAll('.chip[data-c]').forEach(c=>{c.hidden=pins.length>0&&!pins.includes(c.dataset.c)&&c.dataset.c!==fc.value});
}
function openSheet(preset){
  const old=$('es');if(old){if(typeof stopVoice==='function')stopVoice();old.remove()}
  const d=document.createElement('div');d.id='es';d.innerHTML='<div class="scrim" data-esx></div><div class="sheet" id="esb"></div>';
  document.body.appendChild(d);fillSheet();
  if(editId)return;
  let p=preset||{};
  if(p.s==null&&key(cur)===key(new Date())){   /* default: from the last entry until now */
    const list=forDay(key(cur)),last=list.length?Math.max(...list.map(e=>e.e)):null;
    if(last!=null&&nowMin()>last)p={...p,s:last,e:nowMin()};
    else if(last!=null&&last>nowMin()&&nowMin()>0)p={...p,s:Math.max(0,nowMin()-60),e:nowMin()};   /* never suggest a time that hasn't happened */
  }
  if(p.len&&p.s!=null&&p.s+p.len<=1440)p={...p,e:p.s+p.len};
  if(p.s!=null){$('fs').value=hm(p.s);$('fe').value=hm(p.e%1440);paintTimes()}
  if(p.c&&CN.includes(p.c)){$('fc').value=p.c;d.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===p.c))}
  if(p.n)$('fn').value=p.n;
  applyAddPins(!(p.c&&CN.includes(p.c)));
}
function gamRefresh(){   /* categories changed while the sheet was open: redraw, keep what was typed */
  const b=$('esb');if(!b||b.dataset.cats===CN.join('|'))return;
  const v=['fs','fe','fc','fn'].map(i=>$(i).value);fillSheet();
  $('fs').value=v[0];$('fe').value=v[1];$('fn').value=v[3];if(CN.includes(v[2]))$('fc').value=v[2];
  b.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===$('fc').value));paintTimes();applyAddPins();
}
/* short confirmation after the sheet closes, since the form's own message goes away with it */
function savedToast(text){
  if(!text)return;
  const old=$('toast');if(old)old.remove();
  const d=document.createElement('div');d.id='toast';d.setAttribute('role','status');
  d.innerHTML='<span style="padding:10px 0">'+esc(text)+'</span>';
  document.body.appendChild(d);setTimeout(()=>{if(d.isConnected)d.remove()},text==='Saved.'?2200:4500);
}
function gamSave(){
  const wasEdit=!!editId;
  if(saveEntry(true)){const m=msg;closeSheet();msg=m;render();msg='';savedToast(m==='Saved.'?(wasEdit?'Changes saved.':'Saved.'):m)}
  else if($('msg'))$('msg').textContent=msg;
}
const fab=document.createElement('button');fab.id='efab';fab.type='button';fab.textContent='+';fab.setAttribute('aria-label','Add entry');document.body.appendChild(fab);
fab.onclick=()=>{editId=null;msg='';openSheet()};
function deleteWithUndo(id){
  const gone=entries.find(x=>x.id===id);if(!gone)return;
  entries=entries.filter(x=>x.id!==id);if(typeof noteTimetableSkip==='function')noteTimetableSkip(gone);msg='';persist();render();undoToast(gone);
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;
  const nd=t.closest('.hnode');if(nd&&!t.closest('[data-cat]')){const i=nd.querySelector('[data-cat]');if(i)return openCat(i.dataset.cat)}
  const hb=t.closest('.hblk');if(hb){const r=hb.closest('.esw');if(r&&entries.some(x=>x.id===r.dataset.id)){editId=r.dataset.id;msg='';return openSheet()}}
  const g=t.closest('.egap');if(g){editId=null;msg='';return openSheet({s:+g.dataset.gs,e:+g.dataset.ge})}
  if(t.closest('[data-esx]')||t.closest('#es [data-del]'))closeSheet();
});

/* ---------- swipes: history rows, week strip, sheet ---------- */
let sw=null,swiped=-1e9;
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest)return;
  const row=e.target.closest('.esw'),wk=e.target.closest('.ewk');
  if(row||wk)sw={row,wk,x:e.clientX,y:e.clientY,dx:0,dy:0,id:e.pointerId};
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
  const{row,wk,dx,dy}=sw;sw=null;
  const flat=Math.abs(dx)>Math.abs(dy)*1.4,ok=e.type==='pointerup';
  if(row){
    row.querySelector('.erow').style.transform='';row.classList.remove('r','l');
    if(Math.abs(dx)>10)swiped=e.timeStamp;
    if(!ok||!flat||Math.abs(dx)<80)return;
    const x=entries.find(v=>v.id===row.dataset.id);if(!x)return;
    if(dx<0)return deleteWithUndo(x.id);
    editId=null;msg='';return openSheet({c:x.c,n:x.n,len:x.e-x.s});
  }
  if(wk&&ok&&flat&&Math.abs(dx)>60){swiped=e.timeStamp;cur.setDate(cur.getDate()+(dx<0?7:-7));return render()}
}
/* every sheet closes with a swipe down from its top */
let pull=null;
document.addEventListener('touchstart',e=>{
  pull=null;if(e.touches.length!==1||!e.target.closest)return;
  const sh=e.target.closest('.sheet');if(!sh||sh.scrollTop>0||e.target.closest('.wheel,.clk,input,textarea,select,.tt-fillwrap'))return;
  const p=e.touches[0];pull={sh,x:p.clientX,y:p.clientY,dx:0,dy:0};
},{passive:true});
function pullMove(e){
  if(!pull)return;const p=e.touches[0];pull.dx=p.clientX-pull.x;pull.dy=p.clientY-pull.y;
  if(pull.dy<-8||Math.abs(pull.dx)>Math.max(12,pull.dy)){pull=null;return}
  if(pull.dy>0&&e.cancelable)e.preventDefault();
}
document.addEventListener('touchend',()=>{
  const q=pull;pull=null;if(!q||!q.sh.isConnected||q.dy<=90||q.dy<=Math.abs(q.dx)*1.4)return;
  closeTop();
});
document.addEventListener('touchcancel',()=>{pull=null});
document.addEventListener('pointerup',swipeEnd);document.addEventListener('pointercancel',swipeEnd);
/* after a drag on the dial the click can land on the sheet's scrim (the arc is gone by then), which would close the sheet straight away, so swallow that click wherever it lands */
document.addEventListener('click',e=>{if(e.timeStamp-swiped<250&&e.target.closest&&(e.target.closest('.esw,.ewk,.dial')||e.timeStamp-swiped<150&&document.getElementById('es'))){e.stopPropagation();e.preventDefault()}},true);

/* Week and Month polish (Gamma only) */
function gamPolish(){
  if(!gam())return;
  document.querySelectorAll('#app .stats>div').forEach(d=>d.classList.toggle('wide',d.querySelector('span').textContent==='social media'));
  if(view==='month')document.querySelectorAll('#app [role=button][data-go]:not(.lg)').forEach(c=>{
    
    c.classList.add('gday');gamTile(c);c.classList.toggle('now',c.dataset.go===key(new Date()));
  });
  document.querySelectorAll('#app .card .tbl').forEach(t=>{
    const f=()=>t.classList.toggle('more',t.scrollWidth-t.clientWidth-t.scrollLeft>4);if(t.onscroll)return;t.onscroll=f;requestAnimationFrame(f);
  });
}

/* smaller, softer "h" and "m" beside the numbers */
const unitHTML=s=>s.replace(/(\d)([hm])/g,'$1<small class="u">$2</small>');
function gamUnits(){
  if(!gam())return;
  document.querySelectorAll('#app .ringc b,#app .stats b,#app .erow>span,#app .lg .lt').forEach(el=>{
    if(!el.querySelector('small')&&/^[\dhm ]+$/.test(el.textContent))el.innerHTML=unitHTML(el.textContent);
  });
}


/* ---------- living sky, welcome, draw your day, mosaic, liquid dial ---------- */
function gamSky(){const h=new Date().getHours();document.body.dataset.sky=h<5||h>=20?'night':h<8?'dawn':h<17?'day':'dusk'}
setInterval(gamSky,300000);
function gamTile(c){
  const t=totals([c.dataset.go]),m=sum(t);let at=0;
  if(!m){c.style.background='rgba(255,255,255,.05)';return}
  const stops=CN.filter(n=>t[n]).sort((a,b)=>t[b]-t[a]).map(n=>{const from=at;at+=t[n]/m*100;return`${CATS[n]} ${from.toFixed(1)}% ${at.toFixed(1)}%`});
  c.style.background=`linear-gradient(160deg,${stops.join(',')})`;c.classList.add('tile');
}
function gamExtras(){
  if(!gam())return;
  gamSky();
  if(view==='day'&&!gCalm())document.querySelectorAll('.dial .dseg').forEach((el,i)=>{
    if(!freshDay&&el.dataset.edit!==justAdded)return;
    el.animate([{strokeDasharray:'0 1440'},{strokeDasharray:el.getAttribute('stroke-dasharray')}],{duration:booting?240:300,delay:freshDay&&!booting?Math.min(i,4)*20:0,easing:'cubic-bezier(.3,1.2,.4,1)',fill:'backwards'});
  });
  gamWelcome();
}
function gamWelcome(){
  let seen=true;try{seen=!!localStorage.getItem('dl_welcomed')}catch(e){}
  if(seen||entries.length||$('ewel'))return;
  const day=[['Sleep',0,420],['Meals',450,500],['Commute',510,560],['Work',570,780],['Meals',790,840],['Study',870,1040],['Exercise',1080,1150],['Leisure',1200,1340]];
  const d=document.createElement('dialog');d.id='ewel';
  d.innerHTML=`<h2>See where your day goes</h2><svg class="dial" viewBox="0 0 120 120" aria-hidden="true">${day.map((x,i)=>`<circle r="50" cx="60" cy="60" pathLength="1440" transform="rotate(-90 60 60)" stroke="${(PAL[curPal]||PAL.interstellar)[x[0]]}" stroke-dasharray="${x[2]-x[1]} ${1440-x[2]+x[1]}" stroke-dashoffset="${-x[1]}" style="animation-delay:${i*160}ms"/>`).join('')}</svg><p>This is a sample day. Yours starts empty: drag around the dial or tap + to add time.</p><button type="button" class="btn pri" autofocus>Start my day</button>`;
  d.querySelector('button').onclick=()=>d.close();
  d.addEventListener('close',()=>{try{localStorage.setItem('dl_welcomed','1')}catch(e){}d.remove()});
  document.body.appendChild(d);d.showModal();
}

/* drag around the ring to mark a block of time, snapped to 5 minutes */
let drawing=null;
function dialPos(svg,e){
  const r=svg.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  return{rad:Math.hypot(x,y)/r.width*120,min:(Math.atan2(x,-y)/(2*Math.PI)*1440+1440)%1440};
}
/* while dragging, the arc follows the finger exactly; it snaps to 5 minutes only when the finger lifts */
const drawLive=d=>{const span=Math.min(1435,Math.abs(d.sum)),s=((d.sum<0?d.start+d.sum:d.start)%1440+1440)%1440;return{s,e:s+span,span}};
const drawRange=d=>{const span=Math.round(Math.abs(d.sum)/5)*5,s=(Math.round((d.sum<0?d.start+d.sum:d.start)/5)*5+1440)%1440;return{s,e:s+span,span}};
document.addEventListener('pointerdown',e=>{
  const svg=gam()&&view!=='mobile'&&e.isPrimary&&e.button<=0&&e.target.closest&&e.target.closest('#app .dial');if(!svg)return;
  const p=dialPos(svg,e);if(p.rad<41||p.rad>60)return;
  drawing={svg,id:e.pointerId,start:p.min,last:p.min,sum:0,on:false,arc:null,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'};
});
function drawPaint(d){
  if(!d.arc){d.arc=document.createElementNS('http://www.w3.org/2000/svg','circle');Object.entries({class:'ddraw',r:50,cx:60,cy:60,pathLength:1440,transform:'rotate(-90 60 60)'}).forEach(a=>d.arc.setAttribute(...a));d.svg.appendChild(d.arc);d.svg.classList.add('drawing')}
  const g=drawLive(d);d.arc.setAttribute('stroke-dasharray',`${g.span} ${1440-g.span}`);d.arc.setAttribute('stroke-dashoffset',-g.s);
  clearTimeout(gViewT);vname.textContent=fmtR(Math.round(g.s)%1440,Math.round(g.e)%1440);vname.classList.add('show');
}
function drawMove(e){
  const d=drawing;if(!d||e.pointerId!==d.id)return;
  const m=dialPos(d.svg,e).min;d.sum=Math.max(-1435,Math.min(1435,d.sum+((m-d.last+2160)%1440-720)));d.last=m;
  /* a tap or tiny finger wobble stays a tap (which edits the entry); a drag starts after ~10px of finger travel (5px for a mouse) */
  if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<(d.touch?10:5))return;
  d.on=true;drawPaint(d);
}
document.addEventListener('pointermove',e=>{
  const d=drawing;if(!d||e.pointerId!==d.id)return;
  const list=e.getCoalescedEvents?e.getCoalescedEvents():null;
  if(list&&list.length){for(const c of list)drawMove(c)}else drawMove(e);
});
function drawEnd(e){
  const d=drawing;if(!d||e.pointerId!==d.id)return;drawing=null;
  if(!d.on)return;
  d.arc.remove();d.svg.classList.remove('drawing');vname.classList.remove('show');swiped=e.timeStamp;
  const g=drawRange(d);if(e.type==='pointerup'&&g.span){editId=null;msg='';openSheet({s:g.s,e:g.e})}
}
document.addEventListener('pointerup',drawEnd);document.addEventListener('pointercancel',drawEnd);
/* blocking touch listeners sit only on the dial and on sheets, so ordinary scrolling never waits on script */
function holdTouch(e){if(drawing)e.preventDefault()}