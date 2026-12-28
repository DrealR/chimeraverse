#!/usr/bin/env node
// One world at two computers of one house.     node fight/one-world/host.mjs
//
// It opens one door and prints one link. Both of you open that link, each at your own computer, each in your own game. Whoever is in first
// has the world, the other one comes in. Ctrl+C shuts the door and everything behind it.
//
// Rule: this is a letter carrier with two seats. It has no game, reads no file for anybody, runs nothing and keeps nothing. Without the key
// of this one session it says nothing at all. From the two who have it, it takes only what words.mjs knows, only so much and only so fast,
// and hands it to the other one. It opens on the network of the house only when somebody presses Enter in front of it. Started by a program
// it stays inside this computer.
import {networkInterfaces} from 'node:os'
import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {realpathSync} from 'node:fs'
import {heard} from './words.mjs'
import {readText,pieceOf,PIECE as LONG,SENT} from './wire.mjs'
import {PORT,NONCE,FRAME,CONTROL,TEXT,PIECE,newKey,link,atHome,version,makeSeal,textOf} from './door.mjs'
export const SEATS=2,KNOCKS=4,PROVE=3000,TRIES=40    // seats, how many may stand before the door, ms they have to show the key, wrong keys until nobody new is heard
export const BEAT=1000,QUIET=6000,LINGER=5000        // ms between two signs of life, ms without one until a connection is dropped, ms a seat waits for somebody whose Wi-Fi broke
export const RATE=300,BURST=600,DROPS=3000           // messages a second, how many at once, and how many too many until the door shuts for them
export const COPIES=6,PACE=4000                      // copies of the world in a row, and ms until there may be one more
const MAGIC='258EAFA5-E914-47DA-95CA-C5AB0DC85B11',GAMES=['http://127.0.0.1:8080/fight/'],LOCAL=/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d{1,5})?$/
const cert=v=>typeof v==='string'&&/^[\w.:~-]{1,160}$/.test(v)?v:null,name=v=>typeof v==='string'&&/^[a-z0-9]{6,24}$/.test(v)?v:null

// The little that is needed of a WebSocket: whole messages of bytes in and out, a sign of life, and an end.
function pipe(socket,{hear,gone}){
  let have=Buffer.alloc(0),part=null,over=false
  const write=(op,b)=>{if(over||socket.destroyed)return;const n=b.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):(()=>{const q=Buffer.alloc(10);q[0]=128|op;q[1]=127;q.writeBigUInt64BE(BigInt(n),2);return q})();socket.write(Buffer.concat([h,b]))}
  const end=()=>{if(over)return;write(8,Buffer.alloc(0));over=true;socket.end();setTimeout(()=>socket.destroy(),500).unref();gone()}
  socket.on('data',d=>{
    if(over)return;have=have.length?Buffer.concat([have,d]):d;if(have.length>FRAME*4){end();return}
    for(;;){
      if(have.length<2)return;const fin=have[0]&128,op=have[0]&15,masked=have[1]&128;let n=have[1]&127,at=2
      if(have[0]&112||!masked)return end();if(n===126){if(have.length<4)return;n=have.readUInt16BE(2);at=4}else if(n===127)  {if(have.length<10)return;const big=have.readBigUInt64BE(2);if(big>BigInt(FRAME))return end();n=Number(big);at=10}
      if(n>FRAME||op>=8&&(n>125||!fin))return end();if(have.length<at+4+n)return
      const mask=have.subarray(at,at+4),body=Buffer.from(have.subarray(at+4,at+4+n));for(let i=0;i<n;i++)body[i]^=mask[i&3];have=have.subarray(at+4+n)
      if(op===8)return end();if(op===9){write(10,body);continue}if(op===10)continue
      if(op===2&&!part)part=[];else if(op!==0||!part)return end() // only bytes, never a text
      part.push(body);if(part.reduce((s,q)=>s+q.length,0)>FRAME)return end();if(fin){const all=part.length>1?Buffer.concat(part):part[0];part=null;hear(new Uint8Array(all.buffer,all.byteOffset,all.length));if(over)return}
    }
  });socket.on('close',()=>{if(!over){over=true;gone()}});socket.on('error',()=>socket.destroy())
  return {send:b=>write(2,Buffer.from(b.buffer,b.byteOffset,b.length)),end,waits:()=>socket.writableLength}
}

export async function openHost({at='127.0.0.1',port=PORT,key=newKey(),game,say=()=>{},now=()=>performance.now(),every=BEAT,room=null}={}){
  if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Choose a local port')
  const page=game?new URL(game):null
  if(!atHome(at)||room&&at!=='127.0.0.1'||page&&(page.username||page.password||!LOCAL.test(page.origin)))throw new Error('Only inside this house')
  const seats=[],knocks=new Set;let wrong=0,open=true
  const visitors=(room?.size??SEATS)-1,copies=Math.max(COPIES,visitors),arrivals=Math.max(KNOCKS,visitors)
  const other=s=>seats.find(q=>q!==s)??null,tell=(s,m)=>s.c?.send(CONTROL,JSON.stringify(m))
  function drop(s,why){const i=seats.indexOf(s);if(i<0)return;seats.splice(i,1);s.c?.p.end();s.c=null;if(room&&s.first){room.end();return}const o=other(s);if(o){o.first=true;tell(o,{k:'left',who:s.who})}say(why==='much'?'One of the two said too much, too fast. Their seat is free again.':'One of you has left. The seat is free again.')}
  // The right key. Same version, a free seat, or the seat they had before the Wi-Fi broke.
  function sit(c,m){
    const who=name(m.who),birth=cert(m.birth),made=version(m.game);if(m.k!=='knock'||m.v!==1||!who||!birth){c.p.end();return}
    const mine={game:made,birth},refuse=x=>{c.send(CONTROL,JSON.stringify(x));setTimeout(()=>c.p.end(),200).unref?.()}
    let s=seats.find(q=>q.who===who);if(room&&!room.admits(s,m))return refuse({k:'sorry',why:'full'});if(s){s.c?.p.end();s.c=c;s.since=0;c.seat=s;tell(s,{k:'seat',first:s.first,back:true,other:other(s)?.who??null});if(room&&!s.first)tell(seats[0],{k:'came',who});return}
    const o=seats[0];if(o&&(o.birth!==birth||o.game!==made)){refuse({k:'sorry',why:'other',theirs:{game:o.game,birth:o.birth}});tell(o,{k:'other',theirs:mine});say('Somebody with the key has another version of the game. Both screens say which one is newer.');return}
    if(seats.length>=(room?.size??SEATS)){refuse({k:'sorry',why:'full'});return}
    s={who,birth,game:made,c,ticket:room?m.ticket:null,first:!o,since:0,left:BURST,t:now(),drops:0,copy:null,copies,ct:now()};seats.push(s);c.seat=s;tell(s,{k:'seat',first:s.first,back:false,other:o?.who??null});if(o)tell(o,{k:'came',who});say(o?'Both of you are in.':'One of you is in. The other one can open the link now.')
  }
  function fast(s){const t=now();s.left=Math.min(BURST,s.left+(t-s.t)*RATE/1000);s.t=t;if(s.left<1){if(++s.drops>DROPS)drop(s,'much');return false}s.left--;s.drops=Math.max(0,s.drops-.5);return true}
  // From one player to the other. A text has to be something words.mjs knows, said by the one who sits there. A piece belongs to one copy.
  function pass(s,{kind,body}){
    if(kind===CONTROL){let m;try{m=JSON.parse(textOf(body))}catch{return}if(m?.k==='bye')drop(s,'');return}
    let m,to
    if(kind===TEXT){if(!fast(s))return;try{m=heard(readText(textOf(body)),room?.size)}catch{return}if(!m||m.id!==s.who||m.k==='copy')return}
    else{if(room){const q=room.piece(s,body);if(!q)return;body=q.body;to=q.to}const p=pieceOf(body);if(!p)return;const t=now();s.copies=Math.min(copies,s.copies+(t-s.ct)/PACE);s.ct=t
      if(p.i===0){if(s.copies<1)return;s.copies--;s.copy={id:p.id,count:p.count,next:0,to}}const q=s.copy;if(!q||to!==q.to||q.id!==p.id||q.count!==p.count||p.i!==q.next)return;q.next++;if(q.next===q.count)s.copy=null}
    for(const o of room?room.deliver(seats,s,m,to):[other(s)])if(o?.c&&o.c.p.waits()<SENT*1.5)o.c.send(kind,body)
  }
  const server=createServer((q,r)=>q.socket.destroy());server.headersTimeout=PROVE;server.requestTimeout=PROVE;server.maxConnections=arrivals+(room?.size??SEATS)*2+2
  server.on('upgrade',(q,socket)=>{
    const k=q.headers['sec-websocket-key'],o=q.headers.origin;if(!open||q.url!=='/'||!/^[A-Za-z0-9+/]{22}==$/.test(k??'')||q.headers['sec-websocket-version']!=='13'||String(q.headers.upgrade).toLowerCase()!=='websocket'||o!==undefined&&!LOCAL.test(o)||!hosts.has(q.headers.host)||knocks.size>=arrivals||wrong>=TRIES){socket.destroy();return}
    socket.setNoDelay(true);socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(k+MAGIC).digest('base64')}\r\n\r\n`)
    const mine=new Uint8Array(randomBytes(NONCE));let seal=null,making=false
    const c={seat:null,last:now(),send(kind,body){seal?.seal(kind,body).then(b=>c.p.send(b)).catch(()=>c.p.end())}},late=setTimeout(()=>{if(!c.seat){c.p.end()}},PROVE)
    const bad=()=>{if(++wrong===TRIES)say('Too many wrong keys. Nobody new gets in any more. Close this and open a new door.');c.p.end()}
    c.p=pipe(socket,{gone(){clearTimeout(late);knocks.delete(c);const s=c.seat;if(s&&s.c===c){s.c=null;s.since=now()}},
      hear(b){c.last=now()
        if(c.seat){if(b.length<17)return c.p.end();seal.open(b).then(m=>{if(c.seat.c===c||!c.seat.c&&m.kind===CONTROL)pass(c.seat,m)}).catch(()=>c.p.end());return}
        if(making||b.length<=NONCE+17||b.length>2000){c.p.end();return}making=true
        makeSeal(key,mine,b.slice(0,NONCE),'host',room?.order).then(s=>{seal=s;return s.open(b.slice(NONCE))}).then(m=>{if(m.kind!==CONTROL)throw new Error('Not a knock');knocks.delete(c);clearTimeout(late);sit(c,JSON.parse(textOf(m.body)))}).catch(bad)}})
    knocks.add(c);c.p.send(mine)
  })
  const beat=setInterval(()=>{const t=now();for(const s of [...seats]){if(s.c&&t-s.c.last>QUIET)s.c.p.end();if(!s.c&&t-s.since>(room?.linger??LINGER)){drop(s,'');continue}if(s.c)tell(s,{k:'beat'})}},every);beat.unref?.()
  // Bound to these addresses and no others: this computer, and the one address it has in the house.
  // A room for a whole field has only the first one.
  const servers=[],hosts=new Set,listen=(s,a,p)=>new Promise((ok,no)=>{s.once('error',no);s.listen(p,a,()=>{s.off('error',no);ok(s.address().port)})})
  const real=await listen(server,'127.0.0.1',port);servers.push(server)
  if(at!=='127.0.0.1'){const out=createServer((q,r)=>q.socket.destroy());out.headersTimeout=out.requestTimeout=PROVE;out.maxConnections=KNOCKS+SEATS*2+2;out.on('upgrade',(q,s)=>server.emit('upgrade',q,s));try{await listen(out,at,real)}catch(e){server.close();clearInterval(beat);throw e}servers.push(out)}
  for(const a of ['127.0.0.1','localhost',at])hosts.add(a+':'+real)
  return {at,port:real,key,link:link({game,at,port:real,key}),seats:()=>seats.map(s=>({who:s.who,first:s.first,here:!!s.c})),wrong:()=>wrong,
    async close(){open=false;clearInterval(beat);for(const s of [...seats])if(s.c)tell(s,{k:'shut'});await new Promise(r=>setTimeout(r,60));for(const s of seats.splice(0))s.c?.p.end();for(const c of knocks)c.p.end();await Promise.all(servers.map(s=>new Promise(r=>{s.close(()=>r());s.closeAllConnections?.()})))}}
}
// The addresses this computer has inside the house, the usual one first.
export const houses=(all=networkInterfaces())=>Object.entries(all).flatMap(([n,l])=>(l??[]).filter(a=>a.family==='IPv4'&&!a.internal&&atHome(a.address)).map(a=>({name:n,at:a.address}))).sort((a,b)=>/^en|^eth|^wl/.test(b.name)-/^en|^eth|^wl/.test(a.name)||a.name.localeCompare(b.name))

// The line both of them open, each at their own computer. Its end can also be pasted into a game that is open already.
export const lines=({game,at,port,key})=>[link({game,at,port,key})]

async function main(){
  const arg=n=>{const i=process.argv.indexOf(n);return i<0?null:process.argv[i+1]},game=arg('--game')??GAMES[0],port=Number(arg('--port')??PORT)
  if(!LOCAL.test(new URL(game).origin)||!Number.isInteger(port)||port<1024||port>65535){console.error('--game is the address of the game on this computer, --port a number from 1024 to 65535.');process.exit(1)}
  const home=houses().find(h=>!arg('--at')||h.at===arg('--at')),person=process.stdin.isTTY&&process.stdout.isTTY&&!process.argv.includes('--here');let at='127.0.0.1'
  if(person&&!home){console.error('This computer is in no home network right now.');process.exit(1)}
  if(person){console.log('This opens a door in your home network for one other person, until you close it.\nPress Enter to open it, or Ctrl+C to leave it shut.');await new Promise(r=>process.stdin.once('data',r));at=home.at}
  else console.log('Nobody is sitting in front of this, so the door opens only inside this computer.')
  const h=await openHost({at,port,game,say:t=>console.log(t)})
  const [one]=lines({game,at:h.at,port:h.port,key:h.key})
  console.log(`\nThe door is open. Both of you have your own game running. Each of you opens this line in the browser of your own computer:\n\n  ${one}\n\nDoes the page not open? Press "Another computer" in the game and paste the line there. Whoever has a line can come in, so send it to one person only and keep it off a stream. Ctrl+C shuts the door.\n`)
  let going=false;const shut=async()=>{if(going)process.exit(0);going=true;await h.close();console.log('\nThe door is shut.');process.exit(0)};process.on('SIGINT',shut);process.on('SIGTERM',shut);process.on('SIGHUP',shut)
}
if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url)))main().catch(e=>{console.error(e.code==='EADDRINUSE'?'That door is open already, or something else uses its number. Try: node fight/one-world/host.mjs --port 8491':e.message);process.exit(1)})
