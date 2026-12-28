/* Voice entry: fills the Add entry form. Nothing is saved until you tap Add entry. */
const SPEECH=window.SpeechRecognition||window.webkitSpeechRecognition;
const NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,'forty five':45,forty:40,fifty:50,ninety:90};
/* everyday words that point to a category, used only if that category exists */
const ALSO={study:'studying studied revision homework',sleep:'slept sleeping nap',exercise:'gym workout run running walk yoga exercising',meals:'lunch dinner breakfast eating ate meal',work:'working worked office',classes:'class lecture',commute:'commuting travel travelling bus train drive driving',leisure:'movie gaming relaxing',social:'friends party','social media':'instagram youtube reels whatsapp scrolling',chores:'cleaning laundry cooking'};
/* now = minutes since midnight; formStart = the start time already in the form */
function parseSpeech(said,categories,now,formStart,learned){
  let text=said.toLowerCase().replace(/\b([ap])\.\s?m\.?/g,'$1m').replace(/[,;!?]|\.(?!\d)/g,' ')
    .replace(/\b(twenty|thirty|forty|fifty)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g,(_,t,u)=>NUMS[t]+NUMS[u])
    .replace(new RegExp('(?<!\\bone on )\\b('+Object.keys(NUMS).join('|')+')\\b(?! on one\\b)','g'),w=>NUMS[w])
    .replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(\d+) and a half hours?\b/g,'$1.5 hours').replace(/\ban hour and a half\b/g,'90 minutes').replace(/\ban hour\b/g,'1 hour')
    .replace(/\b(till|until|to) now\b/g,'$1 '+hm(now).replace(/^(\d)/,'0$1').slice(-5)).replace(/\s+/g,' ').trim();
  const out={};let rest=text,guessed=false;
  const cut=m=>{rest=(rest.slice(0,m.index)+' '+rest.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim()};
  /* a time with no AM/PM: take the reading that started most recently */
  const recent=x=>{if(!x.open)return x.t;guessed=true;const am=x.t%720,pm=am+720;return pm<=now?pm:am};
  const T='(noon|midnight|\\d{1,2}(?:[:. ]?[0-5]\\d)?(?: ?[ap]m)?)';
  const read=v=>{
    if(v==='noon')return{t:720};if(v==='midnight')return{t:0};
    const p=/([ap])m$/.exec(v),d=v.replace(/\D/g,''),h=+(d.length>2?d.slice(0,-2):d),min=d.length>2?+d.slice(-2):0;
    if(h>23||min>59||(p&&(h<1||h>12)))return null;
    return p?{t:(h%12+(p[1]==='p'?12:0))*60+min,p:p[1]}:{t:h*60+min,open:h>=1&&h<=12&&!/^0/.test(d)};
  };
  const range=new RegExp('(?:\\bfrom )?\\b'+T+' (?:to|until|till|-) '+T+'(?![\\w:])').exec(rest);
  if(range){
    const a=read(range[1]),b=read(range[2]);
    if(!a||!b)return{error:'That time didn’t make sense. Try “from 2 PM to 3 PM”.'};
    const shift=(x,p)=>x.t%720+(p==='p'?720:0);
    if(a.open&&!b.open){a.t=shift(a,b.p||(b.t>=720?'p':'a'));if(a.t>b.t&&b.t)a.t=(a.t+720)%1440}
    else if(a.open)a.t=recent(a);
    if(b.open){b.t=shift(b,a.p||(a.t>=720?'p':'a'));if(b.t<=a.t)b.t=(b.t+720)%1440}
    if(a.t===b.t)return{error:'Start and end are the same.'};
    out.start=a.t;out.end=b.t;cut(range);
  }else{
    const dur=/\b(?:(last|past) |for (?:the (last|past) )?)?(?:(\d+(?:\.\d+)?) ?(?:hours?|hrs?)(?: (?:and )?(\d+) ?(?:minutes?|mins?))?|(\d+) ?(?:minutes?|mins?))\b/.exec(rest);
    if(dur){cut(dur)}
    const at=new RegExp('\\b(?:at|from|since) '+T+'(?![\\w:])').exec(rest);
    let start=null;
    if(at){const x=read(at[1]);if(!x)return{error:'That time didn’t make sense.'};start=recent(x);cut(at)}
    const len=dur?Math.round((+dur[3]||0)*60+(+dur[4]||0)+(+dur[5]||0)):0;
    if(len>0&&len<1440){
      if(start==null)start=dur[1]||dur[2]?Math.max(0,now-len):formStart;
      out.start=start;out.end=(start+len)%1440;
    }else if(start!=null){out.start=start;out.end=at[0].startsWith('since')?now:(start+60)%1440}
  }
  const has=w=>(' '+rest+' ').includes(' '+w+' ');
  let cat=[...categories].sort((a,b)=>b.length-a.length).find(c=>has(c.toLowerCase()));
  if(cat)rest=(' '+rest+' ').replace(' '+cat.toLowerCase()+' ',' ').trim();
  else cat=(learned&&learned(rest))||categories.find(c=>(ALSO[c.toLowerCase()]||'').split(' ').some(w=>w&&has(w)));
  if(cat)out.category=cat;
  const marked=/\bnotes? (.+)$/.exec(rest);
  const note=(marked?marked[1]:rest.replace(/^(?:(?:please|add|log|record|i|was|did|had|an?|entry|category|for|of)\b ?)+/,'').replace(/(?: (?:category|for|from|at|of|and))+$/,'')).trim();
  if(note&&!/^(?:category|for|from|at|and)$/.test(note))out.note=note[0].toUpperCase()+note.slice(1,120);
  out.guessed=guessed;
  return out;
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
/* "study 9 to 11 then gym 5 to 6" becomes two parts; a part with no time stays joined to its neighbour */
function splitSpeech(text){
  const timed=/\d|\b(noon|midnight|hour|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i,out=[];let wait='';
  text.split(/\b(?:and then|then|after that)\b|[,;]| and (?!a half|(?:\d+|fifteen|twenty|thirty|forty five|forty|fifty) ?min)/i).map(x=>x.trim()).filter(Boolean).forEach(p=>{
    if(timed.test(p)){out.push((wait+p).trim());wait=''}else wait+=p+' and ';
  });
  if(wait){const w=wait.replace(/ and $/,'');if(out.length)out[out.length-1]+=' '+w;else out.push(w)}
  return out;
}
/* learns words from your own notes: used twice or more, mostly under one category */
function learnedCategory(text){
  const skip=new Set('the a an and or of for to from at on in with my was did had i am pm'.split(' ')),seen={};
  entries.forEach(e=>new Set((e.n||'').toLowerCase().match(/[\p{L}\p{M}\p{N}]{2,}/gu)||[]).forEach(w=>{if(skip.has(w)||/^\d+$/.test(w))return;const c=seen[w]||(seen[w]={});c[e.c]=(c[e.c]||0)+1}));
  let best=null,score=1;
  (text.match(/[\p{L}\p{M}\p{N}]{2,}/gu)||[]).forEach(w=>{const c=seen[w];if(!c)return;const all=Object.values(c).reduce((a,b)=>a+b,0);Object.keys(c).forEach(k=>{if(CN.includes(k)&&c[k]>score&&c[k]/all>=.7){best=k;score=c[k]}})});
  return best;
}
/* several entries, or another day: show them first, save only on tap */
let plan=[];
function showPlan(){
  const el=$('voice-status');if(!el)return;
  if(!plan.length){el.textContent='';return}
  el.innerHTML=plan.map((p,i)=>{const hit=forDay(p.d).find(x=>x.s<(p.e>p.s?p.e:1440)&&x.e>p.s);
    return`<div class="vrow"><div><b>${esc(p.c)}</b><small>${fmt(pk(p.d),{weekday:'short',day:'numeric',month:'short'})} · ${fmtR(p.s,p.e)}${p.n?' · '+esc(p.n):''}${p.guessed?' · check AM/PM':''}${hit?' · overlaps '+esc(hit.c):''}</small></div><button type="button" data-vrm="${i}" aria-label="Remove">×</button></div>`}).join('')
    +`<button type="button" class="btn pri" data-vadd>Add ${plan.length>1?plan.length+' entries':'entry'}</button>`;
}
function addPlan(){
  if(!plan.length)return;
  const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),first=plan[0].d;
  plan.forEach(p=>{const e=p.e||1440,next=pk(p.d);next.setDate(next.getDate()+1);
    (e>p.s?[[p.d,p.s,e]]:[[p.d,p.s,1440],[key(next),0,e]]).forEach(([d,a,b])=>entries.push({id:id(),d,s:a,e:b,c:p.c,n:p.n}))});
  plan=[];const ok=persist();if($('es'))closeSheet();cur=pk(first);view='day';msg=ok?'Saved.':'Couldn’t save to this device.';render();msg='';
}
/* returns true when it has handled the sentence itself */
function planSpeech(said){
  const n=new Date(),today=key(n),now=n.getHours()*60+n.getMinutes(),sd=spokenDay(said,today),parts=splitSpeech(sd.text),d=sd.day||key(cur);
  if(parts.length<2&&d===key(cur))return false;
  if(editId){voiceSay('Finish editing first, then add new entries by voice.');return true}
  let from=tm($('fs').value);const list=[];
  for(const part of parts){
    const r=parseSpeech(part,CN,d<today?1440:now,from,learnedCategory);
    if(r.error||r.start==null){voiceSay('Heard “'+said+'”. '+(r.error||'Please say a time for “'+part+'”.'));return true}
    if(list.length&&r.guessed&&r.start<from&&r.start+720<(d<today?1440:now)){r.start+=720;r.end=(r.end+720)%1440}   /* "then" means later in the day */
    list.push({d,s:r.start,e:r.end,c:r.category||defCat(),n:r.note||'',guessed:r.guessed});from=r.end;
  }
  plan=list;showPlan();return true;
}
document.addEventListener('click',e=>{
  const rm=e.target.closest('[data-vrm]');if(rm){plan.splice(+rm.dataset.vrm,1);return showPlan()}
  if(e.target.closest('[data-vadd]'))addPlan();
});
/* hold the + button to open the sheet already listening */
(()=>{
  const f=$('efab');if(!f)return;let timer=0,held=false,until=0;
  const end=()=>{clearTimeout(timer);if(held){held=false;until=Date.now()+600}};
  f.addEventListener('pointerdown',()=>{held=false;timer=setTimeout(()=>{held=true;editId=null;msg='';openSheet();try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}startVoice()},500)});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>f.addEventListener(t,end));
  f.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('click',e=>{if(held||Date.now()<until){until=0;e.stopPropagation();e.preventDefault()}},true);
})();
let listening=null;
const voiceSay=t=>{const el=$('voice-status');if(el)el.textContent=t};
function startVoice(){
  if(listening)return listening.stop();
  if(!SPEECH)return voiceSay('Voice input isn’t supported in this browser. Try Chrome.');
  if(!navigator.onLine)return voiceSay('Voice input needs an internet connection.');
  const r=new SPEECH();r.lang=/^en/i.test(navigator.language)?navigator.language:'en-IN';r.interimResults=true;
  const mic=on=>{const b=document.querySelector('[data-mic]');if(b){b.classList.toggle('on',on);b.setAttribute('aria-label',on?'Stop listening':'Speak your entry')}};
  r.onresult=e=>{
    if(!$('fs'))return;
    const all=[...e.results],said=all.map(x=>x[0].transcript).join('').trim();
    if(!all[all.length-1].isFinal)return voiceSay('“'+said+'…”');   /* words appear as you speak */
    plan=[];if(planSpeech(said))return;
    const n=new Date(),d=parseSpeech(spokenDay(said,key(n)).text,CN,n.getHours()*60+n.getMinutes(),tm($('fs').value),learnedCategory);
    if(d.error)return voiceSay('Heard “'+said+'”. '+d.error);
    const filled=[];
    if(d.start!=null){$('fs').value=hm(d.start);$('fe').value=hm(d.end);paintTimes();filled.push(fmtT(d.start)+' – '+fmtT(d.end));bump('ts');bump('te')}
    if(d.category){$('fc').value=d.category;document.querySelectorAll('.chip[data-c]').forEach(c=>{const on=c.dataset.c===d.category;c.classList.toggle('on',on);if(on)c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),900)});filled.push(d.category)}
    if(d.note){$('fn').value=d.note;const f=$('fn');f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),900);filled.push(d.note)}
    voiceSay(filled.length?'✓ '+filled.join(' · ')+(d.guessed?' (check AM/PM)':''):'Heard “'+said+'”, but found nothing to fill.');
    try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
  };
  r.onerror=e=>voiceSay({'not-allowed':'Microphone is blocked. Allow it in your browser’s site settings.','no-speech':'I didn’t hear anything. Tap the mic and try again.',network:'Speech service is unreachable. Check your connection.','audio-capture':'No microphone was found.',aborted:''}[e.error]??'Voice input failed. Try again.');
  r.onend=()=>{listening=null;mic(false)};
  try{r.start();listening=r;mic(true);voiceSay('Listening… try “Gym for the last 45 minutes”')}
  catch(e){r.onend();voiceSay('Couldn’t start the microphone. Try again.')}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-mic]'))startVoice()});
