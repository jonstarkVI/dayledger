/* In the Android app, gives voice.js the same speech interface a browser would. */
(()=>{
const C=window.Capacitor;if(!C||!C.isNativePlatform())return;
const S=C.Plugins.Speech;let active=null;
S.addListener('result',d=>{if(!active||!active.onresult)return;const r=[{transcript:d.text}];r.isFinal=d.final;active.onresult({resultIndex:0,results:[r]})});
S.addListener('error',d=>active&&active.onerror&&active.onerror({error:d.error}));
S.addListener('end',()=>{const a=active;active=null;a&&a.onend&&a.onend()});
window.SpeechRecognition=window.webkitSpeechRecognition=class{
  start(){active=this;S.start({lang:this.lang}).catch(e=>{this.onerror&&this.onerror({error:e.message});active=null;this.onend&&this.onend()})}
  stop(){S.stop()}
  abort(){S.abort()}
};
})();
