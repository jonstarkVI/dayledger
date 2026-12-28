/* Header cloud: shows the sync status */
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
