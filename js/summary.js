function donut(t,cap,used){
  const tot=sum(t),R=48,C=2*Math.PI*R,cs=CN.filter(c=>t[c]);
  let off=0,segs='';
  cs.forEach((c,i)=>{const l=t[c]/tot*C,d=Math.max(.6,l-(cs.length>1?1.8:0));
    segs+=`<circle class="seg" r="${R}" cx="60" cy="60" transform="rotate(-90 60 60)" style="--i:${i};--C:${C.toFixed(2)};stroke:${CATS[c]};stroke-dasharray:${d.toFixed(2)} ${(C-d).toFixed(2)};stroke-dashoffset:${(-off).toFixed(2)}"/>`;off+=l});
  const mid=tot?`<b>${dur(tot).trim()}</b><span>${cap?Math.round((used??tot)/14.4)+'% '+cap:'logged'}</span>`:'<b>0m</b><span>Nothing logged yet</span>';
  const leg=cs.slice().sort((a,b)=>t[b]-t[a]).map(c=>`<div class="lg" data-cat="${c}" role="button" tabindex="0" aria-label="${c}, ${dur(t[c]).trim()}. Show sessions"><i style="background:${CATS[c]}"></i><span class="ln">${c}</span><span class="lt">${dur(t[c]).trim()}</span><span class="lp">${Math.round(t[c]/tot*100)}%</span></div>`).join('');
  return`<div class="donut"><div class="ringw"><svg viewBox="0 0 120 120" role="img" aria-label="Category split"><circle class="trk" r="${R}" cx="60" cy="60"/>${segs}</svg><div class="ringc">${mid}</div></div>${tot?`<div class="leg">${leg}</div><p class="lghint">Tap a category to see its sessions</p>`:''}</div>`;
}
/* ---------- category detail sheet: tap a row under the donut ---------- */
function closeCat(){const d=$('cds');if(d)d.remove()}
function openCat(c){return withIdx(()=>drawCat(c))}
function drawCat(c){
  closeCat();
  const ks=days(),sc=view,tk=key(new Date());
  const list=[];ks.forEach(k=>forDay(k).forEach(e=>{if(e.c===c)list.push(e)}));
  if(!list.length)return;
  const tt=totals(ks),all=sum(tt),tot=tt[c]||list.reduce((a,e)=>a+e.e-e.s,0),pct=all?Math.min(100,Math.round(tot/all*100)):0;   /* same total as the legend */
  const longest=Math.max(...list.map(e=>e.e-e.s)),avg=Math.round(tot/list.length),Cr=2*Math.PI*22;
  const ring=`<svg viewBox="0 0 56 56" aria-hidden="true"><circle class="cd-track" r="22" cx="28" cy="28"/><circle class="cd-prog" r="22" cx="28" cy="28" transform="rotate(-90 28 28)" style="--C:${Cr.toFixed(2)};stroke-dasharray:${(Cr*pct/100).toFixed(2)} ${Cr.toFixed(2)}"/></svg><b>${pct}%</b>`;
  let vis;
  if(ks.length===1){   /* a 24-hour strip: this category lit up, everything else faint */
    const seg=(e,k)=>`<i class="${k}" style="left:${(e.s/14.4).toFixed(2)}%;width:${Math.max(.8,(e.e-e.s)/14.4).toFixed(2)}%"></i>`;
    const others=entries.filter(e=>e.d===ks[0]&&e.c!==c);
    vis=`<div class="cd-sec">Where it fell in the day</div><div class="cd-tk">${others.map(e=>seg(e,'o')).join('')}${list.map(e=>seg(e,'m')).join('')}</div><div class="cd-ax"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>`;
  }else{               /* one bar per day; tap a bar to jump to that day */
    const byD={};list.forEach(e=>byD[e.d]=(byD[e.d]||0)+e.e-e.s);
    const per=ks.map(k=>byD[k]||0),mx=Math.max(...per);
    vis=`<div class="cd-sec">${sc==='week'?'Day by day':'Through the month'}</div><div class="cd-bars${ks.length>8?' tight':''}">${ks.map((k,i)=>{
      const d=pk(k),lab=sc==='week'?fmt(d,{weekday:'narrow'}):(i===0||(i+1)%5===0?d.getDate():'');
      return`<div class="cd-b${per[i]?'':' z'}${k===tk?' t':''}"${per[i]?` data-go="${k}" title="${esc(fmt(d,{weekday:'short',day:'numeric',month:'short'}))}: ${dur(per[i]).trim()}"`:''}><div class="cd-bw"><i style="height:${per[i]?Math.max(10,per[i]/mx*100).toFixed(1):0}%"></i></div><small>${lab}</small></div>`}).join('')}</div>`;
  }
  const dayTot={};list.forEach(x=>dayTot[x.d]=(dayTot[x.d]||0)+x.e-x.s);
  let rows='',last='';
  list.forEach((e,i)=>{
    if(ks.length>1&&e.d!==last){last=e.d;const dt=pk(e.d),ds=dayTot[e.d];
      rows+=`<div class="cd-day"><b>${fmt(dt,{weekday:'long'})}</b><span>${fmt(dt,{day:'numeric',month:'short'})}</span><em>${dur(ds).trim()}</em></div>`}
    rows+=`<button type="button" class="cd-c${i>6?' still':''}" data-cedit="${e.id}" style="--i:${Math.min(i,6)}"><div class="cd-tm"><div><small>From</small><b>${fmtT(e.s)}</b></div><span class="cd-ln"></span><div><small>To</small><b>${fmtT(e.e)}</b></div><span class="cd-d">${dur(e.e-e.s).trim()}</span></div>${e.n?`<p class="cd-n">${esc(e.n)}</p>`:''}</button>`;
  });
  const d=document.createElement('div');d.id='cds';
  d.innerHTML=`<div class="scrim" data-cdx="close"></div><div class="sheet cd-sheet" style="--cc:${CATS[c]}" role="dialog" aria-modal="true" aria-label="${c} sessions"><div class="grab"></div>
    <div class="cd-hero"><div class="cd-badge">${ring}</div><div class="cd-txt"><span class="cd-k">${esc($('label').textContent)}</span><h3>${c}</h3><p>${dur(tot).trim()} · ${list.length} ${list.length===1?'session':'sessions'}</p></div><button type="button" class="link sx" data-cdx="close" aria-label="Close">×</button></div>
    <div class="cd-st"><div><b>${list.length}</b><span>${list.length===1?'Session':'Sessions'}</span></div><div><b>${dur(longest).trim()}</b><span>Longest</span></div><div><b>${dur(avg).trim()}</b><span>Average</span></div></div>
    ${vis}<div class="cd-sec">Sessions</div><div class="cd-list">${rows}</div><p class="cd-hint">Tap a session to edit it</p></div>`;
  document.body.appendChild(d);
}
function stats(ks,t){
  const ph=ks.reduce((a,k)=>a+pTot(k),0),tot=sum(t),act=ks.filter(k=>forDay(k).length).length;
  const top=CN.reduce((a,c)=>t[c]>t[a]?c:a,CN[0]);
  return`<div class="stats"><div><b>${dur(tot)||'0m'}</b><span>logged</span></div><div><b>${act}/${ks.length}</b><span>days with entries</span></div>${act?`<div><b>${dur(Math.round(tot/act))}</b><span>avg per active day</span></div>`:''}${tot?`<div><b>${top}</b><span>top category</span></div>`:''}${t['Social Media']?`<div><b>${dur(t['Social Media'])}</b><span>social media</span></div>`:''}</div>`;
}
