// Somebody who stands there is not a statue. A flash or a boom near them: first the head goes to it, then the shoulders, they duck a little if
// it was close, look for a moment and turn back to what they were at. The light is seen at once, the sound comes at its own speed. Whoever is
// busy does not look round, and nobody jumps at every bang: after one they have had enough for a while. Picture only.
import {known,hypot} from './behind.mjs'
import {FIRST,RULES,slide} from './first.mjs'
const {min,max,exp,sin,cos,atan2,abs,PI}=Math,TAU=2*PI
const soft=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)},wrap=a=>a-TAU*Math.floor((a+PI)/TAU),own=(i,k)=>{const x=sin((i*5.31+k*2.17+.9)*12.9898)*43758.5453;return x-Math.floor(x)}
/** How far one hears each of them, metres: [seen, heard]. */
export const LOUD={crash:[60,130],slam:[70,150],break:[60,110],collapse:[140,260],crumble:[70,120],topple:[90,160],sonic:[90,240],burn:[80,80],splash:[40,70],out:[90,140],win:[0,300],hit:[60,60],land:[25,45],throw:[45,40],beam:[140,120]}
const minds=new WeakMap(),idle=Object.freeze({head:0,chest:0,duck:0,up:0,at:null})
/** Where their attention is: head and chest are turns out of where they face (radians), up is the head's lift, duck 0 to 1. face: that way as an angle. Once for each picture. */
export function notice(f,x,t,face){
  const k=known(f);if(!FIRST.on||!k||RULES.upto<6)return idle
  let m=minds.get(f);if(!m)minds.set(f,m={t:-1,last:-1,next:null,at:null,since:-9,till:-9,rest:0,head:0,chest:0,duck:0,up:0,hard:0})
  if(m.t===t)return m
  const dt=m.t<0||t<m.t||t-m.t>.25?0:t-m.t;m.t=t
  const free=!f.out&&!(f.down>0)&&!f.act&&!f.hold&&!f.draw&&!f.heldBy?.length&&!(f.within>=0)&&hypot(...f.v)<16
  for(const e of k.loud){if(e.n<=m.last)continue;m.last=e.n;if(!free||t<m.rest||m.next)continue
    const r=LOUD[e.type],d=hypot(e.at[0]-x[0],e.at[1]-x[1],e.at[2]-x[2]);if(!r||d<1.2)continue
    const seen=d<r[0]&&abs(wrap(atan2(e.at[0]-x[0],e.at[2]-x[2])-face))<1.9,heard=d<r[1];if(!seen&&!heard)continue
    m.next={at:e.at,hard:1-d/max(r[0],r[1]),go:e.time+(seen?0:d/343)+.13+.09*own(f.i,e.n%7)}}
  if(m.next&&t>=m.next.go){m.at=m.next.at;m.hard=m.next.hard;m.since=t;m.till=t+.45+.6*own(f.i,3)+.5*m.hard;m.rest=m.till+1.4+2.2*own(f.i,5);m.next=null}
  if(!free)m.till=min(m.till,t)
  const on=m.at&&t<m.till?1:0,u=t-m.since;let yaw=0,lift=0;if(m.at){yaw=wrap(atan2(m.at[0]-x[0],m.at[2]-x[2])-face);lift=atan2(m.at[1]-x[1]-1.3,hypot(m.at[0]-x[0],m.at[2]-x[2])||1)}
  const go=(v,to,q)=>v+(to-v)*(1-exp(-dt*q)),cap=(a,b)=>max(-b,min(b,a))
  m.head=go(m.head,on*cap(yaw,1.25),on?15:6);m.up=go(m.up,on*cap(lift,.7),on?13:6)
  m.chest=go(m.chest,on&&u>.12?cap(yaw,1.5)*.36:0,on?8:4.5);m.duck=go(m.duck,on&&u<.22?soft(.35,.95,m.hard):0,on?20:5)
  return m
}
const round=(p,o,c,s)=>{const x=p.x-o.x,z=p.z-o.z;p.x=o.x+x*c+z*s;p.z=o.z+z*c-x*s}
/** The shoulders turn round the hips and the whole of the upper body sinks a little. Lengths stay. */
export function turnTo(r,m,{s=1,calm=1}={}){
  if(abs(m.chest)<.005&&m.duck<.01)return false
  const o=r.belt,c=cos(m.chest*calm),q=sin(m.chest*calm),down=-.10*m.duck*s*calm,every=p=>{round(p,o,c,q);if(down)slide(p,0,down,0)}
  // The hips go with the shoulders when they duck; the feet stay, the knees give.
  for(const p of [r.chest,r.neck,r.top])every(p);for(const a of r.arms){every(a.base);every(a.joint);every(a.hand)}for(const b of r.beams){every(b.base);every(b.tip)}
  if(down){slide(o,0,down,0);for(const l of r.feet)slide(l.hip,0,down,0)}
  return !!down
}
