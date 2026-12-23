// One fighter as the picture shows them. The true pose moves with the law on every step. The pose you see is held by the
// clock in beat.mjs, and skin, face, hair and cloth are worked out only when a new one is drawn.
// Rule: when a pose changes, where the smear goes, and where a lost plate lies. Mass: the skin, hair and cloth in flesh/.
import {makePuppet} from './flesh.mjs'
import {makeLoose} from './figure.mjs'
import {STEP} from './arena.mjs'
import {DRAW} from './clashes.mjs'
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {marks} from './flesh/sculpt.mjs'
import * as Beat from './beat.mjs'
import {dress,arms} from './fallen.mjs'
import {heft} from './things.mjs'
// Reading: how much of a master each fighter is drawn as. Nothing in the fight measures a player's skill yet, so both are drawn
// alike, a new pose every 5 steps, 24 a second. When the fight has such a number it goes in here.
export const MASTERY=1
// How a body looks to be doing: light gathers before a blow, and the lamps flare when it is thrown.
export const mood=f=>({glowing:f.act&&!f.act.live?.5:0,alarm:f.down>.12?.5:0})
// Where a hand that holds something belongs, in the world: on the near side of the chest it holds, or on the nearest block of the wall.
export function gripOf(s,i){
  const f=s.f[i],h=f.hold;if(!h)return null
  if(h.to>=0){const o=s.f[h.to],d=f.x.map((v,k)=>v-o.x[k]),l=Math.hypot(...d)||1;return o.x.map((v,k)=>v+d[k]/l*.45+(k===1?.35:0))}
  let best=null,near=Infinity;for(const b of h.piece?.blocks??[]){const p=b.o.map((v,k)=>v+h.piece.at[k]),l=Math.hypot(p[0]-f.x[0],p[1]-f.x[1],p[2]-f.x[2]);if(l<near){near=l;best=p}}return best
}
// How far into a beam somebody is: 0 no beam, up to 1 while the light is drawn in, past 1 while it is held, and further the harder they push.
export const bracing=f=>f.seam?1+Math.min(1,Math.max(0,((f.push??1)-.6)/1.1)):f.draw?Math.min(1,.15+.85*Math.max(0,f.draw.age)/DRAW):0
// Something that stood about, held over the head on both hands: where each hand goes, and how hard it is, 0 to 1. Null for everybody else.
export function bears(s,i){
  const f=s.f[i],q=f.hold?.piece;if(!q?.kind||!q.blocks.length)return null
  const right=[f.face[2],0,-f.face[0]],l=Math.hypot(right[0],right[2])||1,over=q.at[1]>f.x[1]+1.5;let p=[f.x[0],q.at[1]-1,f.x[2]]
  if(!over){let near=Infinity;for(const b of q.blocks){const w=b.o.map((v,k)=>v+q.at[k]),d=Math.hypot(w[0]-f.x[0],w[1]-f.x[1],w[2]-f.x[2]);if(d<near){near=d;p=w}}}
  const hand=k=>p.map((v,n)=>v+right[n]/l*k);return {a:hand(-.85),b:hand(.85),load:Math.min(1,Math.max(.12,heft(q.mass))+.25*Math.min(1,f.hold.force/16e5))}
}
// grip: the free hand stays on what it holds. Off unless asked for.
export function makePerson(i,full,{calm=false,mastery=MASTERY,grip=false}={}){
  let wish=null,wished=0 // a place the free hand goes to for a moment, though it holds nothing yet
  const p=makePuppet(i,full),off=makeLoose(full),clock=Beat.clock(),trail=Beat.ribbon(),{pose,rig}=p,head={at:[0,0,0],q:[0,0,0,1],up:marks(p.kind).eye[1],own:true},held={bone:Float64Array.from(pose.bone),hand:[0,0,0],tip:[0,0,0]},shape={}
  let fresh=true,owed=0,bearing=false
  const cut=()=>Object.assign(clock,Beat.clock())
  return Object.assign(p,{clock,cut,holds:off.holds,head, // head: where the eyes are, for the light they throw (eyes.mjs)
    // After each step of the law. True when the pose is new.
    reach(at,seconds=.28){wish=at;wished=seconds},
    follow(s,i,input,foe=s.f[1-i]){
      const f=s.f[i],dt=STEP*s.pace;const lift=bears(s,i);let at=grip&&!lift?gripOf(s,i):null;bearing=!!lift;if(wished>0){wished-=dt;at??=wish}pose.step(f,{dt,foe,glowing:mood(f).glowing,brace:bracing(f),...(at?{reach:{a:at}}:null),...(f.arms?arms(s,f):null),...(lift?{reach:{a:lift.a,b:lift.b},load:lift.load}:null)});owed+=dt;trail.put(s.tick,pose.hand,pose.tip)
      const now=Beat.follow(clock,s,i,{mastery,input,turn:[...pose.q]});if(!now&&!calm)return false
      held.bone.set(pose.bone);for(let k=0;k<3;k++){held.hand[k]=pose.hand[k];held.tip[k]=pose.tip[k]}fresh=true;return true
    },
    // Once a picture, at the place the picture has for the body.
    draw(view,f,x,{dt=0,time=0,foe=null}={}){
      Object.assign(shape,f);shape.x=x;const m=mood(f),pieces=off.step(shape)
      if(fresh)rig.step(held,shape,{dt:owed,time,foe,full,pieces,...(bearing?{stow:1}:null)});else rig.wear(held.bone,shape,{time,full,pieces})
      if(fresh){fresh=false;owed=0}
      if(f.arms)p.wields=dress(rig,f)
      for(let k=0;k<3;k++){p.hand[k]=x[k]+held.hand[k];p.tip[k]=x[k]+held.tip[k];p.at[k]=x[k]}
      const h=SLOTS.head*BONE,g=SLOTS.knuckleA*BONE;for(let k=0;k<3;k++)p.palm[k]=rig.bones[g+k];for(let k=0;k<3;k++)head.at[k]=x[k]+rig.bones[h+k];for(let k=0;k<4;k++)head.q[k]=rig.bones[h+4+k]
      p.fill(f,dt);p.glow=m.glowing;p.alarm=m.alarm;view?.flesh?.put?.(p)
    },
    // The light a blade leaves between two drawn poses, along the way it truly went. Places are from the body. `k` is how bright, 0 to 1.
    smear(){
      if(clock.tick<0)return [];const l=Beat.look(clock,calm);if(!l.smear)return []
      const way=trail.along(l.smear.from,l.smear.to),out=[],lay=(points,wide,short,sort)=>{const all=[...Beat.stitch(points,wide,short)];all.forEach((s,i)=>{const t=(i+1)/all.length // 1 where the blade is now, and thinner and fainter the longer ago it was there
        out.push({a:s.a,b:s.b,wide:wide*(.22+.78*t),sort,k:s.k*l.smear.ink*t*t})})}
      lay(way.map(w=>w.tip),.24,.7,4);lay(way.map(w=>w.hand.map((v,k)=>v+(w.tip[k]-v)*.55)),.6,.3,0);return out
    }})
}
// Everyone in a fight, after a step of the law. Two clocks that both hold draw closer as far as `pull` says, 0 to 1. Foes have none.
export function follow(people,s,inputs,pull=()=>0){
  const took=people.map((p,i)=>p.follow(s,i,inputs[i]??null))
  for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)Beat.pull(people[i].clock,people[j].clock,pull(i,j))
  return took
}
