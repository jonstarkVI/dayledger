const fs=require('fs');
fs.rmSync('www',{recursive:true,force:true});fs.mkdirSync('www');
for(const f of ['index.html','privacy.html','manifest.webmanifest','css','js','img','fonts','icons'])if(fs.existsSync(f))fs.cpSync(f,'www/'+f,{recursive:true});
const p='www/index.html';
fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace('<script','<script src="js/native-speech.js"></script>\n<script').replace('</body>','<script src="js/native.js"></script>\n</body>'));
fs.writeFileSync('www/build.json',JSON.stringify({web:+process.env.WEB_VERSION||0}));
