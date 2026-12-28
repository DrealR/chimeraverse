// On a sustained slide, spend a little of the existing stick on clearing
// the face. No impulses, targeting, reads of a rival's input or free power.
import {remember,guided} from '../../join-field/hands.mjs'
import {wide} from '../../size.mjs'
import {radius,ceiling} from './coast.mjs'
import {can_peel} from './turn-rule/laws.mjs'
const {abs,min,max,sign,hypot,sqrt}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const occupied=(solid,x,y,z)=>(solid(x,y,z)&7)!==0

// A wall, roof or a side of a building must actually be at the hit sphere.
// A fast sideways slide can still have no forward speed at all.
export function contact(f,w,tick,solid,r=wide(f)){
 const age=tick-f.rub
 if(!(age>=0&&age<=5))return 0
 let face=0,best=.56
 const [x,y,z]=f.x
 for(let k=0;k<3;k++){
   const a=abs(w[k])
   if(a<best||abs(f.v[k])>=1.25)continue
   const d=sign(w[k])*(r+.16)
   if(!occupied(solid,x+(k===0?d:0),y+(k===1?d:0),z+(k===2?d:0)))continue
   face=sign(d)*(k+1);best=a
 }
 return face
}
function open(p,v,d,solid,r,top,edge){
 const x=p[0]+d*v[0],y=p[1]+d*v[1],z=p[2]+d*v[2]
 if(y<=r+.15||y>=top-r||x*x+z*z>=edge*edge)return false
 return !occupied(solid,x,y,z)&&!occupied(solid,x+r,y,z)&&!occupied(solid,x-r,y,z)
   &&!occupied(solid,x,y+r,z)&&!occupied(solid,x,y-r,z)
   &&!occupied(solid,x,y,z+r)&&!occupied(solid,x,y,z-r)
}
// Follow the fastest usable tangent. Resolve a standstill with the
// opponent's visible bearing, then the longer opening and the sky.
export function tangent(f,o,w,face,solid,cell,top,edge){
 const k=abs(face)-1,R=wide(f),p=f.x
 const span=hypot(...f.v),to=o.x.map((v,j)=>v-p[j]),gap=max(1,hypot(...to))
 let selected=null,best=-Infinity
 for(let j=0;j<3;j++)if(j!==k)for(let side=1;side>=-1;side-=2){
   const v=[0,0,0]
   v[k]=-.32*sign(face)
   v[j]=side*sqrt(1-v[k]*v[k])
   let n=0
   for(let m=1;m<=6;m++){
     if(!open(p,v,cell*.5*m,solid,R,top,edge))break
     n++
   }
   if(n<2)continue
   const score=.38*n+1.45*dot(f.v,v)/(span+8)+1.25*dot(to,v)/gap+.42*dot(w,v)+.23*v[1]
   if(score>best){selected=v;best=score}
 }
 if(selected)return selected
 // A dash through a weak facade can leave a pocket with only the
 // entry lane open. Try reversing through it before nudging the wall.
 const back=[0,0,0]
 back[k]=-sign(face)
 for(let m=1;m<=4;m++)if(!open(p,back,cell*.25*m,solid,R,top,edge))return null
 return back
}
export function wallTurns(solid,cell){
 const seen=new Array(30)
 function turn(s,inputs,player,stats){
   if(s.phase!=='fight'||s.aloft||s.f.length!==30||!s.grid?.district){seen.fill(null);return}
   for(let i=0;i<30;i++){
     const f=s.f[i],a=inputs[i],old=seen[i]
     if(!old&&!(s.tick-f.rub<=5))continue
     const o=s.f[a?.target??f.target],machine=stats?.[i]?.morph,v=a?.move
     if(guided(player,i)||!v||!o||o===f||o.out||f.out||f.side===o.side||a.liftout||f.swim||f.onFoot||
         f.x[1]<3||f.heldBy?.length||f.hold||f.down>0||f.knock||f.within>=0||o.within>=0||
         f.upFrozen||f.draw||f.seam||f.grip||f.guard>=0||f.act||f.fist?.move||f.fist?.dodge||f.fist?.rush||
         machine&&(machine.form!=='Walker'||s.tick<machine.until)||
         a.stays||a.power||a.stroke||a.guard||a.grab||a.act||a.throw||a.pull||a.push||a.choice==='press'||a.choice==='climb'){
       seen[i]=null;continue
     }
     const m=hypot(...v),p=f.x,q=o.x
     if(!(m>.22&&m<Infinity&&hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])>15)){seen[i]=null;continue}
     const w=[v[0]/m,v[1]/m,v[2]/m]
     let h=old&&old.tick+1===s.tick&&old.who===o.i?old:null
     if(h?.route){
       // No steering after the pilot chooses to leave on its own.
       if(f.step||s.tick>=h.until||(!h.reverse&&dot(h.route,w)<-.71)||sign(h.face)*w[abs(h.face)-1]<.07||
           !open(p,h.route,cell*.49,solid,wide(f),ceiling(s.time),radius(s.time))){
         seen[i]=null;continue
       }
     }else{
       const face=contact(f,w,s.tick,solid)
       if(!face){seen[i]=null;continue}
       if(!h||h.face!==face)h=seen[i]={who:o.i,face,blocked:0,next:0}
       h.tick=s.tick
       // A dash can notice a collision. It must finish by the same law
       // before the pilot changes the stick. No cancelling through stone.
       if(!can_peel(min(255,++h.blocked),+!!f.step)||s.tick<h.next)continue
       h.route=tangent(f,o,w,face,solid,cell,ceiling(s.time),radius(s.time))
       if(!h.route){h.next=s.tick+9;continue}
       h.reverse=abs(h.route[abs(face)-1])===1
       h.until=s.tick+(h.reverse?33:21)
     }
     h.tick=s.tick
     const strength=min(1,m)
     inputs[i]={...a,move:h.route.map(v=>v*strength),choice:'peel'}
   }
 }
 return remember(turn,seen)
}
