/* Loaded only inside the Android app (added by scripts/build-www.js). */
(async()=>{
const C=window.Capacitor;if(!C||!C.isNativePlatform())return;
const {Usage,App,CapacitorUpdater:Up,CapacitorHttp}=C.Plugins;
const REPO='https://github.com/jonstarkVI/dayledger/releases/download';
Up.notifyAppReady();

async function pullUsage(){
  window.uAccess=(await Usage.hasAccess()).granted;
  if($('st'))renderSettings();
  if(!window.uAccess)return;
  // Today first, so the screen updates at once; older days only if not saved yet.
  for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=key(d);
    const all=JSON.parse(localStorage.getItem('dl_sessions')||'{}');
    if(i>1&&all[k]&&localStorage.getItem('dl_reader')==='2')continue;
    const {sessions,icons}=await Usage.getSessions({date:k});
    try{localStorage.setItem('dl_icons',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('dl_icons')||'{}'),icons)))}catch(e){}
    if(sessions.length){all[k]=sessions.map(x=>[x.a,x.s,x.e]);localStorage.setItem('dl_sessions',JSON.stringify(all))}
    if(i===0)render()}
  localStorage.setItem('dl_reader','2');render()}
let busy=false;
async function refresh(){if(busy)return;busy=true;try{await pullUsage()}finally{busy=false}}
setInterval(()=>{if(!document.hidden&&view==='mobile'&&!document.getElementById('cds'))refresh()},60000);
document.getElementById('tabs').addEventListener('click',e=>{if(e.target.closest('[data-v=mobile]'))refresh()});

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
/* Google sign-in: the web pop-up is blocked in a WebView, so ask Android for the token. */
const {GoogleAuth}=C.Plugins;
window.loadGsi=()=>Promise.resolve();
window.requestToken=async()=>{
  try{const {token}=await GoogleAuth.getToken();gTok=token;tokExp=Date.now()+3500000;storeTok();return token}
  catch(e){throw new SyncErr('auth',e.message==='cancelled'?'Sign-in was cancelled.':e.message)}};

/* App usage to Drive: one file per phone, only when switched on. */
window.syncUsage=async()=>{
  if(localStorage.getItem('dl_usync')!=='1'||!tokValid())return;
  try{
    let id=localStorage.getItem('dl_device');if(!id){id=crypto.randomUUID();localStorage.setItem('dl_device',id)}
    const name='usage-'+id+'.json',base='https://www.googleapis.com/';
    const found=await (await gfetch(base+'drive/v3/files?spaces=appDataFolder&q='+encodeURIComponent("name='"+name+"'"))).json();
    let file=found.files[0]?.id;
    if(!file)file=(await (await gfetch(base+'drive/v3/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,parents:['appDataFolder']})})).json()).id;
    await gfetch(base+'upload/drive/v3/files/'+file+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({settings:JSON.parse(localStorage.getItem('dl_usage')||'null'),sessions:JSON.parse(localStorage.getItem('dl_sessions')||'{}')})});
  }catch(e){console.log('usage sync failed',e)}};

setTimeout(()=>{refresh().then(syncUsage);checkUpdate()},200);
App.addListener('pause',()=>syncUsage());
App.addListener('resume',()=>{refresh();checkUpdate()});
})();
