/* Loaded only inside the Android app (added by scripts/build-www.js). */
(async()=>{
const C=window.Capacitor;if(!C||!C.isNativePlatform())return;
const {Usage,App,CapacitorUpdater:Up,CapacitorHttp}=C.Plugins;
const REPO='https://github.com/jonstarkVI/dayledger/releases/download';
Up.notifyAppReady();

async function pullUsage(){
  if(!(await Usage.hasAccess()).granted){
    if(!document.getElementById('uask')){const b=document.createElement('button');b.id='uask';b.className='ubar';b.textContent='Allow usage access';b.onclick=()=>Usage.openSettings();document.body.append(b)}
    return}
  document.getElementById('uask')?.remove();
  const all=JSON.parse(localStorage.getItem('dl_sessions')||'{}');
  for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=key(d);
    const {sessions}=await Usage.getSessions({date:k});
    if(sessions.length)all[k]=sessions.map(x=>[x.a,x.s,x.e])}
  localStorage.setItem('dl_sessions',JSON.stringify(all));render()}

async function checkUpdate(){
  try{
    const res=await CapacitorHttp.get({url:REPO+'/ota/latest.json?t='+Date.now()});
    const m=typeof res.data==='string'?JSON.parse(res.data):res.data;
    const info=await App.getInfo();
    if(+info.build<m.native){
      if(!document.getElementById('uapk')){const a=document.createElement('a');a.id='uapk';a.className='ubar';a.textContent='New app version: download';a.href=REPO+'/apk-'+m.native+'/daydial.apk';a.target='_blank';document.body.append(a)}
      return}
    if(+info.build!==m.native)return;
    const built=(await (await fetch('build.json')).json()).web;
    const cur=(await Up.current()).bundle.version;
    const have=cur==='builtin'?built:+cur;
    if(m.web>have){const bundle=await Up.download({url:REPO+'/ota/web.zip',version:String(m.web),checksum:m.checksum});
      await Up.next({id:bundle.id})}
  }catch(e){console.log('update check failed',e)}
}
pullUsage();checkUpdate();
App.addListener('resume',()=>{pullUsage();checkUpdate()});
})();
