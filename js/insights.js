/* Week insights card and the header cloud */
const UP=['Study','Classes','Exercise'],DOWN=['Social Media'];
function insightsCard(ks){
  const today=key(new Date()),live=ks.includes(today),n=live?ks.indexOf(today)+1:7;
  const now=ks.slice(0,n),prev=now.map(k=>{const d=pk(k);d.setDate(d.getDate()-7);return key(d)});
  const t=totals(now),p=totals(prev),tot=sum(t),old=sum(p);
  const span=m=>dur(m).trim()||'0m';
  const delta=(a,b,c)=>{if(!old)return'';const d=a-b;if(!d)return'<em>same</em>';
    const good=UP.includes(c)?d>0:DOWN.includes(c)?d<0:null;
    return`<em class="${good===null?'':good?'up':'dn'}">${d>0?'▲':'▼'} ${span(Math.abs(d))}</em>`};
  const day=ks.map(k=>totals([k])),mx=Math.max(1,...day.map(sum));
  const bars=ks.map((k,i)=>`<button type="button" data-go="${k}" class="${k===today?'t':''}" aria-label="${fmt(pk(k),{weekday:'long'})}, ${span(sum(day[i]))}"><small>${sum(day[i])?Math.round(sum(day[i])/60)+'h':''}</small><span>${CN.filter(c=>day[i][c]).map(c=>`<i style="height:${day[i][c]/mx*100}%;background:${CATS[c]}"></i>`).join('')}</span><b>${fmt(pk(k),{weekday:'narrow'})}</b></button>`).join('');
  const cats=CN.filter(c=>t[c]||p[c]).sort((a,b)=>t[b]-t[a]),top=Math.max(1,...cats.map(c=>t[c]));
  const rows=cats.map(c=>`<div class="ir"${t[c]?` data-cat="${c}" role="button" tabindex="0"`:''}><div><span>${c}</span><b>${span(t[c])}</b>${delta(t[c],p[c],c)}</div><u><i style="width:${t[c]/top*100}%;background:${CATS[c]}"></i></u></div>`).join('');
  const best=c=>{const v=day.map(d=>d[c]||0),m=Math.max(...v);return m?[fmt(pk(ks[v.indexOf(m)]),{weekday:'long'}),span(m)]:null};
  const tiles=[['Best study day','Study'],['Most exercise','Exercise'],['Most social media','Social Media']].map(([l,c])=>{const b=CN.includes(c)&&best(c);return b?`<div style="--cc:${CATS[c]}"><small>${l}</small><b>${b[0]}</b><small>${b[1]}</small></div>`:''}).join('');
  const logged=now.filter(k=>forDay(k).length).length;
  return`<div class="card ins"><h2>Week insights</h2>
    <div class="ih"><b>${span(tot)}</b>${delta(tot,old)}<p>${logged} of ${n} days logged · ${old?(live?'compared with the same days last week':'compared with the week before'):'no entries to compare with yet'}</p></div>
    <div class="ib">${bars}</div>${tiles?`<div class="it">${tiles}</div>`:''}${rows}</div>`;
}
(()=>{
  const el=$('sync'),b=$('cloud');
  const paint=()=>{const c=el.classList,x=el.textContent;
    const s=c.contains('bad')?'bad':c.contains('warn')?'warn':/^(Synced|Syncing|Signed)/.test(x)?'ok':'';
    b.dataset.s=s;b.title=x;b.setAttribute('aria-label','Sync status: '+x);
    el.classList.toggle('must',s==='bad'||/tap here|couldn’t be read|invalid/.test(x))};
  new MutationObserver(paint).observe(el,{childList:true});
  b.onclick=()=>el.classList.toggle('open');
  paint();
})();
