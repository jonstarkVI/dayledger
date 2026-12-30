/* Weekly recap sharing — Interstellar theme only.
   Generates a 1080x1920 story PNG lazily on canvas from real logged data. */
const RC_SHARE_ICO='<svg class="rc-sico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4"/><path d="M5 12v7h14v-7"/></svg>';
const RC_X_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>';

const rcIsInter=()=>curPal==='interstellar';

function rcWeekKeys(startKey){
  const d=pk(startKey),ks=[];
  d.setDate(d.getDate()-((d.getDay()+6)%7));
  for(let i=0;i<7;i++){ks.push(key(d));d.setDate(d.getDate()+1)}
  return ks;
}

function rcWeekRange(ks){
  const a=pk(ks[0]),b=pk(ks[6]);
  return fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'});
}

function rcDismissed(){
  try{return localStorage.getItem('dl_rc_dismiss')||''}catch(e){return''}
}
function rcDismiss(wk){
  try{localStorage.setItem('dl_rc_dismiss',wk)}catch(e){}
}

/* Show "Your week is ready" on Day only in Interstellar, only on today,
   only Sunday evening (current week) or Monday / Tuesday morning (last week),
   when that week has logged time and hasn't been dismissed. */
function recapReadyWeek(k){
  if(!rcIsInter())return null;
  const now=new Date(),todayKey=key(now);
  if(k!==todayKey)return null;
  const dow=now.getDay(),hr=now.getHours();
  let ref=null;
  if(dow===0&&hr>=18)ref=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
  else if(dow===1||(dow===2&&hr<12)){ref=new Date(now.getFullYear(),now.getMonth(),now.getDate()-7,12)}
  if(!ref)return null;
  const ks=rcWeekKeys(key(ref));
  if(rcDismissed()===ks[0])return null;
  const t=totals(ks),tot=sum(t);
  if(tot<=0)return null;
  return{ks,start:ks[0],range:rcWeekRange(ks),tot};
}

function recapShareBtnHTML(){
  if(!rcIsInter())return'';
  const ks=days('week');
  return '<button type="button" class="btn sm rc-only rc-sharebtn" data-rc-open="'+ks[0]+'">'+RC_SHARE_ICO+'Share</button>';
}

function recapStripHTML(k){
  const w=recapReadyWeek(k);
  if(!w)return'';
  return '<div class="rc-strip rc-only" data-rc-strip="'+w.start+'">'
    +'<div class="rc-st"><b>Your week is ready</b><small>'+esc(w.range)+' · '+esc(dur(w.tot).trim())+' logged</small></div>'
    +'<button type="button" class="btn sm pri rc-sgo" data-rc-open="'+w.start+'">Share</button>'
    +'<button type="button" class="rc-sx" data-rc-dismiss="'+w.start+'" aria-label="Dismiss">'+RC_X_ICO+'</button>'
    +'</div>';
}

/* Generate varied, punchy two-line captions from actual logged week data. */
function recapInsight(ks,t,tot){
  const activeDays=ks.filter(k=>sum(totals([k]))>0).length;
  if(tot<=0)return['Fresh slate this week.','Log a few blocks to build your recap.'];
  const study=t['Study']||0,sm=t['Social Media']||0,sleep=t['Sleep']||0,cls=t['Classes']||0,ex=t['Exercise']||0,work=t['Work']||0,leis=t['Leisure']||0;
  const top=CN.filter(c=>t[c]>0).sort((a,b)=>t[b]-t[a]);
  const seed=(ks[0].charCodeAt(ks[0].length-1)+Math.floor(tot/60))%3;

  if(activeDays<=2||tot<300){
    const dStr=activeDays+(activeDays===1?' day':' days');
    return[dur(tot).trim()+' logged across '+dStr+'.','Small starts still count.'];
  }
  if(study>=120&&sm>=60&&study>=sm*2){
    const lines=[
      [dur(study).trim()+' studying. '+dur(sm).trim()+' scrolling.','Plot twist: I actually studied.'],
      [dur(study).trim()+' of study vs '+dur(sm).trim()+' scrolling.','Locked in this week.'],
      ['Out-studied the scroll by '+dur(study-sm).trim()+'.','Rare W for focus.']
    ];
    return lines[seed];
  }
  if(sm>=180&&sm>study){
    const lines=[
      [dur(sm).trim()+' scrolling this week.','The algorithm put up numbers.'],
      [dur(sm).trim()+' on feeds'+(study?', '+dur(study).trim()+' studying':'')+'.','Next week is the comeback arc.'],
      [dur(sm).trim()+' of scrolling logged.','Honesty is the first step.']
    ];
    return lines[seed];
  }
  if(study>=240&&cls>=120&&study>cls){
    return[dur(study).trim()+' study. '+dur(cls).trim()+' classes.','Put in '+dur(study-cls).trim()+' beyond the timetable.'];
  }
  if(ex>=240){
    return[dur(ex).trim()+' of exercise this week.','Did not skip the workout.'];
  }
  if(work>=2100){
    return[dur(work).trim()+' of work logged.','Deep focus all week long.'];
  }
  if(sleep>=3000&&activeDays>=6){
    return[dur(sleep).trim()+' of sleep across '+activeDays+' days.','Protecting the sleep schedule.'];
  }
  if(sleep>0&&sleep<2520&&activeDays>=5){
    return['Only '+dur(sleep).trim()+' of sleep this week.','Running on vibes and deadlines.'];
  }
  if(activeDays===7){
    const lines=[
      ['7/7 days tracked · '+dur(tot).trim()+' total.','Consistency looks good on you.'],
      [dur(tot).trim()+' logged across all 7 days.','Not a single day missed.'],
      ['Full 7-day streak · '+dur(tot).trim()+'.','Every hour accounted for.']
    ];
    return lines[seed];
  }
  const best=top[0];
  if(best&&leis&&best==='Leisure'){
    return[dur(leis).trim()+' of '+best.toLowerCase()+' this week.','Recharging counts too.'];
  }
  return[best?dur(t[best]).trim()+' on '+best+' led the week.':dur(tot).trim()+' logged this week.',activeDays+'/7 days tracked on Daydial.'];
}

const rcImgCache={};
function rcLoadImg(src){
  if(rcImgCache[src])return rcImgCache[src];
  rcImgCache[src]=new Promise(res=>{
    const im=new Image();
    im.onload=()=>res(im);
    im.onerror=()=>res(null);
    im.src=src;
  });
  return rcImgCache[src];
}

function rcRRect(ctx,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

function rcFitText(ctx,text,maxW,weight,size,family){
  let s=size;
  while(s>24){
    ctx.font=weight+' '+s+'px '+family;
    if(ctx.measureText(text).width<=maxW)return s;
    s-=2;
  }
  return s;
}

/* Draw Gargantua image with a radial cutout over the colored ring band, matching gamma.css. */
function rcDrawMaskedDisk(ctx,img,cx,cy,size){
  if(!img)return;
  const off=document.createElement('canvas');
  off.width=size;off.height=size;
  const o=off.getContext('2d');
  o.drawImage(img,0,0,size,size);
  o.globalCompositeOperation='destination-out';
  const r=size/2;
  const g=o.createRadialGradient(r,r,r*0.385,r,r,r*0.55);
  g.addColorStop(0,'rgba(0,0,0,0)');
  g.addColorStop(0.09,'rgba(0,0,0,1)');
  g.addColorStop(0.86,'rgba(0,0,0,1)');
  g.addColorStop(1,'rgba(0,0,0,0)');
  o.fillStyle=g;
  o.fillRect(0,0,size,size);
  ctx.drawImage(off,cx-size/2,cy-size/2);
}

async function rcRenderCard(ks){
  if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  const [gBack,gFront]=await Promise.all([rcLoadImg('img/gargantua-back.png'),rcLoadImg('img/gargantua-front.png')]);
  const W=1080,H=1920;
  const cv=document.createElement('canvas');
  cv.width=W;cv.height=H;
  const ctx=cv.getContext('2d');
  const FF='"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

  const t=totals(ks),tot=sum(t);
  const activeCats=CN.filter(c=>t[c]>0);
  const top5=activeCats.slice().sort((a,b)=>t[b]-t[a]).slice(0,5);
  const range=rcWeekRange(ks);

  /* Background */
  ctx.fillStyle='#050609';
  ctx.fillRect(0,0,W,H);
  const topGlow=ctx.createRadialGradient(W/2,0,0,W/2,0,820);
  topGlow.addColorStop(0,'rgba(35,57,110,0.40)');
  topGlow.addColorStop(0.75,'rgba(35,57,110,0)');
  ctx.fillStyle=topGlow;ctx.fillRect(0,0,W,H);

  const ringCx=W/2,ringCy=720,ringDia=494,ringR=ringDia/2;
  const warmGlow=ctx.createRadialGradient(ringCx,ringCy,40,ringCx,ringCy,540);
  warmGlow.addColorStop(0,'rgba(255,150,70,0.13)');
  warmGlow.addColorStop(0.72,'rgba(255,150,70,0)');
  ctx.fillStyle=warmGlow;ctx.fillRect(0,0,W,H);

  /* Subtle stars */
  [[130,154,.65],[907,230,.55],[983,595,.45],[76,998,.45],[950,1382,.4],[184,1728,.4],[820,410,.35],[210,480,.35]].forEach(([x,y,a])=>{
    ctx.fillStyle='rgba(255,255,255,'+a+')';
    ctx.beginPath();ctx.arc(x,y,1.6,0,Math.PI*2);ctx.fill();
  });

  /* Header */
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillStyle='#F0A64B';
  ctx.font='700 34px '+FF;
  if('letterSpacing' in ctx)ctx.letterSpacing='7.5px';
  ctx.fillText('WEEKLY RECAP',W/2,150);
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';

  ctx.fillStyle='#F1EEE8';
  ctx.font='800 112px '+FF;
  ctx.fillText('My week',W/2,272);

  ctx.fillStyle='#B9C1CB';
  ctx.font='600 40px '+FF;
  ctx.fillText(range,W/2,336);

  /* Week summary ring (exact Interstellar Week ring style) */
  const diskSize=Math.round(ringDia*1.7);
  rcDrawMaskedDisk(ctx,gBack,ringCx,ringCy,diskSize);

  /* Outer golden halo */
  const haloR=ringR*1.12;
  const halo=ctx.createRadialGradient(ringCx,ringCy,haloR*0.88,ringCx,ringCy,haloR);
  halo.addColorStop(0,'rgba(0,0,0,0)');
  halo.addColorStop(0.28,'rgba(255,226,180,0.72)');
  halo.addColorStop(0.6,'rgba(255,190,110,0.32)');
  halo.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=halo;
  ctx.beginPath();ctx.arc(ringCx,ringCy,haloR,0,Math.PI*2);ctx.fill();

  /* Black center + photon ring rim */
  const innerG=ctx.createRadialGradient(ringCx,ringCy,0,ringCx,ringCy,ringR);
  innerG.addColorStop(0,'#000000');
  innerG.addColorStop(0.62,'#000000');
  innerG.addColorStop(0.64,'rgba(255,236,205,0.52)');
  innerG.addColorStop(0.655,'#FFF3DC');
  innerG.addColorStop(0.68,'rgba(255,180,100,0.30)');
  innerG.addColorStop(0.71,'rgba(0,0,0,0)');
  ctx.fillStyle=innerG;
  ctx.beginPath();ctx.arc(ringCx,ringCy,ringR,0,Math.PI*2);ctx.fill();

  /* Donut track + segments */
  const segR=ringDia*(48/120),segW=ringDia*(14/120);
  ctx.lineWidth=segW;ctx.lineCap='butt';
  ctx.strokeStyle='rgba(200,210,225,0.12)';
  ctx.beginPath();ctx.arc(ringCx,ringCy,segR,0,Math.PI*2);ctx.stroke();

  if(tot>0){
    const gapRad=activeCats.length>1?(1.8/48):0;
    let ang=-Math.PI/2;
    activeCats.forEach(c=>{
      const sweep=(t[c]/tot)*Math.PI*2;
      const drawSweep=Math.max(0.015,sweep-gapRad);
      ctx.strokeStyle=SHOWN[c]||'#8E877C';
      ctx.beginPath();
      ctx.arc(ringCx,ringCy,segR,ang,ang+drawSweep);
      ctx.stroke();
      ang+=sweep;
    });
  }

  /* Front Gargantua accretion glow (masked out over colored ring band) */
  rcDrawMaskedDisk(ctx,gFront,ringCx,ringCy,diskSize);

  /* Ring center text */
  ctx.save();
  ctx.shadowColor='rgba(0,0,0,0.95)';
  ctx.shadowBlur=16;
  const totStr=tot>0?dur(tot).trim():'0m';
  const totSize=totStr.length>6?58:68;
  ctx.fillStyle='#FFF9F0';
  ctx.textAlign='center';ctx.textBaseline='middle';
  /* Draw hours/minutes with slightly smaller h/m units */
  const tokens=[];
  const re=/(\d+)([hm])/g;let m;
  while((m=re.exec(totStr)))tokens.push([m[1],m[2]]);
  if(tokens.length){
    const numF='800 '+totSize+'px '+FF,unitF='600 '+Math.round(totSize*0.68)+'px '+FF;
    let tw=0;
    const parts=[];
    tokens.forEach(([num,u],idx)=>{
      if(idx>0){ctx.font=numF;const sp=ctx.measureText(' ').width;parts.push({t:' ',f:numF,c:'#FFF9F0',w:sp});tw+=sp}
      ctx.font=numF;const nw=ctx.measureText(num).width;parts.push({t:num,f:numF,c:'#FFF9F0',w:nw});tw+=nw;
      ctx.font=unitF;const uw=ctx.measureText(u).width;parts.push({t:u,f:unitF,c:'#D8CFC2',w:uw+2});tw+=uw+2;
    });
    let x=ringCx-tw/2;
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    parts.forEach(p=>{ctx.font=p.f;ctx.fillStyle=p.c;ctx.fillText(p.t,x,ringCy+6);x+=p.w});
  }else{
    ctx.font='800 '+totSize+'px '+FF;
    ctx.fillText(totStr,ringCx,ringCy-6);
  }
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillStyle='#D9D0C3';
  ctx.font='600 25px '+FF;
  if('letterSpacing' in ctx)ctx.letterSpacing='5.5px';
  ctx.fillText(tot>0?'LOGGED':'NO ENTRIES',ringCx,ringCy+52);
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  ctx.restore();

  /* Top 5 breakdown bars */
  const padX=90,innerW=W-padX*2;
  const barX=padX+218,barW=488,valX=W-padX;
  let y=1112;
  if(top5.length){
    const mx=t[top5[0]];
    const rowGap=76;
    top5.forEach((c,i)=>{
      const ry=y+i*rowGap;
      ctx.textAlign='left';ctx.textBaseline='middle';
      ctx.fillStyle='#F1EEE8';
      const nameSize=rcFitText(ctx,c,196,700,40,FF);
      ctx.font='700 '+nameSize+'px '+FF;
      ctx.fillText(c,padX,ry);

      /* Track */
      ctx.fillStyle='rgba(200,210,225,0.11)';
      rcRRect(ctx,barX,ry-12,barW,24,12);ctx.fill();

      /* Fill */
      const fw=Math.max(24,Math.round((t[c]/mx)*barW));
      ctx.fillStyle=SHOWN[c]||'#F0A64B';
      rcRRect(ctx,barX,ry-12,fw,24,12);ctx.fill();

      /* Duration */
      ctx.textAlign='right';ctx.textBaseline='middle';
      ctx.fillStyle='#F1EEE8';
      ctx.font='700 40px '+FF;
      ctx.fillText(dur(t[c]).trim(),valX,ry);
    });
  }else{
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#8D97A5';
    ctx.font='600 36px '+FF;
    ctx.fillText('Your top categories will show up here.',W/2,y+130);
  }

  /* Insight card */
  const [ins1,ins2]=recapInsight(ks,t,tot);
  const boxY=1554,boxH=188;
  const boxG=ctx.createLinearGradient(padX,boxY,W-padX,boxY+boxH);
  boxG.addColorStop(0,'rgba(240,166,75,0.15)');
  boxG.addColorStop(1,'rgba(240,166,75,0.05)');
  rcRRect(ctx,padX,boxY,innerW,boxH,32);
  ctx.fillStyle=boxG;ctx.fill();
  ctx.strokeStyle='rgba(240,166,75,0.24)';ctx.lineWidth=2;ctx.stroke();

  ctx.textAlign='center';ctx.textBaseline='middle';
  const s1=rcFitText(ctx,ins1,innerW-56,800,46,FF);
  ctx.font='800 '+s1+'px '+FF;ctx.fillStyle='#FFD9A0';
  ctx.fillText(ins1,W/2,boxY+68);
  const s2=rcFitText(ctx,ins2,innerW-56,600,37,FF);
  ctx.font='600 '+s2+'px '+FF;ctx.fillStyle='#F1EEE8';
  ctx.fillText(ins2,W/2,boxY+128);

  /* Footer */
  const footY=1822;
  ctx.textBaseline='alphabetic';
  ctx.textAlign='left';ctx.fillStyle='rgba(241,238,232,0.9)';
  ctx.font='800 34px '+FF;
  if('letterSpacing' in ctx)ctx.letterSpacing='5.5px';
  ctx.fillText('DAYDIAL',padX,footY);
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';

  ctx.textAlign='right';ctx.fillStyle='rgba(185,193,203,0.9)';
  ctx.font='500 29px '+FF;
  ctx.fillText('dayplanner365.pages.dev',W-padX,footY);

  const blob=await new Promise(res=>cv.toBlob(b=>res(b),'image/png'));
  return{blob,url:blob?URL.createObjectURL(blob):cv.toDataURL('image/png'),name:'daydial-week-'+ks[0]+'.png'};
}

let rcState=null;
function closeRecapSheet(){
  const d=$('rcsh');if(d)d.remove();
  if(rcState&&rcState.url&&rcState.url.startsWith('blob:'))URL.revokeObjectURL(rcState.url);
  rcState=null;
}

function syncRecapTheme(){
  if(!rcIsInter()&&$('rcsh'))closeRecapSheet();
  syncRecapDom();
}
/* Theme switch: add or remove only the Interstellar recap elements instead of re-rendering the whole view.
   Produces the same markup render() would: the Day "Your week is ready" strip and the Week summary Share header. */
function syncRecapDom(){
  const app=$('app');if(!app||!app.children.length)return;
  if(view==='day'){
    const k=days('day')[0],have=app.querySelector(':scope > .rc-strip'),html=recapStripHTML(k);
    if(html&&!have){
      const tpl=document.createElement('template');tpl.innerHTML=html;
      const tt=app.querySelector(':scope > .tt-strip'),dial=app.querySelector(':scope > .card.edonut');
      if(tt)tt.before(tpl.content);else if(dial)dial.before(tpl.content);
    }else if(!html&&have)have.remove();
  }else if(view==='week'){
    const card=app.querySelector(':scope > .card');if(!card)return;
    const hd=card.querySelector(':scope > .rc-wkhd'),btn=recapShareBtnHTML();
    if(btn&&!hd){
      const h2=card.querySelector(':scope > h2');if(!h2||h2.textContent!=='Week summary')return;
      const d=document.createElement('div');d.className='rc-wkhd';h2.replaceWith(d);d.appendChild(h2);d.insertAdjacentHTML('beforeend',btn);
    }else if(!btn&&hd){
      const h2=hd.querySelector('h2');if(h2)hd.replaceWith(h2);else hd.remove();
    }
  }
}

function rcDownload(blob,name){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}

async function openRecapSheet(startKey){
  if(!rcIsInter())return;
  closeRecapSheet();
  const ks=rcWeekKeys(startKey||days('week')[0]);
  const d=document.createElement('div');d.id='rcsh';
  d.innerHTML='<div class="scrim" data-rc-close></div>'
    +'<div class="sheet rc-sheet" role="dialog" aria-modal="true" aria-label="Share your week">'
    +'<div class="grab"></div>'
    +'<div class="rc-hd"><h2>Share your week</h2></div>'
    +'<button type="button" class="link rc-close" data-rc-close aria-label="Close">×</button>'
    +'<div class="rc-prevwrap"><div class="rc-prev"><div class="rc-load">Preparing card…</div></div></div>'
    +'<div class="msg rc-msg" id="rcmsg" role="status"></div>'
    +'<div class="rc-btns"><button type="button" class="btn" data-rc-save disabled>Save image</button><button type="button" class="btn pri" data-rc-share disabled>Share</button></div>'
    +'</div>';
  document.body.appendChild(d);
  try{
    const res=await rcRenderCard(ks);
    if(!$('rcsh'))return;
    rcState={...res,start:ks[0]};
    const pv=d.querySelector('.rc-prev');
    pv.innerHTML='<img class="rc-img" alt="Weekly recap card" src="'+res.url+'">';
    d.querySelectorAll('.rc-btns button').forEach(b=>b.disabled=false);
  }catch(e){
    const m=$('rcmsg');if(m)m.textContent='Couldn’t build the image. Try again.';
  }
}

document.addEventListener('click',async e=>{
  const t=e.target;if(!t.closest)return;
  const op=t.closest('[data-rc-open]');
  if(op){openRecapSheet(op.dataset.rcOpen);return}
  const dm=t.closest('[data-rc-dismiss]');
  if(dm){rcDismiss(dm.dataset.rcDismiss);render();return}
  if(t.closest('[data-rc-close]')){closeRecapSheet();return}
  if(t.closest('[data-rc-save]')&&rcState&&rcState.blob){
    rcDownload(rcState.blob,rcState.name);
    rcDismiss(rcState.start);
    const m=$('rcmsg');if(m)m.textContent='Saved '+rcState.name;
    return;
  }
  if(t.closest('[data-rc-share]')&&rcState&&rcState.blob){
    const m=$('rcmsg');
    const file=new File([rcState.blob],rcState.name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{
        await navigator.share({files:[file],title:'My week on Daydial'});
        rcDismiss(rcState.start);
        if(m)m.textContent='Shared.';
      }catch(err){
        if(err&&err.name==='AbortError'){if(m)m.textContent='Share cancelled.'}
        else{rcDownload(rcState.blob,rcState.name);if(m)m.textContent='Sharing wasn’t available — saved image instead.'}
      }
    }else{
      rcDownload(rcState.blob,rcState.name);
      rcDismiss(rcState.start);
      if(m)m.textContent='Image saved — share it from your gallery.';
    }
  }
});
