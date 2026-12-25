// The way in. A person types a word, scans a code, picks up a controller or
// sends a bot, and a body in the world wakes and is theirs. All four end as the
// same line on the same desk (seat.mjs), so nobody has a stronger way in.
// Nothing here dials out, waits or rolls a die: the host's wire brings the words.
import {readLine,lit,plain,isWho,isSeat,strokes,LATE,LONG,BURST} from './seat.mjs'
import {powers} from './arena.mjs'
import {read} from './stroke.mjs'
import {makePad} from './pad.mjs'
export const WAIT=5400  // ticks an ask to come in stays open: 45 s
export const QUEUE=64   // people who may wait at once
export const LIFE=14400 // ticks a code works unless the host says otherwise: 2 minutes
export const modes=Object.freeze(['ask','all'])
const NEWS=256,CODES=64,PADS=16,add=(a,b)=>a.map((v,k)=>v+b[k]),scale=(a,k)=>a.map(v=>v*k),unit=v=>{const l=Math.hypot(...v);return l?v.map(x=>x/l+0):[0,0,0]}

// ------------------------------------------------------------------- words
// Mass: how people really say it. Rule: every word below means one thing, and no other word means anything.
const table=(kind,o)=>Object.entries(o).flatMap(([means,words])=>words.split(' ').map(w=>[w,{kind,means}]))
const words=new Map([
  ...table('stroke',{up:'up uppercut',down:'down slam smash',left:'left',right:'right',tap:'tap jab',circle:'circle spin',triangle:'triangle combo',zed:'zed z'}),
  ...table('power',{beam:'beam laser blast',well:'well gravity',hurl:'hurl throw toss',step:'step teleport warp vanish blink'}),
  ...table('flag',{boost:'boost fast dash',guard:'guard block shield'}),
  ...table('axis',{'0-':'west','0+':'east','1-':'fall dive','1+':'rise climb','2-':'north','2+':'south'}),
  ...table('way',{'+':'chase closer forward','-':'away back retreat'}),
  ...table('verb',{fly:'fly',strike:'strike hit punch kick attack slash',shoot:'shoot fire'}),
  ...table('quiet',{'':'please the a an and now then my with me to go'})])
const flown={up:['axis','1+'],down:['axis','1-'],left:['side','-'],right:['side','+']}

// Read one clause at a time. In "block the laser" the laser belongs
// to the other player. An explicit "!move guard beam" still does both.
// The table beside this was made with Rattle (key/, thumb/). Rows literal, guard, feet, both.
// Columns ordinary, incoming attack, directional stroke, step, object.
// Results keep, consume, steer. Only the 4 by 5 reachable slice is needed.
const sense=[[0,0,0,0,0],[0,1,1,1,1],[0,0,2,1,0],[0,1,2,1,1]]
const objects=new Set('from against his her their that this it your its'.split(' '))
function clauses(line,formal){
  const groups=[[]]
  for(const w of line){
    if(w==='and'||w==='then')groups.push([])
    else groups.at(-1).push(w)
  }
  const result=[]
  for(const group of groups){
    const items=group.map(w=>{
      const {kind,means}=words.get(w)??{}
      const role=objects.has(w)?4:means==='step'?3:kind==='stroke'&&flown[means]?2:
        kind==='power'||kind==='stroke'||means==='strike'||means==='shoot'?1:0
      return {w,kind,means,role}
    })
    const guarded=items.some(v=>v.means==='guard')&&(!formal||items.some(v=>v.role===4||v.w==='the'||v.w==='block'||v.w==='shield'))
    // Only a direction following the step changes it. The old command
    // order "!move north guard up step" still ends in a teleport.
    const steps=items.filter(v=>v.role===3)
    const next=steps.length===1&&items.slice(items.indexOf(steps[0])+1).find(v=>v.kind!=='quiet'&&v.means!=='boost')
    const ways=v=>v.role===2||v.kind==='axis'||v.kind==='way',feet=!!next&&ways(next),after=feet?items.slice(items.indexOf(next)):[]
    // Every way named straight after the step belongs to it.
    const end=after.findIndex(v=>!ways(v)&&v.kind!=='quiet'&&v.means!=='boost'),path=new Set(end<0?after:after.slice(0,end))
    const row=sense[+guarded+2*feet]
    for(const v of items){
      const role=v.role===2&&feet&&!path.has(v)?1:v.role
      if(row[role]===1)continue
      if(row[role]===2)[v.kind,v.means]=flown[v.means]
      result.push(v)
    }
  }
  return result
}

// Rule: talk is left alone, in any language. Only a line that starts with ! and one of our words is an order, and a question never is.
export function phrase(text,{bare=false}={}){
  if(typeof text!=='string'||text.length>200)return null
  const line=text.trim().toLowerCase(),mark=line[0]==='!'
  if(!mark&&!bare||/[?？؟]/.test(line))return null
  const other=/\p{L}/u.test(line.replace(/[a-z]/g,'')) // letters we have no words in
  if(other)return bare?{kind:'invalid',word:'?'}:null
  const [first,...rest]=line.slice(mark?1:0).replace(/[^a-z0-9]+/g,' ').trim().split(' ')
  if(!first||mark&&/^[^a-z]/.test(line.slice(1)))return null
  if(first==='join'||first==='leave')return !rest.length||rest.length===1&&rest[0]==='fight'?{kind:first}:null
  const bad=w=>({kind:'invalid',word:/^[a-z0-9]{1,12}$/.test(w)?w:'?'})
  // "Take a step" only introduces a directed step. It cannot wake
  // a body on behalf of ordinary conversation or spend a power.
  const next=words.get(rest[2]==='to'&&rest[3]==='the'?rest[4]:rest[2])
  const take=first==='take'&&rest[0]==='a'&&rest[1]==='step'&&
    (next?.kind==='axis'||next?.kind==='way'||(next?.kind==='stroke'&&flown[next.means]))
  if(first!=='move'&&!take&&!words.has(first))return mark?null:bad(first)
  const turn={move:[0,0,0],way:[0,0],boost:false,guard:false,stroke:null,power:null}
  const all=clauses(take?rest.slice(1):first==='move'?rest:[first,...rest],first==='move')
  const verbs=new Set(all.filter(v=>v.kind==='verb').map(v=>v.means))
  let any=false
  for(let {w,kind,means} of all){
    if(!kind)return bad(w)
    if(kind==='quiet'||kind==='verb')continue
    if(kind==='stroke'&&verbs.has('fly')&&!verbs.has('strike')&&flown[means])[kind,means]=flown[means]
    any=true
    if(kind==='axis'){const k=+means[0];if(turn.move[k])return bad(w);turn.move[k]=means[1]==='-'?-1:1}
    else if(kind==='way'||kind==='side'){const k=kind==='way'?0:1;if(turn.way[k])return bad(w);turn.way[k]=means==='-'?-1:1}
    else if(kind==='flag'){if(turn[means])return bad(w);turn[means]=true}
    else{if(turn[kind])return bad(w);turn[kind]=means}
  }
  // Rule: strike with no way to strike is a tap, shoot with nothing to shoot is a beam, fly with nowhere to fly is up.
  if(verbs.has('strike')&&!turn.stroke){turn.stroke='tap';any=true}
  if(verbs.has('shoot')&&!turn.power){turn.power='beam';any=true}
  const still=!turn.move.some(Boolean)&&!turn.way.some(Boolean)
  if(verbs.has('fly')&&still){turn.move[1]=1;any=true}else if(turn.boost&&still)return bad('boost') // speed needs somewhere to go
  if(!any)return bad('')
  return {kind:'move',knock:first==='move'||!!turn.power,turn}
}

// Rule: forward is toward the nearest body you can see, so chase, away, left and right mean the same thing on any screen.
export function aim(state){
  const me=state?.you?.position;if(!me)return [0,0,-1]
  const others=(state.bodies??[]).filter(b=>b.seat!==state.you.seat),foes=others.filter(b=>!b.out&&b.side!==state.you.side)
  let to=null,best=Infinity;for(const b of foes.length?foes:others){const l=Math.hypot(...b.position.map((v,k)=>v-me[k]));if(l>0&&l<best){best=l;to=b.position}}
  return unit((to??[0,70,0]).map((v,k)=>v-me[k])).map((v,_,a)=>a.some(Boolean)?v:0)
}
export const beside=f=>{const r=unit([-f[2],0,f[0]]);return r.some(Boolean)?r:[1,0,0]}

// ------------------------------------------------------- hands and fingers
// Rule: a drawn path is the nearest stroke word; a square, which the line has no word for, is a triangle. A long path is read at 256 of its points.
export function swipe(path){let shape=null;if(Array.isArray(path)&&path.length>256){const s=Math.ceil(path.length/255),end=path.length-1;path=path.filter((_,i)=>i%s===0||i===end)}try{shape=read(path).shape}catch{return null}return strokes.includes(shape)?shape:'triangle'}
// Rule: stick, height and side add up to one push no longer than one, and anything that is not a number is nothing.
export function turnOf(reading,forward=[0,0,-1]){
  const r=reading??{},n=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0
  const f=Array.isArray(forward)&&forward.length===3&&forward.every(Number.isFinite)&&forward.some(Boolean)?unit(forward):[0,0,-1]
  const m=add(add(scale(f,n(r.y)),scale(beside(f),n(r.x))),[0,n(r.rise),0])
  return {move:Math.hypot(...m)>1?unit(m):m.map(v=>v+0),boost:r.boost===true,guard:r.guard===true,...lit(r),stroke:strokes.includes(r.stroke)?r.stroke:null,power:powers.includes(r.power)?r.power:null}
}
// Rule: any controller with one button can come in, and one stick and one button are enough to fly and strike.
// The press that knocked stays the door's until it is let go, and so does the press that left.
const HITS=['tap','left','right','up']
export function makeGrip(){
  const full=makePad();let hit=0,was=false,door=false,held=[]
  return {read(pad,inside){
    const b=i=>!!pad?.buttons?.[i]?.pressed,size=v=>Number.isInteger(v?.length)?v.length:0,count=Math.max(0,Math.min(32,size(pad?.buttons))),a=i=>{const v=pad?.axes?.[i];return Number.isFinite(v)&&Math.abs(v)>.18?Math.max(-1,Math.min(1,v)):0}
    let any=false;for(let i=0;i<count;i++)any||=b(i)
    const knock=any&&!was;was=any
    if(!inside){door=any;return {knock}}
    if(door){if(any)return {};door=false}
    const cross=count>15?[b(15)-b(14),b(13)-b(12)]:[0,0],x=a(0)||cross[0],y=a(1)||cross[1]
    if(pad?.mapping==='standard'&&size(pad.axes)>3){
      const g=full.read([{connected:true,axes:[x,y,a(2),a(3)],buttons:Array.from({length:count},(_,i)=>({pressed:b(i)}))}],true)
      return {...g,leave:g.menu||g.sheet,stroke:g.stroke&&(g.stroke==='next'?HITS[hit++%HITS.length]:swipe(g.stroke))}
    }
    const once=i=>b(i)&&!held[i],out={x,rise:-y,guard:b(1),boost:b(6),leave:once(8)||once(9)}
    if(once(0))out.stroke=Math.abs(x)>.5?x>0?'right':'left':Math.abs(y)>.5?y>0?'down':'up':'tap'
    for(const [i,p] of [[2,'beam'],[3,'step'],[4,'well'],[5,'hurl']])if(once(i))out.power=p
    held=Array.from({length:count},(_,i)=>b(i));return out
  }}
}

// -------------------------------------------------------------------- code
// Rule: a code is 50 bits the host's own dice made. This file has none, so it cannot make a code that can be guessed.
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no I or O, no 0 or 1: nobody misreads one
const tidy=c=>{if(typeof c!=='string'||c.length>40)return null;const t=c.toUpperCase().replace(/[\s-]/g,'');return /^[A-HJ-NP-Z2-9]{10}$/.test(t)?t:null}
export function link(base,code){
  const c=tidy(code);if(!c)throw new TypeError('not a code')
  if(typeof base!=='string'||!/^https?:\/\/[^\s#]+$/.test(base))throw new TypeError('a link starts with http and has no # yet')
  return base+'#'+c
}
export const codeOf=url=>typeof url==='string'&&url.length<4096&&url.includes('#')?tidy(url.slice(url.indexOf('#')+1)):null

// The picture of a code. Rule: what the standard says (ISO 18004, bytes, level M, sizes 1 to 6). Mass: one square for each dark cell.
const shape=[null,[1,16,10],[1,28,16],[1,44,26],[2,32,18],[2,43,24],[4,27,16]] // blocks, words in each, sums in each
const times=(a,b)=>{let r=0;for(;b;b>>=1){if(b&1)r^=a;a=a<<1^(a&128?0x11d:0)}return r}
export function qr(text){
  if(typeof text!=='string'||!/^[ -~]{1,106}$/.test(text))throw new TypeError('a picture holds 1 to 106 plain letters')
  let v=1;while(shape[v][0]*shape[v][1]-2<text.length)v++
  const [blocks,words,sums]=shape[v],n=17+4*v,room=blocks*words
  let bits='0100'+text.length.toString(2).padStart(8,'0');for(const c of text)bits+=c.charCodeAt(0).toString(2).padStart(8,'0')
  bits=(bits+'0000').padEnd(Math.ceil((bits.length+4)/8)*8,'0').slice(0,room*8);const data=bits.match(/.{8}/g).map(b=>parseInt(b,2));for(let i=0;data.length<room;i++)data.push(i%2?17:236)
  let gen=[1];for(let i=0,a=1;i<sums;i++,a=times(a,2)){const g=[...gen,0];for(let k=0;k<gen.length;k++)g[k+1]^=times(gen[k],a);gen=g}
  const D=Array.from({length:blocks},(_,b)=>data.slice(b*words,(b+1)*words))
  const E=D.map(d=>{const r=[...d,...Array(sums).fill(0)];for(let i=0;i<words;i++)for(let k=1,c=r[i];k<=sums;k++)r[i+k]^=times(gen[k],c);return r.slice(words)})
  const stream=[];for(let i=0;i<words;i++)for(const d of D)stream.push(d[i]);for(let i=0;i<sums;i++)for(const e of E)stream.push(e[i])
  const cell=new Uint8Array(n*n),fixed=new Uint8Array(n*n),set=(x,y,on)=>{if(x>=0&&y>=0&&x<n&&y<n){cell[y*n+x]=on?1:0;fixed[y*n+x]=1}}
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  const ring=(X,Y,R,light)=>{for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const r=Math.max(Math.abs(x),Math.abs(y));set(X+x,Y+y,r!==light&&r!==4)}}
  ring(3,3,4,2);ring(n-4,3,4,2);ring(3,n-4,4,2);if(v>1)ring(n-7,n-7,2,1)
  const sign=mask=>{let r=mask;for(let i=0;i<10;i++)r=r<<1^(r>>9)*0x537;const w=(mask<<10|r)^0x5412,b=i=>w>>i&1
    for(let i=0;i<6;i++)set(8,i,b(i));set(8,7,b(6));set(8,8,b(7));set(7,8,b(8));for(let i=9;i<15;i++)set(14-i,8,b(i))
    for(let i=0;i<8;i++)set(n-1-i,8,b(i));for(let i=8;i<15;i++)set(8,n-15+i,b(i));set(8,n-8,1)}
  sign(0);let k=0
  for(let right=n-1;right>0;right-=2){if(right===6)right=5;for(let j=0;j<n;j++)for(let i=0;i<2;i++){const x=right-i,y=(right+1&2)===0?n-1-j:j;if(!fixed[y*n+x]){cell[y*n+x]=k<stream.length*8?stream[k>>3]>>7-(k&7)&1:0;k++}}}
  const flips=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2]
  const flip=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fixed[y*n+x]&&flips[m](x,y)===0)cell[y*n+x]^=1}
  // Rule: of the eight patterns, keep the one with the fewest runs, blocks and false eyes, so a poor camera reads it.
  const cost=()=>{let sum=0,dark=0;for(const c of cell)dark+=c
    for(const at of [(a,b)=>cell[a*n+b],(a,b)=>cell[b*n+a]])for(let a=0;a<n;a++){let s='',run=1;for(let b=0;b<n;b++){s+=at(a,b);if(b&&s[b]===s[b-1])run++;else run=1;if(run===5)sum+=3;else if(run>5)sum++}for(let i=0;i<=n-11;i++){const w=s.slice(i,i+11);if(w==='10111010000'||w==='00001011101')sum+=40}}
    for(let y=1;y<n;y++)for(let x=1;x<n;x++){const c=cell[y*n+x];if(c===cell[y*n+x-1]&&c===cell[y*n-n+x]&&c===cell[y*n-n+x-1])sum+=3}
    return sum+10*Math.floor(Math.abs(dark*20-n*n*10)/(n*n))}
  let best=0,least=Infinity;for(let m=0;m<8;m++){sign(m);flip(m);const c=cost();flip(m);if(c<least){least=c;best=m}}
  sign(best);flip(best)
  return {size:n,at:(x,y)=>x>=0&&y>=0&&x<n&&y<n&&cell[y*n+x]===1}
}
export function qrPath(q){let d='';for(let y=0;y<q.size;y++)for(let x=0;x<q.size;x++)if(q.at(x,y)){let w=1;while(q.at(x+w,y))w++;d+=`M${x+4} ${y+4}h${w}v1h-${w}z`;x+=w}return {side:q.size+8,d}}

// ------------------------------------------------------------------- the wire
// Rule: a stream is cut at each line's end, and no line is ever kept longer than the desk would read. One reader for each sender.
export function makeLines(max=LONG+2){
  let held=''
  const feed=chunk=>{
    if(typeof chunk!=='string')return []
    const out=[];let from=0
    for(let to;out.length<BURST&&(to=chunk.indexOf('\n',from))>=0;from=to+1){const line=(held+chunk.slice(from,Math.min(to,from+max))).slice(0,max).replace(/\r$/,'');held='';if(line)out.push(line)}
    if(out.length>=BURST)from=chunk.lastIndexOf('\n')+1
    held=(held+chunk.slice(from,from+max)).slice(0,max);return out
  }
  Object.defineProperty(feed,'held',{get:()=>held.length});return feed
}

// -------------------------------------------------------------------- door
const says={shut:'the way in is shut right now',word:'that word is not one of the moves',ticket:'that ask is gone',dismissed:'not right now',full:'the line is full',code:'that code is not open',carried:'your body is on another device now'}
export function makeEntry(desk,{wait=WAIT}={}){
  const waiting=new Map(),inside=new Map(),out=new Map(),codes=new Map(),grips=new Map(),news=[]
  let mode=null,next=0,back=desk.back
  // Rule: when the world starts over at an earlier tick, every ask, code and no keeps the time it had left.
  const now=()=>{const d=desk.back-back;if(d){back+=d;for(const q of waiting.values())q.since-=d;for(const q of codes.values())q.until-=d;for(const [who,t] of out)out.set(who,t-d)}return desk.tick}
  const no=(why,word)=>says[why]?{ok:false,no:why,...(word===undefined?{}:{word:plain(word)}),say:says[why],tick:now()}:desk.refuse(why,word)
  const tell=(type,who,seat,by)=>{news.push({type,who,seat,by,tick:now()});if(news.length>NEWS)news.shift()}
  const place=who=>{let n=0;for(const k of waiting.keys()){n++;if(k===who)return n}return 0}
  const sweep=()=>{for(const [who,q] of waiting)if(now()-q.since>wait)waiting.delete(who)}
  const bar=(who,until)=>out.set(who,until) // one entry for each press of the host's own hand

  // Rule: a use of a code is spent by a body that wakes. A place in line keeps one, and gives it back when the place is gone.
  const spend=code=>{const q=codes.get(code);if(q&&--q.uses<1)codes.delete(code)}
  const left=code=>{let n=codes.get(code).uses;for(const w of waiting.values())if(w.code===code)n--;return n}
  // Rule: one person, one body. A device the body was carried from does not wake another while the body is held.
  const carried=who=>[...inside.values()].some(q=>q.from?.has(who))
  function wake(who,by,seat='guest',code=waiting.get(who)?.code){
    const r=desk.sit(who,seat,{mind:by==='chat'});if(!r.ok)return r
    spend(code)
    waiting.delete(who);inside.set(who,{seat:r.seat,by});tell('woke',who,r.seat,by);return {ok:true,seat:r.seat,tick:r.tick,woke:true}
  }
  // Rule: coming in is one act: a body if one is free and the host lets everyone in, a place in line if not.
  function ask(who,by){
    if(!mode)return no('shut')
    if(out.get(who)>now())return no('dismissed')
    if(carried(who))return no('carried')
    sweep()
    if(mode==='all'&&!waiting.size){const r=wake(who,by);if(r.ok||r.no!=='full')return r}
    return line(who,by,false)
  }
  const due=q=>q.yes||mode==='all'
  function line(who,by,yes,code=null){
    const q=waiting.get(who);if(q){q.since=now();q.yes||=yes;q.code??=code}
    else{if(waiting.size>=QUEUE)return no('full');waiting.set(who,{ticket:++next,by,since:now(),yes,code})}
    return {ok:true,waiting:place(who),ticket:waiting.get(who).ticket,tick:now()}
  }
  function home(who){const q=inside.get(who),seat=desk.seatOf(who);desk.leave(who);inside.delete(who);if(seat)tell('left',who,seat,q?.by??null);return seat}

  // Rule: a typed order is turned into directions where the body is now, then played as an ordinary line.
  function play(who,t){
    let move=t.move
    if(t.way.some(Boolean)){const f=aim(JSON.parse(desk.look(who)));move=add(move,add(scale(f,t.way[0]),scale(beside(f),t.way[1])))}
    return desk.take(who,{seat:desk.seatOf(who),tick:now(),move:Math.hypot(...move)>1?unit(move):[...move],boost:t.boost,guard:t.guard,stroke:t.stroke,power:t.power})
  }
  function hear(who,text,{bare=false}={}){
    if(!isWho(who))return no('who')
    if(typeof text!=='string')return no('text')
    const json=/^\s*\{\s*(["']|seat\b|\}\s*$)/.test(text),seated=desk.seatOf(who)!==null,p=json?null:phrase(text,{bare})
    if(!json&&!p)return null
    if(p&&!seated&&(p.kind==='move'?!p.knock:p.kind==='invalid'&&!bare&&!/^\s*!\s*move\b/i.test(text)))return null
    const m=desk.meter(who);if(m==='hush')return null
    if(m==='flood')return no('flood')
    if(json){
      const r=readLine(text);if(!r.ok)return {...r,tick:now()}
      const t=r.turn;if(seated)return desk.take(who,t)
      if(t.seat!=='guest')return no('seat',t.seat)
      if(t.tick>now())return no('early')
      // Rule: tick 0 says nobody has told me the time yet. It knocks and does nothing else, so it can be sent again and nothing plays twice.
      if(t.tick&&t.tick<now()-LATE)return no('late')
      if(t.tick&&t.tick<=desk.used(who))return no('again')
      const a=ask(who,'bot');if(a.woke&&t.tick&&(t.stroke||t.power||t.guard||t.gather||t.move.some(Boolean)))desk.take(who,{...t,tick:now()})
      return a
    }
    if(p.kind==='invalid')return no('word',p.word)
    if(p.kind==='leave'){if(seated)return {ok:true,left:home(who),tick:now()};return waiting.delete(who)?{ok:true,left:null,tick:now()}:no('none')}
    if(p.kind==='join')return seated?{ok:true,seat:desk.seatOf(who),tick:now()}:ask(who,'chat')
    if(seated)return play(who,p.turn)
    const a=ask(who,'chat');if(a.woke)play(who,p.turn);return a
  }

  // Rule: a code is the host's yes, given ahead of time. Wrong, old, used and taken back all sound the same.
  function mint(bytes,{seat='guest',uses=1,life=LIFE,hand=null}={}){
    const b=Array.isArray(bytes)||bytes instanceof Uint8Array?[...bytes]:[]
    if(b.length<10||!b.every(v=>Number.isInteger(v)&&v>=0&&v<256)||new Set(b.slice(0,10).map(v=>v&31)).size<4)throw new TypeError('ten bytes from the host\'s own dice, please')
    if(!isSeat(seat)||!Number.isInteger(uses)||uses<1||uses>1000||!Number.isInteger(life)||life<1||life>864000||hand!==null&&!isWho(hand))throw new TypeError('a code has a seat, 1 to 1000 uses and a life of up to two hours')
    for(const [c,q] of codes)if(now()>q.until||hand!==null&&q.hand===hand)codes.delete(c)
    if(codes.size>=CODES)throw new RangeError('too many codes are open')
    const code=b.slice(0,10).map(v=>letters[v&31]).join('');if(codes.has(code))throw new RangeError('those dice were used already')
    codes.set(code,{seat,uses:hand===null?uses:1,until:now()+life,hand});return code
  }
  function scan(who,text){
    if(!isWho(who))return no('who')
    const m=desk.meter(who);if(m==='hush')return null
    if(m==='flood')return no('flood')
    if(!mode)return no('shut')
    sweep();const code=tidy(text),q=codes.get(code),seat=desk.seatOf(who)
    if(!q||now()>q.until||q.hand===null&&seat===null&&waiting.get(who)?.code!==code&&left(code)<1||q.hand!==null&&desk.seatOf(q.hand)===null)return no('code')
    if(out.get(who)>now())return no('dismissed')
    if(q.hand!==null&&q.hand!==who){ // your own body, carried to another device
      const r=desk.hand(q.hand,who);if(!r.ok)return r
      const was=inside.get(q.hand),from=new Set(was?.from).add(q.hand);inside.delete(q.hand);inside.set(who,{seat:r.seat,by:was?.by??'code',from});codes.delete(code);waiting.delete(who);tell('moved',who,r.seat,'code');return {ok:true,seat:r.seat,tick:r.tick,moved:true}
    }
    if(seat!==null)return {ok:true,seat,tick:now()}
    if(carried(who))return no('carried')
    let r=null
    if(q.seat!=='guest'||![...waiting.values()].some(due))r=wake(who,'code',q.seat,code)
    if(q.seat==='guest'&&(!r||r.no==='full'))r=line(who,'code',true,code)
    return r
  }

  // Rule: every controller is its own person, known by its place in the browser's own list, never by what it says of itself.
  // Its line is the same line a bot sends, once a frame, and a press is kept until it is taken.
  function pads(list,{skip=[],forward=null,stay=()=>false}={}){
    if(typeof list!=='object'||!list?.[Symbol.iterator])return
    let k=-1;for(const pad of list){k++;if(k>=PADS)break
      const i=k;if(!pad?.connected||skip.includes(i))continue
      const who='pad '+i;if(!grips.has(who))grips.set(who,{grip:makeGrip(),busy:false,stroke:null,power:null})
      const g=grips.get(who),r=g.grip.read(pad,desk.seatOf(who)!==null)
      if(desk.seatOf(who)===null){g.busy=false;g.stroke=g.power=null;if(r.knock)ask(who,'pad');continue}
      if(r.leave&&!stay(i)){home(who);continue}
      g.stroke=r.stroke??g.stroke;g.power=r.power??g.power
      const t=turnOf({...r,stroke:g.stroke,power:g.power},(typeof forward==='function'?forward(i,r):forward)??aim(JSON.parse(desk.look(who)))),busy=t.move.some(Boolean)||t.boost||t.guard||!!t.gather||!!t.stroke||!!t.power
      if((busy||g.busy)&&desk.take(who,{seat:desk.seatOf(who),tick:now(),...t}).ok){g.busy=busy;g.stroke=g.power=null}
    }
  }

  const holder=ticket=>{for(const [who,q] of waiting)if(q.ticket===ticket)return who;return null}
  return {hear,scan,mint,pads,
    // One person on another device, with the turn they already used still used. And somebody who gives the body back.
    move(from,to){const r=desk.hand(from,to);if(r.ok){const q=inside.get(from);inside.delete(from);inside.set(to,q??{seat:r.seat,by:'pad'});grips.delete(to)}return r},home:who=>desk.seatOf(who)!==null&&home(who),
burn:code=>codes.delete(tidy(code)),
    open(m='all'){if(!modes.includes(m))throw new TypeError('open to all, or ask first');if(!mode)out.clear();mode=m},
    shut(){mode=null;waiting.clear();codes.clear()},
    clear(){waiting.clear();for(const who of [...inside.keys()])home(who)},
    waiting(){sweep();return [...waiting.values()].map(({ticket,by,since})=>({ticket,by,since}))},
    // Rule: the host's yes seats the person; what they asked to do before the yes is not played.
    approve(ticket,seat='guest'){sweep();const who=holder(ticket);if(who===null)return no('ticket');return wake(who,waiting.get(who).by,seat)},
    dismiss(ticket){const who=holder(ticket);if(who===null)return false;waiting.delete(who);bar(who,now()+wait);return true},
    // Rule: the host can send home whoever sits there, however they came, and every device the body was carried through.
    remove(seat){const who=desk.holderOf(seat);if(who===null)return false;const all=[who,...inside.get(who)?.from??[]];home(who);for(const w of all)bar(w,Infinity);return true},
    news:()=>news.splice(0),
    step(others){
      sweep();for(const [who,q] of [...waiting])if(due(q)){const r=wake(who,q.by);if(r.no==='full')break;if(!r.ok)waiting.delete(who)}
      const r=desk.step(others)
      for(const [who,q] of inside)if(desk.seatOf(who)===null){inside.delete(who);tell('left',who,q.seat,q.by)}
      return r
    }}
}

