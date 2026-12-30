function form(k){
  const ex=editId&&entries.find(e=>e.id===editId);
  const list=forDay(k),last=list.length?Math.max(...list.map(x=>x.e)):540;
  const s=ex?ex.s:Math.min(last,1380),e=(ex?ex.e:s+60)%1440,c=ex?ex.c:defCat();
  const fk=[k,editId||'',list.length,last,CN.join(','),defCat(),msg,tmode].join('|');
  return`<div class="card" data-fk="${esc(fk)}" data-dk="${k}|${editId||''}" data-s0="${hm(s)}" data-e0="${hm(e)}" data-c0="${esc(c)}"><div class="ahd"><h2>${ex?'Edit entry':'Add entry'}</h2><button type="button" class="mic" data-mic aria-label="Speak your entry"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div><div class="msg" id="voice-status" aria-live="polite"></div>
    ${timeRows(s,e)}
    <input type="hidden" id="fs" value="${hm(s)}"><input type="hidden" id="fe" value="${hm(e)}">
    <div class="qlen"><div class="chips">${[[10,'10 min'],[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'1 hr'],[90,'1h 30m'],[120,'2 hr']].map(q=>`<button type="button" class="qchip" data-ql="${q[0]}">${q[1]}</button>`).join('')}</div></div>
    <div class="fld"><div class="lbrow"><span class="lb">Category</span><button type="button" class="link" data-cm>Manage</button></div><input type="hidden" id="fc" value="${esc(c)}"><div class="chips cchips">${CN.map(n=>`<button type="button" class="chip${n===c?' on':''}" data-c="${n}" style="--cc:${CATS[n]}"><i></i>${n}</button>`).join('')}</div></div>
    <div class="fld"><span class="lb">Note</span><input id="fn" class="fin" maxlength="120" placeholder="Optional, e.g. course or lecture" value="${ex?esc(ex.n):''}"></div>
    <div class="frow"><button class="btn pri" id="save">${ex?'Save changes':'Add entry'}</button>${ex?'<button class="btn" id="cancel">Cancel</button>':''}</div><div class="msg" id="msg">${esc(msg)}</div></div>`;
}
const pTot=k=>{const p=phone[k];return p?(p.t||(p.apps||[]).reduce((a,x)=>a+x.m,0)):0};
const pSoc=k=>((phone[k]||{}).apps||[]).filter(x=>x.s).reduce((a,x)=>a+x.m,0);
let phoneOpen=false;
document.addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('details.phone'))phoneOpen=e.target.open},true);
function phoneCard(k){
  const p=phone[k]||{t:0,apps:[]},apps=p.apps||[],sm=totals([k])['Social Media'],ps=pSoc(k);
  const list=apps.map((a,i)=>`<div class="row" style="cursor:default"><div class="m"><b>${esc(a.n)}</b><small>${a.s?'social / procrastination':'other'}</small></div><div class="d">${dur(a.m)}</div><button class="x" data-pdel="${i}" aria-label="Remove">×</button></div>`).join('');
  return`<div class="card"><details class="phone"${phoneOpen?' open':''}><summary><h2>Phone screen time</h2><span class="cnt">${pTot(k)?dur(pTot(k)):'Add'}</span></summary><div class="form">
   <label>Total hours<input type="number" id="ph" min="0" max="24" value="${Math.floor((p.t||0)/60)}"></label>
   <label>Total minutes<input type="number" id="pm" min="0" max="59" value="${(p.t||0)%60}"></label>
   <label class="w" style="justify-content:flex-end"><button class="btn pri" id="psave">Save total</button></label></div>
   <div class="form" style="margin-top:12px"><label class="w">App<input id="an" maxlength="40" placeholder="e.g. Instagram"></label><label>Minutes<input type="number" id="am" min="1" max="1440"></label><label style="flex-direction:row;align-items:center;gap:6px;color:var(--ink);justify-content:flex-end"><input type="checkbox" id="as" style="width:auto"> Social</label></div>
   <div style="margin-top:10px"><button class="btn" id="padd">+ Add app</button></div>
   <div style="margin-top:8px">${list}</div>
   ${(p.t||apps.length)?`<div class="msg">Phone total: ${dur(pTot(k))||'0m'}${ps||sm?` · social apps on phone ${dur(ps)||'0m'} vs Social Media logged here ${dur(sm)||'0m'}`:''}</div>`:'<div class="msg">Copy the numbers from Digital Wellbeing on your phone.</div>'}</details></div>`;
}
function covered(k){let end=0,m=0;forDay(k).forEach(e=>{m+=Math.max(0,e.e-Math.max(e.s,end));end=Math.max(end,e.e)});return m}
function dayTiles(t,k){
  const tot=sum(t),top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  const it=[['Top category',tot?top:'–'],['Unlogged',dur(Math.max(0,1440-covered(k))).trim()||'0m']];
  if(t['Social Media'])it.push(['Social media',dur(t['Social Media']).trim()]);
  return`<div class="tiles">${it.map(x=>`<div class="tile"><b>${esc(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div>`;
}
function dayView(k){
  if(gam())return gamDay(k);
  const list=forDay(k),t=totals([k]),isT=k===key(new Date()),n=new Date(),nowM=n.getHours()*60+n.getMinutes();
  const strip=list.map(e=>`<i title="${e.c}" style="left:${e.s/14.4}%;width:${(e.e-e.s)/14.4}%;background:${CATS[e.c]}"></i>`).join('')+(isT?`<u class="now" style="left:${nowM/14.4}%"></u>`:'');
  const rows=list.length?list.map(e=>`<div class="row${e.id===justAdded?' new':''}" data-edit="${e.id}"><div class="dot" style="background:${CATS[e.c]}"></div><div class="m"><b>${e.c}</b><small>${fmtR(e.s,e.e)}${e.n?' · '+esc(e.n):''}</small></div><div class="d">${dur(e.e-e.s)}</div><button class="x" data-del="${e.id}" aria-label="Delete">×</button></div>`).join(''):'<div class="empty">No entries yet. Add your first block above.</div>';
  return form(k)
    +`<div class="card"><div class="chd"><h2>${isT?'Today’s split':'Day split'}</h2></div>${donut(t,'of the day',covered(k))}${dayTiles(t,k)}</div>`
    +`<div class="card"><div class="chd"><h2>History</h2><span class="cnt">${list.length?list.length+(list.length>1?' entries':' entry'):''}</span></div><div class="strip${freshDay?' in':''}">${strip}</div><div class="scale"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div><div class="hlist" id="hlist">${rows}</div></div>`
    ;
}
/* a duration in two forms: one line ("1h 25m") for wide tables, two stacked lines (1h / 25m) for the narrow portrait table */
const dual=m=>{const h=Math.floor(m/60),r=m%60;return`<span class="pl">${dur(m).trim()}</span><span class="pc">${h?`<span>${h}h</span>`:''}${r||!h?`<span>${r}m</span>`:''}</span>`};
function tableHTML(ks,t,both){
  const dv=both?dual:m=>dur(m).trim();
  const cs=CN.filter(c=>t[c]);if(!cs.length)return'';
  const tk=key(new Date()),dts=ks.map(k=>totals([k])),mx={};
  cs.forEach(c=>mx[c]=Math.max(...dts.map(x=>x[c])));
  const head=`<tr><th class="sticky">Day</th>${cs.map(c=>`<th><span class="hw"><span class="hn">${c}</span></span></th>`).join('')}<th class="tot">Total</th></tr>`;
  const body=ks.map((k,i)=>{const dt=dts[i],d=pk(k);
    return`<tr data-go="${k}"${k===tk?' class="today"':''}><td class="sticky">${fmt(d,{weekday:'short'})} ${d.getDate()}</td>${cs.map(c=>dt[c]?`<td><span class="pill" style="--cc:${CATS[c]};--r:${(dt[c]/mx[c]).toFixed(3)}">${dv(dt[c])}</span></td>`:'<td class="z">–</td>').join('')}<td class="tot"><b>${sum(dt)?dual(sum(dt)):'–'}</b></td></tr>`}).join('');
  const foot=`<tr><td class="sticky">Total</td>${cs.map(c=>`<td><b>${dv(t[c])}</b></td>`).join('')}<td class="tot"><b>${dv(sum(t))}</b></td></tr>`;
  return`<div class="tbl"><table style="--n:${cs.length}"><thead>${head}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div>`;
}
function tableCard(ks,t){
  const h=tableHTML(ks,t);if(!h)return'';
  return`<div class="card"><div class="chd"><h2>Day-by-day table</h2><button class="btn sm" data-fs>⤢ Full screen</button></div>${h}<div class="msg">Tap a row to open that day. Shading marks your busiest day for each category.</div></div>`;
}
const fsrLabel=f=>f.classList.contains('rot')?'⟳ Portrait':'⟳ Landscape';
function openFs(){
  const ks=days(),h=withIdx(()=>tableHTML(ks,totals(ks),true));if(!h)return;closeFs();
  const d=document.createElement('div');d.id='fso';d.className='fsov';
  if(innerHeight>innerWidth&&innerWidth<700)d.classList.add('rot');   /* phone held upright: open the table sideways (landscape) first */
  d.innerHTML=`<div class="fsbar"><div><b>${esc($('label').textContent)}</b><small>Tap a day to open it</small></div><div class="fsbtns"><button class="btn sm" data-fsr>${fsrLabel(d)}</button><button class="btn pri sm" data-fsx>Done</button></div></div><div class="fsb">${h}</div>`;
  document.body.appendChild(d);document.body.style.overflow='hidden';
}
function closeFs(){const d=$('fso');if(d){d.remove();document.body.style.overflow=''}}
function weekView(ks){
  const t=totals(ks);
  const sbtn=typeof recapShareBtnHTML==='function'?recapShareBtnHTML():'';
  return`<div class="card">${sbtn?`<div class="rc-wkhd"><h2>Week summary</h2>${sbtn}</div>`:'<h2>Week summary</h2>'}${stats(ks,t)}${donut(t)}</div>${tableCard(ks,t)}`;
}
function monthView(ks){
  const t=totals(ks),first=pk(ks[0]),off=(first.getDay()+6)%7,mx=Math.max(60,...ks.map(k=>sum(totals([k]))));
  let cells='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:11px;color:var(--mut)">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div>${x}</div>`).join('')+'</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:4px">'+'<div></div>'.repeat(off);
  ks.forEach(k=>{const m=sum(totals([k])),a=m?.15+.4*Math.min(1,m/mx):0;cells+=`<div data-go="${k}" role="button" tabindex="0" aria-label="${fmt(pk(k),{day:'numeric',month:'long'})}, ${dur(m)}" style="aspect-ratio:1;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;cursor:pointer;border:1px solid var(--line);background:${m?`color-mix(in srgb,var(--acc) ${Math.round(a*100)}%,transparent)`:'transparent'}" title="${dur(m)}">${pk(k).getDate()}</div>`});
  return`<div class="card"><h2>Activity calendar</h2>${cells}</div></div><div class="card"><h2>Month summary</h2>${stats(ks,t)}${donut(t)}</div>${tableCard(ks,t)}`;
}

const seenList=new WeakSet();
function listEnd(hl){   /* whole pixels, so a swipe at the end of the list carries on to the page */
  const cs=getComputedStyle(hl),k=[...hl.children];
  if(!k.length||cs.display!=='flex'||cs.flexDirection!=='column')return hl.scrollHeight;
  const tot=k.reduce((t,x)=>t+x.getBoundingClientRect().height,0)+(parseFloat(cs.rowGap)||0)*(k.length-1)+(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0);
  return Math.max(0,Math.floor(tot-hl.getBoundingClientRect().height));
}
function listScroll(keep){
  const hl=$('hlist');if(!hl||seenList.has(hl))return;seenList.add(hl);
  const nr=hl.querySelector('.row.new,.erow.new')?.closest('.row,.esw');
  if(nr)hl.scrollTop=Math.max(0,nr.offsetTop-(hl.clientHeight-nr.offsetHeight)/2);
  else if(keep!=null)hl.scrollTop=keep;
  else{hl.scrollTop=listEnd(hl);const at=hl.scrollTop;
    if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>{if(hl.isConnected&&Math.abs(hl.scrollTop-at)<2)hl.scrollTop=listEnd(hl)})}
}
let lastView=-1,lastSig='',freshDay=true,justAdded=null,booting=false;
function render(){
  dayIdx=indexDays();totMemo=new Map();
  try{drawView()}finally{dayIdx=null;totMemo=null}
}
/* remember what each card was drawn from, so an unchanged card is kept even after it was decorated */
const srcOf=n=>n.outerHTML.replace(/^<div class="card fresh hcard"/,'<div class="card hcard"');
function drawView(){
  const ks=days(),a=pk(ks[0]),b=pk(ks[ks.length-1]);
  $('label').textContent=view==='day'?fmt(a,{weekday:'short',day:'numeric',month:'short'}):view==='week'?fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'}):fmt(a,{month:'long',year:'numeric'});
  document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x.dataset.v===view));
  $('tabs').style.setProperty('--i',['day','week','month'].indexOf(view));
  $('app').classList.remove('qa-fresh');
  const host=$('app'),sig=view+'|'+ks[0];freshDay=sig!==lastSig;lastSig=sig;
  booting=lastView<0;host.classList.toggle('boot',booting);
  const prevList=$('hlist'),keepList=!freshDay&&prevList?prevList.scrollTop:null;
  const old=host.querySelector('.card[data-dk]');let draft=null;
  if(old&&!justAdded){const q=i=>old.querySelector('#'+i),fs=q('fs').value,fe=q('fe').value,fn=q('fn'),fc=q('fc').value;
    draft={dk:old.dataset.dk,t:fs!==old.dataset.s0||fe!==old.dataset.e0?[fs,fe]:null,n:fn.value!==fn.defaultValue?fn.value:null,c:fc!==old.dataset.c0?fc:null}}
  const html=(view==='day'?dayView(ks[0]):view==='week'?weekView(ks):monthView(ks));
  const tpl=document.createElement('template');tpl.innerHTML=html;const nk=Array.from(tpl.content.children),ok=Array.from(host.children);
  nk.forEach(n=>n._src=srcOf(n));
  if(!freshDay&&lastView===['day','week','month'].indexOf(view)&&ok.length&&nk.length===ok.length){
    /* patch only the cards that changed instead of rebuilding everything */
    nk.forEach((n,i)=>{if(n.dataset.fk&&ok[i].dataset.fk===n.dataset.fk)return;if(ok[i]._src!==n._src)ok[i].replaceWith(n);else ok[i].classList.remove('fresh')});
  }else host.replaceChildren(...nk);
  $('today').classList.toggle('ontoday',ks.includes(key(new Date())));
  const switched=lastView>=0&&lastView!==['day','week','month'].indexOf(view);
  lastView=['day','week','month'].indexOf(view);
  if(switched)scrollTo(0,0);   /* a new view opens at its top */
  initForm();restoreDraft(draft);gamAfterRender();listScroll(keepList);justAdded=null;setSync();
}

function restoreDraft(d){
  const card=document.querySelector('.card[data-dk]');if(!d||!card||card.dataset.dk!==d.dk)return;
  if(d.t){$('fs').value=d.t[0];$('fe').value=d.t[1];paintTimes()}
  if(d.n!==null)$('fn').value=d.n;
  if(d.c&&CN.includes(d.c)){$('fc').value=d.c;card.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x.dataset.c===d.c))}
}
