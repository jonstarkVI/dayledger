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
  d.querySelector('button').onclick=()=>{if(!entries.some(x=>x.id===rec.id)){if(!CN.includes(rec.c))rec.c='Other';entries.push(rec);if(typeof undoTimetableSkip==='function')undoTimetableSkip(rec);persist();render()}d.remove()};
  document.body.appendChild(d);setTimeout(()=>d.remove(),6000);
}
function move(n){
  if(view==='month'){const d=cur.getDate();cur.setDate(1);cur.setMonth(cur.getMonth()+n);cur.setDate(Math.min(d,new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate()))}else cur.setDate(cur.getDate()+(view==='week'?7*n:n));
  editId=null;msg='';render();
}
document.addEventListener('click',ev=>{
  const t=ev.target;
  if(t.id==='save')return $('es')?gamSave():celebrateSave(t);
  const ac=t.closest('[data-acct]');if(ac)return acctAction(ac.dataset.acct);
  if(t.id==='cancel'){if($('es'))return closeSheet();editId=null;msg='';return render()}
  const del=t.closest('[data-del]');
  if(del){
    const id=del.dataset.del,row=del.closest('.row');if(row&&row.classList.contains('out'))return;
    const go=()=>{const gone=entries.find(x=>x.id===id);entries=entries.filter(x=>x.id!==id);if(typeof noteTimetableSkip==='function')noteTimetableSkip(gone);if(editId===id)editId=null;msg='';persist();render();if(gone)undoToast(gone)};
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
  const ch=t.closest('[data-c]');if(ch){$('fc').value=ch.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===ch));if($('es')&&typeof applyAddPins==='function')applyAddPins();return}
  if(t.id==='psave'){const k=key(cur),p=phone[k]||{t:0,apps:[]};p.t=Math.max(0,Math.min(1440,Math.round((+$('ph').value||0)*60+(+$('pm').value||0))));phone[k]=p;persist();return render()}
  if(t.id==='padd'){const n=$('an').value.trim(),m=Math.round(+$('am').value);if(!n||!(m>0&&m<=1440))return;const k=key(cur),p=phone[k]||{t:0,apps:[]};p.apps=p.apps||[];p.apps.push({n,m,s:$('as').checked});phone[k]=p;persist();return render()}
  const pd=t.closest('[data-pdel]');if(pd){const k=key(cur);phone[k].apps.splice(+pd.dataset.pdel,1);persist();return render()}
  if(t.closest('#gear'))return openSettings();
  if(t.closest('[data-sx]'))return closeSettings();
  const th=t.closest('[data-th]');if(th)return switchPal(th.dataset.th);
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
const THEMES=[['pop','Pop','#F6F0E3'],['aurora','Aurora','linear-gradient(135deg,#3B1E8A,#4FF0B4)'],['beta','Beta','#000'],['interstellar','Interstellar','radial-gradient(circle at 30% 30%,#C9D8FF,#6E8CFF 50%,#04061A)']];
const ICO={dl:'<svg class="svi" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',ul:'<svg class="svi" viewBox="0 0 24 24"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 19h14"/></svg>'};
function scopeLabel(sc){
  const ks=days(sc),a=pk(ks[0]),b=pk(ks[ks.length-1]);
  return sc==='day'?fmt(a,{weekday:'short',day:'numeric',month:'short'}):sc==='week'?fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'}):fmt(a,{month:'long',year:'numeric'});
}
function setTmode(m){tmode=m;try{localStorage.setItem('dl_tmode',m)}catch(e){}renderSettings();render()}
function openSettings(){
  closeSettings();xscope=view;
  const d=document.createElement('div');d.id='st';
  d.innerHTML='<div class="scrim" data-sx="close"></div><div class="sheet" id="stb"></div>';
  document.body.appendChild(d);renderSettings();
  setTimeout(()=>{if($('st'))acctPreload()},350);   /* after the sheet has slid in */
  setTimeout(()=>{if($('st'))warmInterstellar()},400);   /* decode Interstellar's pictures before a theme tap */
  setTimeout(()=>{if($('st'))warmPop()},300);   /* decode Pop's embedded fonts before a theme tap, so switching to Pop never flashes fallback type */
}
function closeSettings(){const d=$('st');if(d)d.remove()}
const SI={dl:'<svg class="svi" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',ul:'<svg class="svi" viewBox="0 0 24 24"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 19h14"/></svg>',
 list:'<svg class="svi" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/></svg>',
 chart:'<svg class="svi" viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
 phone:'<svg class="svi" viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></svg>',
 clock:'<svg class="svi" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
 wheel:'<svg class="svi" viewBox="0 0 24 24"><path d="M5 8h14M5 16h14"/><rect x="8" y="9.5" width="8" height="5" rx="1.5"/></svg>',
 share:'<svg class="svi" viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/></svg>',
 restore:'<svg class="svi" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v5h5"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
 chev:'<svg class="sv" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
 palette:'<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.6 1.6 0 0 1 1.1-2.7H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10" cy="7.3" r="1.1"/><circle cx="14.5" cy="7.3" r="1.1"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
 cloud:'<svg viewBox="0 0 24 24"><path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 17.5 18z"/></svg>'};
/* mini preview of each theme: [page background, title bar, dial segments..., tab bar, active tab]. Unknown themes fall back to their swatch colour. */
const THEME_LOOK={aurora:['#0B1033','#E8ECFF',['#4FF0B4','#8B7CFF','#FF7AB6','#3A3470'],'rgba(255,255,255,.12)','#4FF0B4'],beta:['#09090B','#FFFFFF',['#FFFFFF','#A1A1AA','#52525B','#27272A'],'#1C1C1F','#FFFFFF'],gamma:['#101312','#F2F5F0',['#C8F560','#7FD1B9','#F2B36B','#2A312E'],'#1B201E','#C8F560'],interstellar:['#050506','#F4F1EB',['#F0A64B','#FFD9A0','#8FA6BC','#1A1A1E'],'rgba(255,255,255,.10)','#F0A64B'],pop:['#F6F0E3','#19182C',['#3039D6','#DDF66A','#FF8052','#B9A8F6'],'#FFFCF4','#3039D6']};
function themeCard(x){
  const on=x[0]===curPal,L=THEME_LOOK[x[0]];
  const pv=L?`<i class="tpv" style="background:${L[0]}"><span class="bar"><b style="background:${L[1]}"></b><em style="background:${L[4]}"></em></span><span class="dial" style="background:conic-gradient(${L[2][0]} 0 35%,${L[2][1]} 35% 62%,${L[2][2]} 62% 80%,${L[2][3]} 80%)"><u style="background:${L[0]}"></u></span><span class="tabs" style="background:${L[3]}"><u style="background:${L[4]}"></u><u></u><u></u></span></i>`
   :`<i class="tpv tgen" style="background:${x[2]}"><span class="dial"><u></u></span></i>`;
  return `<button type="button" class="th${on?' on':''}" data-th="${x[0]}" aria-pressed="${on}">${pv}<span class="nm">${x[1]}</span>${on?`<span class="tick">${SI.check}</span>`:''}</button>`;
}
const sgh=(ico,t,r)=>`<div class="sgh"><span class="sgh-i">${ico}</span>${t}${r?`<span class="sgh-r">${r}</span>`:''}</div>`;
function renderSettings(){
  const sb=$('stb');if(!sb)return;const top=sb.firstChild?sb.scrollTop:0;
  const hints={clock:'Opens a small round clock. Pick the hour, then the minutes.',wheel:'Opens small scroll wheels. Drag or flick; the numbers cycle round.'};
  const lbl=scopeLabel(xscope);
  const curName=(THEMES.find(x=>x[0]===curPal)||[])[1]||'';
  const mode=(m,t,s,pv)=>`<button type="button" class="tmode${tmode===m?' on':''}" data-tm="${m}" aria-pressed="${tmode===m}"><span class="pv">${pv}</span><b>${t}</b><small>${s}</small></button>`;
  const xb=(k,ico,cls,t)=>`<button type="button" class="srow xb" data-x="${k}"><span class="xi ${cls}">${ico}</span><span>${t}</span><small class="xdl">${SI.dl}CSV</small></button>`;
  sb.innerHTML=`<div class="grab"></div><div class="shd sthd"><span class="stgi">${SI.gear}</span><span class="stt"><b>Settings</b><small>Appearance, time entry and your data</small></span><button type="button" class="link sx" data-sx="close" aria-label="Close">×</button></div>
  ${sgh(SI.palette,'Theme',curName)}
  <div class="themes" style="--n:${Math.min(THEMES.length,4)}">${THEMES.map(themeCard).join('')}</div>
  ${sgh(SI.clock,'Time entry')}
  <div class="grp modes">${mode('clock','Clock','Round clock face','<span class="clk"></span>')}${mode('wheel','Wheel','Scroll wheels','<span class="whl"><span><i>08</i><b>09</b><i>10</i></span><span><i>29</i><b>30</b><i>31</i></span></span>')}</div>
  <div class="shint">${hints[tmode]}</div>
  ${typeof timetableSettingsRowHTML==='function'?timetableSettingsRowHTML():''}
  ${acctHTML()}
  ${sgh(SI.dl,'Export CSV',lbl)}
  <div class="grp"><div class="segm scope">${[['day','Day'],['week','Week'],['month','Month']].map(x=>`<button type="button" class="${x[0]===xscope?'on':''}" data-sc="${x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="slist xgrid">${xb('entries',SI.list,'c-acc','Entries')}${xb('summary',SI.chart,'c-teal','Summary by category')}${xb('phone',SI.phone,'c-amber','Phone screen time')}</div></div>
  <div class="msg" id="xmsg"></div>
  ${sgh(SI.ul,'Backup &amp; restore')}
  <div class="slist grp">${`<button type="button" class="srow" data-b="save"><span class="xi c-acc">${SI.dl}</span><span>Save backup<small>One file with entries, categories and app usage settings</small></span><span class="ch">${SI.chev}</span></button>`}${shareOk()?`<button type="button" class="srow" data-b="share"><span class="xi c-teal">${SI.share}</span><span>Share backup<small>Send to Drive, email or another app</small></span><span class="ch">${SI.chev}</span></button>`:''}<button type="button" class="srow" data-b="load"><span class="xi c-blue">${SI.restore}</span><span>Restore from backup<small>Adds entries that aren’t on this phone yet</small></span><span class="ch">${SI.chev}</span></button></div>
  <input type="file" id="rf" accept=".json,application/json" hidden>
  <div class="msg sfoot" id="bmsg"><span class="xi">${SI.phone}</span><span>${meta.signed?'Your data is on this phone and syncs to your Google Drive. A backup file is an extra copy.':'Your data is stored only on this phone. Save a backup now and then (to Drive, or send it to yourself).'}</span></div>`;
  if(top)sb.scrollTop=top;
}
function setPal(p){
  const wasInter=curPal==='interstellar';
  curPal=(PAL[p]&&p!=='gamma')||p==='pop'?p:'interstellar';   /* Gamma is retired: it lands on Interstellar */
  if($('es'))closeSheet();
  const root=document.documentElement,live=!!$('app').children.length;
  if(live)root.classList.add('nosw');
  root.dataset.pal=curPal;
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content={gamma:'#101312',aurora:'#0B1033',beta:'#09090B',interstellar:'#020308',pop:'#F6F0E3'}[curPal];
  try{localStorage.setItem('dl_pal',curPal)}catch(e){}
  rebuildCats();
  const sb=$('stb');
  if(sb){   /* move the tick and theme name in place instead of rebuilding Settings */
    sb.querySelectorAll('.th').forEach(b=>{const on=b.dataset.th===curPal;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
      const tk=b.querySelector('.tick');if(on&&!tk)b.insertAdjacentHTML('beforeend',`<span class="tick">${SI.check}</span>`);else if(!on&&tk)tk.remove()});
    const hd=sb.querySelector('.themes')?.previousElementSibling,nm=hd&&hd.querySelector('.sgh-r');
    if(nm)nm.textContent=(THEMES.find(x=>x[0]===curPal)||[])[1]||'';else renderSettings();
  }
  if(typeof syncRecapTheme==='function')syncRecapTheme();
  if(live){void root.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>{   /* while a theme crossfade runs, keep transitions off until it ends (removing nosw recalcs style for the whole page) */
    const vt=palVT;if(vt)vt.finished.catch(()=>{}).then(()=>{if(!palVT)root.classList.remove('nosw')});else root.classList.remove('nosw')}))}
}
/* Theme switches crossfade from the old look to the new one (about 300 ms) in every direction.
   The browser snapshots the screen first, applies the new theme underneath, then fades the snapshot out,
   so the heavy work of entering or leaving Interstellar happens behind the old picture instead of as a freeze.
   Falls back to the plain instant swap without the View Transitions API or with reduced motion; startup stays instant. */
let palVT=null;
function switchPal(p){
  const next=(PAL[p]&&p!=='gamma')||p==='pop'?p:'interstellar';
  const live=!!$('app').children.length;
  if(!live||next===curPal||typeof document.startViewTransition!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches)return setPal(p);
  if(palVT)palVT.skipTransition();
  const root=document.documentElement;root.classList.add('thx');
  let vt;
  try{vt=document.startViewTransition(()=>setPal(p))}catch(e){root.classList.remove('thx');return setPal(p)}
  palVT=vt;
  vt.finished.catch(()=>{}).then(()=>{if(palVT===vt){palVT=null;root.classList.remove('thx')}});
}
loadCats();setPal((()=>{let p=null;try{p=localStorage.getItem('dl_pal')}catch(e){}return (PAL[p]&&p!=='gamma')||p==='pop'?p:'interstellar'})());
const backupJSON=()=>JSON.stringify({app:'dayledger',v:2,saved:new Date().toISOString(),entries,phone,cats,usage:JSON.parse(localStorage.getItem('dl_usage')||'null'),...(typeof timetableExport==='function'?{timetable:timetableExport()}:{})});
const backupName=()=>`dayledger_backup_${key(new Date())}.json`;
const shareable=data=>{try{const f=new File([data],backupName(),{type:'application/json'});return navigator.canShare&&navigator.canShare({files:[f]})?f:null}catch(e){return null}};
let canShareB=null;const shareOk=()=>canShareB??(canShareB=!!shareable('{}'));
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
    j.entries.forEach(e=>{if(e&&typeof e.id==='string'&&/^[\w-]{1,64}$/.test(e.id)&&!have.has(e.id)&&Number.isFinite(e.s)&&Number.isFinite(e.e)&&e.s>=0&&e.e<=1440&&e.e>e.s&&/^\d{4}-\d\d-\d\d$/.test(e.d)){entries.push({id:e.id,d:e.d,s:e.s,e:e.e,c:CN.find(x=>x.toLowerCase()===cleanName(e.c).toLowerCase())||'Other',n:String(e.n||'').slice(0,120),...(typeof e.tt==='string'&&/^[\w-]{1,64}$/.test(e.tt)?{tt:e.tt}:{})});have.add(e.id);n++}});
    if(j.timetable&&typeof mergeTimetableBackup==='function')mergeTimetableBackup(j.timetable);
    if(j.phone&&typeof j.phone==='object')Object.keys(j.phone).forEach(k=>{const p=j.phone[k];if(!/^\d{4}-\d\d-\d\d$/.test(k)||phone[k]||!p||typeof p!=='object')return;phone[k]={t:Math.max(0,Math.round(+p.t)||0),apps:(Array.isArray(p.apps)?p.apps:[]).filter(a=>a&&typeof a.n==='string'&&+a.m>0).map(a=>({n:a.n.slice(0,40),m:Math.round(+a.m),s:!!a.s}))}});
    if(j.usage&&Array.isArray(j.usage.apps)&&Array.isArray(j.usage.cats)){localStorage.setItem('dl_usage',JSON.stringify(j.usage));setTimeout(()=>location.reload(),1200)}
    persist();render();if($('bmsg'))$('bmsg').textContent='Restored '+n+(n===1?' new entry.':' new entries.');
  }catch(err){if($('bmsg'))$('bmsg').textContent='That file isn’t a Daydial backup.'}
});
addEventListener('resize',()=>{const d=$('fso');if(d&&innerWidth>innerHeight&&d.classList.contains('rot')){d.classList.remove('rot');d.querySelector('[data-fsr]').textContent=fsrLabel(d)}});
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
function onWheel(e){
  const c=wcolOf(e);if(!c)return;e.preventDefault();
  colStop(c);colMove(c,c._p+e.deltaY/WH*.8*(WHEEL_GAIN[c.dataset.col]||1));
  clearTimeout(c._wt);c._wt=setTimeout(()=>colAnim(c,Math.round(c._p),140),110);
}
document.addEventListener('wchange',e=>{if(!e.target.closest('#tp'))return;const w=e.target.closest('.wheel').dataset.w;setTimeVal(w,wheelRead(w),true)});
let tx=0,ty=0,tt=0,tok=false;
document.addEventListener('touchstart',e=>{const p=e.touches[0];tx=p.clientX;ty=p.clientY;tt=Date.now();tok=e.touches.length===1&&!e.target.closest('.tbl,.esw,.ewk,input,.sheet,.scrim,.fsov,.wheel,.clk,.dial circle')&&tx>24&&tx<innerWidth-24},{passive:true});
document.addEventListener('touchend',e=>{
  if(!tok)return;tok=false;const p=e.changedTouches[0],dx=p.clientX-tx,dy=p.clientY-ty;
  if(drawing&&drawing.on||performance.now()-swiped<300||['vd','tp','cds','cs','es','st','fso','ewel','rcsh','ttsh'].some(id=>$(id)))return;
  if(Date.now()-tt>700||Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.6)return;
  const V=[...$('tabs').querySelectorAll('button')].map(b=>b.dataset.v),i=V.indexOf(view)+(dx<0?1:-1);if(i<0||i>=V.length)return;
  view=V[i];editId=null;msg='';render();try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
},{passive:true});

let seenDay=key(new Date());
document.addEventListener('visibilitychange',()=>{
  const now=key(new Date());if(document.hidden)return;
  const busy=['vd','tp','cds','cs','es','st','fso','rcsh','ttsh'].some(id=>$(id));
  if(now===seenDay){if(!busy&&view==='day'&&key(cur)===now&&!drawing&&!sw)render();return}   /* bring the Now marker up to date */
  if($('es'))return;   /* don't move an open entry to another day */
  if(key(cur)===seenDay&&!editId){cur=pk(now);msg=''}
  seenDay=now;render();
});
/* ---------- overlays: Android Back and Escape close the top one ---------- */
function closeTop(){
  if($('vd'))closeVoice();else if($('tp'))cancelTime();else if($('rcsh'))closeRecapSheet();else if($('ttsh'))closeTimetable();else if($('cds'))closeCat();else if($('cs')){closeCats();render()}else if($('es'))closeSheet();else if($('st'))closeSettings();else if($('fso'))closeFs();
}
let pushed=false,skipPop=0,stack=[];
/* keep keyboard and screen reader focus inside the top panel, then give it back */
/* keep input inside the open panel (the cheap stand-in for inert) */
let modalTop=null;
const behind=t=>modalTop&&modalTop.isConnected&&t instanceof Node&&t!==document&&t!==document.body&&t!==document.documentElement&&!modalTop.contains(t)&&!(t.parentElement||t).closest?.('#toast')&&t.id!=='toast';
['pointerdown','mousedown','touchstart','click','keydown'].forEach(ev=>addEventListener(ev,e=>{
  if(!e.isTrusted||!behind(e.target)||e.key==='Escape')return;
  e.stopImmediatePropagation();if(ev==='click'||ev==='keydown')e.preventDefault();
},true));
addEventListener('focusin',e=>{if(behind(e.target)){const p=modalTop.querySelector('.sheet,.tpbox')||modalTop;p.focus({preventScroll:true})}},true);
addEventListener('keydown',e=>{
  if(e.key!=='Tab'||!modalTop||!modalTop.isConnected)return;
  const f=[...modalTop.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(x=>!x.disabled&&x.tabIndex>=0&&!x.hidden&&x.type!=='hidden'&&x.getClientRects().length);
  if(!f.length){e.preventDefault();return}
  const i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}
},true);
function syncFocus(){
  const open=[...document.body.children].filter(x=>['es','st','cs','cds','fso','tp','vd','rcsh','ttsh'].includes(x.id)),top=open[open.length-1];
  modalTop=top||null;
  /* hide the background from assistive tech without restyling the whole page */
  [...document.body.children].forEach(x=>{if(x.tagName==='SCRIPT'||x.id==='toast')return;const bg=!!top&&x!==top;
    if(bg&&!('_ah' in x)){x._ah=x.getAttribute('aria-hidden');x.setAttribute('aria-hidden','true')}
    else if(!bg&&('_ah' in x)){if(x._ah==null)x.removeAttribute('aria-hidden');else x.setAttribute('aria-hidden',x._ah);delete x._ah}});
  if(top&&!top._l){top._l=1;top.addEventListener('touchmove',pullMove,{passive:false});if(top.id==='tp')top.addEventListener('wheel',onWheel,{passive:false})}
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
  const open=['vd','tp','cds','cs','es','st','fso','rcsh','ttsh'].some(id=>$(id));
  document.documentElement.classList.toggle('locked',open);
  if(open&&!pushed){pushed=true;history.pushState({overlay:1},'')}
  else if(!open&&pushed){pushed=false;skipPop++;history.back();closedAt=performance.now()}
};
/* a quick second tap on Save or Close must not land on whatever was underneath */
let closedAt=-1e9;
document.addEventListener('click',e=>{if(e.isTrusted&&e.detail>0&&performance.now()-closedAt<300&&!e.target.closest('#toast')){e.stopPropagation();e.preventDefault()}},true);
new MutationObserver(syncBack).observe(document.body,{childList:true});
addEventListener('popstate',()=>{
  if(skipPop){skipPop--;return}
  if(!pushed)return;
  pushed=false;closeTop();syncBack();
});
/* another tab or window saved: reload so this one can't overwrite it */
addEventListener('storage',e=>{
  if(storageFail||(e.key&&!['daytracker','daytracker_phone','dl_cats','dl_tt'].includes(e.key)))return;
  cats=[];loadCats();rebuildCats();entries=[];phone={};loadStored();if(typeof loadTimetable==='function')loadTimetable();loadSyncState();snapSync();
  if(editId&&!entries.some(x=>x.id===editId))editId=null;
  render();if($('cs'))renderSheet();
});
init();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
/* Interstellar's star field, film motifs and black-hole pictures are only loaded the first time the theme is shown.
   Decoding them while Settings is open makes the first switch into Interstellar start sooner. Skipped when Interstellar is already on. */
var popWarm=false;
function warmPop(){
  if(popWarm||!document.fonts)return;popWarm=true;
  ['800 20px "Guide Grotesk"','500 14px "Guide Sans"','700 14px "Guide Sans"','italic 20px "Guide Serif"','500 12px "Guide Mono"','400 23px "Guide Black"'].forEach(f=>{try{document.fonts.load(f,'Daydial 16h logged 0123')}catch(e){}});
}
var interWarm=false;
function warmInterstellar(){
  if(interWarm||curPal==='interstellar')return;interWarm=true;
  const urls=new Set(['img/sky-motifs.png','img/gargantua-back.png','img/gargantua-front.png']);
  try{for(const ss of document.styleSheets){let rules;try{rules=ss.cssRules}catch(e){continue}
    const walk=rs=>{for(const r of rs){if(r.cssRules)walk(r.cssRules);if(r.selectorText&&r.selectorText.includes('interstellar')&&r.style){for(const m of r.style.cssText.matchAll(/url\(("|')?(.*?)\1\)/g))if(m[2].startsWith('data:image/svg'))urls.add(m[2])}}};
    walk(rules)}}catch(e){}
  const d=document.createElement('div');d.id='iswarm';d.setAttribute('aria-hidden','true');
  d.style.cssText='position:fixed;left:-9999px;top:0;width:4px;height:4px;overflow:hidden;opacity:.01;pointer-events:none';
  urls.forEach(u=>{const s=document.createElement('i');s.style.cssText='display:block;width:2px;height:2px';s.style.backgroundImage='url("'+String(u).replace(/"/g,'%22')+'")';d.appendChild(s)});
  document.body.appendChild(d);
}
