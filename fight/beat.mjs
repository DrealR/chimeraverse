// The pose clock. A film-maker's trick told as physics: the body always moves
// on every step, but the pose we draw is held. A learner holds it longer than a
// master, and two who work together come to change it on the same step.
//
// Two dials, never one. Rate is how long a pose is held, and shows skill. Step
// is whether two bodies change pose at the same moment, and shows togetherness.
//
// Rule: everything here. It only looks on. Nothing in this file can move a body,
// delay an order or change what a blow does.
import {count,apart} from './beat/laws.mjs'
import {cosine,TAU} from './sides.mjs'
export const STEPS=120,CRUISING=12 // steps in a second, and the speed in m/s under which a quiet body is at rest
const {floor,sqrt,abs,min,max,round}=Math
const real=(x,lo,hi,what)=>{if(typeof x!=='number'||!(x>=lo&&x<=hi))throw new RangeError(`${what} must be a number from ${lo} to ${hi}`);return x}
const KINDS=Object.freeze(['fly','act','guard','thrown','gather','lean'])
const known=kind=>{if(!KINDS.includes(kind))throw new RangeError('a moment is one of '+KINDS.join(', '));return kind}

// A pose is held 15, 10 or 5 steps by skill. A body at rest, or thrown, is never held.
export function hold({mastery,speed,kind}){
  real(mastery,0,1,'mastery');real(speed,0,1e6,'speed');known(kind)
  return count(floor(mastery*255),kind==='thrown'?3:kind==='fly'?speed<CRUISING?0:1:2)
}

export const OPEN=5,TURN=.5 // after an order the pose is new every step for this many steps, and how far a stick turns before it is one
export const WHIRL=.8660254037844387 // the cosine of 30 degrees. A body turned 60 degrees from its held pose lets go of it
const KEEP=5,LONG=20,BEATS=16 // steps a contact stays marked, the most steps a smear covers, and how many of its own beats a clock remembers
const whole=tick=>{if(!Number.isSafeInteger(tick)||tick<0)throw new RangeError('a step is a whole number');return tick}
const triple=v=>{if(!Array.isArray(v)||v.length!==3)throw new RangeError('a direction is three numbers');for(const x of v)real(x,-1e3,1e3,'a direction');return v}
const four=q=>{if(!Array.isArray(q)||q.length!==4)throw new RangeError('a turn is four numbers');for(const x of q)real(x,-1.001,1.001,'a turn')}
const gap=(a,b)=>sqrt(Math.pow((a[0]-b[0]),2)+Math.pow((a[1]-b[1]),2)+Math.pow((a[2]-b[2]),2))
// One body's clock, as plain data. `shown` is the step whose pose is drawn now, `before` the one drawn before it.
export const clock=()=>({tick:-1,kind:'fly',hold:0,shown:0,before:0,open:0,next:0,why:'start',ask:[0,0,0],boost:false,turn:null,root:0,own:[],marks:[]})

// Call once a step. A contact, an order or a new moment starts the count again on that very step. So does
// a body that has whipped round, because a pose held through that would look the wrong way: `turn` is the
// way the drawn body is turned now, as four numbers.
// True means the pose is new: copy it now. False means keep drawing the one from `shown`.
export function beat(c,{tick,mastery,speed,kind,contact=false,order=false,ask=null,boost=false,turn=null}){
  whole(tick);const steps=hold({mastery,speed,kind});if(ask!==null)triple(ask);if(turn!==null)four(turn)
  if(tick===c.tick)return false
  const first=c.tick<0||tick<c.tick;if(first)Object.assign(c,clock(),{before:tick,shown:tick})
  c.tick=tick;c.marks=c.marks.filter(m=>tick-m<KEEP);if(contact)c.marks.push(tick)
  const turned=ask!==null&&(!!boost!==c.boost||gap(ask,c.ask)>TURN),moved=!first&&kind!==c.kind
  let why=null
  if(first)why='start'
  else if(order||turned||moved&&!contact)why='order'
  else if(contact)why='contact'
  else if(c.hold===0)why=steps?'start':'free'
  else if(tick>=c.next)why='count'
  else if(tick<=c.open)why='open'
  else if(turn!==null&&c.turn!==null&&abs(turn[0]*c.turn[0]+turn[1]*c.turn[1]+turn[2]*c.turn[2]+turn[3]*c.turn[3])<WHIRL)why='turn'
  c.kind=kind;if(!why)return false
  if(first)c.before=tick;else if(why==='contact'||tick>c.open||c.marks.includes(c.shown))c.before=c.shown // while it answers an order the smear keeps its start, unless a blow came between
  c.shown=tick;if(ask!==null){c.ask=[...ask];c.boost=!!boost}c.turn=turn&&[...turn]
  if(why!=='open'){
    const last=c.own.at(-1)
    if(why==='count'){c.own.push([tick,c.hold,c.root,0]);if(c.own.length>BEATS)c.own.shift()}else{c.root=tick;if(last&&!last[3])last[3]=tick} // a beat knows the restart before it and the one after
    c.why=why;c.hold=steps;c.next=tick+steps;c.open=why==='order'?tick+OPEN:max(c.open,tick)
  }
  return true
}

// What to draw now. `pose` is the step whose pose is drawn. `smear` is the stretch of true steps
// between the last pose and this one, and it stops one step short of a contact. While a body answers an
// order it reaches back to the pose the order broke, because that is where the fastest part of a blow is. `contact` stays up
// long enough for one frame of any screen from 24 a second. Calm drawing moves the pose every step.
export function look(c,calm=false){
  const contact=c.marks.at(-1)??null,age=c.tick-c.shown
  if(calm)return {pose:c.tick,smear:null,contact}
  const to=c.marks.includes(c.shown)?c.shown-1:c.shown,from=max(c.before,to-LONG)
  return {pose:c.shown,smear:age<KEEP&&to>from?{from,to,ink:1-age/KEEP}:null,contact}
}

const KEPT=24 // the longest smear, and the steps it takes to fade
// Where a hand and a blade truly were. The smear is drawn through these points, not across a straight line.
export function ribbon(){
  const x=new Float64Array(KEPT*6),at=new Array(KEPT).fill(-1);let last=-1
  return {
    put(tick,hand,tip){
      whole(tick);for(const p of [hand,tip]){if(!Array.isArray(p)||p.length!==3)throw new RangeError('a point is three numbers');for(const v of p)real(v,-1e7,1e7,'a point')}
      if(tick<last)at.fill(-1);last=tick;const n=tick%KEPT;at[n]=tick;x.set(hand,n*6);x.set(tip,n*6+3)
    },
    along(from,to){
      whole(from);whole(to);const out=[]
      for(let t=from>last-KEPT?from:last-KEPT+1;t<=to&&t<=last;t++){const n=t%KEPT;if(t>=0&&at[n]===t)out.push({tick:t,hand:[...x.subarray(n*6,n*6+3)],tip:[...x.subarray(n*6+3,n*6+6)]})}
      return out
    }
  }
}

// Pieces of light add up where they touch, so each piece of a smear stops `short` of the joint, counted in
// widths. The smaller that gap, the shorter a piece may be. `k` says how near the blade a piece is, 0 to 1.
export function stitch(path,wide,short){
  if(!Array.isArray(path)||path.length>KEPT)throw new RangeError('a path is a short list of points');for(const p of path){if(!Array.isArray(p)||p.length!==3)throw new RangeError('a point is three numbers');for(const v of p)real(v,-1e7,1e7,'a point')}
  real(wide,1e-3,1e3,'a width');real(short,0,1,'a gap')
  const keep=path.length?[0]:[],end=path.length-1,away=(k,j)=>gap(path[k],path[j]);for(let k=1;k<=end;k++)if(away(k,keep.at(-1))>=(1+2*short)*wide)keep.push(k)
  if(end>0&&keep.at(-1)!==end){if(keep.length>1)keep.pop();if(away(end,keep.at(-1))>1e-6)keep.push(end)} // the last piece always ends at the blade
  return keep.slice(1).map((n,i)=>{const a=path[keep[i]],b=path[n],cut=min(short*wide/away(n,keep[i]),.3),at=u=>a.map((v,j)=>v+(b[j]-v)*u)
    return {a:i?at(cut):[...a],b:n===end?[...b]:at(1-cut),k:n/end}})
}

// Poses drawn in a second. This is the dial of skill, and nothing but skill.
export const rate=c=>STEPS/(c.hold||1)

// ------------------------------------------------------------- a bond is made of work
export const HALF=1e7 // joules each has to spend for the other before the bond is half whole
export const bond=()=>({pots:[0,0],shared:0})
// Work is energy one body spent and nobody still holds. Only what both have matched is shared.
export function work(b,by,joules,kept=0){
  if(by!==0&&by!==1)throw new RangeError('a bond has two sides, 0 and 1');real(joules,0,1e15,'joules');real(kept,0,joules,'what was kept')
  b.pots[by]+=joules-kept;const both=min(...b.pots);b.pots[0]-=both;b.pots[1]-=both;b.shared+=both
}
// A blow between the two undoes as much as it carried. Do not call it for practice.
export function hurt(b,joules){b.shared=max(0,b.shared-real(joules,0,1e15,'joules'))}
// How far two have become one, from 0 to 1. It only nears 1, and never needs a power or a root.
export const we=b=>b.shared/(b.shared+HALF)

// ------------------------------------------------------------- two clocks
const common=(h,k)=>h===k?h:5 // the longest beat that 5, 10 and 15 steps share
// Call once a step, after both beats. The gap two clocks keep closes as their bond grows. Too far apart,
// the later one hurries. Too near for the bond they have, the earlier one hurries. Nobody ever waits.
export function pull(a,b,bonded){
  real(bonded,0,1,'a bond');if(!a.hold||!b.hold||a.tick!==b.tick||a.shown!==a.tick&&b.shown!==b.tick)return
  const m=common(a.hold,b.hold),far=((b.next-a.next)%m+m)%m,off=far>m/2?far-m:far,more=abs(off)-apart(m,floor(bonded*255))
  const c=(more>0)===(off>0)?b:a,by=abs(more);if(by&&c.next-by>c.tick)c.next-=by
}
const MEMORY=1200,ENOUGH=6 // steps a beat still counts for, and how many beats prove something
// Are these two in step? 0 to 1. It reads only the beats each kept by its own count, so a blow or an
// order that moves both at once proves nothing. Each beat is set against the other's nearest one, at most
// half a beat away, and only if neither clock was started again between the two. How long either one
// holds a pose does not matter.
export function together(a,b){
  const now=max(a.tick,b.tick),live=c=>c.own.filter(([t])=>now-t<=MEMORY),A=live(a),B=live(b);let sum=0,n=0
  for(const [P,Q] of [[A,B],[B,A]])for(const p of P){
    let q=null;for(const o of Q)if(!q||abs(o[0]-p[0])<abs(q[0]-p[0]))q=o
    if(!q||2*abs(q[0]-p[0])>q[1])continue
    const [first,later]=p[0]<q[0]?[p,q]:[q,p];if(later[2]>=first[0]||first[3]&&first[3]<later[0])continue
    const m=common(p[1],q[1]);sum+=cosine((later[0]-first[0])%m/m*TAU);n++
  }
  return n?round(max(0,sum/n)*min(1,n/ENOUGH)*1e6)/1e6:0
}

// ------------------------------------------------------------- reading a real fight
// Whom each event touches. A duel's events name only the one who did it. A crowd's name both.
const BOTH=['hit','spring','soak','clash','win','grab','seam-open','seam-reached','seam-burst'],OWN=['crash','splash','mirror'],DONE_TO=['burn','pelt','slam','drive','fling'],ORDER=['swing','rush','guard','beam','well','hurl','step','arrive','reach','tear','fling','slip'],PULLED=30
const touches=(e,i,x)=>BOTH.includes(e.type)?e.to===undefined||e.by===i||e.to===i:OWN.includes(e.type)?e.by===i:DONE_TO.includes(e.type)?e.to===undefined?e.by!==i:e.to===i:e.type==='bump'?e.a===i||e.to===i:e.type==='collapse'&&gap(e.at,x)<PULLED
// Call once after each arena step. `input` is what this player pressed, or nothing for a mind. `turn` is how
// the body is drawn turned, which leans with speed and so is not the arrow the fight calls its face. It only
// reads: an order the fight refused changes nothing here either, because nothing in the world changed. A body
// in a foe's hands is not posing, it is being moved, so it counts as thrown. A friend's hands leave it its own time.
// Drawing a beam is an act. So are leaning on a lock and gathering light, but each is a moment of its own, so the
// clock starts again even when a body goes straight from one to the next. All are held by skill: a learner who stood
// still to gather, and was drawn on every step, would pass for a master. A body that goes down was struck, whether
// or not anyone said so.
export function follow(c,s,i,{mastery,input=null,turn=null}){
  const f=s.f[i],m=input?.move,good=Array.isArray(m)&&m.length===3&&m.every(Number.isFinite),l=good?sqrt(Math.pow(m[0],2)+Math.pow(m[1],2)+Math.pow(m[2],2)):0
  const down=f.down>0,taken=f.heldBy?.some(k=>s.f[k].side!==f.side);let contact=down&&c.tick>=0&&c.kind!=='thrown',order=false;for(const e of s.events){if(touches(e,i,f.x))contact=true;if(e.by===i&&ORDER.includes(e.type))order=true}
  return beat(c,{tick:s.tick,mastery,speed:sqrt(Math.pow(f.v[0],2)+Math.pow(f.v[1],2)+Math.pow(f.v[2],2)),kind:down||taken?'thrown':f.guard>=0?'guard':f.seam?'lean':f.act||f.draw?'act':f.gather?'gather':'fly',contact,order,
    ask:input&&typeof input==='object'?good?l>1?m.map(v=>v/l):[...m]:[0,0,0]:null,boost:input?.boost===true,turn})
}
