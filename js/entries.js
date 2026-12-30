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
  const prevEx=editId&&entries.find(x=>x.id===editId);
  const recs=parts.map(([d,a,b],i)=>({id:!i&&editId?editId:newId(),d,s:a,e:b,c,n,...(!i&&prevEx&&prevEx.tt?{tt:prevEx.tt}:{})}));
  const repEl=$('tt-rep');if(repEl&&typeof handleEntryRepeat==='function')handleEntryRepeat(recs[0],repEl.getAttribute('aria-checked')==='true',prevEx&&prevEx.tt);
  entries=entries.filter(x=>x.id!==editId).concat(recs);selNew=c;justAdded=recs[0].id;
  msg=o?`Saved. Overlaps with ${o.c} (${fmtR(o.s,o.e)}).`:parts.length>1?'Saved as two entries, split at midnight.':'Saved.';
  editId=null;if(!persist())msg='Couldn’t save to this device (storage full or blocked). Save a backup in Settings.';
  if(quiet)return true;render();
}
