/* One-tap timer: tap a category to start, tap another to switch, Stop to save. */
const TK='dl_timer';
const bar=document.createElement('section');bar.id='tbar';bar.setAttribute('aria-label','Timer');document.getElementById('app').before(bar);
const running=()=>{try{const t=JSON.parse(localStorage.getItem(TK));return t&&typeof t.c==='string'&&t.t>0?t:null}catch(e){return null}};
function topCats(){
  const from=key(new Date(Date.now()-30*864e5)),n={};entries.forEach(e=>{if(e.d>=from)n[e.c]=(n[e.c]||0)+1});
  return [...new Set([...Object.keys(n).sort((a,b)=>n[b]-n[a]),'Study','Classes','Meals','Social Media',...CN])].filter(c=>CN.includes(c)&&c!=='Other').slice(0,4);
}
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function drawTimer(){
  const t=running();
  bar.innerHTML=(t?`<div class="trun"><div><b>${esc(t.c)}</b><span id="tclock">${clock(Date.now()-t.t)}</span></div><button type="button" data-tdrop aria-label="Discard timer">×</button><button type="button" data-tstop>Stop</button></div>`:'<p class="msg">What are you doing right now?</p>')
    +`<div class="tpick">${topCats().filter(c=>!t||c!==t.c).map(c=>`<button type="button" data-tgo="${esc(c)}"><i style="background:${CATS[c]}"></i>${esc(c)}</button>`).join('')}</div>`;
}
/* save the block, split at each midnight, in whole minutes */
function saveTimer(t){
  if(Date.now()-t.t<60000)return;
  if(Date.now()-t.t>16*36e5&&!bar.dataset.long){bar.dataset.long=1;return false}
  let a=new Date(t.t);const end=new Date();
  while(a<end){
    const midnight=new Date(a.getFullYear(),a.getMonth(),a.getDate()+1),b=end<midnight?end:midnight;
    const s=a.getHours()*60+a.getMinutes(),e=b===midnight?1440:b.getHours()*60+b.getMinutes();
    if(e>s)entries.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),d:key(a),s,e,c:CN.includes(t.c)?t.c:'Other',n:''});
    a=midnight;
  }
  return persist();
}
bar.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const t=running();
  if(t&&(b.dataset.tgo||'tstop' in b.dataset)&&saveTimer(t)===false){const el=bar.querySelector('#tclock');if(el)el.textContent='Over 16 hours. Tap again to save, or × to discard.';return}
  delete bar.dataset.long;
  try{if(b.dataset.tgo)localStorage.setItem(TK,JSON.stringify({c:b.dataset.tgo,t:Date.now()}));else localStorage.removeItem(TK)}catch(e){}
  cur=new Date();render();drawTimer();
});
setInterval(()=>{const t=running(),el=document.getElementById('tclock');if(t&&el&&!bar.dataset.long)el.textContent=clock(Date.now()-t.t)},1000);
addEventListener('storage',e=>{if(e.key===TK)drawTimer()});
drawTimer();
