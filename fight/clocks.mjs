// Everybody has a clock of their own: a number that says how fast it runs. 1 is as always.
//
// Slow   a round place you throw, where time runs at a third for everybody but you. Anybody can walk out, or break out with their own light.
//        What they lose is in your hand, and your next heavy blow gives it away (seconds.mjs, loaded.mjs).
// Hold   one thing stops: a stone in the air, a beam, a falling tower, or somebody for half a second. Press again and it goes on, all at once.
// Again  you go back along your own way, to where you were three seconds ago, with the hurt you had then. The one you were in these
//        three seconds still does what you did, beside you, once. Hold it, and your echo steps out: you, one, three or ten seconds late
//        (echo.mjs). While it is out, Again goes to where it is, and costs as much as that is far.
//
// Rule: nothing is lost in there, only later. What moves keeps all its motion, it only takes a smaller part of each step (`body`, `place`, `light`).
// Rule: where each of the two is and where it may go next is a small whole table (clocks-rattle: slow, shake, again). So a slow place is
//       always seen before it holds, breaking out never makes your own clock last longer, and nobody fights beside you twice.
// Rule: light spent = seconds changed times the energy in them. A place that holds a great beam back costs a great deal, and when your light
//       is out it is over. Going back costs a price, and each plate that comes home costs what it is worth: no hurt is ever healed for nothing.
// Rule: no plate is made. The ones that fly home are the very ones that broke off, each at the moment it broke, the last one first.
// Everything it remembers is plain and in `s.tempo`, made with the fight, so going back in time and one more window bring it along.
// No page, no clock on the wall and no dice of the fight: a small number of its own for each body, kept with the rest.
import {slow,shake,again} from './clocks-rattle/laws.mjs'
import {hold_can_sustain,hold_next} from './hold-rattle/laws.mjs'
import {makeLoaded} from './loaded.mjs'
import {makeEcho} from './echo.mjs'
import {sizeOf,putSize} from './size.mjs'
import {DELAYS,rowsFor,newest} from './echo.law.mjs'
const {min,max,hypot,exp,abs}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const unit=(a,or=[0,0,1])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:or},ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)}
export const READY=0,SHOWS=1,OPEN=2,BACK=1,BESIDE=2,REST=3
export const SLOW=Object.freeze({name:'Slow',tells:'Time runs at a third in there, for everybody but you. What they lose is in your hand.',
  k:1/3,cost:4e6,least:5e6,       // how fast a clock runs in it, J to open it, and J you must have
  r:21,rim:4,                     // m: how wide, and how soft its edge is
  shows:.45,opens:.35,lasts:4.5,shuts:.35,rest:6, // s
  near:26,far:90,cone:.95,        // m, m, and how close to the middle of your look somebody must be to be meant
  leak:4e5,share:.25})            // W for the place alone, and the part of the energy in it that each lost second costs
export const HOLD=Object.freeze({name:'Hold it',tells:'One thing stops, with all its motion in it. Hold to keep a thing stopped, or press again to go on.',
  k:.01,cost:3e6,least:4e6,r:6.5,rim:1.5,body:2.6, // never quite still, so that nothing is ever divided by nothing. m: round a thing, and round somebody
  shows:.2,soon:.035,opens:.045,lasts:2.5,some:.5,shuts:.12,rest:5, // s: a thing for so long, somebody for much less. Somebody sees it coming; a stone or a beam need not
  hand:9,sent:800,                  // m: where a beam that comes at you is caught, and m/s, how fast light comes
  far:80,light:200,cone:.96,again:4, // m, m for light, how close to the middle of your look, and s before the same one can be held again
  leak:3e5,share:.2})
const KIND={slow:SLOW,hold:HOLD},HOLD_KIND={stone:1,beam:2,tower:3,body:4}
export const FREE=Object.freeze({runs:1.4,tired:1.6,cost:1.5e6,least:1e5}) // s on your own clock after you broke out, and before you can again. J it costs: with less light it lasts as much shorter, J there must be
export const AGAIN=Object.freeze({name:'Again',tells:'Back to where you were three seconds ago. The one you were still fights beside you. Hold: your echo steps out.',
  back:3,least:.8,cost:5e6,plate:1.2e5, // s, s of a way there must be, J, and J for each plate that comes home
  takes:.5,rest:8,                      // s: how long the way back takes, and the breath after
  sees:60,runs:230,reach:2.7,most:3,bite:.5,hit:4.5e5}) // m, m/s, m, blows, how much of a blow each is, and the J in one (out of the price)
export const RATE=40,ROWS=rowsFor(DELAYS,RATE,AGAIN.takes),WIDE=12 // how often in a second your way is written down, how many times are kept, and numbers in one
const SWINGS=1,FELL=2
export function makeClocks({s,say,solid,chip,foe,friends,machine=()=>false,mild=()=>false,body:ofBody,seed=1,BITE=4.2e5,STEP=1/120,weigh=()=>800,also=null,grid,free}){
  const T=s.tempo={places:[],paid:0,on:false,st:s.f.map((f,i)=>({slow:READY,t:0,hold:READY,h:0,kept:-9,again:READY,a:0,shake:0,k:0,runs:FREE.runs,was:false,round:s.round,seed:((seed>>>0)^Math.imul(i+7,0x9e3779b1))|1,
    ring:new Float64Array(ROWS*WIDE),n:0,at:0,last:-9,from:0,to:0,plates:0,home:0,echo:null,late:null,held:false,holdDown:false,down:-1,had:false,did:false,sees:0,next:3+i}))}
  const load=makeLoaded({s,T,say,solid,free,grid,STEP,foes:f=>s.f.filter(o=>o!==f&&!o.out&&!(o.within>=0)&&!friends(f,o))})
  const st=T.st,roll=q=>{let n=q.seed|0;n^=n<<13;n^=n>>>17;n^=n<<5;q.seed=n|0;return (n>>>0)/4294967296}
  const pay=(f,J)=>{J=min(J,f.charge);f.charge-=J;s.total.paid+=J;T.paid+=J;if(s.atom)s.atom.home+=J;return J}
  const busy=f=>f.down>0||f.out||f.hold||f.heldBy.length||f.seam||f.step||f.within>=0||f.pour||f.going||f.wind&&typeof f.wind==='object'
  // ---- how fast a clock runs at a place
  const wide=p=>p.r*ease(p.open)
  const in_=(p,x)=>{if(!(p.open>0))return 0;const l=hypot(x[0]-p.at[0],x[1]-p.at[1],x[2]-p.at[2]),r=wide(p);return l>=r?0:ease((r-l)/KIND[p.kind].rim)}
  const bubble=x=>{let k=1;for(const p of T.places)if(!(p.of>=0))k=min(k,1-(1-p.k)*in_(p,x));return k}
  // Somebody is slowed by a slow place they are in, and by the hand that holds them. What holds a stone does not hold whoever flies past it.
  const has=(p,f)=>p.kind==='hold'?p.of===f.i?ease(p.open):0:p.by===f.i?0:in_(p,f.x),mine=f=>{let k=1;for(const p of T.places)k=min(k,1-(1-p.k)*has(p,f));return k}
  const place=x=>also?bubble(x)*also(x):bubble(x) // `also`: what a well does to a clock there (well.law.mjs). A body gets that one from the arena itself.
  // A body's own clock was read at the start of the step. A flash step has its end written on the world's clock, so that waits along.
  function body(f,dt){const k=f.clock??1;if(k<1&&f.step)f.step.until+=dt*(1-k);return dt*k}
  // Light is the fastest there is, and in there it only crawls: three times slower in each of the three ways it could go.
  const light=b=>{if(!T.places.length)return 1;const k=bubble(add(b.from,b.dir,b.head));return k*k*k}
  // ---- your way
  const rows=(q,k)=>((q.at-k+ROWS)%ROWS)*WIDE
  function write(f,q){
    q.at=(q.at+1)%ROWS;q.n=min(ROWS,q.n+1);q.last=s.time;const j=q.at*WIDE,R=q.ring
    R[j]=s.time;for(let k=0;k<3;k++){R[j+1+k]=f.x[k];R[j+4+k]=f.v[k];R[j+7+k]=f.face[k]}
    R[j+10]=(f.act?.kind==='strike'&&f.act.live||f.fist?.phase==='live'&&f.fist.move?SWINGS:0)|(f.down>0||f.heldBy.length?FELL:0);R[j+11]=sizeOf(f)
  }
  // Where you were at a time, or null when that is not written down any more.
  function at(q,t){
    if(!q.n)return null;const R=q.ring,k=newest(q.n,k=>R[rows(q,k)],t)
    if(k>=q.n)return null;const a=rows(q,k);if(k===0)return {x:[R[a+1],R[a+2],R[a+3]],v:[R[a+4],R[a+5],R[a+6]],face:[R[a+7],R[a+8],R[a+9]],is:R[a+10],size:R[a+11]}
    const b=rows(q,k-1),gap=R[b]-R[a],u=gap>.12?0:(t-R[a])/max(gap,1e-9),m=n=>R[a+n]+(R[b+n]-R[a+n])*u
    return {x:[m(1),m(2),m(3)],v:[m(4),m(5),m(6)],face:unit([m(7),m(8),m(9)]),is:R[a+10],size:m(11)}
  }
  const oldest=q=>q.n?q.ring[rows(q,q.n-1)]:Infinity
  // The moment to go back to: three seconds ago, or the next one after it where you stood on your own feet and nothing is in the way now.
  function goal(f,q){for(let t=max(s.time-echo.far(q),oldest(q));t<s.time-AGAIN.least;t+=.05){const w=at(q,t);if(w&&!(w.is&FELL)&&!solid(w.x))return t}return -1}
  const echo=makeEcho({s,T,st,at,oldest,bubble,chip,friends,pay,say,busy,BITE,STEP,AGAIN})
  const forget=q=>{const i=st.indexOf(q);if(i<0)q.late=null;else echo.home(i);q.down=-1;q.n=0;q.last=-9;q.echo=null}
  // ---- where the slow place goes
  function spot(f,w){
    const o=f.target>=0?s.f[f.target]:null,look=Array.isArray(w.aim)?w.aim:f.ahead??null;let way=look,D=SLOW.near
    if(o&&!o.out&&!(o.within>=0)&&!friends(f,o)){const lead=add(o.x,o.v,SLOW.shows*.8),d=sub(lead,f.x),far=len(sub(o.x,f.x)),near=len(d)
      if(far<SLOW.far&&(!look||dot(unit(sub(o.x,f.x)),look)>SLOW.cone||far<14)){return add(f.x,unit(d,f.face),min(near,SLOW.far+20))}
      if(!look){way=unit(sub(o.x,f.x));D=60}}
    way??=f.face;for(let d=6;d<=D;d+=2)if(solid(add(f.x,way,d))){D=d;break}
    return add(f.x,way,D)
  }
  // What a hand that says stop is meant for: what flies at you first, then what is in the air where you look, then somebody.
  function meant(f,w){
    const o=f.target>=0?s.f[f.target]:null,ok=o&&!o.out&&!(o.within>=0)&&!friends(f,o)&&s.time-st[o.i].kept>HOLD.again&&len(sub(o.x,f.x))<HOLD.far,look=Array.isArray(w.aim)?w.aim:f.ahead??(o?unit(sub(o.x,f.x),f.face):f.face);let best=null,near=1e9
    const see=(x,v,more)=>{const d=sub(x,f.x),l=len(d),c=dot(d,look)/max(l,1e-6),comes=-dot(v,d)/max(l,1e-6);if(l>HOLD.far||l>5&&c<HOLD.cone&&!(comes>20&&c>.4))return;const n=l*(2-c)-(comes>20?40:0);if(n<near){near=n;best={x:[...x],...more}}}
    // Light first, because there is no time for it. One that is on its way is caught where it will be, and never behind you. One that somebody
    // is still drawing at you is caught by the open hand: the place stands before you, on their side, until it comes.
    const foes=i=>i!==f.i&&s.f[i]&&!friends(f,s.f[i]);let line=1e9
    for(const b of s.beams)if(!b.done&&!b.wait&&b.head>0&&foes(b.by)){const d=sub(f.x,b.from),t=dot(d,b.dir),l=t-b.head;if(l<4||l>HOLD.light||len(sub(d,b.dir.map(v=>v*t)))>14||l>=line)continue;line=l;best={x:add(b.from,b.dir,max(b.head,min(t-HOLD.hand,b.head+HOLD.sent*(HOLD.soon+HOLD.opens*.6)))),what:'beam',r:HOLD.r}}
    if(!best)for(const z of s.f)if(z.draw&&foes(z.i)&&!z.out&&(z.target===f.i||z.target<0||s.f.length<3)){const l=len(sub(z.x,f.x));if(l<HOLD.light&&l<line){line=l;best={x:add(f.x,unit(sub(z.x,f.x)),HOLD.hand),what:'beam',r:HOLD.r,from:z.i}}}
    if(best)return best
    for(const z of s.slabs)see(z.at,z.v,{what:'tower',r:max(HOLD.r,min(26,(z.tall??10)*.75))})
    const L=s.loose;for(let n=0;n<L.n;n++)if(L.mode[n]===0){const j=n*3,v=[L.v[j],L.v[j+1],L.v[j+2]];if(dot(v,v)>200)see([L.x[j],L.x[j+1],L.x[j+2]],v,{what:'stone',r:HOLD.r})}
    if(best&&(near<60||!ok))return best;return ok?{x:[...o.x],what:'body',of:o.i,r:HOLD.body}:null
  }
  // ---- what each one asks for. Called with the hands of this step, before anybody moves.
  function hands(u,dt){
    for(const f of s.f){const q=st[f.i];let w=u[f.i],ask=w.power;const over=s.phase!=='fight'||f.out
      if(q.round!==s.round){q.round=s.round;forget(q)}
      if(f.jumped===s.tick-1&&q.again!==BACK)forget(q) // somebody carried you to another place: that way is not yours
      if(ask==='slow'||ask==='hold'||ask==='again'){w=u[f.i]={...w,power:null}}else ask=null
      const held=T.places.some(p=>p.by!==f.i&&has(p,f)>.2&&p.stage===OPEN);let press=!!(w.jobs?.out||w.jobs?.dodge);const down=press;press=press&&!q.was&&f.charge>=FREE.least;q.was=down
      if(machine(f)){const m=mind(f,q,w,held,u);ask=ask??m.ask;press=press||m.press;w=u[f.i]}
      const now=echo.asks(f,q,w,ask==='again',over)
      // out of it
      q.k+=dt;const long=[0,q.runs,FREE.tired][q.shake],to=shake(q.shake,(q.k>=long?1:0)|(press?2:0)|(held?4:0))
      if(to!==q.shake){q.shake=to;q.k=0;if(to===1){const J=pay(f,FREE.cost);q.runs=FREE.runs*J/FREE.cost;say('slow',f.x,{by:f.i,part:'out',energy:J,to:T.places.find(p=>p.by!==f.i&&has(p,f)>.2)?.by??-1})}}
      put('slow','t',f,q,w,ask==='slow',over,dt);put('hold','h',f,q,w,ask==='hold',over,dt);back(f,q,u,now,over,dt)
    }
    T.on=T.places.length>0
    for(const f of s.f){const q=st[f.i];f.clock=q.again===BACK?0:q.shake===1||!T.on?1:mine(f)}
  }
  // Both kinds of slow place go through the same table. `is` and `t` are where this one keeps its stage and its time.
  function put(kind,t,f,q,w,asks,over,dt){
    const K=KIND[kind],is=q[kind];q[t]+=dt;const p=T.places.find(p=>p.by===f.i&&p.kind===kind&&p.stage<REST),long=[0,p&&p.of<0&&K.soon||K.shows,p?.of>=0?K.some:K.lasts,K.rest][is],free=f.down<=0&&!f.heldBy.length&&!(f.within>=0)&&q.again!==BACK
    let goal=null;if(asks&&is===READY&&free&&f.charge>=K.least)goal=kind==='slow'?{x:spot(f,w),r:SLOW.r}:meant(f,w)
    if(asks&&is===READY&&!goal)say(kind,f.x,{by:f.i,part:f.charge<K.least?'poor':free?'nothing':'wait'});else if(asks&&is===REST)say(kind,f.x,{by:f.i,part:'rests',left:K.rest-q[t]})
    const overNow=over||is===OPEN&&(p?.full||f.charge<=1e4||p?.of>=0&&st[p.of].shake===1)||f.within>=0
    let to=is,sustainedNow=false
    if(kind==='hold'){
      if(is===READY&&asks&&goal&&!overNow)q.holdDown=w.holding===true
      else if(is===SHOWS||is===OPEN)q.holdDown=q.holdDown&&w.holding===true
      else q.holdDown=false
      if(p)p.keeping=q.holdDown&&p.of<0
      const kindCode=p?(p.of>=0?4:(HOLD_KIND[p.what]??1)):0
      const guard=!(q.holdDown&&w.holding===true)?0:(free&&!overNow&&f.charge>1e4?2:1)
      const canKeep=is===OPEN&&hold_can_sustain(kindCode,guard)===1
      const cmd=is===READY?(asks&&goal&&!overNow?1:0):is===SHOWS?(overNow?5:q[t]>=long?3:0):is===OPEN?(overNow?5:asks?2:q[t]>=long?(canKeep?4:3):0):(q[t]>=long?3:0)
      sustainedNow=is===OPEN&&cmd===4
      to=hold_next(is,cmd)
      if(sustainedNow&&p)p.sustained=true
    }else{
      to=slow(is,(q[t]>=long?1:0)|(asks?2:0)|(goal?4:0)|(overNow?8:0))
    }
    if(to===is)return
    q[kind]=to;q[t]=0
    if(to===SHOWS){const J=pay(f,K.cost),x=goal.x;T.places.push({kind,by:f.i,at:x,of:goal.of??-1,what:goal.what??'',from:goal.from??-1,r:goal.r,k:K.k,stage:SHOWS,open:0,t:0,J,heavy:0,go:[...f.x],some:0,part:0,full:false,keeping:kind==='hold'&&q.holdDown&&!(goal.of>=0),sustained:false});say(kind,x,{by:f.i,to:goal.of??-1,what:goal.what??'',part:'shows',energy:J})}
    if(to===OPEN&&p){p.stage=OPEN;p.t=0;if(p.of>=0)st[p.of].kept=s.time;say(kind,p.at,{by:f.i,to:p.of,what:p.what,part:'open',energy:p.J})}
    if(to===REST&&p){p.stage=REST;p.t=0;p.keeping=false;p.sustained=false;if(kind==='hold')q.holdDown=false;say(kind,p.at,{by:f.i,to:p.of,what:p.what,part:'ends',energy:p.J})}
  }
  function back(f,q,u,asks,over,dt){
    q.a+=dt;let can=false,to_=-1;const far=echo.far(q),cost=AGAIN.cost*far/AGAIN.back
    if(asks&&q.again===READY){can=!busy(f)&&f.charge>=cost;if(can){to_=goal(f,q);can=to_>=0}if(!can)say('again',f.x,{by:f.i,part:f.charge<cost?'poor':'wait'})}
    else if(asks&&q.again===REST)say('again',f.x,{by:f.i,part:'rests',left:AGAIN.rest-q.a})
    const e=q.echo,done=q.again===BACK?q.a>=AGAIN.takes:q.again===BESIDE?!e||q.to+e.t>=q.from||s.time-q.to-e.t>ROWS/RATE-.2:q.a>=AGAIN.rest,to=again(q.again,(done?1:0)|(asks?2:0)|(can?4:0)|(over?8:0)),was=q.again
    if(to!==was){q.again=to;q.a=0
      if(to===BACK){echo.home(f.i);const J=pay(f,cost);q.from=s.time;q.to=to_;q.plates=0
        // The plates you can pay for: the last that broke is the first that comes home.
        const lost=f.chips.filter(c=>(c.fell??-9)>to_).sort((a,b)=>b.fell-a.fell||a.cell.y-b.cell.y||a.cell.x-b.cell.x||a.cell.z-b.cell.z),n=min(lost.length,Math.floor(f.charge/AGAIN.plate));for(let k=0;k<n;k++){const c=lost[k];c.way=[...c.x];c.due=(q.from-c.fell)/(q.from-to_);c.still=true}q.plates=n
        const K=n?pay(f,n*AGAIN.plate):0;f.act=null;f.guard=-1;f.draw=null;f.combo=0;say('again',f.x,{by:f.i,part:'back',energy:J+K,plates:n,into:at(q,to_).x,long:q.from-to_,late:far})}
      if(was===BACK)arrive(f,q,to)
      if(to===REST&&was===BESIDE&&e){say('again',e.x,{by:f.i,part:'gone'});q.echo=null}
      if(to===REST&&over)q.echo=null
    }
    if(q.again===BACK)u[f.i]={...u[f.i],move:[0,0,0],boost:false,stroke:null,guard:false,power:null,grab:null,throw:null,gather:false,jobs:null}
  }
  function arrive(f,q,to){
    if(f.out){loose(f);return}
    for(const c of [...f.chips])if(c.way)lands(f,c)
    const w=at(q,q.to);if(w&&!f.heldBy.length&&!(f.within>=0)){f.x=w.x;f.v=w.v;f.p=ofBody({mass:f.mass,v:w.v}).p;f.face=w.face;f.trail=[];f.was=null;f.down=0;f.wait=0;putSize(f,w.size)}
    if(to===BESIDE&&w){q.echo={t:0,x:[...f.x],off:[0,0,0],face:[...w.face],blow:0,to:-1,struck:0,is:w.is,shape:q.seed&1,mean:echo.list(),look:echo.list()};say('again',f.x,{by:f.i,part:'there',plates:q.plates,long:q.from-q.to})}
  }
  const loose=f=>{for(const c of f.chips)if(c.way){delete c.way;c.still=false}} // let go of on the way: they fall on
  function lands(f,c){const k=f.chips.indexOf(c);if(k>=0)f.chips.splice(k,1);f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);f.sore=max(0,f.sore-1)}
  // ---- after everybody moved
  function step(dt){
    for(const p of T.places){const K=KIND[p.kind];p.t+=dt;p.open=p.stage===OPEN?min(1,p.open+dt/K.opens):p.stage===REST?max(0,p.open-dt/K.shuts):0
      if(p.of>=0)p.at=[...s.f[p.of].x];else if(p.from>=0)waits(p);else if(p.what&&p.what!=='beam'&&(p.stage===SHOWS||p.stage===OPEN))follow(p,dt)
      if(p.stage===OPEN)drain(p,dt);if(p.open>0)load.stones(p,(1-p.k)*ease(p.open),dt)}
    if(T.on)for(const o of s.f)if((o.clock??1)<1&&!o.out&&!(o.within>=0)&&st[o.i].again!==BACK){let best=null,k=1;for(const p of T.places){const c=1-(1-p.k)*has(p,o);if(c<k){k=c;best=p}}if(best)load.takes(o,best,dt)}
    load.step(dt)
    if(T.places.some(p=>p.stage===REST&&p.open<=0))T.places=T.places.filter(p=>p.stage<REST||p.open>0)
    for(const f of s.f){const q=st[f.i];for(let k=f.chips.length-1;k>=0&&f.chips[k].fell===undefined;k--)f.chips[k].fell=s.time
      if(q.again===BACK)rewind(f,q)
      else if(s.phase==='fight'&&!f.out&&!(f.within>=0)&&s.time-q.last>=1/RATE-1e-9)write(f,q)
      echo.step(f,q,dt);if(q.again===BESIDE&&q.echo){const e=q.echo;fights(f,q,e,dt);for(const r of s.f)if(r!==f&&!r.out&&!(r.within>=0)&&!friends(f,r))echo.believes(r,f,e,dt)}
    }
  }
  // An open hand before you, for a light that somebody is still drawing. It goes with you until there is light in it, and then it stays there.
  function waits(p){
    if(p.stage===REST)return;if(s.beams.some(b=>!b.done&&b.by===p.from&&b.head>0&&len(sub(add(b.from,b.dir,b.head),p.at))<p.r)){p.from=-1;return}
    const f=s.f[p.by],o=s.f[p.from];p.at=add(f.x,unit(sub(o.x,f.x)),HOLD.hand)}
  // Until the hand closes, the ring stays on what it is meant for.
  function follow(p,dt){let near=p.stage===OPEN&&p.open>=1?p.r:30,x=null;const see=y=>{const l=len(sub(y,p.at));if(l<near){near=l;x=y}}
    if(p.what==='tower'){for(const z of s.slabs)see(z.at);if(!x&&p.stage===OPEN)for(let n=0;n<s.loose.n;n++)if(s.loose.mode[n]===0){const j=n*3,L=s.loose.x;see([L[j],L[j+1],L[j+2]])}}
    else for(let n=0;n<s.loose.n;n++)if(s.loose.mode[n]===0){const j=n*3,L=s.loose.x;see([L[j],L[j+1],L[j+2]])}
    if(x)p.at=[...x]}
  // Seconds changed times the energy in them.
  function drain(p,dt){
    const f=s.f[p.by],K=KIND[p.kind];let E=0;for(const o of s.f){if(o.out||o.within>=0)continue;const k=1-(o.clock??1);if(k>0&&has(p,o)>0)E+=.5*o.mass*dot(o.v,o.v)*k}
    if(p.of>=0){p.J+=pay(f,(K.leak+E*K.share)*dt);return}
    for(const b of s.beams)if(!b.done&&b.head>0){const k=in_(p,add(b.from,b.dir,b.head));if(k>0)E+=b.energy*(1-light(b))}
    if(s.tick%8===p.by%8){let H=0,W=0;const L=s.loose;for(let n=0;n<L.n;n++){const j=n*3,k=in_(p,[L.x[j],L.x[j+1],L.x[j+2]]);if(k>0)W+=weigh(L.id[n]&7)*k,H+=.5*weigh(L.id[n]&7)*(Math.pow(L.v[j],2)+Math.pow(L.v[j+1],2)+Math.pow(L.v[j+2],2))*k*(1-p.k)}for(const z of s.slabs){const k=in_(p,z.at);if(k>0)p.falls=1,H+=.5*(z.blocks.length*weigh(z.blocks[0]?.id&7||1))*dot(z.v,z.v)*k*(1-p.k)}p.heavy=H;p.some=min(1,W/400)+(p.falls??0);p.falls=0} // the loose stones together are like one more body, and a falling wall is one
    p.J+=pay(f,(K.leak+(E+p.heavy)*K.share)*dt)
  }
  // Back along your own way, and each plate is on you again at the moment it broke.
  function rewind(f,q){
    const u=min(1,q.a/AGAIN.takes),e=u*u*(3-2*u),w=at(q,q.from-(q.from-q.to)*e);if(!w)return
    f.x=w.x;f.v=w.v.map(v=>-v);f.p=ofBody({mass:f.mass,v:f.v}).p;f.face=w.face;f.down=0;putSize(f,w.size);if(f.trail.length)f.trail=[]
    for(let k=f.chips.length-1;k>=0;k--){const c=f.chips[k];if(!c.way)continue;const g=c.due>1e-6?min(1,e/c.due):1;if(g>=1){lands(f,c);q.home=s.tick;continue}const n=g*g;c.x=[0,1,2].map(j=>c.way[j]+(f.x[j]-c.way[j])*n)}
  }
  // The one you were. It goes your way once more, and where you struck it goes for whoever you mean now.
  function fights(f,q,e,dt){
    const k=bubble(e.x);e.t+=dt*k;e.was=[...e.x];const w=at(q,q.to+e.t);if(!w)return;const o=f.target>=0&&!friends(f,s.f[f.target])&&!s.f[f.target].out&&!(s.f[f.target].within>=0)?s.f[f.target]:null,base=w.x,begins=w.is&SWINGS&&!(e.is&SWINGS);e.is=w.is
    if(begins&&o&&e.struck<AGAIN.most&&len(sub(o.x,e.x))<AGAIN.sees&&e.blow<=0){e.blow=.6;e.to=o.i;e.shape^=1}
    if(e.blow>0&&o&&e.to===o.i){e.blow=max(0,e.blow-dt*k);const way=unit(sub(o.x,e.x),w.face),d=sub(add(add(o.x,way,-1.9),base,-1),e.off),l=len(d);e.off=add(e.off,unit(d),min(l,AGAIN.runs*dt*k));e.face=way;e.x=add(base,e.off)
      if(len(sub(o.x,e.x))<AGAIN.reach){e.blow=0;e.struck++;strikes(f,o,e,way)}}
    else{e.blow=0;e.off=e.off.map(v=>v*exp(-dt*k*4));e.x=add(base,e.off);e.face=unit(add(e.face,sub(w.face,e.face),1-exp(-dt*k*12)),w.face)}
    e.v=w.v
  }
  function strikes(f,o,e,way){
    const at_=add(e.x,way,1.4),faces=dot(unit(o.face),way)<.2
    if(o.guard>=0&&faces||o.fist?.dodge){e.off=add(e.off,way,-5);say('again',at_,{by:f.i,to:o.i,part:'turned'});return}
    const chips=chip(o,BITE*AGAIN.bite,e.x,f.i,'push');o.p=add(o.p,[way[0],way[1]+.15,way[2]],o.mass*(o.braced>s.time?3:9));say('again',at_,{by:f.i,to:o.i,part:'hit',shape:e.shape?'right':'left',energy:AGAIN.hit,chips})
  }
  // ---- a machine: it sees a slow place a third of a second late, as a person does, and goes out of it. It uses both, and not often.
  function mind(f,q,w,held,u){
    const soft=mild(f.i),out={ask:null,press:false};if(s.phase!=='fight'||f.out||f.within>=0)return out
    const p=T.places.find(p=>p.by!==f.i&&p.stage<REST&&!p.what&&len(sub(p.at,f.x))<p.r+3);if(!p&&held&&(q.sees+=STEP)>(soft?9:.3)){out.press=true;return out}q.sees=p?q.sees+STEP:0
    if(p&&q.sees>(soft?.75:.35)&&!f.act&&!f.hold&&!f.heldBy.length&&f.down<=0&&q.again!==BACK){let d=sub(f.x,p.at);if(d[1]<0)d[1]*=.3;u[f.i]={...w,move:unit(d,[0,1,0]),boost:true,gather:false};if(held&&q.sees>(soft?1.6:.8)&&roll(q)<.02)out.press=true}
    if(echo.minds(f,q)&&roll(q)<(soft?.01:.04))echo.goes(f,q)
    if((q.next-=STEP)>0)return out;q.next=.5+.7*roll(q);const o=f.target>=0?s.f[f.target]:null;if(!o||o.out||f.down>0||busy(f)||w.power)return out
    const far=len(sub(o.x,f.x)),r=roll(q),lost=f.chips.reduce((n,c)=>n+(s.time-(c.fell??-9)<AGAIN.back?1:0),0)
    if(q.again===READY&&lost>=18&&f.charge>AGAIN.cost*1.5&&r<(soft?.12:.4))out.ask='again'
    else if(q.hold===READY&&f.charge>HOLD.cost*3&&far<50&&r<(o.act?.live&&!f.act?soft?.04:.16:.012))out.ask='hold'
    else if(q.slow===READY&&f.charge>SLOW.cost*2.6&&far<70&&far>8&&r<(o.draw||o.act?.live?(soft?.12:.3):soft?.02:.06))out.ask='slow'
    return out
  }
  // The same fight in another arena. Ways and places are left behind there: three seconds ago you were in another world.
  function hand(to){if(!to)return;const Q=to.all();st.forEach((q,i)=>{const p=Q[i];if(!p)return;p.slow=q.slow===READY?READY:REST;p.t=q.slow===REST?q.t:0;p.hold=q.hold===READY?READY:REST;p.h=q.hold===REST?q.h:0;p.kept=-9;p.holdDown=false;q.holdDown=false;p.again=q.again===READY?READY:REST;p.a=q.again===REST?q.a:0;p.shake=0;p.k=0;p.seed=q.seed;forget(p);forget(q);q.slow=q.hold=q.again=READY;q.t=q.h=q.a=0});clear(true);to.clear();load.hand(to.load)}
  function clear(keep){for(const f of s.f)echo.home(f.i);if(keep!==true){load.home();T.walls=[]}T.places=[];T.on=false;for(const f of s.f){f.clock=1;const q=st[f.i];q.echo=null;q.down=-1;q.holdDown=false;echo.home(f.i);if(q.again===BACK){loose(f);q.again=REST;q.a=0}for(const c of f.chips)c.fell=-9}}
  return {load,sees:echo.sees,seen:echo.seen,may:echo.can,late:()=>{if(s.phase==='fight')load.hits();else if(s.phase==='mend'&&T.secs.hand.some(n=>n>0))load.home()},hands,step,place,bubble,body,light,hand,clear,goal:i=>goal(s.f[i],st[i]),on:()=>T.on||!!also&&s.wells?.length>0,at:(i,t)=>at(st[i],t),all:()=>st,places:()=>T.places,
    // What a button may say: ready, how much of the rest is over, and whether there is light enough.
    look(i){const q=st[i],f=s.f[i];if(!q)return null;return {slow:{stage:q.slow,ready:q.slow===READY&&f.charge>=SLOW.least,poor:f.charge<SLOW.least,share:q.slow===REST?q.t/SLOW.rest:q.slow===OPEN?1-q.t/SLOW.lasts:1},hold:{stage:q.hold,ready:q.hold===READY&&f.charge>=HOLD.least,poor:f.charge<HOLD.least,share:q.hold===REST?q.h/HOLD.rest:1,sustained:!!(q.hold===OPEN&&T.places.some(p=>p.by===i&&p.kind==='hold'&&p.stage===OPEN&&p.sustained))},echo:echo.look(i),again:{stage:q.again,ready:q.again===READY&&f.charge>=AGAIN.cost*echo.far(q)/AGAIN.back&&q.n>RATE*AGAIN.least,poor:f.charge<AGAIN.cost*echo.far(q)/AGAIN.back,share:q.again===REST?q.a/AGAIN.rest:1},clock:f.clock??1,held_:load.held(i),full:load.full(i),held:T.places.some(p=>p.by!==i&&has(p,f)>.2)}},
    print(mix,h){const m=v=>{h=mix(h,Math.round(v*1e3))};for(const p of T.places){m(p.stage);m(p.open);m((p.keeping?1:0)+(p.sustained?2:0));p.at.forEach(m)}for(const q of st){h=mix(h,q.seed);m(q.slow*64+q.hold*16+q.again*4+q.shake+(q.holdDown?256:0));m(q.t);m(q.h);m(q.a);if(q.echo){m(q.echo.t);q.echo.x.forEach(m)}}load.print(m);echo.print(m);return h}}
}
