/* One-tap timer: tap a category to start, tap another to switch, Stop to save. */
const TK='dl_timer';
const bar=document.createElement('section');bar.id='tbar';bar.setAttribute('aria-label','Timer');document.getElementById('app').before(bar);
const running=()=>{try{const t=JSON.parse(localStorage.getItem(TK));return t&&typeof t.c==='string'&&t.t>0?t:null}catch(e){return null}};
/* the four quick buttons are chosen once and then stay where they are */
function topCats(){
  /* pinned shortcuts are exactly what shows around the dial; the saved automatic picks stay untouched so Reset brings them back */
  const pins=getPins('dial');if(pins.length)return pins;
  let q=[];try{q=JSON.parse(localStorage.getItem('dl_quick'))||[]}catch(e){}if(!Array.isArray(q))q=[];
  const from=key(new Date(Date.now()-30*864e5)),n={};entries.forEach(e=>{if(e.d>=from)n[e.c]=(n[e.c]||0)+1});
  const out=[...new Set([...getPins('dial'),...q,...Object.keys(n).sort((a,b)=>n[b]-n[a]),'Study','Classes','Meals','Social Media',...CN])].filter(c=>CN.includes(c)&&c!=='Other').slice(0,4);
  try{if(entries.length)localStorage.setItem('dl_quick',JSON.stringify(out))}catch(e){}
  return out;
}
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function drawTimer(){
  const t=running();bar.hidden=view!=='day';
  /* Gamma: the timer lives inside the dial (corners and centre), so it takes no height */
  const app=document.getElementById('app'),ring=gam()&&view==='day'?app.querySelector('.edonut .ringw'):null;
  if(ring){if(bar.parentNode!==ring)ring.appendChild(bar)}else if(bar.nextElementSibling!==app)app.before(bar);
  bar.classList.toggle('dock',!!ring);
  if(ring)return drawDock(t);
  const top=t&&t.end?`<div class="trun" style="--cc:${CATS[t.c]}"><div><b>${esc(t.c)}</b><small>Not saved yet</small></div><button type="button" data-tdrop aria-label="Discard">Cancel</button><button type="button" data-topen>Add note</button></div>`
    :t?`<div class="trun" style="--cc:${CATS[t.c]}"><div><b>${esc(t.c)}</b><span id="tclock">${clock(Date.now()-t.t)}</span></div><button type="button" data-tdrop aria-label="Cancel timer">Cancel</button><button type="button" data-tstop>Stop</button></div>`
    :'<p class="msg">What are you doing right now?</p>';
  bar._h=null;bar.innerHTML=top+`<div class="tpick">${topCats().filter(c=>!t||c!==t.c).map(c=>`<button type="button" data-tgo="${esc(c)}" style="--cc:${CATS[c]}">${esc(c)}</button>`).join('')}</div>`;
}
function drawDock(t){
  const mid=!t?'':`<div class="trun" style="--cc:${CATS[t.c]||CATS.Other}"><b>${esc(t.c)}</b>`+(t.end
    ?'<small>Not saved yet</small><div><button type="button" data-topen>Add note</button>'
    :`<span id="tclock">${clock(Date.now()-t.t)}</span><div><button type="button" data-tstop>Stop</button>`)
    +`<button type="button" data-tdrop aria-label="Cancel timer">Cancel</button></div></div>`;
  const short=c=>c;
  const pn=getPins('dial').length?' pinned':'';
  bar.parentNode.classList.toggle('running',!!t);
  const h=mid+`<div class="tpick">${topCats().map(c=>`<button type="button" data-tgo="${esc(c)}" class="${t&&t.c===c?'on':''}${pn}" style="--cc:${CATS[c]}" aria-pressed="${!!(t&&t.c===c)}" aria-label="${t&&t.c===c?esc(c)+' timer running':'Start '+esc(c)+' timer'}"><i style="background:${CATS[c]}"></i><span>${esc(short(c))}</span></button>`).join('')}</div>`;
  if(bar._h!==h||t){bar._h=h;bar.innerHTML=h}
  liveArc();
}
/* the running timer grows on the ring, from its start time to now */
function liveArc(){
  const svg=document.querySelector('#app .edonut .dial');if(!svg||view==='mobile')return;
  const t=running(),now=new Date();let a=svg.querySelector('.dlive');
  if(!t||t.end||key(cur)!==key(now)){if(a)a.remove();return}
  const st=new Date(t.t),s=key(st)===key(now)?st.getHours()*60+st.getMinutes():0,len=Math.max(6,nowMin()-s);
  if(!a){a=document.createElementNS('http://www.w3.org/2000/svg','circle');Object.entries({class:'dlive',r:50,cx:60,cy:60,pathLength:1440,transform:'rotate(-90 60 60)'}).forEach(x=>a.setAttribute(...x));svg.appendChild(a)}
  a.style.stroke=CATS[t.c]||CATS.Other;a.setAttribute('stroke-dasharray',`${len} ${1440-len}`);a.setAttribute('stroke-dashoffset',-s);
}
/* Stop: open Add entry already filled in; the note is optional. Kept until saved or discarded. */
function openTimer(t){
  const a=new Date(t.t),b=new Date(t.end),s=a.getHours()*60+a.getMinutes();
  let e=b.getHours()*60+b.getMinutes();if(e===s)e=(s+1)%1440;
  const c=CN.includes(t.c)?t.c:'Other';
  cur=a;view='day';editId=null;msg='';render();
  if(gam()){openSheet({s,e,c});$('es').dataset.timer=1;return}
  $('fs').value=hm(s);$('fe').value=hm(e);$('fc').value=c;paintTimes();
  document.querySelectorAll('.chip[data-c]').forEach(x=>x.classList.toggle('on',x.dataset.c===c));
  const card=$('fn').closest('.card');card.dataset.timer=1;card.scrollIntoView({behavior:'smooth',block:'center'});
}
function clearTimer(){try{localStorage.removeItem(TK)}catch(e){}drawTimer()}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('#save');if(!b||!b.closest('[data-timer]'))return;
  const n=entries.length;setTimeout(()=>{if(entries.length>n)clearTimer()},80);
},true);
/* switching activity saves the previous one directly, split at each midnight */
function saveTimer(t){
  let a=new Date(t.t);const end=new Date(t.end||Math.min(Math.max(Date.now(),t.t+60000),t.t+1439*60000));
  while(a<end){
    const midnight=new Date(a.getFullYear(),a.getMonth(),a.getDate()+1),b=end<midnight?end:midnight;
    const s=a.getHours()*60+a.getMinutes(),e=b===midnight?1440:b.getHours()*60+b.getMinutes();
    if(e>s)entries.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),d:key(a),s,e,c:CN.includes(t.c)?t.c:'Other',n:''});
    a=midnight;
  }
  return persist();
}
const setRun=v=>{try{localStorage.setItem(TK,JSON.stringify(v))}catch(e){}};
bar.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const t=running();
  if('tdrop' in b.dataset)return clearTimer();
  if(t&&'topen' in b.dataset)return openTimer(t);
  if(t&&'tstop' in b.dataset){t.end=Math.min(Math.max(Date.now(),t.t+60000),t.t+1439*60000);setRun(t);drawTimer();return openTimer(t)}
  if(b.dataset.tgo){if(t&&!t.end&&t.c===b.dataset.tgo)return;if(t){saveTimer(t);msg=''}setRun({c:b.dataset.tgo,t:Date.now()});cur=new Date();render();drawTimer()}
});
new MutationObserver(()=>{bar.hidden=view!=='day'}).observe(document.getElementById('app'),{childList:true,subtree:true});
setInterval(()=>{const t=running(),el=document.getElementById('tclock');if(t&&el)el.textContent=clock(Date.now()-t.t);if(gam())liveArc()},1000);
addEventListener('storage',e=>{if(e.key===TK)drawTimer()});
/* loaded before app.js: the first render draws the timer with the Day screen */
if($('app').children.length)drawTimer();