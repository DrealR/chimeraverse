// The Games Keeper. Tip the pilot into a real descent before fitting the
// shell. A landing, a hit and a strike always belong to the arena first.
import {tuck_free} from '../moving/flight-check/laws.mjs'
import {clamp,tide} from './rush-motion.mjs'
const {sin,cos,max,min,hypot,atan2,abs,exp,floor}=Math
const follow=(x,w,s)=>x+(w-x)*s

// The plane of the turn follows the chest. Preserve the real banking and
// the handedness of the staff instead of spinning round a global axis.
export function incline(r,x,z,rad){
 const pivot=r.belt,s=sin(rad),c=cos(rad)
 function move(p){
   const h=p.y-pivot.y,d=x*(p.x-pivot.x)+z*(p.z-pivot.z)
   const offset=(c-1)*d+s*h
   p.x+=x*offset;p.z+=z*offset;p.y=pivot.y+c*h-s*d
 }
 move(r.chest);move(r.neck);move(r.top)
 for(const leg of r.feet){move(leg.hip);move(leg.knee);move(leg.ankle);move(leg.toe)}
 for(const arm of r.arms){move(arm.base);move(arm.joint);move(arm.hand)}
 for(const beam of r.beams){move(beam.base);move(beam.tip)}
}

// A critically damped spring on an angle. Drop the old velocity when
// clamped so no angular speed is banked while the pilot is interrupted.
function chase(q,w,rate,dt){
 const delta=q.theta-w,k=q.velocity+rate*delta,g=exp(-rate*dt)
 const v=(q.velocity-rate*k*dt)*g,change=(delta+k*dt)*g-delta
 const cap=dt*6.1
 q.theta+=clamp(change,-cap,cap)
 q.velocity=abs(change)>cap?0:v
}
export function bank(a,b,f){
 const m=a.glide,r=a.rig,d=b.dt
 if(!m||m.calm||b.reset||!d||!a.alive){if(m)m.nose=null;return}
 const clear=b.floor==null?Infinity:b.y-b.floor
 const lock=(a.pinR||a.pinL?1:0)|(clear<3.55?2:0)|(m.struck||m.recover||f.hold||f.step?4:0)|
   (f.draw||f.seam||f.act||b.hit>.24||b.reach>.25?8:0)
 const open=tuck_free(floor(100*clamp(m.inAir)),lock)
 const speed=hypot(b.vx,b.vy,b.vz),sink=-b.vy/max(1,speed)
 const fall=open*tide(.13,.48,b.landing??Infinity)*tide(16,49,speed)*tide(.17,.69,sink)*tide(3.6,8,clear)*tide(.36,.93,b.flight)
 if(!m.nose&&fall<=.001)return
 const q=m.nose??={theta:0,velocity:0,x:sin(b.yaw),z:cos(b.yaw),level:0}
 const v=r.top,u=r.belt,x=v.x-u.x,y=v.y-u.y,z=v.z-u.z,h=hypot(x,z)
 const tilt=atan2(h,y)
 // Recover gradually through a turn. At the vertical, keep the last stable
 // direction. The next readable lean will bring it round without a flip.
 if(h>r.scale*.16&&fall>.01){
   const turn=atan2(q.z*x-q.x*z,q.x*x+q.z*z)
   const p=clamp(turn*(1-exp(-24*d)),-d*7,d*7)
   const fx=q.x*cos(p)+q.z*sin(p)
   q.z=q.z*cos(p)-q.x*sin(p);q.x=fx
 }
 const ahead=(x*q.x+z*q.z)/max(.001,h)
 const toe=clamp(1.41+.89*sink-tilt,0,1.68)
 const lean=fall*toe*tide(-.18,.58,ahead)
 chase(q,lean,lock?39:27,d)
 if(clear<3.55||a.pinR||a.pinL){m.nose=null;return}
 q.level=follow(q.level,fall,1-exp(-d*(fall>.1?13:20)))
 if(q.theta<.001&&fall<.001&&q.level<.002){m.nose=null;return}
 if(q.theta>.0001)incline(r,q.x,q.z,q.theta)
}

// Let the eyes look down the line before the hips have finished rotating.
// The underlying opponent, the blade and the point of contact are unchanged.
export function lookDown(a,b,pitch){
 const q=a.glide?.nose
 if(!q)return pitch
 const down=atan2(-b.vy,max(1,hypot(b.vx,b.vz)))
 return follow(pitch,clamp(down+.18,.2,1.46),q.level*.86)
}

// Transport the last shoulder axis along the spine before twisting it.
// A torso passing horizontal must not make a half-turn at the atan2 seam.
// Position remains exactly at the joint. None of these are physics vectors.
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const length=v=>hypot(v[0],v[1],v[2])
const unit=(v,spare)=>{
 const n=length(v)
 return n>.0000001?[v[0]/n,v[1]/n,v[2]/n]:spare
}
const span=(a,b)=>[a.x-b.x,a.y-b.y,a.z-b.z]
function turn(p,n,r){
 const c=cos(r),s=sin(r),d=dot(p,n)*(1-c),w=cross(n,p)
 return [p[0]*c+n[0]*d+w[0]*s,p[1]*c+n[1]*d+w[1]*s,p[2]*c+n[2]*d+w[2]*s]
}
function orthogonal(x,y){
 const z=unit(cross(x,y),null)
 if(z)return cross(y,z)
 return orthogonal(abs(y[0])<.7?[1,0,0]:[0,0,1],y)
}
export function pivot(o,up,span,old,dt,rate){
 let u=unit(up,[0,1,0]),x=orthogonal(span,u)
 if(old&&dt>0){
   const p=[old.yx,old.yy,old.yz],q=[old.xx,old.xy,old.xz]
   const axis=cross(p,u),sn=length(axis),n=unit(axis,q)
   const theta=atan2(sn,dot(p,u))
   const gain=1-exp(-dt*rate)
   const angle=min(theta*gain,dt*9.6)
   u=unit(turn(p,n,angle),p)
   const bx=turn(q,n,angle)
   // Aim at the requested twist in the tangent plane of this frame.
   const want=orthogonal(turn(x,n,angle-theta),u)
   const omega=atan2(dot(u,cross(bx,want)),dot(bx,want))
   x=orthogonal(turn(bx,u,clamp(omega*gain,-dt*10.8,dt*10.8)),u)
 }
 const z=cross(x,u)
 return {x:o.x,y:o.y,z:o.z,xx:x[0],xy:x[1],xz:x[2],yx:u[0],yy:u[1],yz:u[2],zx:z[0],zy:z[1],zz:z[2]}
}

export function fit(a,b){
 const r=a.rig,m=a.glide
 if(!m)return
 if(!a.alive||m.calm){m.shell=null;return}
 const old=b.reset?null:m.shell
 const weight=m.nose?.level??0
 const shoulders=span(r.arms[0].base,r.arms[1].base)
 const hips=span(r.feet[0].hip,r.feet[1].hip)
 const axis=unit(span(r.chest,r.belt),[0,1,0])
 const lift=k=>[k*axis[0],1-k+k*axis[1],k*axis[2]]
 const core=pivot(r.chest,lift(.81+.14*weight),shoulders,old?.core,b.dt,m.struck?39:26)
 const belt=pivot(r.belt,lift(.31+.46*weight),hips,old?.belt,b.dt,m.struck?33:21)
 m.shell={core,belt}
}
