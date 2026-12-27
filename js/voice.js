/* Voice entry: fills the Add entry form. Nothing is saved until you tap Add entry. */
const SPEECH=window.SpeechRecognition||window.webkitSpeechRecognition;
const NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,'forty five':45,forty:40,fifty:50,ninety:90};
/* everyday words that point to a category, used only if that category exists */
const ALSO={study:'studying studied revision homework',sleep:'slept sleeping nap',exercise:'gym workout run running walk yoga exercising',meals:'lunch dinner breakfast eating ate meal',work:'working worked office',classes:'class lecture',commute:'commuting travel travelling bus train drive driving',leisure:'movie gaming relaxing',social:'friends party','social media':'instagram youtube reels whatsapp scrolling',chores:'cleaning laundry cooking'};
/* now = minutes since midnight; formStart = the start time already in the form */
function parseSpeech(said,categories,now,formStart){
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
  else cat=categories.find(c=>(ALSO[c.toLowerCase()]||'').split(' ').some(w=>w&&has(w)));
  if(cat)out.category=cat;
  const marked=/\bnotes? (.+)$/.exec(rest);
  const note=(marked?marked[1]:rest.replace(/^(?:(?:please|add|log|record|i|was|did|had|an?|entry|category|for|of)\b ?)+/,'').replace(/(?: (?:category|for|from|at|of|and))+$/,'')).trim();
  if(note&&!/^(?:category|for|from|at|and)$/.test(note))out.note=note[0].toUpperCase()+note.slice(1,120);
  out.guessed=guessed;
  return out;
}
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
    const n=new Date(),d=parseSpeech(said,CN,n.getHours()*60+n.getMinutes(),tm($('fs').value));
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
