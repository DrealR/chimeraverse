// Keep the physical grip, foot, shoulder and hip. For a two-link chain
// there is just one free angle left. Choose the bend on that circle.
// Working in relative coordinates keeps a high-speed pass independent
// of the camera's origin. Each rig belongs to a single pictured fighter.
import {carry_bend} from './hinge-rule/laws.mjs'
const {max,min,hypot,sin,cos,atan2,exp}=Math
const trace=new WeakMap()
export function hinge(o,j,e,old,dt,rate=11){
 const dx=e.x-o.x,dy=e.y-o.y,dz=e.z-o.z,d=hypot(dx,dy,dz)
 let x=j.x-o.x,y=j.y-o.y,z=j.z-o.z
 if(old.valid&&dt>0&&dt<.15&&d>1e-5){
   const nx=dx/d,ny=dy/d,nz=dz/d
   const now=x*nx+y*ny+z*nz,last=old.x*nx+old.y*ny+old.z*nz
   const bx=x-now*nx,by=y-now*ny,bz=z-now*nz,r=hypot(bx,by,bz)
   let ax=old.x-last*nx,ay=old.y-last*ny,az=old.z-last*nz
   const h=hypot(ax,ay,az)
   if(h>1e-6&&r>1e-6){
     ax/=h;ay/=h;az/=h
     // Tangent in the plane normal to the immutable reach vector.
     const ux=ny*az-nz*ay,uy=nz*ax-nx*az,uz=nx*ay-ny*ax
     const q=atan2(ux*bx+uy*by+uz*bz,ax*bx+ay*by+az*bz)
     const turn=max(-dt*rate,min(dt*rate,q*(1-exp(-dt*23))))
     const c=r*cos(turn),s=r*sin(turn)
     x=nx*now+ax*c+ux*s;y=ny*now+ay*c+uy*s;z=nz*now+az*c+uz*s
     j.x=o.x+x;j.y=o.y+y;j.z=o.z+z
   }
 }
 old.x=x;old.y=y;old.z=z;old.valid=true
}
export function articulate(r,t,reset=false){
 let cache=trace.get(r)
 if(!cache){
   cache={t:-1,arms:r.arms.map(()=>({})),legs:r.feet.map(()=>({}))};trace.set(r,cache)
 }
 const age=t-cache.t
 const dt=carry_bend(Number.isFinite(age)?min(255,max(0,Math.round(age*1000))):255,Number(reset||cache.t<0))?age:0
 for(let k=0;k<r.arms.length;k++){
   const arm=r.arms[k]
   hinge(arm.base,arm.joint,arm.hand,cache.arms[k],dt,k<2?11:9.6)
 }
 for(let k=0;k<r.feet.length;k++){
   const leg=r.feet[k]
   hinge(leg.hip,leg.knee,leg.ankle,cache.legs[k],dt,leg.soleYaw==null?12:leg.grounded?8:6.9)
 }
 cache.t=t
}
