let saving=false;
async function celebrateSave(b){
  if(saving)return;
  const valid=tm($('fe').value||'00:00')!==tm($('fs').value||'00:00');
  if(!valid||editId)return saveEntry();
  saving=true;
  const label=b.textContent,bg=b.style.background,col=b.style.color,tr=b.style.transition;
  saveEntry(true);render();b=$('save')||b;
  b.style.transition='background .35s ease,color .35s ease,transform .35s cubic-bezier(.3,1.4,.5,1)';
  b.style.background='#30d158';b.style.color='#06210f';b.style.transform='scale(1.04)';b.textContent='✓ Added';
  setTimeout(()=>{b.style.transform=''},180);
  setTimeout(()=>{b.style.background=bg;b.style.color=col;b.textContent=label;setTimeout(()=>{b.style.transition=tr;saving=false},360)},1100);
}
function undoToast(rec){
  const old=$('toast');if(old)old.remove();
  const d=document.createElement('div');d.id='toast';d.setAttribute('role','status');
  d.innerHTML='<span>Entry deleted</span><button type="button">Undo</button>';
  d.querySelector('button').onclick=()=>{if(!entries.some(x=>x.id===rec.id)){if(!CN.includes(rec.c))rec.c='Other';entries.push(rec);persist();render()}d.remove()};
  document.body.appendChild(d);setTimeout(()=>d.remove(),6000);
}
function move(n){
  if(view==='month'){cur.setDate(1);cur.setMonth(cur.getMonth()+n)}else cur.setDate(cur.getDate()+(view==='week'?7*n:n));
  editId=null;msg='';render();
}
document.addEventListener('click',ev=>{
  const t=ev.target;
  if(t.id==='save')return $('es')?gamSave():celebrateSave(t);
  const ac=t.closest('[data-acct]');if(ac)return acctAction(ac.dataset.acct);
  if(t.id==='cancel'){if($('es'))closeSheet();editId=null;msg='';return render()}
  const del=t.closest('[data-del]');
  if(del){
    const id=del.dataset.del,row=del.closest('.row');if(row&&row.classList.contains('out'))return;
    const go=()=>{const gone=entries.find(x=>x.id===id);entries=entries.filter(x=>x.id!==id);if(editId===id)editId=null;msg='';persist();render();if(gone)undoToast(gone)};
    if(row&&!matchMedia('(prefers-reduced-motion:reduce)').matches){row.classList.add('out');setTimeout(go,230)}else go();
    return;
  }
  const ed=t.closest('[data-edit]');
  if(ed){editId=ed.dataset.edit;msg='';if(gam())return openSheet();render();return window.scrollTo({top:0,behavior:'smooth'})}
  const cdx=t.closest('[data-cdx]');if(cdx)return closeCat();
  const ce=t.closest('[data-cedit]');
  if(ce){const e=entries.find(x=>x.id===ce.dataset.cedit);if(!e)return closeCat();closeCat();cur=pk(e.d);view='day';editId=e.id;msg='';render();if(gam())return openSheet();return window.scrollTo({top:0,behavior:'smooth'})}
  const lgc=t.closest('[data-cat]');if(lgc)return openCat(lgc.dataset.cat);
  const go=t.closest('[data-go]');
  if(go){closeFs();closeCat();cur=pk(go.dataset.go);view='day';return render()}
  if(t.closest('[data-fs]'))return openFs();
  if(t.closest('[data-fsx]'))return closeFs();
  if(t.closest('[data-fsr]')){const f=$('fso');f.classList.toggle('rot');f.querySelector('[data-fsr]').textContent=fsrLabel(f);return}
  if(t.closest('[data-cm]'))return openCats();
  const cx=t.closest('[data-cx]');if(cx){if(cx.dataset.cx==='add')return addCat();closeCats();return render()}
  const cd=t.closest('[data-cdel]');if(cd)return delCat(+cd.dataset.cdel);
  const cc=t.closest('[data-cc]');if(cc){newColor=cc.dataset.cc;return renderSheet()}
  const bk=t.closest('[data-b]');if(bk){const b=bk.dataset.b;return b==='save'?doBackup():b==='share'?shareBackup():$('rf').click()}
  const ql=t.closest&&t.closest('[data-ql]');if(ql){const f=$('fs');if(f&&f.value){setTimeVal('e',tm(f.value)+Number(ql.dataset.ql));bump('te')}return}
  const tr=t.closest('[data-tr]');if(tr)return openTime(tr.dataset.tr);
  const tpx=t.closest('[data-tpx]');if(tpx)return tpx.dataset.tpx==='set'?setTime():cancelTime();
  const ch=t.closest('[data-c]');if(ch){$('fc').value=ch.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===ch));return}
  if(t.id==='psave'){const k=key(cur),p=phone[k]||{t:0,apps:[]};p.t=Math.max(0,Math.min(1440,Math.round((+$('ph').value||0)*60+(+$('pm').value||0))));phone[k]=p;persist();return render()}
  if(t.id==='padd'){const n=$('an').value.trim(),m=Math.round(+$('am').value);if(!n||!(m>0&&m<=1440))return;const k=key(cur),p=phone[k]||{t:0,apps:[]};p.apps=p.apps||[];p.apps.push({n,m,s:$('as').checked});phone[k]=p;persist();return render()}
  const pd=t.closest('[data-pdel]');if(pd){const k=key(cur);phone[k].apps.splice(+pd.dataset.pdel,1);persist();return render()}
  if(t.closest('#gear'))return openSettings();
  if(t.closest('[data-sx]'))return closeSettings();
  const th=t.closest('[data-th]');if(th)return setPal(th.dataset.th);
  const tmb=t.closest('[data-tm]');if(tmb)return setTmode(tmb.dataset.tm);
  const scb=t.closest('[data-sc]');if(scb){xscope=scb.dataset.sc;return renderSettings()}
  const ckm=t.closest('[data-ckm]');if(ckm)return clockMode(ckm.closest('.clk'),ckm.dataset.ckm);
  const apb=t.closest('[data-apv]');
  if(apb){const w=apb.dataset.apw,c0=tm($(w==='s'?'fs':'fe').value),p=+apb.dataset.apv;if(t12(c0).p!==p)setTimeVal(w,c0+(p?720:-720));return}
  const x=t.closest('[data-x]');if(x)return exportCsv(x.dataset.x,xscope);
  const v=t.closest('#tabs button');if(v){view=v.dataset.v;editId=null;msg='';render()}
});
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('today').onclick=()=>{cur=new Date();cur.setHours(12,0,0,0);editId=null;msg='';render()};
let tmode=(()=>{let v=null;try{v=localStorage.getItem('dl_tmode')}catch(e){}return/^(clock|wheel)$/.test(v)?v:'wheel'})(),xscope='day';
const THEMES=[['aurora','Aurora','linear-gradient(135deg,#3B1E8A,#4FF0B4)'],['beta','Beta','#000'],['gamma','Gamma','linear-gradient(135deg,#C8F560,#101312)']];
const ICO={dl:'<svg class="si" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',ul:'<svg class="si" viewBox="0 0 24 24"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 19h14"/></svg>'};
function scopeLabel(sc){
  const ks=days(sc),a=pk(ks[0]),b=pk(ks[ks.length-1]);
  return sc==='day'?fmt(a,{weekday:'short',day:'numeric',month:'short'}):sc==='week'?fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'}):fmt(a,{month:'long',year:'numeric'});
}
function setTmode(m){tmode=m;try{localStorage.setItem('dl_tmode',m)}catch(e){}renderSettings();render()}
function openSettings(){
  closeSettings();xscope=view;
  const d=document.createElement('div');d.id='st';
  d.innerHTML='<div class="scrim" data-sx="close"></div><div class="sheet" id="stb"></div>';
  document.body.appendChild(d);renderSettings();acctPreload();
}
function closeSettings(){const d=$('st');if(d)d.remove()}
function renderSettings(){
  const sb=$('stb');if(!sb)return;const top=sb.scrollTop;
  const seg=(attr,cur,items)=>`<div class="segm">${items.map(x=>`<button type="button" class="${x[0]===cur?'on':''}" ${attr}="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const hints={clock:'Opens a small round clock. Pick the hour, then the minutes.',wheel:'Opens small scroll wheels. Drag or flick; the numbers cycle round.'};
  const lbl=scopeLabel(xscope);
  sb.innerHTML=`<div class="grab"></div><div class="shd"><b>Settings</b><button type="button" class="link sx" data-sx="close" aria-label="Close">×</button></div>
  <div class="sgh">Theme</div>
  <div class="themes">${THEMES.map(x=>`<button type="button" class="th${x[0]===curPal?' on':''}" data-th="${x[0]}"><i style="background:${x[2]}">${{beta:'β',gamma:'γ'}[x[0]]||''}</i><span>${x[1]}</span></button>`).join('')}</div>
  <div class="sgh">Time entry</div>
  ${seg('data-tm',tmode,[['clock','Clock'],['wheel','Wheel']])}<div class="shint">${hints[tmode]}</div>
  ${acctHTML()}
  <div class="sgh">Export CSV</div>
  ${seg('data-sc',xscope,[['day','Day'],['week','Week'],['month','Month']])}
  <div class="slist"><button type="button" class="srow" data-x="entries"><span>Entries<small>${lbl}</small></span>${ICO.dl}</button><button type="button" class="srow" data-x="summary"><span>Summary by category<small>${lbl}</small></span>${ICO.dl}</button><button type="button" class="srow" data-x="phone"><span>Phone screen time<small>${lbl}</small></span>${ICO.dl}</button></div>
  <div class="msg" id="xmsg"></div>
  <div class="sgh">Backup &amp; restore</div>
  <div class="slist"><button type="button" class="srow" data-b="save"><span>Save backup<small>One file with all entries and categories</small></span>${ICO.dl}</button>${shareable('{}')?`<button type="button" class="srow" data-b="share"><span>Share backup<small>Send to Drive, email or another app</small></span>${ICO.ul}</button>`:''}<button type="button" class="srow" data-b="load"><span>Restore from backup<small>Adds entries that aren’t on this phone yet</small></span>${ICO.ul}</button></div>
  <input type="file" id="rf" accept=".json,application/json" hidden>
  <div class="msg" id="bmsg">${meta.signed?'Your data is on this phone and syncs to your Google Drive. A backup file is an extra copy.':'Your data is stored only on this phone. Save a backup now and then (to Drive, or send it to yourself).'}</div>`;
  sb.scrollTop=top;
}
function setPal(p){
  curPal=PAL[p]?p:'gamma';
  if($('es'))closeSheet();
  document.documentElement.dataset.pal=curPal;
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content={gamma:'#101312',aurora:'#0B1033',beta:'#09090B'}[curPal];
  try{localStorage.setItem('dl_pal',curPal)}catch(e){}
  rebuildCats();
  document.querySelectorAll('.th').forEach(b=>b.classList.toggle('on',b.dataset.th===curPal));
  if($('app').children.length)render();
}
loadCats();setPal((()=>{let p=null;try{p=localStorage.getItem('dl_pal')}catch(e){}return PAL[p]?p:'gamma'})());
const backupJSON=()=>JSON.stringify({app:'dayledger',v:2,saved:new Date().toISOString(),entries,phone,cats});
const backupName=()=>`dayledger_backup_${key(new Date())}.json`;
const shareable=data=>{try{const f=new File([data],backupName(),{type:'application/json'});return navigator.canShare&&navigator.canShare({files:[f]})?f:null}catch(e){return null}};
function stampBackup(){try{localStorage.setItem('dl_lastbackup',new Date().toISOString())}catch(e){}setSync()}
async function doBackup(){
  const m=$('bmsg'),n=entries.length;
  try{
    await DL.save({filename:backupName(),data:backupJSON()});stampBackup();
    if(m)m.textContent='Backup started ('+n+(n===1?' entry':' entries')+'). Open your Downloads and check that '+backupName()+' is there. If it isn’t, use Share backup.';
  }catch(e){if(m)m.textContent='Couldn’t create the backup file. Try Share backup instead.'}
}
async function shareBackup(){
  const m=$('bmsg'),f=shareable(backupJSON());
  if(!f){if(m)m.textContent='Sharing files isn’t available here. Use Save backup.';return}
  try{await navigator.share({files:[f],title:'Daydial backup'});stampBackup();if(m)m.textContent='Backup shared. Make sure you chose somewhere safe, like Drive.'}
  catch(e){if(m)m.textContent=e&&e.name==='AbortError'?'Share cancelled. No backup was made.':'Couldn’t share the backup. Try Save backup instead.'}
}
document.addEventListener('change',async ev=>{
  if(ev.target.id!=='rf')return;const f=ev.target.files[0];if(!f)return;
  try{
    const j=JSON.parse(await f.text());if(!j||!Array.isArray(j.entries))throw 0;
    (Array.isArray(j.cats)?j.cats:[]).forEach(x=>{if(!x||typeof x.n!=='string')return;const n=cleanName(x.n);if(!n||cats.some(c=>c.n.toLowerCase()===n.toLowerCase()))return;const o={n};if(typeof x.c==='string'&&/^#[0-9a-f]{6}$/i.test(x.c))o.c=x.c;else if(!PAL.beta[n])o.c='#8E8E93';cats.splice(cats.findIndex(c=>c.n==='Other'),0,o)});
    saveCats();rebuildCats();
    const have=new Set(entries.map(e=>e.id));   /* also blocks repeats inside one file */let n=0;
    j.entries.forEach(e=>{if(e&&typeof e.id==='string'&&/^[\w-]{1,64}$/.test(e.id)&&!have.has(e.id)&&Number.isFinite(e.s)&&Number.isFinite(e.e)&&e.s>=0&&e.e<=1440&&e.e>e.s&&/^\d{4}-\d\d-\d\d$/.test(e.d)){entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c:CN.find(x=>x.toLowerCase()===cleanName(e.c).toLowerCase())||'Other',n:String(e.n||'').slice(0,120)});have.add(e.id);n++}});
    if(j.phone&&typeof j.phone==='object')Object.keys(j.phone).forEach(k=>{const p=j.phone[k];if(!/^\d{4}-\d\d-\d\d$/.test(k)||phone[k]||!p||typeof p!=='object')return;phone[k]={t:Math.max(0,Math.round(+p.t)||0),apps:(Array.isArray(p.apps)?p.apps:[]).filter(a=>a&&typeof a.n==='string'&&+a.m>0).map(a=>({n:a.n.slice(0,40),m:Math.round(+a.m),s:!!a.s}))}});
    persist();render();$('bmsg').textContent='Restored '+n+' new entries.';
  }catch(err){$('bmsg').textContent='That file isn’t a Daydial backup.'}
});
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
document.addEventListener('touchstart',e=>{const p=e.touches[0];tx=p.clientX;ty=p.clientY;tt=Date.now();tok=e.touches.length===1&&!e.target.closest('.tbl,.esw,.ewk,input,.sheet,.scrim,.fsov,.wheel,.clk,.dial circle')&&tx>24&&tx<innerWidth-24},{passive:true});
document.addEventListener('touchend',e=>{
  if(!tok)return;tok=false;const p=e.changedTouches[0],dx=p.clientX-tx,dy=p.clientY-ty;
  if(Date.now()-tt>700||Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.6)return;
  const V=['day','week','month'],i=V.indexOf(view)+(dx<0?1:-1);if(i<0||i>2)return;
  view=V[i];editId=null;msg='';render();try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
},{passive:true});

let seenDay=key(new Date());
document.addEventListener('visibilitychange',()=>{
  const now=key(new Date());if(document.hidden||now===seenDay)return;
  if(key(cur)===seenDay&&!editId){cur=pk(now);msg=''}
  seenDay=now;render();
});
/* ---------- overlays: Android Back and Escape close the top one ---------- */
function closeTop(){
  if($('vd'))closeVoice();else if($('tp'))cancelTime();else if($('cds'))closeCat();else if($('cs')){closeCats();render()}else if($('es'))closeSheet();else if($('st'))closeSettings();else if($('fso'))closeFs();
}
let pushed=false,skipPop=0,stack=[];
/* keep keyboard and screen reader focus inside the top panel, then give it back */
function syncFocus(){
  const open=[...document.body.children].filter(x=>['es','st','cs','cds','fso','tp','vd'].includes(x.id)),top=open[open.length-1];
  [...document.body.children].forEach(x=>{if(x.tagName!=='SCRIPT'&&x.id!=='toast')x.inert=!!top&&x!==top});
  const closed=stack.filter(s=>!open.includes(s.el));stack=stack.filter(s=>open.includes(s.el));
  if(top&&!stack.some(s=>s.el===top)){
    stack.push({el:top,from:closed.length?closed[0].from:document.activeElement});
    const panel=top.querySelector('.sheet,.tpbox')||top;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.tabIndex=-1;panel.focus({preventScroll:true});
  }else if(closed.length){
    const f=closed[0].from,back=f&&(f.isConnected?f:f.id&&$(f.id));
    if(back&&back.focus)back.focus({preventScroll:true});
  }
}
const syncBack=()=>{
  syncFocus();
  const open=['vd','tp','cds','cs','es','st','fso'].some(id=>$(id));
  if(open&&!pushed){pushed=true;history.pushState({overlay:1},'')}
  else if(!open&&pushed){pushed=false;skipPop++;history.back()}
};
new MutationObserver(syncBack).observe(document.body,{childList:true});
addEventListener('popstate',()=>{
  if(skipPop){skipPop--;return}
  if(!pushed)return;
  pushed=false;closeTop();syncBack();
});
/* another tab or window saved: reload so this one can't overwrite it */
addEventListener('storage',e=>{
  if(storageFail||(e.key&&!['daytracker','daytracker_phone','dl_cats'].includes(e.key)))return;
  cats=[];loadCats();rebuildCats();entries=[];phone={};loadStored();loadSyncState();snapSync();
  if(editId&&!entries.some(x=>x.id===editId))editId=null;
  render();if($('cs'))renderSheet();
});
init();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));