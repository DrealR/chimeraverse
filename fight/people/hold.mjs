// Say it aloud. Keep the talk button down and speak, let go and it is said.
//
// Rule: only while somebody holds the button, and only if this device can understand speech by itself. Nothing is sent anywhere and nothing is kept. The browser asks for the microphone, not the game.
// Rule: where that is not there, nobody is told off. The line to type in stands there as before.
export const LONG=.35 // s a button is down before it means speaking
// What the browser has. Without a way to say "on this device only" it is not used at all.
export const speech=(scope=globalThis)=>{const C=scope.SpeechRecognition??scope.webkitSpeechRecognition;return C?.prototype&&'processLocally' in C.prototype&&typeof C.available==='function'?C:null}
// heard(text): something was understood. show('listen'|'type'|''): what the line should say. page: where to look whether anybody is there.
export function makeHold({heard,show,Speech=speech(),lang=()=>globalThis.navigator?.language||'en-US',page=globalThis}){
  let since=null,on=null,text='',turn=0
  const drop=()=>{turn++;since=null;const r=on;on=null;text='';if(r)try{r.abort()}catch{/* it was over already */}}
  async function begin(){
    const mine=turn,langs=[lang()];let there='';try{there=Speech?await Speech.available({langs,processLocally:true}):''}catch{there=''}
    if(mine!==turn||since===null)return;if(there!=='available'){show('type');return}
    const r=new Speech;r.processLocally=true;if(r.processLocally!==true){show('type');return} // it would have asked a server
    r.lang=langs[0];r.interimResults=true;r.continuous=true;r.maxAlternatives=1
    r.onresult=e=>{if(on!==r)return;text=[...e.results].map(q=>q[0]?.transcript??'').join(' ').replace(/\s+/g,' ').trim();show('listen',text)}
    r.onerror=()=>{if(on===r){on=null;text='';show('type')}}
    r.onend=()=>{if(on!==r)return;on=null;const said=text;text='';show('');if(said)heard(said)}
    on=r;text='';try{r.start();show('listen','')}catch{on=null;show('type')}
  }
  page.addEventListener?.('pagehide',drop);page.document?.addEventListener?.('visibilitychange',()=>{if(page.document.hidden)drop()})
  return {
    get on(){return !!on},get down(){return since!==null},drop,
    press(time){if(since===null){since=time;turn++}},
    step(time){if(since!==null&&since>=0&&time-since>=LONG){since=-1;void begin()}}, // -1: it is long enough and has begun
    // True: it was a long one, and no short press.
    lift(){const was=since;since=null;if(was===null)return false;if(on)try{on.stop()}catch{drop()}return was===-1},
  }
}
