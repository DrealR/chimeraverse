// One fighter as the picture shows them. The true pose moves with the law on every step. The pose you see is held by the
// clock in beat.mjs, and skin, face, hair and cloth are worked out only when a new one is drawn.
// Rule: when a pose changes, where the smear goes, and where a lost plate lies. Mass: the skin, hair and cloth in flesh/.
import {makePuppet} from './flesh.mjs'
import {freeInFlight} from './games/harbor/free-air.mjs'
import {makeLoose} from './figure.mjs'
import {STEP} from './arena.mjs'
import {DRAW} from './clashes.mjs'
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {cups,dimmed} from './pour.page.mjs'
import {marks} from './flesh/sculpt.mjs'
import * as Beat from './beat.mjs'
import {dress,arms} from './fallen.mjs'
import {heft} from './things.mjs'
import {makeFlow} from './flow.mjs'
import {makeKneel} from './liftoff.pose.mjs'
import {makeRun} from './run.mjs'
import {BONES,rest} from './pose.mjs'
import {OPEN} from './flesh/kin.mjs'
import {sizeOf} from './size.mjs'
import {looks,makeNod} from './ahead.mjs'
import {makePath,makeJelly,swell,put} from './size.view.mjs'
import {wrapOf} from './flesh/wraps/rule.mjs'
import {eager,front} from './own-bodies/first.mjs'
import {ownWay} from './own-bodies/people.mjs'
const CLIMB=60 // Reading: m/s of wind a body feels between two worlds, where the sky travels with it and its own speed says nothing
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
export function makePerson(i,full,{calm=false,mastery=MASTERY,grip=false,kind,flow:flowing=true,run:running=true,airborne=false}={}){
  let wish=null,wished=0 // a place the free hand goes to for a moment, though it holds nothing yet
  const p=makePuppet(i,full,kind),off=makeLoose(full),clock=Beat.clock(),trail=Beat.ribbon(),{pose,rig}=p,head={at:[0,0,0],q:[0,0,0,1],up:marks(p.kind).eye[1],own:true},held={bone:Float64Array.from(pose.bone),hand:[0,0,0],tip:[0,0,0]},shape={},open=OPEN.includes(p.kind)
  // One slow wave through the whole body, laid over its true pose (flow.mjs). `flow:false` leaves the pose as it is.
  const flow=flowing?makeFlow(Object.fromEntries(Object.entries(rest(p.kind)).map(([b,r])=>[b,r.at])),{seed:i+1,name:p.kind,calm,armed:[false,!open]}):null
  // On its feet: strides, the lean, the arms, and feet that stay where they stand (run.mjs). Laid over the wave.
  const walks=flowing&&running?makeRun(Object.fromEntries(Object.entries(rest(p.kind)).map(([b,r])=>[b,r.at])),{kind:p.kind,calm,armed:[false,!open]}):null
  // Knees that load, a body that goes, one knee and one hand on the ground (liftoff.pose.mjs). Laid over the run.
  const kneels=walks?makeKneel(Object.fromEntries(Object.entries(rest(p.kind)).map(([b,r])=>[b,r.at])),{calm,armed:[false,!open]}):null
  // How large they are: worked out in their own measure, and drawn as large as the law says (size.view.mjs). At their own size none of it is asked.
  const path=makePath(),jelly=makeJelly({calm}),raw=new Float32Array(p.rig.bones.length);let was=1,now1=1,wob=0,stood=1,grown=false
  p.size=1
  const nod=makeNod();let own_=false // whether the drawn body looks its own way, not at anybody (ahead.mjs)
  let fresh=true,owed=0,bearing=false,drawn=0
  const cut=()=>Object.assign(clock,Beat.clock()),near_=q=>path.on&&q.reach?{...q,reach:Object.fromEntries(Object.entries(q.reach).map(([k,v])=>[k,path.at(v)]))}:q
  return Object.assign(p,{clock,cut,holds:off.holds,steps:walks?.steps,walks,head, // head: where the eyes are, for the light they throw (eyes.mjs)
    // After each step of the law. True when the pose is new.
    reach(at,seconds=.28){wish=at;wished=seconds},
    follow(s,i,input,foe=s.f.length>2?s.f[s.f[i].target]??null:s.f[1-i]){
      const F=eager(s.f[i],true),dt=STEP*s.pace;was=now1;now1=sizeOf(F);stood+=((F.onFoot?1:0)-stood)*(1-Math.exp(-dt/.09));path.step(F,foe,now1,dt,s.tick);const f=path.g,own=path.f;foe=path.foe;{const at=looks(s,f,foe);own_=!at&&!!foe;foe=at;nod.step(f,{dt,own:!at,air:s.climb?.mode?.[i]==='air'})}
      let lift=bears(s,i);if(lift&&path.on){const m=lift.a.map((v,k)=>(v+lift.b[k])/2),c=path.at(m);lift={...lift,a:c.map((v,k)=>v+lift.a[k]-m[k]),b:c.map((v,k)=>v+lift.b[k]-m[k])}}lift??=cups(f);let at=grip&&!lift?path.at(gripOf(s,i)):null;bearing=!!lift;if(wished>0){wished-=dt;at??=path.at(wish)}pose.step(f,{dt,foe:front(s.f[i],f,foe,s.time),glowing:mood(f).glowing,brace:bracing(f),...(at?{reach:{a:at}}:null),...(f.arms?near_(arms(s,f)):null),...(lift?{reach:{a:lift.a,b:lift.b},load:lift.load}:null)});owed+=dt
      let now_=pose;p.wrap=wrapOf(s,i);if(flow){const a=f.arms;flow.step(f,{tick:s.tick,dt,of:s,busy:!!at||!!lift||a?.calls>=0,stream:s.aloft?CLIMB:0});now_=flow.lay(pose.bone,pose.q,{left:!!a&&a.holds[1]>=0,...(a?{armed:[a.holds[1]>=0,a.holds[0]>=0]}:null)})}
      if(walks){const a=f.arms,left=!!a&&a.holds[1]>=0;walks.step(own,{tick:s.tick,dt,of:s,bones:now_.bone,q:pose.q,foe,busy:!!at||!!lift,left,...(a?{armed:[a.holds[1]>=0,a.holds[0]>=0]}:null)});now_=walks.lay(now_,{left});path.told(walks.steps,F,now1,s.tick);if(!at&&!lift){kneels.step(own,{tick:s.tick,dt,of:s});now_=kneels.lay(now_,pose.q,{left,...(a?{armed:[a.holds[1]>=0,a.holds[0]>=0]}:null)})}else kneels.look.on=false}
      trail.put(s.tick,now_.hand,now_.tip)
      const now=Beat.follow(clock,s,i,{mastery,input,turn:[...pose.q]})
      // Rule: a blow, a guard and a run are held between beats. Flying is not: water does not tick. The clock counts on all the same, and the answer is still whether it struck.
      const drifting=airborne&&!calm&&!!flow&&freeInFlight(F,!!at||!!lift||F.arms?.calls>=0||s.aloft||clock.marks.at(-1)>=s.tick-3)
      const streams=drifting||!!flow&&clock.kind==='fly'&&!f.onFoot;if(!now&&!calm&&!streams&&!walks?.look.on&&!kneels?.look.on)return false // a run neither: between two beats the ground goes on under a foot that stands
      held.bone.set(now_.bone);nod.lay(held.bone);for(let k=0;k<3;k++){held.hand[k]=now_.hand[k];held.tip[k]=now_.tip[k]}if(flow){held.fingers=flow.look.fingers;held.toes=flow.look.toes};held.legs=walks?.look.legs??0;if(walks?.look.on&&now_.look){held.toes=now_.look.toes;held.fingers=now_.look.fingers}
      ownWay(held,s.f[i],s.time,{busy:!!at||!!lift,calm})
      fresh=true;drawn=s.tick;return now||calm
    },
    // Once a picture, at the place the picture has for the body.
    draw(view,f,x,{dt=0,time=0,foe=null,part=1}={}){
      const K=p.size=f.i===i&&part<1?was+(sizeOf(f)-was)*part:sizeOf(f),X=path.x(x,f,sizeOf(f));wob=jelly.step(K,dt)
      if(grown){rig.bones.set(raw);grown=false}
      if(own_)foe=null // the eyes as well
      Object.assign(shape,f);shape.x=x;const m=mood(f);let pieces=off.step(shape);if(path.on){shape.x=X;shape.v=path.g.v;pieces=path.plates(pieces,x,shape,K);if(foe)foe=path.foe??foe}
      if(walks?.look.on){walks.fit(held.bone,X);kneels.fit(held.bone)}
      if(fresh)rig.step(held,shape,{dt:owed,time,foe,full,pieces,...(bearing?{stow:1}:null)});else rig.wear(held.bone,shape,{time,full,pieces})
      if(fresh){fresh=false;owed=0}
      if(f.arms)p.wields=dress(rig,f)
      if(p.ware)rig.bones[SLOTS.hilt*BONE+3]=rig.bones[SLOTS.blade*BONE+3]=0 // no hilt: another thing lies in this hand
      if(K!==1||wob!==0){raw.set(rig.bones);grown=true;swell(rig.bones,K,wob,stood,BONE)}
      const hand_=put(held.hand,K,wob,stood),tip_=put(held.tip,K,wob,stood);for(let k=0;k<3;k++){p.hand[k]=x[k]+hand_[k];p.tip[k]=x[k]+tip_[k];p.at[k]=x[k]}
      const h=SLOTS.head*BONE,g=SLOTS.knuckleA*BONE;for(let k=0;k<3;k++)p.palm[k]=rig.bones[g+k];for(let k=0;k<3;k++)head.at[k]=x[k]+rig.bones[h+k];for(let k=0;k<4;k++)head.q[k]=rig.bones[h+4+k]
      p.fill(dimmed(f),dt);p.glow=m.glowing;p.alarm=m.alarm;view?.flesh?.put?.(p)
    },
    // The light a blade leaves between two drawn poses, along the way it truly went. Places are from the body. `k` is how bright, 0 to 1.
    smear(){
      if(clock.tick<0)return [];const l=Beat.look(clock,calm);if(!l.smear)return []
      const way=trail.along(l.smear.from,flow&&clock.kind==='fly'&&drawn>l.smear.to+1?drawn:l.smear.to),out=[],lay=(points,wide,short,sort)=>{const all=[...Beat.stitch(points,wide,short)];all.forEach((s,i)=>{const t=(i+1)/all.length // 1 where the blade is now, and thinner and fainter the longer ago it was there
        out.push({a:put(s.a,p.size,wob,stood),b:put(s.b,p.size,wob,stood),wide:p.size*wide*(.22+.78*t),sort,k:s.k*l.smear.ink*t*t})})}
      lay(way.map(w=>w.tip),.24,.7,4);lay(way.map(w=>w.hand.map((v,k)=>v+(w.tip[k]-v)*.55)),.6,.3,0);return out
    }})
}
// Everyone in a fight, after a step of the law. Two clocks that both hold draw closer as far as `pull` says, 0 to 1. Foes have none.
export function follow(people,s,inputs,pull=()=>0){
  const took=people.map((p,i)=>p.follow(s,i,inputs[i]??null))
  for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)Beat.pull(people[i].clock,people[j].clock,pull(i,j))
  return took
}
