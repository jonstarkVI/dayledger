(()=>{
const APPS=['X','YouTube','Instagram'],FOCUS=['Classes','Work','Study'],COL=['#8E8E93','#FF453A','#E1509A'];
const SAMPLE=[['X',635,666],['YouTube',685,706],['Instagram',945,968],['YouTube',1230,1270],['WhatsApp',425,449],['WhatsApp',1100,1124],['Chrome',760,797],['Maps',905,919]];
const MORE=['#BF5AF2','#FFD60A','#64D2FF','#AC8E68','#5E5CE6','#66D4CF','#FF6482','#A4C639'];
function addApp(n){if(ICON[n])return;const i=Object.keys(ICON).length-6;ICON[n]=[MORE[i]||`hsl(${(i*137)%360} 70% 55%)`,'<rect x="5" y="5" width="14" height="14" rx="4"/>']}
const NATIVE=!!window.Capacitor?.isNativePlatform?.();
const data=k=>{if(NATIVE){const v=JSON.parse(localStorage.getItem('dl_sessions')||'{}')[k]||[];v.forEach(x=>addApp(x[0]));return v}
 const f=[1,.7,.85,.9,.8,.5,.75][new Date(k+'T00:00').getDay()];return SAMPLE.map(([a,s,e])=>[a,s,s+Math.round((e-s)*f)])};
const sum=a=>a.reduce((t,x)=>t+x,0),dur=v=>{const m=Math.round(v);return m>=60?Math.floor(m/60)+'h '+m%60+'m':m||!v?m+'m':'<1m'};
const hits=(k,u=data(k))=>entries.filter(e=>e.d===k&&FOCUS.includes(e.c)).flatMap(e=>u.filter(x=>APPS.includes(x[0])).map(([a,s,f])=>({a,s:Math.max(s,e.s),e:Math.min(f,e.e),id:e.id,r:fmtR(e.s,e.e)})).filter(x=>x.e>x.s));
const ICON={YouTube:['#FF453A','<path d="M8 5l11 7-11 7z"/>'],WhatsApp:['#30D158','<path d="M4 5h16v11H10l-5 4v-4H4z"/>'],Instagram:['#E1509A','<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>'],X:['#8E8E93','<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>'],Chrome:['#0A84FF','<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c-5 5-5 11 0 16M12 4c5 5 5 11 0 16"/>'],Maps:['#FF9F0A','<path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>']};
const lostOn=(k,c)=>sum(hits(k).filter(x=>entries.find(e=>e.id===x.id).c===c).map(x=>x.e-x.s));
function tables(root=$('app')){root.querySelectorAll('table').forEach(t=>{
 const cats=[...t.tHead.rows[0].cells].map(c=>c.querySelector('.hn')?.textContent),all={};
 const size=new Map([...t.querySelectorAll('.pill')].map(q=>[q,{width:q.offsetWidth,height:q.offsetHeight}]));
 const put=(el,m)=>m&&el&&el.insertAdjacentHTML('beforeend',`<span class="um-x">−${dur(m)}</span>`);
 t.querySelectorAll('tbody tr[data-go]').forEach(r=>{let row=0;cats.forEach((c,i)=>{if(!FOCUS.includes(c))return;const m=lostOn(r.dataset.go,c);row+=m;all[c]=(all[c]||0)+m;{const q=r.cells[i].querySelector('.pill');if(q&&m){const b=size.get(q);q.style.width=b.width+'px';q.style.height=b.height+'px';put(q,m);q.classList.add('uq')}}});put(r.querySelector('td.tot'),row)});
 const ft=t.tFoot?.rows[0]||[...t.tBodies[0].rows].find(r=>!r.dataset.go);
 if(ft){cats.forEach((c,i)=>put(ft.cells[i],all[c]));put(ft.cells[cats.length-1],sum(Object.values(all)))}
})}
let U={on:true,apps:[...APPS],cats:[...FOCUS]};
try{const v=JSON.parse(localStorage.getItem('dl_usage'));if(v&&Array.isArray(v.apps)&&Array.isArray(v.cats))U=v}catch(e){}
function apply(){APPS.splice(0,APPS.length,...U.apps);FOCUS.splice(0,FOCUS.length,...U.cats)}
apply();
function saveU(){try{localStorage.setItem('dl_usage',JSON.stringify(U))}catch(e){}apply();render();renderSettings()}
const oFs=openFs;openFs=function(){oFs();if(U.on)tables($('fso'))};
const oSet=renderSettings;renderSettings=function(){oSet();const at=$('stb')?.querySelector('.shint');if(!at)return;
 at.insertAdjacentHTML('afterend',`${sgh(SI.phone,'App usage',U.on?'On':'Off')}<div class="slist grp"><button type="button" class="srow" id="uon" role="switch" aria-checked="${U.on}"><span>Track app usage<small>${NATIVE?'Reads usage from this phone':'Sample data on the web'}</small></span><span class="usw${U.on?' on':''}"></span></button>${U.on?`<button type="button" class="srow" id="upk"><span>Apps &amp; categories<small>${[U.apps.join(', '),U.cats.join(', ')].join(' · ')}</small></span><span class="ch">${SI.chev}</span></button>`:''}${NATIVE&&U.on?`<button type="button" class="srow" id="uacc"><span>Usage access<small>${window.uAccess?'Allowed on this phone':'Tap to allow in Android settings'}</small></span><span class="ch">${SI.chev}</span></button>`:''}</div>`);
 if(NATIVE&&U.on){$('uon').parentNode.insertAdjacentHTML('beforeend',`<button type="button" class="srow" id="usy" role="switch" aria-checked="${localStorage.getItem('dl_usync')==='1'}"><span>Sync app usage<small>Back up to your Google Drive when signed in</small></span><span class="usw${localStorage.getItem('dl_usync')==='1'?' on':''}"></span></button>`);
  $('usy').onclick=()=>{localStorage.setItem('dl_usync',localStorage.getItem('dl_usync')==='1'?'0':'1');window.syncUsage?.();renderSettings()}}
 if($('uacc'))$('uacc').onclick=()=>window.Capacitor.Plugins.Usage.openSettings();
 $('uon').onclick=()=>{U.on=!U.on;if(!U.on&&view==='mobile')view='day';saveU()};
 if($('upk'))$('upk').onclick=()=>picker()};
function picker(top=0){$('upick')?.remove();
 Object.values(JSON.parse(localStorage.getItem('dl_sessions')||'{}')).flat().forEach(x=>addApp(x[0]));
 const d=document.createElement('div');d.id='upick';
 const chips=(k,list)=>`<div class="uchips">${list.map(n=>`<button type="button" data-k="${k}" data-n="${esc(n)}" class="${U[k].includes(n)?'on':''}" aria-pressed="${U[k].includes(n)}">${esc(n)}</button>`).join('')}</div>`;
 d.innerHTML=`<div class="scrim" data-done></div><div class="sheet cd-sheet"><div class="grab"></div><h3>Apps &amp; categories</h3><small>Distracting apps</small>${chips('apps',Object.keys(ICON))}<small>Categories where they count</small>${chips('cats',CN)}<button type="button" class="btn pri" data-done>Done</button></div>`;
 d.onclick=ev=>{const b=ev.target.closest('[data-k]');if(b){const a=U[b.dataset.k],i=a.indexOf(b.dataset.n);i<0?a.push(b.dataset.n):a.splice(i,1);const y=d.lastElementChild.scrollTop;saveU();picker(y)}else if(ev.target===d||ev.target.closest('[data-done]'))d.remove()};
 $('st').append(d);if(top){d.firstElementChild.style.animation=d.lastElementChild.style.animation='none'}d.lastElementChild.scrollTop=top}

let wasMob=false;
const orig=render;
render=function(){
 if(!U.on){orig();const t=$('tabs');t.querySelector('[data-v=mobile]')?.remove();t.style.removeProperty('grid-template-columns');t.classList.add('uoff');return}
 $('tabs').classList.remove('uoff');if(!$('tabs').querySelector('[data-v=mobile]'))$('tabs').insertAdjacentHTML('beforeend','<button data-v="mobile">Mobile</button>');
 const mob=view==='mobile';if(mob!==wasMob){wasMob=mob;scrollTo(0,0)}if(mob)view='day';orig();if(mob)view='mobile';
 const tabs=$('tabs');tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
 tabs.style.setProperty('--i',['day','week','month','mobile'].indexOf(view));
 const h=hits(key(cur));
 if(mob){
  const PAL=['#FF453A','#30D158','#0A84FF','#FF9F0A','#BF5AF2','#FFD60A','#64D2FF','#FF6FB5','#A4C639','#B08968','#5E5CE6','#00C7BE','#FF7F50','#9E9E9E','#C2185B','#7CB342','#8D6BFF','#E6B800','#2E86AB','#D1495B'];
  let hue={};try{hue=JSON.parse(localStorage.getItem('dl_colors')||'{}')}catch(e){}
  data(key(cur)).forEach(x=>addApp(x[0]));
  Object.keys(ICON).forEach(n=>{if(!hue[n]){const used=new Set(Object.values(hue)),i=Object.keys(hue).length;hue[n]=PAL.find(c=>!used.has(c))||`hsl(${(i*137.5)%360} 70% 58%)`}ICON[n][0]=hue[n]});
  try{localStorage.setItem('dl_colors',JSON.stringify(hue))}catch(e){}
  document.body.classList.add('eday');
  const app=$('app'),strip=app.querySelector('.ewk'),card=app.querySelector('.edonut'),u=data(key(cur)).sort((x,y)=>x[1]-y[1]);
  const L=Object.keys(ICON).map(n=>({n,c:ICON[n][0],m:sum(u.filter(x=>x[0]===n).map(x=>x[2]-x[1])),o:u.filter(x=>x[0]===n).length})).sort((a,b)=>b.m-a.m),tot=sum(L.map(x=>x.m));
  const hm=v=>{const m=Math.round(v);return (m>=60?Math.floor(m/60)+'<small class="u">h</small> ':'')+(m%60)+'<small class="u">m</small>'};
  card.querySelector('.dock')?.remove();
  const svg=card.querySelector('svg.dial')||card.querySelector('svg');svg.querySelectorAll('circle:not(.dtrk):not(.trk),line').forEach(e=>e.remove());
  u.forEach(([a,from,to])=>svg.insertAdjacentHTML('beforeend',`<circle class="dseg" r="50" cx="60" cy="60" fill="none" pathLength="1440" transform="rotate(-90 60 60)" stroke-dasharray="${to-from} ${1440-to+from}" stroke-dashoffset="${-from}" style="fill:none;stroke:${ICON[a][0]};stroke-width:13;pointer-events:none"/>`));
  card.querySelector('.ringc').innerHTML=`<b>${hm(tot)}</b><span>screen time</span>`;

  card.querySelector('.leg')?.remove();
  const icons=NATIVE?JSON.parse(localStorage.getItem('dl_icons')||'{}'):{};
  const list=document.createElement('div');list.className='card uapps';
  list.innerHTML=L.filter(x=>x.m).map(x=>`<button type="button" class="uapp" style="--c:${x.c}" data-app="${L.indexOf(x)}">${icons[x.n]?`<img src="${icons[x.n]}" alt="">`:`<em style="--c:${x.c}"><svg viewBox="0 0 24 24">${ICON[x.n][1]}</svg></em>`}<span>${esc(x.n)}</span><b>${dur(x.m)}</b><small>${Math.round(x.m/(tot||1)*100)}%</small><i>›</i></button>`).join('')||'<p>No app usage on this day.</p>';
if(strip)strip._src='';card._src='';list._src='';
  app.replaceChildren(...[strip,card,list].filter(Boolean));
  list.querySelectorAll('[data-app]').forEach(el=>el.onclick=ev=>{ev.stopPropagation();const x=L[el.dataset.app],S=u.filter(y=>y[0]===x.n),len=y=>y[2]-y[1],pct=Math.round(x.m/(tot||1)*100),C=2*Math.PI*22;
    const seg=(y,c)=>`<i class="${c}" style="left:${y[1]/14.4}%;width:${len(y)/14.4}%"></i>`;
    const during=y=>{const e=entries.find(e=>e.d===key(cur)&&e.s<y[2]&&e.e>y[1]);return e?`<p class="cd-n"${APPS.includes(x.n)&&FOCUS.includes(e.c)?' style="color:#FF453A"':''}>During ${e.c}</p>`:''};
    const d=document.createElement('div');d.id='cds';
    d.innerHTML=`<div class="scrim" data-ux></div><div class="sheet cd-sheet" style="--cc:${x.c}" role="dialog" aria-modal="true" aria-label="${x.n} sessions"><div class="grab"></div>
    <div class="cd-hero"><div class="cd-badge"><svg viewBox="0 0 56 56" aria-hidden="true"><circle class="cd-track" r="22" cx="28" cy="28"/><circle class="cd-prog" r="22" cx="28" cy="28" transform="rotate(-90 28 28)" style="--C:${C};stroke-dasharray:${C*pct/100} ${C}"/></svg><b>${pct}%</b></div><div class="cd-txt"><span class="cd-k">${fmt(cur,{weekday:'short',day:'numeric',month:'short'})}</span><h3>${x.n}</h3><p>${dur(x.m)} · ${S.length} ${S.length===1?'session':'sessions'}</p></div><button type="button" class="link sx" data-ux aria-label="Close">×</button></div>
    <div class="cd-st"><div><b>${S.length}</b><span>${S.length===1?'Session':'Sessions'}</span></div><div><b>${dur(Math.max(...S.map(len)))}</b><span>Longest</span></div><div><b>${dur(Math.round(x.m/S.length))}</b><span>Average</span></div></div>
    <div class="cd-sec">Where it fell in the day</div><div class="cd-tk">${u.filter(y=>y[0]!==x.n).map(y=>seg(y,'o')).join('')}${S.map(y=>seg(y,'m')).join('')}</div><div class="cd-ax"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>
    <div class="cd-sec">Sessions</div><div class="cd-list">${S.map((y,i)=>`<div class="cd-c" style="--i:${i}"><div class="cd-tm"><div><small>From</small><b>${fmtT(Math.round(y[1]))}</b></div><span class="cd-ln"></span><div><small>To</small><b>${fmtT(Math.round(y[2]))}</b></div><span class="cd-d">${dur(len(y))}</span></div>${during(y)}</div>`).join('')}</div></div>`;
    d.querySelectorAll('[data-ux]').forEach(q=>q.onclick=()=>d.remove());document.body.append(d)});
  strip?.querySelectorAll('[data-go]').forEach(x=>x.onclick=ev=>{ev.stopPropagation();if(x.classList.contains('fut'))return;cur=new Date(x.dataset.go+'T00:00');render()});
  return}
 if(view!=='day'){tables();return}
 document.querySelectorAll('#app .donut .leg .lg').forEach(l=>{const c=l.dataset.cat||FOCUS.find(c=>l.textContent.includes(c));if(!FOCUS.includes(c))return;const m=lostOn(key(cur),c);if(m)l.insertAdjacentHTML('beforeend',`<span class="um-x ug">−${dur(m)}</span>`)});
 const svg=document.querySelector('#app svg.dial');
 if(svg)h.forEach(x=>svg.insertAdjacentHTML('beforeend',`<circle class="ur" r="40" cx="60" cy="60" fill="none" style="fill:none;stroke:#FF453A;stroke-width:3.2" pathLength="1440" transform="rotate(-90 60 60)" stroke-dasharray="${x.e-x.s} 1440" stroke-dashoffset="${-x.s}"/>`));
 document.querySelectorAll('#app .hmeta').forEach(m=>{const t=h.filter(x=>m.textContent.startsWith(x.r)),n=m.querySelector('.nt');if(!t.length&&!n)return;
  const time=m.textContent.split(' · ')[0],l3=document.createElement('div');if(n)l3.append(n);
  if(t.length)l3.insertAdjacentHTML('beforeend',`<span class="uh">${n?' · ':''}${t.map(x=>x.a+' '+(x.e-x.s)+'m').join(' · ')}</span>`);
  const l2=document.createElement('div');l2.textContent=time;m.replaceChildren(l2,l3)});
};
render();
})();
