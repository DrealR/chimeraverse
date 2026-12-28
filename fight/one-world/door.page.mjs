// The page's end of the door between two computers (host.mjs). It knocks with the key, takes a seat, and is a carrier like any other: {id,silent,send,on,close}.
//
//   const d=makeDoor({at,port,key,who,birth,game,say});  d.way()  d.close()
//   say: 'seat' {first}   'came'   'left'   'other' {text}   'sorry' {why,text}   'slow'   'back'   'gone' {why}
//
// Rule: what comes in is a stranger's. A text is a message of the one in the other seat, a big one is a copy or a long row of steps, and
// anything else is dropped here. What it means is looked at again behind this (words.mjs, whole.mjs). Nothing of it is run or shown.
// While the Wi-Fi is away nobody goes on alone. The host says when the other one has really left.
import {makeWire,TEXT as LETTERS} from './wire.mjs'
import {NONCE,CONTROL,TEXT,PIECE,makeSeal,textOf,differ,atHome} from './door.mjs'
export const REACH=4000,HUSH=4000,BACK=15000,AGAIN=400,FULL=262144 // ms to reach the host, ms without a beat until the way counts as broken, ms it may stay broken, ms between two tries, bytes that may wait
export const DOZE=500,KNOCKS=5 // ms this page itself stood still that spoil a try, how many spoiled tries are made again
export function makeDoor({at,port,key,who,birth,room=null,game='',say=()=>{},Socket=globalThis.WebSocket,now=()=>performance.now(),wall=()=>Date.now(),later=(f,ms)=>setTimeout(f,ms),stop=clearTimeout}){
  const host='127.0.0.1',places=room?[host]:[...new Set([host,at])]   // on the computer of the host it is the shorter way, and it holds without Wi-Fi
  let place=0
  let opening=0,pieceAt=-Infinity
  let beat=wall(),doze=0,spoiled=0 // our own standing still, by the clock on the wall: building a world can hold a page for ten seconds, and that says nothing about the door
  let state='going',ws=null,seal=null,wire=null,hear=()=>{},since=0,last=0,other=null,world=null,clock=0,watch=0,pending=0,big=true,keeper=false
  const over=s=>{s.onopen=s.onmessage=s.onclose=s.onerror=null;try{s.close()}catch{}}
  function end(what,more){if(state==='shut')return;state='shut';stop(clock);stop(watch);wire?.close();const s=ws;ws=null;seal=null;if(s)over(s);if(what)say(what,more)}
  // Before the first seat: try the next place. After it: the same place again, for a while. A field has only this computer.
  function broke(s){
    if(s!==ws||state==='shut')return;ws=null;seal=null;stop(clock);wire?.close();over(s)
    if(state==='going'){if(Math.max(doze,wall()-beat-1000)>DOZE&&spoiled<KNOCKS){spoiled++;reach();return}if(++place<places.length)reach();else end('gone',{why:'nobody'});return}
    if(state==='in'){state='slow';since=now();say('slow')}
    if(now()-since>(room?.back??BACK))end('gone',{why:'lost'});else clock=later(reach,AGAIN)
  }
  const put=(kind,body)=>{const s=ws,q=seal,n=body.length;if(!s||!q)return;pending+=n;q.seal(kind,body).then(b=>{pending-=n;if(s.readyState===1)s.send(b)},()=>{pending-=n;broke(s)})}
  function gone(){if(other===null)return;const id=other;other=null;hear({k:'bye',w:world,id,n:0});say('left')} // the host saw them go. For the law it is the same as if they had said so
  const DO={
    seat(m){keeper=!!room&&m.first===true;const first=state==='going';state='in';last=now();if(first){other=m.other;say('seat',{first:m.first===true,...(room&&!keeper?{keeper:other}:null)})}else{say('back');if(!keeper&&m.other!==other){gone();other=m.other}}},
    came(m){if(keeper)return say('came',{who:m.who});gone();other=m.who;say('came')},left(m){if(!keeper)return gone();hear({k:'bye',w:world,id:m.who,n:0});say('left')}, beat(){},shut(){end('gone',{why:'closed'})},
    other(m){say('other',{text:differ({game,birth},m.theirs??{})})},
    sorry(m){end('sorry',{why:m.why==='full'?'full':'other',text:m.why==='full'?'Two are in already. This world has two places.':differ({game,birth},m.theirs??{})})}
  }
  function take({kind,body}){
    last=now()
    if(kind===CONTROL){const m=JSON.parse(textOf(body));if(!m||typeof m.k!=='string'||!Object.hasOwn(DO,m.k)||m.who!==undefined&&!/^[a-z0-9]{6,24}$/.test(m.who)||m.other!=null&&!/^[a-z0-9]{6,24}$/.test(m.other)||m.theirs!==undefined&&(typeof m.theirs!=='object'||m.theirs===null))return;DO[m.k](m);return}
    if(state!=='in')return;if(kind===TEXT){big=false;try{wire.take(textOf(body))}finally{big=true}}else{if(room)pieceAt=last;wire.take(body)}
  }
  const heard=m=>{if(state!=='in'||!m||typeof m!=='object'||!keeper&&m.id!==other||(big?m.k!=='copy'&&m.k!=='steps':m.k==='copy'))return;world=m.w;hear(m)}
  function reach(){
    if((room?at!==host:!atHome(at))||!Number.isInteger(port)||port<1024||port>65535){end('gone',{why:'nobody'});return}
    let s;try{s=new Socket(`ws://${places[place]}:${port}/`)}catch{end('gone',{why:'nobody'});return}
    ws=s;s.binaryType='arraybuffer';pending=0;beat=wall();doze=0;clock=later(()=>broke(s),REACH);wire=makeWire({address:room?.address,split:room?.split,pack:room?.pack,put:p=>put(typeof p==='string'?TEXT:PIECE,p),room:()=>pending+(ws?.bufferedAmount??0)<FULL,small:LETTERS,hear:heard,fail:e=>console.warn('A message from the other computer stays outside:',e.message)})
    s.onclose=s.onerror=()=>broke(s)
    s.onmessage=async e=>{
      if(s!==ws)return;if(!(e.data instanceof ArrayBuffer)){broke(s);return}const b=new Uint8Array(e.data)
      try{
        if(seal){opening++;try{const m=await seal.open(b);if(s===ws){if(state==='in'||m.kind===CONTROL)stop(clock);take(m)}}finally{opening--}return}
        if(b.length!==NONCE)throw new Error('Not our door');const mine=crypto.getRandomValues(new Uint8Array(NONCE)),q=await makeSeal(key,b,mine,'page',room?.order),knock=await q.seal(CONTROL,JSON.stringify({k:'knock',v:1,who,birth,game,ticket:room?.ticket}))
        if(s!==ws)return;seal=q;const all=new Uint8Array(NONCE+knock.length);all.set(mine);all.set(knock,NONCE);s.send(all)
      }catch(e){if(e instanceof TypeError||e instanceof ReferenceError)(globalThis.reportError??console.error)(e);broke(s)} // our own page tripped: that is no fault of the door, so it is told
    }
  }
  const look=()=>{if(state==='shut')return;doze=Math.max(doze,wall()-beat-1000);beat=wall();if(state==='in'&&ws&&now()-last>HUSH*(room&&wire.reading?2:1))broke(ws);watch=later(look,1000)}
  watch=later(look,1000);reach()
  return {
    state:()=>state,other:()=>other!==null,get opening(){return opening},get sending(){return pending>0},
    way(){return state==='shut'?null:{id:who,silent:1e9,receiving:()=>state==='in'&&(wire.reading||now()-pieceAt<600),send(m){if(state!=='in')return;world=m.w;wire.send(m)},on(f){hear=f},close(){hear=()=>{}}}}, // leaving the world does not shut the door. close() does
    disconnect(){if(room)end()}, // a reloading room page goes quiet without giving up its place
    cut(){if(ws)broke(ws)}, // as if the Wi-Fi broke, for a test
    close(){if(state==='shut')return;const s=ws,q=seal;if(state!=='in'||!s||!q){end();return}state='shut';stop(clock);stop(watch);wire.close();ws=null;seal=null;s.onclose=s.onerror=s.onmessage=null;q.seal(CONTROL,'{"k":"bye"}').then(b=>{s.send(b);later(()=>over(s),1000)}).catch(()=>over(s))}
  }
}
