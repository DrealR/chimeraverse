// The Games Keeper. Planet Tour moves the bodies and books the work.
// Reuse the very same temperature, wake and sound heard by a free pilot.
// The flight has its own clock. This file never steps the scored arena.
import {here} from '../../say/crossing.mjs'
import {entryHeat} from '../../pull.mjs'
import {unit} from '../../say/law.mjs'
import {height} from '../../voyage.mjs'
import {BURN} from '../../fall.look.mjs'
const {max,min,hypot}=Math
const at=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const blank=[0,0,0]

// The cockpit, the pursuit lens and the arena share the same buffer.
// One layer of bright gas is enough over a hot pilot. Keep ember hue,
// path, star-distance light, measured heat and roar exactly as before.
// Use the entry painter's own near range for the transition.
export function landingLens(view,world,atSeat,eye){
 let load=0
 for(const q of world.f){
   const g=world.climb.glow[q.i]??0
   if(q.out||q.within>=0||g<=BURN.shows)continue
   const x=atSeat(q.i)
   if(!x)continue
   const d=hypot(x[0]-eye[0],x[1]-eye[1],x[2]-eye[2])
   const near=max(0,min(1,2*(1-d/BURN.near)))
   load+=g*g*near
 }
 if(!load)return view
 const gain=1/Math.sqrt(1+2*load)
 return {glow(a,b,w,k,r,g,z,alpha=0){
   if(k===2)view.glow(a,b,w,k,r,g,z,alpha*gain)
   else view.glow(a,b,w,k,r*gain,g*gain,z*gain,alpha)
 }}
}

export function passage(c){
 const s=c.spaceArena.s
 // depart() creates a new six-seat exhibition in manifest order, alternating
 // the sides. Query sky slot order directly so a future crew can change it.
 const tracks=s.f.map(f=>({i:f.i,history:[],hot:0,paid:0,trail:[],v:blank,out:true}))
 const glow=tracks.map(()=>0),world={time:0,f:tracks,climb:{glow}}
 const record={glow,time:0,world,tracks,docked:false}
 function step(dt){
   world.time=record.time=c.elapsed
   record.docked=c.done
   for(const f of s.f){
     const i=f.i,r=c.travelerAt(i),q=tracks[i],had=q.out,paid=r.dragJ>q.paid
     q.paid=r.dragJ
     q.within=f.within;q.out=!here(f)
     if(q.out){q.history.length=0;q.hot=0;glow[i]=0;continue}
     // In the moving arena positions and velocities are relative. Read them
     // in the planet frame for heating. The air is still relative to the world.
     const w=height(c.from,r.worldPos)<height(c.to,r.worldPos)?c.from:c.to
     const h=height(w,r.worldPos),u=r.v,v=hypot(...u),radial=at(r.worldPos,w.at,-1)
     const vn=(radial[0]*u[0]+radial[1]*u[1]+radial[2]*u[2])/max(1,h+w.R)
     q.v=u;q.speed=v;q.radial=vn;q.h=h;q.w=w;q.bulk=f.bulk;q.air=paid
     // Only air that actually removed work may heat this pilot. Heat is
     // a reading of that work. There is no second charge for the fire.
     const wet=!!f.sea?.wet||h<=0
     entryHeat(world.climb,i,q,q,v,vn,1,true,wet,paid,dt)
     const road=q.history
     if(had||q.lastJump!==f.jumped||wet||glow[i]<=BURN.shows)road.length=0
     q.lastJump=f.jumped
     if(glow[i]>BURN.shows&&(!road.length||c.elapsed-road.at(-1)[3]>=1/60-1e-8)){
       road.push([...r.worldPos,c.elapsed])
       while(road.length&&c.elapsed-road[0][3]>BURN.road)road.shift()
     }
   }
 }
 function draw(burn,view,atSeat,eye,dt){
   for(const q of tracks){
     if(q.out)continue
     // Draw the actual trail relative to the current moving origin. A local
     // arena trail alone would light a stationary patch at orbital speed.
     q.trail=q.history.map(p=>at(p,c.zero,-1))
   }
   burn.draw(landingLens(view,world,atSeat,eye),world,atSeat,eye,dt,BURN.near)
 }
 return Object.assign(record,{step,draw})
}

// The last combat tick belongs to the exhibition. During coast only the
// arch advances. Do not keep repeating the last swing, well or impact.
export function drift(s){
 const f=s.f.map(q=>({...q,act:null,draw:null,seam:null,guard:-1,hold:null,heldBy:[],fist:null,trail:[],gather:false,
   step:null,knock:null,flung:null,down:0,v:blank,p:blank,target:-1}))
 return {...s,f,beams:[],wells:[],holds:[],events:[],pace:1}
}

// The last combat frame is final. Travel still has an actual tick, a world
// tangent and a body. Only the rigs read this pose. The lens and collision
// solver stay in the local frame, where the crew has stopped moving.
export function dressCoast(s,air,final){
 let pose=s.airPose
 if(!pose){
   // Breakwater wrecks and shed armour belong to the exact body that
   // took the hit. A fresh copy can put a defeated suit back together.
   pose={...s,f:s.f.map(f=>f.out?final.f[f.i]:{...f,onFoot:false})}
   Object.defineProperty(s,'airPose',{value:pose})
 }
 pose.tick++
 pose.time=s.time
 for(const f of pose.f){
   if(!here(f))continue
   const track=air.tracks[f.i]
   if(track.out||!Number.isFinite(track.speed))continue
   f.v=track.v
   if(track.speed>1e-6)f.face=unit(track.v)
 }
 return pose
}
