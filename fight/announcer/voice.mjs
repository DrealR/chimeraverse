// Says it out loud, with the voice that is already in the player's own device.
//
// Rule: only a voice that works on the device itself (localService). The others send the words to a company, and then nothing is said at all.
// Rule: no voice, no harm. The words are on the screen, and nothing waits for a sound.
// Rule: one after the other, never two at once, and what would come too late is left out.
// Rule: browsers want a press first. The first press in the game opens it, and makes no sound.
// Rule: nobody's own voice. Funny voices and one that somebody made of themselves are never picked.
// Later: `recorded(line)` can hand back {start(done), stop()} for a line that somebody has spoken into a file. Then that is played, and the rest is still said.
const {max,min,pow,log2}=Math,clamp=(v,a,b)=>max(a,min(b,v))
const ODD=/personal|news|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|bahh|\(english/i
const WAIT={shout:.25,call:.7},START=1.5,OPEN=.6,GIVEUP=3 // s a line may wait for the one before it, s until a voice must have begun, s for the silent first one, and how often it may fail
// Which of the voices on this device, for the announcer and for whoever shouts.
export function choose(list){
  const good=[...(list??[])].filter(v=>v&&v.localService===true&&/^en([-_]|$)/i.test(v.lang??'')&&!ODD.test(v.name??'')),region=v=>(v.lang.split(/[-_]/)[1]??'').toUpperCase(),fine=v=>/premium|enhanced/i.test(v.name??''),worth=v=>(v.default?8:0)+(fine(v)?6:0)+(region(v)!=='US'?3:0)
  const by=(a,b)=>worth(b)-worth(a),call=good.toSorted(by)[0]??null,shout=call&&good.filter(v=>region(v)!==region(call)).toSorted(by)[0]||call
  return {call,shout}
}
// The announcer is always the same. Whoever shouts takes height and pace from their own note (fight/train.mjs).
export function manner(kind,note){if(kind!=='shout')return {pitch:.9,rate:1.12};const n=Number.isFinite(note)&&note>0?clamp(note,40,900)/146.83:1;return {pitch:clamp(pow(n,.7),.6,1.7),rate:clamp(1.08+.12*log2(n),.9,1.35)}}
export function makeVoice({synth=null,Utter=null,recorded=null}={}){
  let opened=false,primed=false,muted=false,live=null,next=null,failed=0,proven=false,voices=null
  const can=()=>{if(!synth||!Utter||failed>=GIVEUP)return null;if(!voices?.call)try{voices=choose(synth.getVoices())}catch{voices=null}return voices?.call?voices:null}
  try{synth?.addEventListener?.('voiceschanged',()=>{voices=null;can()})}catch{}can()
  const hush=()=>{const was=live;live=null;if(!was)return;if(was.rec){try{was.rec.stop()}catch{}}else try{synth.cancel()}catch{}}
  const done=q=>{if(live===q)live=null}
  function begin(line,volume,note){
    const q={line,age:0,on:false,rec:null};let rec=null;try{rec=recorded?.(line)??null}catch{}
    if(rec){live=q;q.rec=rec;q.on=true;try{rec.start(()=>done(q))}catch{done(q);return false}return true}
    const v=can();if(!v)return false
    const u=new Utter(line.say.replace(/[<>&\\{}[\]]/g,' ').replace(/\s+/g,' ').trim()),m=manner(line.kind,note);u.voice=line.kind==='shout'?v.shout:v.call;u.lang=u.voice.lang;u.pitch=m.pitch;u.rate=m.rate;u.volume=clamp(volume,0,1)
    u.onstart=()=>{if(live===q){q.on=true;q.age=0;failed=0;proven=true}};u.onend=u.onerror=()=>done(q);live=q;q.u=u;try{synth.speak(u)}catch{failed++;done(q);return false}return true
  }
  return {
    // From inside a press. Until that has happened a browser says nothing.
    unlock(){opened=true;if(primed||live||!can())return;primed=true;const u=new Utter(' ');u.volume=0;u.voice=voices.call;const q={line:null,age:0,on:false,rec:null,u};u.onend=u.onerror=()=>done(q);live=q;try{synth.speak(u)}catch{done(q)}},
    // One line. True if it will be said, or is waiting for its turn. {kind, say, secs, over}
    say(line,{volume=1,note}={}){
      if(!opened||muted||!line?.say||volume<=0)return false;if(!recorded&&!can())return false
      if(live&&(line.over||!live.line)&&(live.line||line.over)){hush();next={line,volume,note,age:0};return true} // the browser wants one breath between stopping and starting
      if(live){next={line,volume,note,age:0};return true}
      return begin(line,volume,note)},
    // Once a picture.
    step(dt){dt=Number.isFinite(dt)?clamp(dt,0,.25):0
      if(live){live.age+=dt;const q=live;if(!q.line){if(q.age>OPEN)hush()}else if(!q.on&&q.age>START){failed++;hush()}else if(q.on&&q.age>(q.line.secs??2)*2.2+1.5)hush()} // it never said that it was done
      if(next){next.age+=dt;const q=next;if(q.age>(WAIT[q.line.kind]??WAIT.call)+.05)next=null;else if(!live){next=null;begin(q.line,q.volume,q.note)}}},
    stop(){next=null;hush()},quiet(on){muted=!!on;if(muted){next=null;hush()}},
    // Somebody can be heard, or is about to be. This is what the music listens to.
    get talking(){return !!live?.line&&(live.on||proven)},
    get ready(){return !!(opened&&(can()||recorded))},get names(){const v=can();return v?[v.call.name,v.shout.name]:[]}
  }
}
