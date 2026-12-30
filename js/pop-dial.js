/* Pop theme: retro-watch day dial (approved option C). Styles live in css/pop.css. */
function popDial(k,list){
 const td=key(new Date()),isT=k===td,past=isT?nowMin():(k<td?1440:0);
 const ink='#19182C',cream='#FFFCF4',blue='#3039D6',lime='#DDF66A',orange='#FF8052';
 const n=x=>+x.toFixed(2);
 const pt=(r,m)=>{const a=m/1440*Math.PI*2;return [n(60+r*Math.sin(a)),n(60-r*Math.cos(a))]};
 const circle=(r,fill,stroke='none',sw=0,extra='')=>'<circle class="pd-deco" cx="60" cy="60" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+extra+'/>';
 const line=(r1,r2,m,color=ink,w=.6)=>{const a=pt(r1,m),b=pt(r2,m);return '<path d="M'+a[0]+' '+a[1]+'L'+b[0]+' '+b[1]+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="butt"/>'};
 const label=(s,r,m,color=ink,size=3.8,cls='')=>{const p=pt(r,m);return '<text class="pd-label '+cls+'" x="'+p[0]+'" y="'+p[1]+'" dominant-baseline="central" style="fill:'+color+';font-size:'+size+'px">'+s+'</text>'};
 const dec=s=>'<g aria-hidden="true" pointer-events="none">'+s+'</g>';
 const star=(cx,cy,outer,inner,count=16)=>{let p=[];for(let i=0;i<count*2;i++){const a=i*Math.PI/count,r=i%2?inner:outer;p.push(n(cx+r*Math.sin(a))+','+n(cy-r*Math.cos(a)))}return p.join(' ')};
 const width=10.5,outer=50+width/2,inner=50-width/2;
 let h='',segments=[],end=0,drawn=0;
 const arc=(cls,s,len,extra)=>'<circle class="'+cls+'" r="50" cx="60" cy="60" pathLength="1440" transform="rotate(-90 60 60)" stroke-dasharray="'+len+' '+(1440-len)+'" stroke-dashoffset="'+(-s)+'" '+(extra||'')+'/>';
 {
   h+=dec('<rect x="55" y="-5" width="10" height="7" rx="1.5" fill="'+orange+'" stroke="'+ink+'" stroke-width=".8" transform="rotate(45 60 60)"/>'
   +'<circle class="pd-deco" cx="61.3" cy="61.5" r="61.5" fill="'+ink+'"/>'
   +circle(61.5,ink,ink,.8)+circle(59.8,orange,cream,.45)+circle(58,cream,ink,.6)+circle(44,cream,ink,.7));
 }
 h+=circle(outer,ink,ink,.9)+circle(inner,cream,ink,.8);
 h+=arc('dtrk',0,1440);
 h+=arc('egap',0,0);
 h=h.slice(0,h.lastIndexOf('<circle class="egap"'));
 list.concat({s:past,e:past}).forEach(e=>{const to=Math.min(e.s,past);if(to-end>=30)h+=arc('egap',end+3,to-end-6,'data-gs="'+end+'" data-ge="'+to+'" role="button" tabindex="0" aria-label="Empty '+fmtR(end,to)+'. Add entry"');end=Math.max(end,e.e)});
 list.forEach(e=>{const s=Math.max(e.s,drawn);drawn=Math.max(drawn,e.e);if(e.e>s){segments.push([s,e.e]);h+=arc('dseg',s,Math.max(2,e.e-s),'style="stroke:'+CATS[e.c]+'" data-edit="'+e.id+'" role="button" tabindex="0" aria-label="Edit '+e.c+', '+fmtR(e.s,e.e)+'"')}});
 let top=circle(outer,'none',ink,.85)+circle(inner,'none',ink,.85);
 const bounds=new Set();segments.forEach(([s,e])=>{bounds.add(s);bounds.add(e)});
 bounds.forEach(m=>top+=line(inner,outer,m,ink,.85));

 {
   // 24-hour retro face: outer cream chapter ring carries the numerals.
   top+=circle(43.8,cream,ink,.65);
   for(let i=0;i<48;i++)top+=line(i%2?41.7:40.3,43.2,i*30,ink,i%12===0?.9:.4);
   top+=circle(30,orange,ink,.7)+circle(28.2,cream,ink,.55);
   if(isT){
top+='<g class="pd-hand" transform="rotate('+past/4+' 60 60)"><path d="M60 -.5L64.2 12L61.7 12L61.7 39L58.3 39L58.3 12L55.8 12Z" fill="'+blue+'" stroke="'+ink+'" stroke-width=".8" stroke-linejoin="round"/><path d="M60 3L60 12" stroke="'+cream+'" stroke-width="1.1"/></g>';
   }
   for(let i=0;i<12;i++){
      const hour=i*2;
      top+=label(String(hour).padStart(2,'0'),35.4,hour*60,ink,i%3===0?5.1:4.2,'pd-num');
   }
   for(let i=0;i<24;i++)top+=line(44+10.8,46+11.4,i*60,ink,.45);
   top+=circle(22.5,cream,ink,.85)+circle(20.8,'none',orange,.5);
   top+= '<text class="pd-label" x="60" y="44" style="fill:'+ink+';font-size:2.7px;letter-spacing:.5px">24 HOURS</text>';
 }
 h+=dec(top);
 
 h=h.replace(/<(circle|path|polygon|rect|text)(\s[^>]*?)>/g,(whole,tag,attrs)=>{
   if(/class="(?:dtrk|dseg|egap)[ "]/.test(attrs))return whole;
   let close='';
   if(attrs.endsWith('/')){close='/';attrs=attrs.slice(0,-1)}
   let st='';
   for(const key of ['fill','stroke','stroke-width']){
      const m=attrs.match(new RegExp(' '+key+'="([^"]*)"'));
      if(m)st+=key+':'+m[1]+(tag==='text'&&key==='fill'?'!important':'')+';';
   }
   if(tag!=='path'&&!/ stroke="/.test(attrs))st+='stroke:none;';
   if(tag==='circle'&&!/ stroke-width="/.test(attrs))st+='stroke-width:0;';
   return '<'+tag+(attrs.includes(' style="')?attrs.replace(' style="',' style="'+st):attrs+' style="'+st+'"')+close+'>';
 });
 return '<svg class="dial pop-dial pop-dial-c" viewBox="0 0 120 120" role="group" aria-label="24 hour view">'+h+'</svg>';
}
