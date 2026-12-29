/* ---------- time entry: wheel / clock ---------- */
const WHEEL_GAIN={h:1.7,m:2.4,p:1};   /* finger distance multiplier: bigger = faster */
const FLING_TAU=300;                  /* momentum: bigger = keeps spinning longer */
const modn=(a,n)=>((a%n)+n)%n;
const wcol=(w,c)=>document.querySelector('#tp .wheel[data-w="'+w+'"] .wcol[data-col="'+c+'"]');
const colLoop=c=>c.dataset.loop==='1';
const colN=c=>+c.dataset.n;
const colVal=c=>colLoop(c)?modn(Math.round(c._p),colN(c)):Math.max(0,Math.min(colN(c)-1,Math.round(c._p)));
const colLabel=(c,i)=>c.dataset.col==='h'?String(i+1):c.dataset.col==='m'?pad(i):(i?'PM':'AM');
function colDraw(c){
  const n=colN(c),loop=colLoop(c),base=Math.round(c._p),els=c.children;
  for(let k=-3;k<=3;k++){
    const el=els[k+3],i=base+k,dist=i-c._p,a=Math.abs(dist);
    if(!loop&&(i<0||i>=n)){el.style.opacity=0;continue}
    const t=colLabel(c,modn(i,n));if(el._t!==t){el.textContent=t;el._t=t}
    el.style.transform='translateY('+(dist*WH)+'px) scale('+(1-Math.min(a,3)*.06)+')';
    el.style.opacity=Math.max(.08,1-a*.4);
  }
  c.setAttribute('aria-valuetext',colLabel(c,modn(base,n)));
}
function colStop(c){if(c._a){cancelAnimationFrame(c._a);c._a=0}}
function colMove(c,p,silent){
  if(!colLoop(c))p=Math.max(0,Math.min(colN(c)-1,p));
  c._p=p;colDraw(c);
  const v=colVal(c);
  if(v!==c._v){c._v=v;if(!silent)c.dispatchEvent(new CustomEvent('wchange',{bubbles:true}))}
}
function colAnim(c,target,ms,silent){
  colStop(c);const p0=c._p,t0=performance.now();
  const step=now=>{const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);colMove(c,p0+(target-p0)*e,silent);if(k<1&&c.isConnected)c._a=requestAnimationFrame(step);else c._a=0};
  c._a=requestAnimationFrame(step);
}
function colGoto(c,idx,smooth,silent){
  const n=colN(c);let target=idx;
  if(colLoop(c)){const d=modn(idx-Math.round(c._p),n);target=Math.round(c._p)+(d>n/2?d-n:d)}
  if(smooth)colAnim(c,target,260,silent);else{colStop(c);colMove(c,target,true)}
}
function colFling(c,v){
  colStop(c);let last=performance.now();const n=colN(c),loop=colLoop(c);
  const step=now=>{
    const dt=Math.min(40,now-last);last=now;
    let p=c._p+v*dt;v*=Math.exp(-dt/FLING_TAU);
    if(!loop&&(p<0||p>n-1)){p=Math.max(0,Math.min(n-1,p));colMove(c,p);return colAnim(c,Math.round(p),120)}
    colMove(c,p);
    if(Math.abs(v)>.006&&c.isConnected)c._a=requestAnimationFrame(step);
    else{c._a=0;colAnim(c,Math.round(c._p),180)}
  };
  c._a=requestAnimationFrame(step);
}
/* ---------- clock dial (lives inside the time pop-up) ---------- */
const CK_R=84;
const tick=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const SUN='<svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9"/></svg>';
const MOON='<svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const clockHTML=w=>{
  const face=(cls,labels)=>`<div class="face ${cls}">${labels.map((l,i)=>{const a=i*Math.PI/6;return`<span class="cn" style="--x:${(Math.sin(a)*CK_R).toFixed(1)}px;--y:${(-Math.cos(a)*CK_R).toFixed(1)}px">${l}</span>`}).join('')}</div>`;
  const hrs=[12,1,2,3,4,5,6,7,8,9,10,11],mins=Array.from({length:12},(_,i)=>pad(i*5));
  const ticks=Array.from({length:60},(_,i)=>`<i class="tk${i%5?'':' mj'}" style="--r:${i*6}deg"></i>`).join('');
  return`<div class="clk" data-w="${w}" data-mode="h" data-sky="day" style="--ang:0deg;--wang:0deg">
    <div class="ckhead"><button type="button" class="ckh" data-ckm="h"></button><b>:</b><button type="button" class="ckm" data-ckm="m"></button><span class="ap" data-ap="${w}"><button type="button" data-apw="${w}" data-apv="0">AM</button><button type="button" data-apw="${w}" data-apv="1">PM</button></span></div>
    <div class="clk-dial" tabindex="0" role="group" aria-label="Clock. Arrow keys change the selected hour or minute"><i class="sky dawn"></i><i class="sky day"></i><i class="sky dusk"></i><i class="sky night"></i><div class="arc"></div>${ticks}${face('fh',hrs)}${face('fm',mins)}<div class="skyc">${SUN}${MOON}<span class="skyl"></span></div><div class="clk-hand"><i class="knob"><span></span></i></div><b class="clk-dot"></b></div></div>`;
};
const clkEl=w=>document.querySelector('#tp .clk[data-w="'+w+'"]');
function clockApply(el){
  el.style.setProperty('--ang',el._cur.toFixed(2)+'deg');
  el.style.setProperty('--wang',(((el._cur%360)+360)%360).toFixed(2)+'deg');
}
function clockRun(el){
  if(el._run)return;el._run=true;let last=performance.now();
  const step=now=>{
    const dt=Math.min(50,now-last);last=now;
    el._cur+=(el._tgt-el._cur)*(1-Math.exp(-dt/(el.classList.contains('drag')?34:80)));
    if(Math.abs(el._tgt-el._cur)<.04||!el.isConnected){el._cur=el._tgt;clockApply(el);el._run=false;return}
    clockApply(el);requestAnimationFrame(step);
  };
  clockApply(el);requestAnimationFrame(step);
}
function clockPaint(w,instant){
  const el=clkEl(w);if(!el)return;
  const m=tm($(w==='s'?'fs':'fe').value),t=t12(m),mode=el.dataset.mode,hr=Math.floor(m/60);
  const target=mode==='h'?(t.h%12)*30:t.m*6;
  if(el._cur==null){el._cur=el._tgt=target}else el._tgt+=(((target-el._tgt)%360)+540)%360-180;   /* short way round */
  if(instant)el._cur=el._tgt;
  el.querySelector('.knob span').textContent=mode==='h'?t.h:pad(t.m);
  el.querySelector('.ckh').textContent=t.h;el.querySelector('.ckm').textContent=pad(t.m);
  el.querySelectorAll('[data-ckm]').forEach(b=>b.classList.toggle('on',b.dataset.ckm===mode));
  const sky=hr<5||hr>=20?'night':hr<8?'dawn':hr<17?'day':'dusk';
  if(el.dataset.sky!==sky)el.dataset.sky=sky;
  el.querySelector('.skyl').textContent=hr<5||hr>=20?'Night':hr<12?'Morning':hr<17?'Afternoon':'Evening';
  const lit=mode==='h'?(t.h%12)*5:t.m;
  if(el._lit!==lit||el._litMode!==mode){
    el._lit=lit;el._litMode=mode;
    (el._tk||(el._tk=el.querySelectorAll('.tk'))).forEach((x,i)=>x.classList.toggle('lit',i<=lit&&(mode==='m'||i%5===0)));
  }
  clockRun(el);
}
function clockMode(el,m){if(!el)return;el.dataset.mode=m;clockPaint(el.dataset.w)}
function clockPick(el,e){
  const r=el.querySelector('.clk-dial').getBoundingClientRect();
  let a=Math.atan2(e.clientX-(r.left+r.width/2),-(e.clientY-(r.top+r.height/2)))*180/Math.PI;if(a<0)a+=360;
  const w=el.dataset.w,fld=$(w==='s'?'fs':'fe'),before=fld.value,cur=tm(before),t=t12(cur),h=el.dataset.mode==='h';
  setTimeVal(w,h?((Math.round(a/30)%12)+(t.p?12:0))*60+t.m:Math.floor(cur/60)*60+Math.round(a/6)%60,true);
  if(fld.value!==before&&(h||tm(fld.value)%5===0))tick(5);
}
const dialOf=e=>e.target.closest&&e.target.closest('.clk-dial');
document.addEventListener('pointerdown',e=>{
  const dl=dialOf(e);if(!dl||e.button>0)return;
  const el=dl.closest('.clk');el.classList.add('drag');dl._on=true;
  try{dl.setPointerCapture(e.pointerId)}catch(_){}
  clockPick(el,e);
});
document.addEventListener('pointermove',e=>{const dl=dialOf(e);if(dl&&dl._on)clockPick(dl.closest('.clk'),e)});
function dialEnd(e){
  const dl=dialOf(e);if(!dl||!dl._on)return;dl._on=false;
  const el=dl.closest('.clk');el.classList.remove('drag');
  if(el.dataset.mode==='h')setTimeout(()=>clockMode(el,'m'),260);   /* hour set → slide on to the minutes */
}
document.addEventListener('pointerup',dialEnd);document.addEventListener('pointercancel',dialEnd);

document.addEventListener('keydown',e=>{
  const d={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(!d||!e.target.matches)return;
  if(e.target.matches('.wcol')){e.preventDefault();const c=e.target;colStop(c);colMove(c,Math.round(c._p)+(c.dataset.col==='p'?-d:d))}
  else if(e.target.matches('.clk-dial')){e.preventDefault();const el=e.target.closest('.clk'),w=el.dataset.w;setTimeVal(w,tm($(w==='s'?'fs':'fe').value)+d*(el.dataset.mode==='h'?60:1))}
});
/* ---------- the small time box ---------- */
let tsnap=null;
function openTime(w){
  closeTime(true);
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  tsnap=[fs.value,fe.value];
  const d=document.createElement('div');d.id='tp';d.dataset.w=w;
  d.style.setProperty('--ckc',CATS[$('fc').value]||'var(--acc)');   /* the clock wears the colour of the category being logged */
  d.innerHTML=`<div class="scrim" data-tpx="cancel"></div><div class="tpbox"><div class="tptop"><b>${w==='s'?'Starts':'Ends'}</b><span id="tpd"></span></div>${tmode==='clock'?clockHTML(w):wheelHTML(w)}<div class="tpbtn"><button type="button" class="btn" data-tpx="cancel">Cancel</button><button type="button" class="btn pri" data-tpx="set">Set</button></div></div>`;
  document.body.appendChild(d);
  const box=d.querySelector('.tpbox'),pill=$(w==='s'?'ts':'te').getBoundingClientRect(),bx=box.getBoundingClientRect();
  box.style.transformOrigin=(pill.left+pill.width/2-bx.left)+'px '+(pill.top+pill.height/2-bx.top)+'px';   /* grows out of the time you tapped */
  d.querySelectorAll('.wcol').forEach(c=>{c._p=0;c._v=-1;colDraw(c)});
  wheelSet(w,tm($(w==='s'?'fs':'fe').value));
  const el=clkEl(w);if(el){el.dataset.mode='h';clockPaint(w,true)}
  paintTimes();
  requestAnimationFrame(()=>d.classList.add('in'));
}
function closeTime(now){
  const d=$('tp');if(!d)return;
  d.querySelectorAll('.wcol').forEach(c=>{colStop(c);clearTimeout(c._wt);c._d=null});   /* a spinning wheel stops here */
  if(now){d.remove();return}
  d.id='tp-out';d.classList.remove('in');d.classList.add('out');setTimeout(()=>d.remove(),220);
}
function cancelTime(){if(tsnap){$('fs').value=tsnap[0];$('fe').value=tsnap[1];paintTimes()}tsnap=null;closeTime()}
function setTime(){if($('tp')&&$('tpd').classList.contains('bad'))return;tsnap=null;closeTime()}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeTop();
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('div[data-go]')){e.preventDefault();e.target.click()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-cat]')){e.preventDefault();openCat(e.target.dataset.cat)}
});


function wheelRead(w){
  const g=k=>{const el=wcol(w,k);return el?colVal(el):0};
  return(((g('h')+1)%12)+(g('p')?12:0))*60+g('m');
}
function wheelSet(w,m,smooth){
  const t=t12(m),idx={h:t.h-1,m:t.m,p:t.p};
  ['h','m','p'].forEach(k=>{const el=wcol(w,k);if(el)colGoto(el,idx[k],smooth,true)});
}
function apPaint(w,m){
  const p=t12(m).p;
  document.querySelectorAll('[data-ap="'+w+'"] button').forEach(b=>b.classList.toggle('on',+b.dataset.apv===p));
}
function paintTimes(){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  const s=tm(fs.value),e=tm(fe.value),ok=e!==s,d=$('dur');
  if($('ts'))$('ts').textContent=fmtT(s);if($('te'))$('te').textContent=fmtT(e);
  apPaint('s',s);apPaint('e',e);clockPaint('s');clockPaint('e');
  d.textContent=ok?spanText(s,e):SAME;d.classList.toggle('bad',!ok);
  const tp=$('tp'),pd=tp&&tp.querySelector('#tpd');if(pd){pd.textContent=ok?'Duration '+spanText(s,e):SAME;pd.classList.toggle('bad',!ok);const sb=tp.querySelector('[data-tpx="set"]');if(sb)sb.disabled=!ok}
}
function setTimeVal(w,m,fromControl){
  const fs=$('fs'),fe=$('fe');if(!fs||!fe)return;
  m=modn(Math.round(m),1440);
  let s=tm(fs.value),e=tm(fe.value);
  if(w==='s'){const d=modn(e-s,1440);s=m;e=modn(m+d,1440)}else e=m;   /* moving Start keeps the duration, like iOS Calendar */
  fs.value=hm(s);fe.value=hm(e);paintTimes();
  if(!fromControl)wheelSet(w,w==='s'?s:e,true);
  if(w==='s')wheelSet('e',e);
}
function bump(id){const el=$(id);if(!el)return;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
function initForm(){
  const f=$('fs'),card=f&&f.closest('.card');if(!card||card.dataset.ready)return;
  card.dataset.ready='1';paintTimes();
}
const wheelHTML=w=>{
  const c=(k,n,l)=>`<div class="wcol" tabindex="0" role="spinbutton" aria-label="${{h:'Hour',m:'Minute',p:'AM or PM'}[k]}" data-col="${k}" data-n="${n}" data-loop="${l}">${'<div class="wi"></div>'.repeat(7)}</div>`;
  return`<div class="wheel" data-w="${w}"><div class="wsel"></div>${c('h',12,1)}${c('m',60,1)}${c('p',2,0)}</div>`;
};
const SAME='Start and end are the same';
const spanText=(s,e)=>dur(modn(e-s,1440)).trim()+(e&&e<s?' · ends next day':'');
function timeRows(s,e){
  const durRow=`<div class="trow static"><span class="tl">Duration</span><span class="tv" id="dur">${e!==s?spanText(s,e):SAME}</span></div>`;
  return`<div class="tgrp" id="tg"><button type="button" class="trow" data-tr="s"><span class="tl">Starts</span><span class="tv" id="ts">${fmtT(s)}</span></button><button type="button" class="trow" data-tr="e"><span class="tl">Ends</span><span class="tv" id="te">${fmtT(e)}</span></button>${durRow}</div>`;
}

