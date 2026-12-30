/* Voice entry: fills the Add entry form. Nothing is saved until you tap Add entry. */
const SPEECH=window.SpeechRecognition||window.webkitSpeechRecognition;
const NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,sixteen:16,seventeen:17,eighteen:18,nineteen:19,fifteen:15,twenty:20,thirty:30,'forty five':45,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
/* everyday words that point to a category, used only if that category exists */
const ALSO={study:'studying studied studies revision homework assignment exam preparation reading read reads',sleep:'slept sleeping nap napped woke bed',exercise:'gym workout run running ran walk walking walked jogging jogged cycling swam swimming badminton cricket football yoga exercising exercised',meals:'lunch dinner breakfast brunch tiffin snacks supper coffee tea eating ate meal',work:'working worked office meeting meetings coding',classes:'class lecture lectures college school tuition lab',commute:'commuting travel travelling travel traveled travelled bus train metro auto cab drive driving drove',leisure:'movie movies gaming games tv netflix relaxing relaxed',social:'friends party','social media':'instagram insta youtube reels whatsapp facebook snapchat twitter scrolling scrolled',chores:'cleaning cleaned laundry cooking cooked dishes shopping bath bathing shower'};
/* pick the best matching category: prefer non-destination words ("took the bus to college" -> Commute) and earliest match */
function pickCategory(rest,categories,learned){
  const pad=' '+rest.replace(/\s+/g,' ').trim()+' ';
  const isDest=(p,pos)=>/(?:^|\s)to(?:\s+the)?\s+$/.test(p.slice(0,pos+1));
  const exact=[];
  [...categories].sort((a,b)=>b.length-a.length).forEach(c=>{
    const w=c.toLowerCase(),pos=pad.indexOf(' '+w+' ');
    if(pos>=0)exact.push({c,w,pos,dest:isDest(pad,pos)});
  });
  const nonDestExact=exact.find(x=>!x.dest);
  if(nonDestExact)return{c:nonDestExact.c,rest:pad.replace(' '+nonDestExact.w+' ',' ').trim()};
  const also=[];
  categories.forEach(c=>(ALSO[c.toLowerCase()]||'').split(' ').forEach(w=>{
    if(!w)return;
    const pos=pad.indexOf(' '+w+' ');
    if(pos>=0)also.push({c,pos,dest:isDest(pad,pos)});
  }));
  const nonDestAlso=also.filter(x=>!x.dest).sort((a,b)=>a.pos-b.pos)[0];
  if(nonDestAlso)return{c:nonDestAlso.c,rest:pad.trim()};
  if(exact.length)return{c:exact[0].c,rest:pad.replace(' '+exact[0].w+' ',' ').trim()};
  const lrn=learned&&learned(pad.trim());
  if(lrn)return{c:lrn,rest:pad.trim()};
  const anyAlso=also.sort((a,b)=>a.pos-b.pos)[0];
  return{c:anyAlso?anyAlso.c:null,rest:pad.trim()};
}
/* now = minutes since midnight; formStart = the start time already in the form */
function parseSpeech(said,categories,now,formStart,learned){
  let text=said.toLowerCase().replace(/\b([ap])\.\s?m\.?/g,'$1m').replace(/[,;!?]|\.(?!\d)/g,' ')
    .replace(/\b(twenty|thirty|forty|fifty)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g,(_,t,u)=>NUMS[t]+NUMS[u])
    .replace(new RegExp('(?<!\\bone[ -]on[ -])\\b('+Object.keys(NUMS).join('|')+')\\b(?![ -]on[ -]one\\b)','g'),w=>NUMS[w])
    .replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(\d+) hours? and (?:a )?half\b/g,'$1.5 hours').replace(/\b(\d+) and a half hours?\b/g,'$1.5 hours').replace(/\ban hour and a half\b/g,'90 minutes').replace(/\ban hour\b/g,'1 hour')
    .replace(/\b(till|until|to) now\b/g,'$1 '+hm(now).replace(/^(\d)/,'0$1').slice(-5)).replace(/\s+/g,' ').trim();
  text=shortUnits(text).replace(/\b(\d+(?:\.\d+)?)\s*(?:to|-)\s*(\d+(?:\.\d+)?)\s*(minutes?|hours?)\b/g,(_,a,b,u)=>Math.round((+a+ +b)/2*(u[0]==='h'?60:1))+' minutes');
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
  const picked=pickCategory(rest,categories,learned);
  if(picked.c)out.category=picked.c;
  rest=picked.rest;
  const marked=/\bnotes? (.+)$/.exec(rest);
  const note=(marked?marked[1]:rest.replace(/^(?:(?:please|add|log|record|i|was|did|had|an?|entry|category|for|of|actually)\b ?)+/,'').replace(/(?: (?:category|for|from|at|of|and))+$/,'')).trim();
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
const shiftDay=(base,off)=>{if(!off)return base;const x=pk(base);x.setDate(x.getDate()+off);return key(x)};
const TM='(?:noon|midnight|\\d{1,2}(?:[:. ]?[0-5]\\d)?(?: ?[ap]m)?)';
/* "2h", "2hrs", "45m", "45mins", "1h30" -> "2 hours", "45 minutes", "1 hour 30 minutes" */
function shortUnits(t){
  return t.replace(/\b(\d+)\s?h(?:rs?)?\s?(\d{1,2})\b(?!\s?(?:hours?|hrs?|h|minutes?|mins?|m)\b)/g,'$1 hours $2 minutes')
    .replace(/\b(\d+(?:\.\d+)?)\s?(?:h|hrs?)\b/g,'$1 hours').replace(/\b(\d+)\s?(?:m|mins?)\b/g,'$1 minutes');
}
function normalise(said){
  const w=Object.keys(NUMS).join('|');
  return shortUnits(said.toLowerCase().replace(/\b([ap])\.\s?m\b\.?/g,'$1m')
    .replace(/\b(?:um+|uh+|hmm+|you know|basically)\b,?/g,' ').replace(/\b(?:for|of) like (?=\d|an? |half|quarter)/g,'for ').replace(/\blike (?=\d+ ?(?:hours?|hrs?|h|minutes?|mins?|m)\b)/g,'')
    .replace(/\bone on one\b/g,'one-on-one').replace(/\b(?:12 |twelve )?(?:noon|midday)\b/g,'noon').replace(/\b(?:12|twelve) midnight\b/g,'midnight').replace(/\bo'? ?clock\b/g,'')
    .replace(/\b(twenty|thirty|forty|fifty)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g,(_,t,u)=>NUMS[t]+NUMS[u])
    .replace(new RegExp('(?<!one-on-)\\b('+w+')\\b(?!-on-one)','g'),x=>NUMS[x])
    .replace(/(\d) oh (\d)\b/g,'$1:0$2').replace(/\b(?:a )?quarter of an hour\b/g,'15 minutes').replace(/\b(\d+) and half\b/g,'$1 and a half')
    .replace(/\bbetween (\d{1,2}(?:[:. ]\d\d)?(?: ?[ap]m)?|noon) and /g,'from $1 to ')
    .replace(/\b(?:started|starting|began) (?:at |from )?(\d{1,2}(?:[:. ]\d\d)?(?: ?[ap]m)?) (?:and )?(?:finished|ended|ending|stopped) (?:at )?/g,'from $1 to ')
    .replace(/\bhalf past (\d+)/g,'$1:30').replace(/\bquarter past (\d+)/g,'$1:15').replace(/\bquarter to (\d+)/g,(_,h)=>(h>1?h-1:12)+':45')
    .replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(\d+) hours? and (?:a )?half\b/g,'$1.5 hours').replace(/\b(\d+) and a half hours?\b/g,'$1.5 hours').replace(/\ban hour and a half\b/g,'90 minutes').replace(/\ban hour\b/g,'1 hour').replace(/\b(?:a )?couple of hours\b/g,'2 hours')
    .replace(/(\d) (?:in the )?morning\b/g,'$1 am').replace(/(\d) (?:in the (?:afternoon|evening|night)|at night)\b/g,'$1 pm'))
    .replace(/\b(\d+(?:\.\d+)?)\s*(?:to|-)\s*(\d+(?:\.\d+)?)\s*(minutes?|hours?)\b/g,(_,a,b,u)=>Math.round((+a+ +b)/2*(u[0]==='h'?60:1))+' minutes');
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
function parseDay(said,categories,now,learned,chainFrom){
  const rows=[];let prev=chainFrom!=null?chainFrom:null,curDay=0;
  segments(normalise(said)).forEach(seg=>{
    let s=null,e=null,g=false,len=0,last=false,point=null,rest=seg;
    if(/\b(dinner|evening|tonight)\b/.test(seg))seg=rest=seg.replace(/\b(at|from|around|since) (1[01]|[4-9](?::\d\d)?)(?![\d:]| ?[ap]m)/,'$1 $2 pm');
    if(/\b(breakfast|woke)\b/.test(seg))seg=rest=seg.replace(/\b(at|from|around|since) (1[01]|[5-9](?::\d\d)?)(?![\d:]| ?[ap]m)/,'$1 $2 am');
    if(/\blunch\b/.test(seg))seg=rest=seg.replace(/\b(at|from|around|since) (12|[1-4](?::\d\d)?)(?![\d:]| ?[ap]m)/,'$1 $2 pm');
    const half=/\bmorning\b/.test(seg)?'am':/\bafternoon\b/.test(seg)?'pm':'';
    if(half)seg=rest=seg.replace(/\b(at|from|around|since) (\d{1,2}(?:[:. ]\d\d)?)(?![\d:]| ?[ap]m)/,'$1 $2 '+half);
    const corrCue=rows.length>0&&/^(?:(?:actually|sorry|oops|no|wait)\b[,\s]*)*(?:make (?:that|it)|i meant?|change (?:that|it)(?: to)?|no[,\s]+wait|wait[,\s]+no|wait[,\s]+actually|(?:actually|sorry|no)(?=\s+(?:\d|from|at|for)))/i.test(seg);
    const refPrev=corrCue?(rows.length>1?rows[rows.length-2].e:null):prev;
    for(const m of seg.matchAll(timex())){
      rest=rest.replace(m[0],' ');
      if(m[1]){const a=readTime(m[1]),b=readTime(m[2]);if(!a||!b)continue;g=a.open&&b.open;
        if(a.open&&!b.open){const am=a.t%720;s=am+720<b.t?am+720:am}else s=settle(a,refPrev);
        e=settle(b,s+1)}
      else if(m[7]){const x=readTime(m[8]);if(x)point={w:m[7],x}}
      else{len=Math.round((+m[4]||0)*60+(+m[5]||0)+(+m[6]||0));last=!!m[3]}
    }
    if(s==null&&point){const t=settle(point.x,refPrev);g=point.x.open;
      if(/\bwoke\b/.test(seg)){s=0;e=point.x.open?point.x.t%720:t}
      else if(/\b(slept|bed)\b/.test(seg)&&!len){s=point.x.open&&point.x.t%720>=420?point.x.t%720+720:t;e=0}
      else if(/till|until/.test(point.w)){s=refPrev;e=t}
      else{s=t;e=len?(t+len)%1440:point.w==='since'?now:null}}
    else if(s==null&&len&&last){e=now;s=Math.max(0,now-len)}
    const picked=pickCategory(rest,categories,learned);
    let c=picked.c;rest=picked.rest;
    /* spoken correction ("actually make that 2 hours", "sorry i mean 1 hour", "no wait 45 minutes"): update previous entry */
    const leftAfterCorr=rest.replace(/\b(?:actually|sorry|oops|no|wait|i|mean|meant|make|that|it|change|to|for|was|is|instead|rather)\b/g,' ').replace(/\s+/g,' ').trim();
    if(rows.length&&corrCue&&!leftAfterCorr&&(len||s!=null||c)){
      const r=rows[rows.length-1];
      if(s!=null&&e!=null){r.s=s;r.e=e;r.g=g;r.dur=0;prev=e}
      else if(len){r.dur=len;if(r.s!=null){r.e=(r.s+len)%1440;prev=r.e}}
      else if(s!=null){r.s=s;r.e=e;r.g=g;prev=e!=null?e:s}
      if(c)r.c=c;
      return;
    }
    const note=rest.replace(/\b(?:this|today|in the) (?:morning|afternoon|evening)\b/g,' ').replace(/\s+/g,' ').trim().replace(/^(?:(?:i|was|did|had|have|went|to|and|so|for|a|an|the|my|woke up|up|actually)\b ?)+/,'').replace(/(?: (?:for|from|at|of|and|to))+$/,'').trim();
    if(s==null&&!c&&!len&&!point)return;   /* filler such as "um okay" */
    const row={c:c||'Other',s,e,g,dur:len,dayOff:curDay,n:note?note[0].toUpperCase()+note.slice(1,120):''};
    rows.push(row);
    if(e!=null){if(s!=null&&(e<s||e===0))curDay++;prev=e}
    else if(s!=null)prev=s;
    else if(len&&prev!=null)prev=(prev+len)%1440;
  });
  /* resolve point-in-time entries that have a start but no end before chaining duration-only entries */
  rows.forEach((r,i)=>{
    if(r.s!=null&&r.e==null){
      const nx=rows[i+1],short=/meal|commute/i.test(r.c);
      r.e=!short&&nx&&nx.s!=null&&(nx.s-r.s+1440)%1440<=360&&nx.s!==r.s?nx.s:(r.s+60)%1440;
      r.g=true;
    }
  });
  /* duration-only activities ("study 2 hours then lunch 30 minutes") have no clock time:
     chain after the nearest preceding timed entry, before the next timed entry, from midnight if starting with Sleep,
     or shifted earlier so today's recap doesn't run into the future; carry across midnight onto the next day */
  (()=>{
    let anchor=chainFrom!=null?chainFrom:9*60;
    if(chainFrom==null){try{const v=$('fs')&&$('fs').value;if(v)anchor=tm(v)}catch(e){}}
    for(let i=0;i<rows.length;){
      if(rows[i].s!=null||!rows[i].dur){i++;continue}
      let j=i;while(j<rows.length&&rows[j].s==null&&rows[j].dur)j++;
      let prevRow=null;
      for(let p=i-1;p>=0;p--){if(rows[p].e!=null){prevRow=rows[p];break}}
      let nextRow=null;
      for(let q=j;q<rows.length;q++){if(rows[q].s!=null){nextRow=rows[q];break}}
      const total=rows.slice(i,j).reduce((a,r)=>a+r.dur,0);
      let start,dayOff=0;
      if(prevRow){
        start=prevRow.e;
        dayOff=(prevRow.dayOff||0)+(prevRow.s!=null&&(prevRow.e<prevRow.s||prevRow.e===0)?1:0);
      }else if(nextRow&&nextRow.s-total>=0){
        start=nextRow.s-total;dayOff=nextRow.dayOff||0;
      }else if(chainFrom==null&&rows[i].c==='Sleep'){
        start=0;dayOff=0;
      }else{
        start=anchor;
        if(chainFrom==null&&now<1440&&start+total>now)start=Math.max(0,now-total);
      }
      let abs=dayOff*1440+start;
      for(let k=i;k<j;k++){
        rows[k].dayOff=Math.floor(abs/1440);
        rows[k].s=abs%1440;
        abs+=rows[k].dur;
        rows[k].e=abs%1440;
      }
      i=j;
    }
  })();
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
let plan=[],vEdit=null,vErr='',vMiss='';
function syncVoiceCard(){
  const el=$('voice-status'),card=el&&el.closest('.card');
  if(!card)return;
  const rev=plan.length>0,ed=rev&&vEdit!=null&&vEdit>=0&&vEdit<plan.length;
  card.classList.toggle('vrev',rev);
  card.classList.toggle('vedit',ed);
  const save=$('save'),frow=save&&save.closest('.frow'),vc=card.querySelector('[data-vcancel]');
  if(ed){
    if(save)save.textContent='Update entry';
    if(frow&&!vc)frow.insertAdjacentHTML('beforeend','<button type="button" class="btn" data-vcancel>Cancel</button>');
  }else{
    if(vc)vc.remove();
    if(save&&!editId)save.textContent='Add entry';
    if($('msg'))$('msg').textContent='';
  }
}
function closeVEdit(){vEdit=null;syncVoiceCard();showPlan()}
function openVEdit(i){
  const p=plan[i];if(!p)return;
  vEdit=i;
  if($('fs')){$('fs').value=hm(p.s);$('fe').value=hm(p.e);paintTimes()}
  if($('fc')){$('fc').value=p.c;document.querySelectorAll('.chip[data-c]').forEach(c=>c.classList.toggle('on',c.dataset.c===p.c));if(typeof applyAddPins==='function')applyAddPins()}
  if($('fn'))$('fn').value=p.n||'';
  if($('msg'))$('msg').textContent='';
  showPlan();
}
function saveVEdit(){
  if(vEdit==null||!plan[vEdit])return;
  const s=tm($('fs').value||'00:00'),e=tm($('fe').value||'00:00');
  if(s===e){if($('msg'))$('msg').textContent=(typeof SAME!=='undefined'?SAME:'Start and end time cannot be the same')+'.';return}
  plan[vEdit]={...plan[vEdit],s,e,c:$('fc').value,n:$('fn').value.trim(),guessed:false};
  vEdit=null;showPlan();
}
function showPlan(){
  const el=$('voice-status');if(!el)return;
  if(!plan.length){vEdit=null;vMiss='';el.textContent='';syncVoiceCard();return}
  if(vEdit!=null&&vEdit>=plan.length)vEdit=null;
  const nowN=new Date(),td=key(nowN),nowM=nowN.getHours()*60+nowN.getMinutes();
  const head=vErr?'<small class="vwarn">'+esc(vErr)+' Showing what was heard so far.</small>':'';
  const rows=plan.map((p,i)=>{
    const pEnd=p.e>p.s?p.e:1440;
    const hit=forDay(p.d).find(x=>x.s<pEnd&&x.e>p.s);
    const rhit=!hit&&plan.find((x,j)=>j!==i&&x.d===p.d&&x.s<pEnd&&(x.e>x.s?x.e:1440)>p.s);
    const fut=p.d>td||(p.d===td&&(p.e===0||p.e<p.s||p.e>nowM));
    const ov=hit||rhit;
    const on=vEdit===i?' on':'';
    return '<div class="vrow'+on+'"><div data-vedit="'+i+'" role="button" tabindex="0" aria-label="Edit '+esc(p.c)+', '+fmtR(p.s,p.e)+'"><b>'+esc(p.c)+'</b><small>'+fmt(pk(p.d),{weekday:'short',day:'numeric',month:'short'})+' · '+fmtR(p.s,p.e)+(p.n?' · '+esc(p.n):'')+(p.guessed?' · check AM/PM':'')+(ov?' · overlaps '+esc(ov.c):'')+(fut?' · in the future':'')+'</small></div><button type="button" data-vrm="'+i+'" aria-label="Remove">×</button></div>';
  }).join('');
  const btn='<button type="button" class="btn pri" data-vadd>Add '+(plan.length>1?plan.length+' entries':'entry')+'</button>';
  const tail=vMiss?'<small class="vwarn">'+esc(vMiss)+'</small>':'';
  el.innerHTML=head+rows+btn+tail;
  syncVoiceCard();
}
function addPlan(){
  if(!plan.length)return;
  const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),first=plan[0].d;
  plan.forEach(p=>{const e=p.e||1440,next=pk(p.d);next.setDate(next.getDate()+1);
    (e>p.s?[[p.d,p.s,e]]:[[p.d,p.s,1440],[key(next),0,e]]).forEach(([d,a,b])=>entries.push({id:id(),d,s:a,e:b,c:p.c,n:p.n}))});
  const n=plan.length;plan=[];vEdit=null;vErr='';vMiss='';const ok=persist();if($('es'))closeSheet();cur=pk(first);view='day';msg=ok?(n>1?n+' entries saved.':'Saved.'):'Couldn’t save to this device.';const m=msg;render();msg='';if(typeof savedToast==='function')savedToast(m);
}
/* returns true when it has handled the sentence itself */
function planSpeech(said,append){
  const n=new Date(),today=key(n),nowM=n.getHours()*60+n.getMinutes(),sd=spokenDay(said,today);
  let d=sd.day||key(cur);
  if(!append&&segments(normalise(sd.text)).length<2&&d===key(cur))return false;
  if(editId){voiceSay('Finish editing first, then add new entries by voice.');return true}
  const chainFrom=append&&plan.length?plan[plan.length-1].e:null;
  if(append&&plan.length&&!sd.day)d=plan[plan.length-1].d;
  /* full-day recap just after midnight (before 5 AM) belongs to yesterday */
  let parseNow=d<today?1440:nowM;
  if(!sd.day&&!append&&d===today&&nowM<300){
    const probe=parseDay(sd.text,CN,1440,learnedCategory,null).filter(r=>r.s!=null&&r.e!=null&&r.s!==r.e);
    const tot=probe.reduce((a,r)=>a+((r.e-r.s+1440)%1440||(r.e===0?1440-r.s:0)),0);
    if(probe.length>=3||tot>=240||probe.some(r=>r.s>=nowM+60)){d=shiftDay(today,-1);parseNow=1440}
  }
  const all=parseDay(sd.text,CN,parseNow,learnedCategory,chainFrom),ok=all.filter(r=>r.s!=null&&r.e!=null&&r.s!==r.e),miss=all.filter(r=>!ok.includes(r));
  if(!ok.length){
    if(append&&plan.length){vMiss='Heard “'+said+'”, but found no time to add.';showPlan();return true}
    voiceSay((vErr?vErr+' ':'')+'Heard “'+said+'”. Please say a time for each activity.');return true;
  }
  const mapped=ok.map(r=>({d:shiftDay(d,r.dayOff||0),s:r.s,e:r.e,c:r.c,n:r.n,guessed:r.g}));
  plan=append?plan.concat(mapped):mapped;
  vMiss=miss.length?'No time heard for '+miss.map(r=>r.c).join(', ')+'. Add separately.':'';
  vEdit=null;showPlan();
  return true;
}
document.addEventListener('click',e=>{
  if(vEdit!=null&&e.target.id==='save'){e.stopImmediatePropagation();e.preventDefault();return saveVEdit()}
  if(vEdit!=null&&e.target.closest('[data-vcancel]')){e.stopImmediatePropagation();e.preventDefault();return closeVEdit()}
  const rm=e.target.closest('[data-vrm]');if(rm){const i=+rm.dataset.vrm;plan.splice(i,1);if(vEdit===i)vEdit=null;else if(vEdit!=null&&vEdit>i)vEdit--;return showPlan()}
  const ed=e.target.closest('[data-vedit]');if(ed){const i=+ed.dataset.vedit;return vEdit===i?closeVEdit():openVEdit(i)}
  if(e.target.closest('[data-vadd]'))addPlan();
},true);
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-vedit]')){
    e.preventDefault();const i=+e.target.closest('[data-vedit]').dataset.vedit;vEdit===i?closeVEdit():openVEdit(i);
  }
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
function stopVoice(){if(listening)listening.abort();plan=[];vEdit=null;vErr='';vMiss=''}
/* rejoin paused speech and guard against Android Chrome repeating cumulative final results */
const normCmp=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const joinSpeech=(a,b)=>{
  if(!a)return b;if(!b)return a;
  const na=normCmp(a),nb=normCmp(b);
  if(!nb)return a;
  if(!na||nb===na||nb.startsWith(na+' '))return b;
  if(nb.split(' ').length>=3&&na.endsWith(' '+nb))return a;
  return a+(/\b(?:from|to|till|until|at|and|for|between)$/i.test(a)||/^(?:to|till|until|and a half|am|pm)\b/i.test(b)?' ':', ')+b;
};
const voiceSay=t=>{const el=$('voice-status');if(el)el.textContent=t};
function startVoice(){
  if(listening)return listening.stop();
  if(!SPEECH)return voiceSay('Voice input isn’t supported in this browser. Try Chrome.');
  if(!navigator.onLine)return voiceSay('Voice input needs an internet connection.');
  const hadPlan=plan.length>0;
  if(vEdit!=null){vEdit=null;syncVoiceCard()}
  vErr='';
  /* keeps listening through pauses: a new session starts until you tap the mic again or stay silent for a moment */
  let me=null,heard='',want=true,failed=false,errMsg='',r=null,quiet=0,interim='';
  const live=()=>(heard+(interim?(heard?', ':'')+interim:'')).trim();
  /* how long a silence ends listening: short entries stay snappy; longer recaps get extra pause time */
  const pauseMs=()=>{
    const t=live();
    if(!t)return 8000;
    const trailing=/\b(?:then|and|after|from|to|till|until|for|at|later|next|also|between|since|actually|sorry|wait)\s*$/i.test(t);
    const long=t.length>75||segments(normalise(t)).length>=2;
    if(long)return trailing?10500:8500;
    return trailing?6000:5000;
  };
  const hush=(ms)=>{clearTimeout(quiet);quiet=setTimeout(()=>{if(listening===me&&want){listening.stop();quiet=setTimeout(()=>{if(listening===me){try{r.abort()}catch(e){}finish()}},800)}},ms)};
  const mic=on=>{const b=document.querySelector('[data-mic]');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',on?'Stop listening':'Speak your entry')}};
  const showLive=()=>{const t=live();const pre=hadPlan?'Listening to add more… ':'Listening… ';voiceSay(t?pre+'“'+t+'” · tap the mic when you’re done':hadPlan?'Listening to add more… tap the mic when you’re done.':'Listening… try “Study 2 hours” or “Gym for the last 45 minutes”. Tap the mic when you’re done.')};
  const finish=()=>{
    if(listening!==me)return;clearTimeout(quiet);listening=null;mic(false);
    if(interim){heard=joinSpeech(heard,interim);interim=''}
    const said=heard;
    if(errMsg)vErr=errMsg;
    if((failed&&!said)||!$('fs')){if(hadPlan&&plan.length)showPlan();return}
    if(!said){if(hadPlan&&plan.length){vMiss='I didn’t hear anything new.';showPlan();return}return voiceSay('I didn’t hear anything. Tap the mic and try again.')}
    if(planSpeech(said,hadPlan&&plan.length>0))return;
    const n=new Date(),d=parseSpeech(normalise(spokenDay(said,key(n)).text),CN,n.getHours()*60+n.getMinutes(),tm($('fs').value),learnedCategory);
    if(d.error)return voiceSay((errMsg?errMsg+' ':'')+'Heard “'+said+'”. '+d.error);

    const filled=[];
    if(d.start!=null){$('fs').value=hm(d.start);$('fe').value=hm(d.end);paintTimes();filled.push(fmtT(d.start)+' – '+fmtT(d.end));bump('ts');bump('te')}
    if(d.category){$('fc').value=d.category;document.querySelectorAll('.chip[data-c]').forEach(c=>{const on=c.dataset.c===d.category;c.classList.toggle('on',on);if(on)c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),900)});filled.push(d.category)}if(typeof applyAddPins==='function')applyAddPins();
    if(d.note){$('fn').value=d.note;const f=$('fn');f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),900);filled.push(d.note)}
    voiceSay((filled.length?'✓ '+filled.join(' · ')+(d.guessed?' (check AM/PM)':''):'Heard “'+said+'”, but found nothing to fill.')+(errMsg?' · '+errMsg:''));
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
      errMsg={'not-allowed':'Microphone is blocked. Allow it in your browser’s site settings.',network:'Speech service is unreachable. Check your connection.','audio-capture':'No microphone was found.','service-not-allowed':'Voice input isn’t allowed in this browser.'}[e.error]||'Voice input failed. Try again.';
      voiceSay(errMsg);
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
