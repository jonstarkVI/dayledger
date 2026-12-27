/* Voice entry: fills the Add entry form. Nothing is saved until you tap Add entry. */
const SPEECH=window.SpeechRecognition||window.webkitSpeechRecognition;
const NUMS='one two three four five six seven eight nine ten eleven twelve'.split(' ');
function parseSpeech(said,categories){
  const text=said.toLowerCase().replace(/\b([ap])\.\s?m\.?/g,'$1m').replace(/[,;!?]|\.(?!\d)/g,' ')
    .replace(new RegExp('\\b('+NUMS.join('|')+')\\b','g'),w=>NUMS.indexOf(w)+1).replace(/\s+/g,' ').trim();
  const T='(noon|midnight|\\d{1,2}(?:[:. ]?[0-5]\\d)?(?: ?[ap]m)?)';
  const m=new RegExp('(?:\\bfrom )?\\b'+T+' (?:to|until|till|-) '+T+'(?![\\w:])').exec(text);
  const out={};let rest=text;
  if(m){
    const read=v=>{
      if(v==='noon')return{t:720};if(v==='midnight')return{t:0};
      const p=/([ap])m$/.exec(v),d=v.replace(/\D/g,''),h=+(d.length>2?d.slice(0,-2):d),min=d.length>2?+d.slice(-2):0;
      if(h>23||(p&&(h<1||h>12)))return null;
      return p?{t:(h%12+(p[1]==='p'?12:0))*60+min,p:p[1]}:{t:h*60+min,open:h>=1&&h<=12&&!/^0/.test(d)};
    };
    const a=read(m[1]),b=read(m[2]);
    if(!a||!b)return{error:'That time didn’t make sense. Try “from 2 PM to 3 PM”.'};
    if(a.open&&b.open)return{error:'Say AM or PM, for example “from 2 to 3 PM”.'};
    const shift=(x,p)=>x.t%720+(p==='p'?720:0);
    if(a.open){a.t=shift(a,b.p||(b.t>=720?'p':'a'));if(a.t>b.t&&b.t)a.t=(a.t+720)%1440}
    if(b.open){b.t=shift(b,a.p||(a.t>=720?'p':'a'));if(b.t<=a.t)b.t=(b.t+720)%1440}
    if(a.t===b.t)return{error:'Start and end are the same.'};
    out.start=a.t;out.end=b.t;rest=(text.slice(0,m.index)+' '+text.slice(m.index+m[0].length)).trim();
  }
  const cat=[...categories].sort((a,b)=>b.length-a.length).find(c=>(' '+rest+' ').includes(' '+c.toLowerCase()+' '));
  if(cat){out.category=cat;rest=(' '+rest+' ').replace(' '+cat.toLowerCase()+' ',' ')}
  const note=rest.replace(/\s+/g,' ').trim().replace(/^(?:(?:add|log|record|category|for)\b ?)+/,'').replace(/^notes? /,'').trim();
  if(note)out.note=note.slice(0,120);
  return out;
}
let listening=null;
const voiceSay=t=>{const el=$('voice-status');if(el)el.textContent=t};
function startVoice(){
  if(listening)return listening.stop();
  if(!SPEECH)return voiceSay('Voice input isn’t supported in this browser. Try Chrome.');
  if(!navigator.onLine)return voiceSay('Voice input needs an internet connection.');
  const r=new SPEECH();r.lang=/^en/i.test(navigator.language)?navigator.language:'en-IN';
  const done=()=>{listening=null;const b=document.querySelector('[data-mic]');if(b)b.textContent='🎤 Speak'};
  r.onresult=e=>{
    if(!$('fs'))return;
    const said=e.results[0][0].transcript,d=parseSpeech(said,CN);
    if(d.error)return voiceSay('Heard “'+said+'”. '+d.error);
    if(d.start!=null){$('fs').value=hm(d.start);$('fe').value=hm(d.end);paintTimes()}
    if(d.category){$('fc').value=d.category;document.querySelectorAll('.chip[data-c]').forEach(c=>c.classList.toggle('on',c.dataset.c===d.category))}
    if(d.note)$('fn').value=d.note;
    voiceSay('Heard “'+said+'”. Check the details, then save.');
  };
  r.onerror=e=>voiceSay({'not-allowed':'Microphone is blocked. Allow it in your browser’s site settings.','no-speech':'I didn’t hear anything. Tap Speak and try again.',network:'Speech service is unreachable. Check your connection.','audio-capture':'No microphone was found.',aborted:''}[e.error]??'Voice input failed. Try again.');
  r.onend=done;
  try{r.start();listening=r;document.querySelector('[data-mic]').textContent='■ Stop';voiceSay('Listening… say “Study from 2 to 3 PM, note maths”.')}
  catch(e){done();voiceSay('Couldn’t start the microphone. Try again.')}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-mic]'))startVoice()});
