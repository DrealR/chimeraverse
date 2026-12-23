// One seat for a person, a mind and a bot: one JSON line in, checked strictly,
// one accepted move a turn, and the turn number is the arena's own tick.
//   {"seat":"hero","tick":1200,"move":[0,1,0],"boost":true,"guard":false,"stroke":"down","power":"beam"}
// "gather":true stands still and fills up on light, the same as holding G. Left out, it means no.
// Every line is a stranger's until it is proved otherwise. Nothing here draws, waits or dials out.
import {powers,price,still} from './arena.mjs'
import {speak} from './speak.mjs'
export const HOLD=42    // ticks one line is held: .35 s
export const DELAY=24   // ticks a guest sees the others late: a fifth of a second
export const LATE=240   // ticks after which a line is too old to act on: 2 s
export const LONG=256   // characters in the longest line anyone may send
export const IDLE=7200  // ticks a guest may say nothing before the body goes back: 60 s
export const WAKE=30    // ticks a body rises by itself when someone wakes in it
export const BURST=60   // lines a sender may save up; one more comes back every tick
export const named=Object.freeze(['hero','wizard','chai','mei','ra'])
export const strokes=Object.freeze(['up','down','left','right','tap','circle','triangle','zed'])
const keys=Object.freeze(['seat','tick','move','boost','guard','gather','stroke','power'])
const guest=/^guest(-[1-9][0-9]{0,2})?$/
export const isSeat=s=>typeof s==='string'&&(named.includes(s)||guest.test(s))

// Rule: a word is said back only when it is short and plain, so an answer can never carry an attack.
export const plain=w=>typeof w==='string'&&/^[a-z0-9-]{1,12}$/.test(w)?w:'?'
const says={
  text:'send one line of plain letters',long:`a line is at most ${LONG} characters`,json:'that is not one JSON object',twice:'the same key is there twice',
  key:'only seat, tick, move, boost, guard, gather, stroke and power are known',seat:'seat is "guest" or the name of your own body',tick:'tick is the whole number the last state line gave you',
  move:'move is three numbers, each from -1000 to 1000',boost:'boost is true or false',guard:'guard is true or false',gather:'gather is true or false',
  stroke:'stroke is one of '+strokes.join(' '),power:'power is one of '+powers.join(' '),
  who:'no one is speaking',none:'you have no seat yet',full:'every body is taken',taken:'someone is there already',absent:'that body is not in the world yet',
  early:'that tick has not happened yet',late:'that tick is too long ago',again:'you already used that tick or a newer one',turn:'one move a tick, and yours is in',flood:'too many lines: wait half a second'}
export const refuse=(no,word)=>({ok:false,no,...(word===undefined?{}:{word:plain(word)}),say:says[no]})

// Rule: gathering is on the turn only when it is a plain yes, so a line from before the word existed is still the same turn.
export const lit=o=>o?.gather===true?{gather:true}:{}

// Rule: a line is a turn only if every key is known, once, and the right kind; one doubt refuses it whole.
export function readLine(text){
  if(typeof text!=='string')return refuse('text')
  if(text.length>LONG+2)return refuse('long')
  const line=text.replace(/\r?\n$/,'')
  if(line.length>LONG)return refuse('long')
  if(!/^[ -\[\]-~]*$/.test(line))return refuse('text') // printable, and no backslash: a key can only be spelled one way
  let o;try{o=JSON.parse(line)}catch{return refuse('json')}
  if(o===null||typeof o!=='object'||Array.isArray(o))return refuse('json')
  const have=Object.keys(o)
  for(const k of have)if(!keys.includes(k))return refuse('key',k)
  if(!isSeat(o.seat))return refuse('seat',o.seat)
  if(!Number.isSafeInteger(o.tick)||o.tick<0)return refuse('tick')
  let move=[0,0,0]
  if('move' in o){
    const m=o.move;if(!Array.isArray(m)||m.length!==3||!m.every(v=>typeof v==='number'&&Math.abs(v)<=1000))return refuse('move')
    const l=Math.max(1,Math.hypot(...m));move=m.map(v=>v/l+0)
  }
  for(const k of ['boost','guard','gather'])if(k in o&&typeof o[k]!=='boolean')return refuse(k)
  const {stroke=null,power=null}=o
  if(stroke!==null&&!strokes.includes(stroke))return refuse('stroke',stroke)
  if(power!==null&&!powers.includes(power))return refuse('power',power)
  if((line.match(/"[^"]*"\s*:/g)??[]).length!==have.length)return refuse('twice') // JSON keeps the last of two; another reader may keep the first
  return {ok:true,turn:{seat:o.seat,tick:o.tick,move,boost:!!o.boost,guard:!!o.guard,...lit(o),stroke,power}}
}

// Rule: a stroke word is drawn as the same path a finger draws, so a bot hits no harder than a person who types.
const paths=new Map(strokes.map(w=>[w,w==='tap'?[[0,0,0]]:speak('strike '+w).stroke]))
export const native=t=>({move:[...t.move],boost:t.boost,guard:t.guard,...lit(t),stroke:paths.get(t.stroke)??null,power:powers.includes(t.power)?t.power:null})

// Rule: who is speaking is what the wire says, never what the line says. A name is any short string the host made up.
export const isWho=w=>typeof w==='string'&&w.length>0&&w.length<=128
const KNOWN=4096,STRANGERS=64,round=(v,k)=>Math.round(v*k)/k+0,near=v=>v.map(x=>round(x,10))

// Rule: a visitor counts turns once, one a step, whichever world the fight is in. `now` gives the arena of this moment.
export function follow(now){
  let tick=0
  return {s:{get tick(){return tick},get phase(){return now().s.phase},get f(){return now().s.f},get events(){return now().s.events}},step(u){const out=now().step(u);tick++;return out}}
}

export function makeDesk(a,{order=named,busy=()=>false}={}){
  if(!Array.isArray(order)||!order.every(isSeat)||new Set(order).size!==order.length)throw new TypeError('order is a list of different seats')
  const at=new Map(),holder=new Map(),senders=new Map(),names=[...order],ring=[] // who → seat, body → seat, who → bucket
  let last=-1,strangers=0,strangeTick=-1,cache=null,free=1,back=0
  // Rule: a world may start over at an earlier tick. Everyone keeps their body and stands still, nothing from the old world plays on, and time already waited stays waited.
  const now=()=>{const t=a.s.tick;if(t<last)again(t);return t}
  function again(t){
    const d=last-t;last=t;back+=d;ring.length=0;cache=null;strangeTick=-1
    for(const b of senders.values()){b.t-=d;b.line=-1}
    for(const q of at.values()){q.line=t-1;q.took=-1;q.until=t;q.heard-=d;q.woke-=d;q.stroke=q.power=null;q.did={stroke:null,power:null};q.missed={stroke:null,power:null}}
  }
  const name=i=>{while(names.length<=i){while(names.includes('guest-'+free))free++;names.push('guest-'+free)}return names[i]}
  const isGuest=i=>name(i).startsWith('guest')
  const no=(why,word)=>({...refuse(why,word),tick:now()}),yes=q=>({ok:true,seat:name(q.i),i:q.i,tick:now()})

  // Rule: the last tick somebody used stays used after they let go, so no line can play twice by leaving and coming back.
  const used=who=>senders.get(who)?.line??-1,spend=q=>{const b=senders.get(q.who);if(b)b.line=Math.max(q.line,q.took)}

  // Rule: `busy` is the host's own word for a body that is already spoken for, such as the one the screen flies.
  // Rule: a newcomer gets the first free guest body that is calm, or else one that is busy or getting up, and never one that is out until the city mends.
  const calm=f=>!(f.down>0||f.act||f.heldBy?.length||f.draw||f.seam)
  function open(){let other=-1;for(const [i,f] of a.s.f.entries())if(!holder.has(i)&&isGuest(i)&&!f.out&&!busy(i)){if(calm(f))return i;if(other<0)other=i}return other}
  // Rule: the host seats a person; a line can never seat its own sender anywhere but in a guest's body.
  function sit(who,seat='guest',{mind=false}={}){
    if(!isWho(who))return no('who')
    if(!isSeat(seat))return no('seat',seat)
    const mine=at.get(who);if(mine)return seat==='guest'&&isGuest(mine.i)||seat===name(mine.i)?yes(mine):no('seat',seat)
    let i;if(seat==='guest'){i=open();if(i<0)return no('full')}
    else{for(let k=0;k<a.s.f.length;k++)name(k);i=names.indexOf(seat);if(i<0||i>=a.s.f.length)return no('absent',seat);if(holder.has(i))return no('taken',seat)}
    const t=now(),q={who,i,mind:mind===true,woke:t,heard:t,line:Math.max(t-1,used(who)),took:-1,turn:null,until:0,stroke:null,power:null,did:{stroke:null,power:null},missed:{stroke:null,power:null}}
    at.set(who,q);holder.set(i,q);return yes(q)
  }
  function leave(who){const q=at.get(who);if(!q)return false;spend(q);at.delete(who);holder.delete(q.i);return true}
  // Rule: a seat moves to another device whole: the turn already used stays used, the quiet minute starts again, and the first device is out at once.
  function hand(from,to){
    if(!isWho(to))return no('who')
    const q=at.get(from);if(!q)return no('none')
    if(at.has(to))return no('taken')
    spend(q);at.delete(from);q.who=to;q.line=Math.max(q.line,used(to));q.heard=now();q.mind=false;at.set(to,q);return yes(q)
  }

  // Rule: a sender may save up 60 lines and earns one a tick; past that it is told once, then not heard until half is earned back,
  // and while it is not heard it uses up nobody else's hearing.
  function meter(who){
    const t=now();let b=senders.get(who)
    if(b?.shut&&b.left+Math.max(0,t-b.t)<BURST/2)return 'hush'
    if(!at.has(who)){if(strangeTick!==t){strangeTick=t;strangers=0}if(++strangers>STRANGERS)return 'hush'}
    if(b){senders.delete(who);b.left=Math.min(BURST,b.left+Math.max(0,t-b.t));b.t=t}else b={left:BURST,t,shut:false}
    senders.set(who,b)
    if(senders.size>KNOWN)for(const k of senders.keys())if(!at.has(k)){senders.delete(k);break}
    b.shut=false
    if(b.left<1){b.shut=true;return 'flood'}
    b.left--;return 'fine'
  }

  // Rule: one accepted move a tick, each from a newer tick than the last, none from the future and none too old.
  function take(who,turn){
    const q=at.get(who);if(!q)return no('none')
    if(turn.seat!==name(q.i)&&!(turn.seat==='guest'&&isGuest(q.i)))return no('seat',turn.seat)
    const t=now()
    if(turn.tick>t)return no('early')
    if(turn.tick<t-LATE)return no('late')
    if(turn.tick<=q.line)return no('again')
    if(q.took===t)return no('turn')
    const u=native(turn);q.line=turn.tick;q.took=q.heard=t;q.turn=u;q.until=t+HOLD
    for(const k of ['stroke','power'])if(u[k]){drop(q,k);q[k]={word:turn[k],path:u.stroke,until:t+HOLD}}
    return {ok:true,seat:name(q.i),tick:t}
  }
  function hear(who,text){
    if(!isWho(who))return no('who')
    const m=meter(who);if(m==='hush')return null
    if(m==='flood')return no('flood')
    const r=readLine(text);return r.ok?take(who,r.turn):{...r,tick:now()}
  }

  // Rule: a strike or a power is offered until the fight takes it, once, and never after its turn is over. What was pushed aside or ran out is reported as missed.
  const drop=(q,k)=>{if(q[k])q.missed[k]={word:q[k].word,tick:now()};q[k]=null}
  function input(q){
    const t=now(),line=q.turn&&t<q.until?q.turn:null
    for(const k of ['stroke','power'])if(q[k]&&t>=q[k].until)drop(q,k)
    if(line)return {move:line.move,boost:line.boost,guard:line.guard,...lit(line),stroke:q.stroke?.path??null,power:q.power?.word??null}
    if(!q.turn&&t<q.woke+WAKE)return {...still,move:[0,a.s.f[q.i].x[1]>120?-1:1,0]}
    return q.mind?null:still
  }
  // Rule: a strike and a power each keep their own last word, done or missed, so neither can hide the other from a slow reader.
  // A beam is taken when the light starts to gather in the hands ('draw'), or when they join one already burning, not when it leaves.
  const began=(k,w,e)=>k==='stroke'?e==='swing':e===w||w==='beam'&&e==='draw'
  function settle(q,free){
    const take=k=>{q.did[k]={word:q[k].word,tick:now()};q[k]=null}
    for(const e of a.s.events)if(e.by===q.i)for(const k of ['stroke','power'])if(q[k]&&began(k,q[k].word,e.type))take(k)
    if(free&&a.s.f[q.i]?.seam&&q.power?.word==='beam')take('power')
  }
  function step(others){
    const n=a.s.f.length,list=Array.isArray(others)?others:[]
    for(const q of [...holder.values()])if(q.i>=n||isGuest(q.i)&&now()-q.heard>=IDLE)leave(q.who)
    const inputs=[];for(let i=0;i<n;i++){const q=holder.get(i);inputs.push(q?input(q):list[i]??null)}
    const free=a.s.f.map(f=>!f.seam),out=a.step(inputs),t=now()
    for(const q of holder.values())settle(q,free[q.i])
    if(t<=last)ring.length=0
    last=t;cache=null;ring.push({tick:t,phase:a.s.phase,f:a.s.f.map(f=>({x:[...f.x],v:[...f.v],guard:f.guard>=0,side:f.side,out:f.out}))});if(ring.length>DELAY+1)ring.shift()
    return out
  }

  // Rule: ready says a strike sent now would start on the next step: standing, free, and done with the last one.
  const able=f=>a.s.phase==='fight'&&!f.out&&!f.act&&!f.step&&!f.heldBy?.length&&!(f.down>0)&&!(f.wait>0)
  // Rule: everyone sees the others a fifth of a second late, as a person would; only your own body is now.
  function seen(){
    const t=now();if(cache?.tick===t)return cache.text
    let p=null;for(const q of ring)if(q.tick<=t-DELAY)p=q
    cache={tick:t,text:`"tick":${t},"seen":${p?p.tick:null},"phase":${JSON.stringify(p?p.phase:null)},"bodies":${JSON.stringify(p?p.f.map((f,i)=>({seat:name(i),position:near(f.x),velocity:near(f.v),guard:f.guard,side:f.side,out:f.out})):[])}`}
    return cache.text
  }
  function look(who){
    const q=at.get(who),f=q&&a.s.f[q.i];if(!f)return `{${seen()},"you":null}`
    return `{${seen()},"you":${JSON.stringify({seat:name(q.i),position:near(f.x),velocity:near(f.v),guard:f.guard>=0,side:f.side,out:f.out,down:f.down>0,held:!!f.heldBy?.length,seam:!!f.seam,ready:able(f),charge:round(f.charge/4e7,1000),can:powers.filter(p=>f.charge>=price[p]),did:q.did,missed:q.missed})}}`
  }
  return {sit,leave,hand,hear,take,meter,step,look,used,refuse:no,
    holderOf:seat=>[...holder.values()].find(q=>name(q.i)===seat)?.who??null,
    seats:()=>a.s.f.map((_,i)=>({seat:name(i),i,held:holder.has(i)})),
    seatOf:who=>{const q=at.get(who);return q?name(q.i):null},
    get tick(){return now()},get back(){now();return back},get known(){return senders.size}}
}
