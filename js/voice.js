/* Voice entry: fills the Add entry form. Nothing is saved until you tap Add entry. */
const SPEECH=window.SpeechRecognition||window.webkitSpeechRecognition;
const NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,sixteen:16,seventeen:17,eighteen:18,nineteen:19,fifteen:15,twenty:20,thirty:30,'forty five':45,forty:40,fifty:50,ninety:90};
/* everyday words that point to a category, used only if that category exists */
const ALSO={study:'studying studied studies revision homework assignment exam preparation reading read reads',sleep:'slept sleeping nap napped woke bed',exercise:'gym workout run running ran walk walking walked jogging jogged cycling swam swimming badminton yoga exercising exercised',meals:'lunch dinner breakfast brunch tiffin snacks supper coffee tea eating ate meal',work:'working worked office meeting meetings coding',classes:'class lecture lectures college school tuition lab',commute:'commuting travel travelling travel traveled travelled bus train metro auto cab drive driving drove',leisure:'movie movies gaming games tv netflix relaxing relaxed',social:'friends party','social media':'instagram insta youtube reels whatsapp facebook snapchat twitter scrolling scrolled',chores:'cleaning cleaned laundry cooking cooked dishes shopping bath bathing shower'};
/* now = minutes since midnight; formStart = the start time already in the form */
function parseSpeech(said,categories,now,formStart,learned){
  let text=said.toLowerCase().replace(/\b([ap])\.\s?m\.?/g,'$1m').replace(/[,;!?]|\.(?!\d)/g,' ')
    .replace(/\b(twenty|thirty|forty|fifty)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g,(_,t,u)=>NUMS[t]+NUMS[u])
    .replace(new RegExp('(?<!\\bone[ -]on[ -])\\b('+Object.keys(NUMS).join('|')+')\\b(?![ -]on[ -]one\\b)','g'),w=>NUMS[w])
    .replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(\d+) and a half hours?\b/g,'$1.5 hours').replace(/\ban hour and a half\b/g,'90 minutes').replace(/\ban hour\b/g,'1 hour')
    .replace(/\b(till|until|to) now\b/g,'$1 '+hm(now).replace(/^(\d)/,'0$1').slice(-5)).replace(/\s+/g,' ').trim();
  text=shortUnits(text);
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
const TM='(?:noon|midnight|\\d{1,2}(?:[:. ]?[0-5]\\d)?(?: ?[ap]m)?)';
/* "2h", "2hrs", "45m", "45mins", "1h30" -> "2 hours", "45 minutes", "1 hour 30 minutes" */
function shortUnits(t){
  return t.replace(/\b(\d+)\s?h(?:rs?)?\s?(\d{1,2})\b(?!\s?(?:hours?|hrs?|h|minutes?|mins?|m)\b)/g,'$1 hours $2 minutes')
    .replace(/\b(\d+(?:\.\d+)?)\s?(?:h|hrs?)\b/g,'$1 hours').replace(/\b(\d+)\s?(?:m|mins?)\b/g,'$1 minutes');
}
function normalise(said){
  const w=Object.keys(NUMS).join('|');
  return shortUnits(said.toLowerCase().replace(/\b([ap])\.\s?m\b\.?/g,'$1m')
    .replace(/\b(?:um+|uh+|hmm+|you know|basically|actually)\b,?/g,' ').replace(/\b(?:for|of) like (?=\d|an? |half|quarter)/g,'for ').replace(/\blike (?=\d+ ?(?:hours?|hrs?|h|minutes?|mins?|m)\b)/g,'')
    .replace(/\bone on one\b/g,'one-on-one').replace(/\b(?:12 |twelve )?(?:noon|midday)\b/g,'noon').replace(/\b(?:12|twelve) midnight\b/g,'midnight').replace(/\bo'? ?clock\b/g,'')
    .replace(/\b(twenty|thirty|forty|fifty)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g,(_,t,u)=>NUMS[t]+NUMS[u])
    .replace(new RegExp('(?<!one-on-)\\b('+w+')\\b(?!-on-one)','g'),x=>NUMS[x])
    .replace(/(\d) oh (\d)\b/g,'$1:0$2').replace(/\b(?:a )?quarter of an hour\b/g,'15 minutes').replace(/\b(\d+) and half\b/g,'$1 and a half')
    .replace(/\bbetween (\d{1,2}(?:[:. ]\d\d)?(?: ?[ap]m)?|noon) and /g,'from $1 to ')
    .replace(/\b(?:started|starting|began) (?:at |from )?(\d{1,2}(?:[:. ]\d\d)?(?: ?[ap]m)?) (?:and )?(?:finished|ended|ending|stopped) (?:at )?/g,'from $1 to ')
    .replace(/\bhalf past (\d+)/g,'$1:30').replace(/\bquarter past (\d+)/g,'$1:15').replace(/\bquarter to (\d+)/g,(_,h)=>(h>1?h-1:12)+':45')
    .replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(\d+) and a half hours?\b/g,'$1.5 hours').replace(/\ban hour and a half\b/g,'90 minutes').replace(/\ban hour\b/g,'1 hour').replace(/\b(?:a )?couple of hours\b/g,'2 hours')
    .replace(/(\d) (?:in the )?morning\b/g,'$1 am').replace(/(\d) (?:in the (?:afternoon|evening|night)|at night)\b/g,'$1 pm'));
}
const timex=()=>new RegExp('\\b(?:from )?('+TM+') ?(?:to|until|till|-) ?('+TM+')(?![\\w:])|\\b(?:for )?(?:(last|past) )?(?:(\\d+(?:\\.\\d+)?) ?(?:hours?|hrs?)\\b(?: (?:and )?(\\d+) ?(?:minutes?|mins?))?|(\\d+) ?(?:minutes?|mins?))\\b|\\b(at|from|since|till|until|around) ('+TM+')(?![\\w:])','g');
/* one long ramble -> one piece of text per activity */
function segments(text){
  const out=[];
  text.split(/\b(?:and then|after that|afterwards|followed by|after which|then|later|next)\b|[,;!?\n]|\.(?!\d)/).map(x=>x.trim().replace(/^and |^so /,'')).filter(Boolean).forEach(chunk=>{
    const units=[];
    [...chunk.matchAll(timex())].forEach(m=>{const u=units[units.length-1],isDur=m[4]||m[6],prevDur=u&&u.dur;
      const gapText=u?chunk.slice(u.end,m.index).trim():'';
      if(u&&(!gapText||(u.point&&isDur&&/^i [a-z]+(?: to(?: the)? [a-z]+)?$/.test(gapText)))&&(isDur?u.point:prevDur&&m[7])){u.end=m.index+m[0].length;u.point=u.dur=false}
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
    const half=/\bmorning\b/.test(seg)?'am':/\bafternoon\b/.test(seg)?'pm':'';
    if(half)seg=rest=seg.replace(/\b(at|from|around|since) (\d{1,2}(?:[:. ]\d\d)?)(?![\d:]| ?[ap]m)/,'$1 $2 '+half);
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
    const note=rest.replace(/\b(?:this|today|in the) (?:morning|afternoon|evening)\b/g,' ').replace(/\s+/g,' ').trim().replace(/^(?:(?:i|was|did|had|have|went|to|and|so|for|a|an|the|my|woke up|up)\b ?)+/,'').replace(/(?: (?:for|from|at|of|and|to))+$/,'').trim();
    if(s==null&&!c&&!len&&!point)return;   /* filler such as "um okay" */
    rows.push({c:c||'Other',s,e,g,dur:len,n:note?note[0].toUpperCase()+note.slice(1,120):''});
    if(e!=null)prev=e;else if(s!=null)prev=s;
  });
  /* duration-only activities ("study 2 hours then lunch 30 minutes") have no clock time:
     chain them after the previous entry, or before the next one that has a time, or from the start already in the form */
  (()=>{
    let anchor=9*60;try{const v=$('fs')&&$('fs').value;if(v)anchor=tm(v)}catch(e){}
    for(let i=0;i<rows.length;){
      if(rows[i].s!=null||!rows[i].dur){i++;continue}
      let j=i;while(j<rows.length&&rows[j].s==null&&rows[j].dur)j++;
      const prevEnd=i>0&&rows[i-1].e!=null?rows[i-1].e:null;
      const nextStart=j<rows.length&&rows[j].s!=null?rows[j].s:null;
      const total=rows.slice(i,j).reduce((a,r)=>a+r.dur,0);
      let start=prevEnd!=null?prevEnd:nextStart!=null&&nextStart-total>=0?nextStart-total:anchor;
      for(let k=i;k<j;k++){rows[k].s=start;rows[k].e=(start+rows[k].dur)%1440;start=rows[k].e}
      i=j;
    }
  })();
  rows.forEach((r,i)=>{if(r.s!=null&&r.e==null){const nx=rows[i+1],short=/meal|commute/i.test(r.c);r.e=!short&&nx&&nx.s!=null&&(nx.s-r.s+1440)%1440<=360&&nx.s!==r.s?nx.s:(r.s+60)%1440;r.g=true}});
  return rows;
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
  const n=plan.length;plan=[];const ok=persist();if($('es'))closeSheet();cur=pk(first);view='day';msg=ok?(n>1?n+' entries saved.':'Saved.'):'Couldn’t save to this device.';const m=msg;render();msg='';if(typeof savedToast==='function')savedToast(m);
}
/* returns true when it has handled the sentence itself */
function planSpeech(said){
  const n=new Date(),today=key(n),sd=spokenDay(said,today),d=sd.day||key(cur);
  if(segments(normalise(sd.text)).length<2&&d===key(cur))return false;
  if(editId){voiceSay('Finish editing first, then add new entries by voice.');return true}
  const all=parseDay(sd.text,CN,d<today?1440:n.getHours()*60+n.getMinutes(),learnedCategory),ok=all.filter(r=>r.s!=null&&r.e!=null&&r.s!==r.e),miss=all.filter(r=>!ok.includes(r));
  if(!ok.length){voiceSay('Heard “'+said+'”. Please say a time for each activity.');return true}
  plan=ok.map(r=>({d,s:r.s,e:r.e,c:r.c,n:r.n,guessed:r.g}));showPlan();
  if(miss.length)$('voice-status').insertAdjacentHTML('beforeend','<small>No time heard for '+esc(miss.map(r=>r.c).join(', '))+'. Add separately.</small>');
  return true;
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
function stopVoice(){if(listening)listening.abort()}
/* a pause can cut a sentence in two: rejoin "from 9" + "to 11" without a break */
const joinSpeech=(a,b)=>!a?b:!b?a:a+(/\b(?:from|to|till|until|at|and|for|between)$/i.test(a)||/^(?:to|till|until|and a half|am|pm)\b/i.test(b)?' ':', ')+b;
const voiceSay=t=>{const el=$('voice-status');if(el)el.textContent=t};
function startVoice(){
  if(listening)return listening.stop();
  if(!SPEECH)return voiceSay('Voice input isn’t supported in this browser. Try Chrome.');
  if(!navigator.onLine)return voiceSay('Voice input needs an internet connection.');
  /* keeps listening through pauses: a new session starts until you tap the mic again or stay silent for a moment */
  let me=null,heard='',want=true,failed=false,r=null,quiet=0,interim='';
  const live=()=>(heard+(interim?(heard?', ':'')+interim:'')).trim();
  /* how long a silence ends listening: longer while the sentence sounds unfinished or is a long dictation */
  const pauseMs=()=>{
    const t=live();
    if(!t)return 8000;
    if(/\b(?:then|and|after|from|to|till|until|for|at|later|next|also|between|since)\s*$/i.test(t))return 6000;
    return 5000;
  };
  const hush=(ms)=>{clearTimeout(quiet);quiet=setTimeout(()=>{if(listening===me&&want){listening.stop();quiet=setTimeout(()=>{if(listening===me){try{r.abort()}catch(e){}finish()}},800)}},ms)};
  const mic=on=>{const b=document.querySelector('[data-mic]');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',on?'Stop listening':'Speak your entry')}};
  const showLive=()=>{const t=live();voiceSay(t?'Listening… “'+t+'” · tap the mic when you’re done':'Listening… try “Study 2 hours” or “Gym for the last 45 minutes”. Tap the mic when you’re done.')};
  const finish=()=>{
    if(listening!==me)return;clearTimeout(quiet);listening=null;mic(false);
    if(interim){heard=joinSpeech(heard,interim);interim=''}
    const said=heard;
    if((failed&&!said)||!$('fs'))return;
    if(!said)return voiceSay('I didn’t hear anything. Tap the mic and try again.');
    plan=[];if(planSpeech(said))return;
    const n=new Date(),d=parseSpeech(normalise(spokenDay(said,key(n)).text),CN,n.getHours()*60+n.getMinutes(),tm($('fs').value),learnedCategory);
    if(d.error)return voiceSay('Heard “'+said+'”. '+d.error);

    const filled=[];
    if(d.start!=null){$('fs').value=hm(d.start);$('fe').value=hm(d.end);paintTimes();filled.push(fmtT(d.start)+' – '+fmtT(d.end));bump('ts');bump('te')}
    if(d.category){$('fc').value=d.category;document.querySelectorAll('.chip[data-c]').forEach(c=>{const on=c.dataset.c===d.category;c.classList.toggle('on',on);if(on)c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),900)});filled.push(d.category)}if(typeof applyAddPins==='function')applyAddPins();
    if(d.note){$('fn').value=d.note;const f=$('fn');f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),900);filled.push(d.note)}
    voiceSay(filled.length?'✓ '+filled.join(' · ')+(d.guessed?' (check AM/PM)':''):'Heard “'+said+'”, but found nothing to fill.');
    try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
  
  };
  const session=()=>{
    let got='',pending='';r=new SPEECH();r.lang=/^en/i.test(navigator.language)?navigator.language:'en-IN';r.continuous=true;r.interimResults=true;
    r.onresult=e=>{
      got='';pending='';
      for(const x of e.results){const t=(x[0].transcript||'').trim();if(!t)continue;if(x.isFinal)got=joinSpeech(got,t);else pending=joinSpeech(pending,t)}
      interim=joinSpeech(got,pending);hush(pauseMs());if($('fs'))showLive();
    };
    r.onerror=e=>{
      if(e.error==='no-speech'||e.error==='aborted')return;
      failed=true;
      voiceSay({'not-allowed':'Microphone is blocked. Allow it in your browser’s site settings.',network:'Speech service is unreachable. Check your connection.','audio-capture':'No microphone was found.','service-not-allowed':'Voice input isn’t allowed in this browser.'}[e.error]||'Voice input failed. Try again.');
    };
    r.onend=()=>{
      if(got)heard=joinSpeech(heard,got);
      if(pending&&pending!==got)heard=joinSpeech(heard,pending);
      interim='';got='';pending='';
      if(want&&!failed&&$('fs'))setTimeout(()=>{if(listening===me&&want)session();else finish()},150);else finish();
    };
    try{r.start()}catch(e){failed=true;listening=null;mic(false);voiceSay('Couldn’t start the microphone. Try again.')}
  };
  listening=me={stop(){want=false;try{r.stop()}catch(e){finish()}},abort(){want=false;clearTimeout(quiet);listening=null;mic(false);try{r.abort()}catch(e){}}};hush(8000);mic(true);showLive();session();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-mic]'))startVoice()});