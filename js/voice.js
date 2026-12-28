/* Voice entry: fills the Add entry form. Nothing is saved until you tap Add entry. */
const SPEECH=window.SpeechRecognition||window.webkitSpeechRecognition;
const NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,'forty five':45,forty:40,fifty:50,ninety:90};
/* everyday words that point to a category, used only if that category exists */
const ALSO={study:'studying studied revision homework',sleep:'slept sleeping nap napped woke bed',exercise:'gym workout run running walk yoga exercising',meals:'lunch dinner breakfast eating ate meal',work:'working worked office',classes:'class lecture',commute:'commuting travel travelling bus train drive driving',leisure:'movie gaming relaxing',social:'friends party','social media':'instagram youtube reels whatsapp scrolling scrolled',chores:'cleaning laundry cooking'};
const TM='(?:noon|midnight|\\d{1,2}(?:[:. ]?[0-5]\\d)?(?: ?[ap]m)?)';
function normalise(said){
  const w=Object.keys(NUMS).join('|');
  return said.toLowerCase().replace(/\b([ap])\.\s?m\b\.?/g,'$1m').replace(/\bo'? ?clock\b/g,'')
    .replace(/\b(twenty|thirty|forty|fifty)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g,(_,t,u)=>NUMS[t]+NUMS[u])
    .replace(new RegExp('\\b('+w+')\\b','g'),x=>NUMS[x])
    .replace(/\bhalf past (\d+)/g,'$1:30').replace(/\bquarter past (\d+)/g,'$1:15').replace(/\bquarter to (\d+)/g,(_,h)=>(h>1?h-1:12)+':45')
    .replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(\d+) and a half hours?\b/g,'$1.5 hours').replace(/\ban hour and a half\b/g,'90 minutes').replace(/\ban hour\b/g,'1 hour').replace(/\b(?:a )?couple of hours\b/g,'2 hours')
    .replace(/(\d) (?:in the )?morning\b/g,'$1 am').replace(/(\d) (?:in the (?:afternoon|evening)|at night)\b/g,'$1 pm');
}
const timex=()=>new RegExp('\\b(?:from )?('+TM+') ?(?:to|until|till|-) ?('+TM+')(?![\\w:])|\\b(?:for )?(?:(last|past) )?(?:(\\d+(?:\\.\\d+)?) ?(?:hours?|hrs?)\\b(?: (?:and )?(\\d+) ?(?:minutes?|mins?))?|(\\d+) ?(?:minutes?|mins?))\\b|\\b(at|from|since|till|until|around) ('+TM+')(?![\\w:])','g');
/* one long ramble -> one piece of text per activity */
function segments(text){
  const out=[];
  text.split(/\b(?:and then|after that|afterwards|then|later|next)\b|[,;!?\n]|\.(?!\d)/).map(x=>x.trim().replace(/^and |^so /,'')).filter(Boolean).forEach(chunk=>{
    const units=[];
    [...chunk.matchAll(timex())].forEach(m=>{const u=units[units.length-1],isDur=m[4]||m[6],prevDur=u&&u.dur;
      if(u&&!chunk.slice(u.end,m.index).trim()&&(isDur?u.point:prevDur&&m[7])){u.end=m.index+m[0].length;u.point=u.dur=false}
      else units.push({i:m.index,end:m.index+m[0].length,point:!!m[7],dur:!!isDur})});
    if(units.length<2)return out.push(chunk);
    const timeFirst=units[0].i<3;let from=0;
    for(let k=0;k<units.length-1;k++){const c=timeFirst?units[k+1].i:units[k].end;out.push(chunk.slice(from,c).trim());from=c}
    out.push(chunk.slice(from).trim());
  });
  return out.map(x=>x.replace(/^and |^so | and$/g,'').trim()).filter(Boolean);
}
function readTime(v){
  if(v==='noon')return{t:720};if(v==='midnight')return{t:0};
  const p=/([ap])m$/.exec(v),d=v.replace(/\D/g,''),h=+(d.length>2?d.slice(0,-2):d),min=d.length>2?+d.slice(-2):0;
  if(h>23||min>59||(p&&(h<1||h>12)))return null;
  return p?{t:(h%12+(p[1]==='p'?12:0))*60+min}:{t:h*60+min,open:h>=1&&h<=12&&!/^0/.test(d)};
}
/* no AM/PM: the next such time after the previous entry, otherwise a daytime guess */
function settle(x,after){
  if(!x.open)return x.t;
  const am=x.t%720,pm=am+720;
  if(after!=null)return (am-after+1440)%1440<=(pm-after+1440)%1440?am:pm;
  const h=Math.floor(x.t/60)%12;return h>=5?am:pm;
}
function parseDay(said,categories,now,learned){
  const rows=[];let prev=null;
  segments(normalise(said)).forEach(seg=>{
    let s=null,e=null,g=false,len=0,last=false,point=null,rest=seg;
    if(/\b(dinner|evening|tonight)\b/.test(seg))seg=rest=seg.replace(/\b(at|from|around|since) (1[01]|[4-9](?::\d\d)?)(?![\d:]| ?[ap]m)/,'$1 $2 pm');
    for(const m of seg.matchAll(timex())){
      rest=rest.replace(m[0],' ');
      if(m[1]){const a=readTime(m[1]),b=readTime(m[2]);if(!a||!b)continue;g=a.open&&b.open;
        if(a.open&&!b.open){const am=a.t%720;s=am+720<b.t?am+720:am}else s=settle(a,prev);
        e=settle(b,s+1)}
      else if(m[7]){const x=readTime(m[8]);if(x)point={w:m[7],x}}
      else{len=Math.round((+m[4]||0)*60+(+m[5]||0)+(+m[6]||0));last=!!m[3]}
    }
    if(s==null&&point){const t=settle(point.x,prev);g=point.x.open;
      if(/\bwoke\b/.test(seg)){s=0;e=point.x.open?point.x.t%720:t}
      else if(/\b(slept|bed)\b/.test(seg)&&!len){s=point.x.open&&point.x.t%720>=420?point.x.t%720+720:t;e=0}
      else if(/till|until/.test(point.w)){s=prev;e=t}
      else{s=t;e=len?(t+len)%1440:point.w==='since'?now:null}}
    else if(s==null&&len){if(last){e=now;s=Math.max(0,now-len)}else if(prev!=null){s=prev;e=(s+len)%1440}}
    const has=w=>(' '+rest.replace(/\s+/g,' ')+' ').includes(' '+w+' ');
    let c=[...categories].sort((a,b)=>b.length-a.length).find(n=>has(n.toLowerCase()));
    if(c)rest=(' '+rest.replace(/\s+/g,' ')+' ').replace(' '+c.toLowerCase()+' ',' ');
    else c=(learned&&learned(rest))||categories.find(n=>(ALSO[n.toLowerCase()]||'').split(' ').some(w=>w&&has(w)));
    const note=rest.replace(/\s+/g,' ').trim().replace(/^(?:(?:i|was|did|had|have|went|to|and|so|for|a|an|the|my|woke up|up)\b ?)+/,'').replace(/(?: (?:for|from|at|of|and|to))+$/,'').trim();
    if(s==null&&!c&&!len&&!point)return;   /* filler such as "um okay" */
    rows.push({c:c||'Other',s,e,g,dur:len,n:note?note[0].toUpperCase()+note.slice(1,120):''});
    if(e!=null)prev=e;else if(s!=null)prev=s;
  });
  rows.forEach((r,i)=>{if(r.s!=null&&r.e==null){const nx=rows[i+1],short=/meal|commute/i.test(r.c);r.e=!short&&nx&&nx.s!=null&&(nx.s-r.s+1440)%1440<=360&&nx.s!==r.s?nx.s:(r.s+60)%1440;r.g=true}});
  return rows;
}
/* "yesterday", "day before yesterday", "on Monday", "last Friday" */
function spokenDay(said,today){
  const names=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  const m=/\b(?:(day before yesterday)|(yesterday)|(today)|(?:(on|last) )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday))\b/i.exec(said);
  if(!m)return{day:null,text:said};
  const d=pk(today);let back=m[1]?2:m[2]?1:0;
  if(m[5]){back=(d.getDay()-names.indexOf(m[5].toLowerCase())+7)%7;if(!back&&/last/i.test(m[4]||''))back=7}
  d.setDate(d.getDate()-back);
  return{day:key(d),text:(said.slice(0,m.index)+said.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim()};
}
/* learns words from your own notes: used twice or more, mostly under one category */
function learnedCategory(text){
  const skip=new Set('the a an and or of for to from at on in with my was did had i am pm'.split(' ')),seen={};
  entries.forEach(e=>new Set((e.n||'').toLowerCase().match(/[\p{L}\p{M}\p{N}]{2,}/gu)||[]).forEach(w=>{if(skip.has(w)||/^\d+$/.test(w))return;const c=seen[w]||(seen[w]={});c[e.c]=(c[e.c]||0)+1}));
  let best=null,score=1;
  (text.match(/[\p{L}\p{M}\p{N}]{2,}/gu)||[]).forEach(w=>{const c=seen[w];if(!c)return;const all=Object.values(c).reduce((a,b)=>a+b,0);Object.keys(c).forEach(k=>{if(CN.includes(k)&&c[k]>score&&c[k]/all>=.7){best=k;score=c[k]}})});
  return best;
}
/* ---------- the "Tell me your day" panel ---------- */
let rows=[],rec=null,want=false,quiet=0,said='';
const q=id=>document.getElementById(id);
const tell=t=>{const el=q('vmsg');if(el)el.textContent=t};
const mins=v=>v?tm(v):null;
function openVoice(listen){
  if(q('vd'))return;
  const d=document.createElement('div');d.id='vd';
  d.innerHTML='<div class="scrim" data-vx></div><div class="sheet"><div class="ahd"><h2>Tell me your day</h2><button type="button" class="link" data-vx>Close</button></div><p class="msg">Say activity, then time. Pause whenever you like and tap Stop when done.</p><textarea id="vtext" rows="4" placeholder="Woke up at 7, classes 9 to 1, studied for 3 hours…"></textarea><div class="vbtns"><button type="button" class="btn" id="vmic">🎤 Speak</button><button type="button" class="btn pri" id="vread">Make entries</button></div><div class="msg" id="vmsg" aria-live="polite"></div><div id="vrows"></div></div>';
  document.body.appendChild(d);q('vtext').value=said;drawRows();
  if(listen)startVoice();
}
function stopVoice(){want=false;if(rec)rec.stop();else mic()}
function closeVoice(){want=false;if(rec){rec.onresult=null;rec.abort();rec=null}const d=q('vd');if(d){said=q('vtext').value;d.remove()}}
const mic=()=>{const b=q('vmic');if(b)b.textContent=want?'■ Stop':'🎤 Speak'};
/* one phrase per session, restarted until Stop: avoids Android's repeated-text bug in continuous mode */
function listen(){
  const base=q('vtext').value.trim();let got='';
  rec=new SPEECH();rec.lang=/^en/i.test(navigator.language)?navigator.language:'en-IN';rec.interimResults=true;
  rec.onresult=e=>{const t=q('vtext');if(!t)return;got=[...e.results].map(x=>x[0].transcript).join('').trim();t.value=(base?base+', ':'')+got;t.scrollTop=t.scrollHeight};
  rec.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted'){want=false;tell({'not-allowed':'Microphone is blocked. Allow it in site settings.',network:'Speech needs an internet connection.'}[e.error]||'Voice input failed. You can type instead.')}};
  rec.onend=()=>{rec=null;quiet=got?0:quiet+1;if(want&&quiet<4&&q('vd'))return listen();
    want=false;mic();if(q('vd')&&q('vtext').value.trim())readDay()};
  try{rec.start()}catch(e){rec=null;want=false;mic();tell('Couldn’t start the microphone.')}
}
function startVoice(){
  if(!q('vd'))return openVoice(true);
  if(want)return stopVoice();
  if(!SPEECH)return tell('Voice input isn’t supported here. Type your day instead.');
  want=true;quiet=0;mic();tell('Listening…');listen();
}
function readDay(){
  const n=new Date(),today=key(n),sd=spokenDay(q('vtext').value,today),d=sd.day||key(cur);
  rows=parseDay(sd.text,CN,d<today?1440:n.getHours()*60+n.getMinutes(),learnedCategory).map(r=>({...r,d}));
  drawRows();tell(rows.length?'Check the entries, then add them.':'No activities found. Try “Study 2 pm to 4 pm”.');
}
function drawRows(){
  const el=q('vrows');if(!el)return;
  const bad=rows.filter(r=>r.s==null||r.e==null||r.s===r.e).length;
  el.innerHTML=rows.map((r,i)=>{const end=r.e>r.s?r.e:1440,hit=r.s!=null&&(forDay(r.d).find(x=>x.s<end&&x.e>r.s)||rows.find((o,j)=>j<i&&o.s!=null&&o.s<end&&(o.e>o.s?o.e:1440)>r.s));
    return`<div class="vcard" data-i="${i}"><div class="vline"><select data-f="c" aria-label="Category">${CN.map(c=>`<option${c===r.c?' selected':''}>${esc(c)}</option>`).join('')}</select><button type="button" data-vrm="${i}" aria-label="Remove">×</button></div><div class="vline"><input type="time" data-f="s" aria-label="Start" value="${r.s==null?'':hm(r.s)}"><input type="time" data-f="e" aria-label="End" value="${r.e==null?'':hm(r.e%1440)}"></div><input data-f="n" aria-label="Note" placeholder="Note" value="${esc(r.n)}"><small>${fmt(pk(r.d),{weekday:'short',day:'numeric',month:'short'})}${r.s==null?' · add the time':r.g?' · check the time':''}${hit?' · overlaps '+esc(hit.c):''}</small></div>`}).join('')
    +(rows.length?`<button type="button" class="btn pri" data-vadd${bad?' disabled':''}>${bad?'Fill in '+bad+' missing time'+(bad>1?'s':''):'Add '+rows.length+(rows.length>1?' entries':' entry')}</button>`:'');
}
function addRows(){
  if(!rows.length)return;
  const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),first=rows[0].d;
  rows.forEach(p=>{const e=p.e||1440,next=pk(p.d);next.setDate(next.getDate()+1);
    (e>p.s?[[p.d,p.s,e]]:[[p.d,p.s,1440],[key(next),0,e]]).forEach(([d,a,b])=>entries.push({id:id(),d,s:a,e:b,c:p.c,n:p.n}))});
  rows=[];const ok=persist();q('vtext').value='';closeVoice();if($('es'))closeSheet();cur=pk(first);view='day';msg=ok?'Saved.':'Couldn’t save to this device.';render();msg='';
}
document.addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.f,card=f&&e.target.closest('.vcard');if(!card)return;
  const r=rows[+card.dataset.i],v=e.target.value;r[f]=f==='s'||f==='e'?mins(v):v;if(f==='s'&&r.e==null&&r.dur&&r.s!=null)r.e=(r.s+r.dur)%1440;if(f!=='n'){r.g=false;drawRows()}});
document.addEventListener('click',e=>{const t=e.target;
  if(t.closest('[data-mic]'))return openVoice(true);
  if(!t.closest('#vd'))return;
  if(t.closest('[data-vx]'))return closeVoice();
  if(t.id==='vmic')return startVoice();
  if(t.id==='vread'){if(want){stopVoice();return}return readDay()}
  const rm=t.closest('[data-vrm]');if(rm){rows.splice(+rm.dataset.vrm,1);return drawRows()}
  if(t.closest('[data-vadd]'))addRows();
});
/* hold the + button to open the sheet already listening */
(()=>{
  const f=$('efab');if(!f)return;let timer=0,held=false,until=0;
  const end=()=>{clearTimeout(timer);if(held){held=false;until=Date.now()+600}};
  f.addEventListener('pointerdown',()=>{held=false;timer=setTimeout(()=>{held=true;try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}openVoice(true)},500)});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>f.addEventListener(t,end));
  f.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('click',e=>{if(held||Date.now()<until){until=0;e.stopPropagation();e.preventDefault()}},true);
})();
