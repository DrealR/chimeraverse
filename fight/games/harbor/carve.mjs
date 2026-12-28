// The Games Keeper. Turn actual sideways acceleration into a load on the
// harness. Nothing in this pass steers a pilot, lengthens a blade or scores.
import {can_carve} from './curve-rule/laws.mjs'
import {incline} from './air-turn.mjs'
import {tide} from './rush-motion.mjs'
const {abs,atan2,exp,min,max,hypot,floor}=Math
export function carve(a,b,f){
 const m=a.glide
 if(!m)return
 const dt=b.dt,vx=b.vx,vz=b.vz,speed=hypot(vx,vz),clear=b.floor==null?Infinity:b.y-b.floor
 // Make a clean cut at a blink, landing, grapple or commitment. The pose
 // transport after this pass still limits the angular speed of the rig.
 const lock=(a.pinL||a.pinR||clear<3.6?1:0)|(!a.alive||m.calm||m.recover||m.struck?2:0)|
   (f.act||f.draw||f.seam||f.step||f.hold||f.heldBy?.length?4:0)|
   (b.hit>.24||b.reach>.25||b.brace>.25?8:0)|(m.inAir<.68?16:0)
 if(b.reset||!(dt>0&&dt<=.15)||!Number.isFinite(speed)||!can_carve(min(255,floor(speed)),lock)){
   m.curve=null;return
 }
 const x=vx/speed,z=vz/speed
 const q=m.curve
 if(!q||q.x*x+q.z*z<.42){
   m.curve={x,z,lx:0,lz:0};return
 }
 // Cross two unit tangents so straight acceleration cannot introduce roll.
 // Keep the residual lean in world coordinates when the heading changes.
 const acc=(x*q.z-z*q.x)*speed/dt
 q.x=x;q.z=z
 const air=tide(.68,.95,m.inAir)*tide(3.6,7,clear)
 const amount=air*tide(12,18,speed)*(1-tide(.61,1.04,abs(b.vy)/speed))
 // Let an already leaning pilot keep that direction. Correct the
 // outward lean of the basic flight pose instead of simply adding roll.
 const r=a.rig,dx0=r.neck.x-r.belt.x,dz0=r.neck.z-r.belt.z,dy0=r.neck.y-r.belt.y
 const current=atan2(z*dx0-x*dz0,max(.01,dy0))
 const demand=.49*atan2(max(-96,min(96,acc)),38)
 const angle=max(-.73,min(.73,demand-current))*tide(4,14,abs(acc))*amount*tide(.12,.72,dy0)
 const dx=z*angle-q.lx,dz=-x*angle-q.lz
 const t=min(1-exp(-dt*25),dt*5.8/max(.00001,hypot(dx,dz)))
 q.lx+=dx*t;q.lz+=dz*t
 const lean=hypot(q.lx,q.lz)
 if(lean>.0001)incline(a.rig,q.lx/lean,q.lz/lean,lean)
}
