// Spark Line uses the same moving blocks, lights, camera and city as the fight.
// No second world is simulated. The models are a plan above the town square.
import {paints as P,coats as C} from '../city.mjs'
import {inks} from '../games/signs.mjs'
import {SPACING,stops,pieces} from './route.mjs'

const {sin,cos,hypot,abs,max,min,PI}=Math
const green=[.12,1,.73],gold=[1,.59,.13],rose=[1,.23,.15],ice=[.22,.69,1],white=[.96,1,1]
const level=43
const unit=v=>v.map(q=>q/(hypot(...v)||1))
export function camera(x,aspect,turn=0,panel=0){
 const narrow=aspect<.92,d=16+max(0,min(14,11/aspect-11)),yaw=.255+turn
 const eye=[x+d*sin(yaw),level+(narrow?9:7.5)+.21*(d-16),d*cos(yaw)]
 const target=[x+panel,level+(narrow?-.7:.98),-.45]
 const f=unit(target.map((v,i)=>v-eye[i]))
 return {eye,f,r:unit([-f[2],0,f[0]]),fov:narrow?1.05:.88}
}
export function platform(v,{x,time=0,counts,preview=-1,still=false,small=false}){
 const {line,bead,curve}=inks(v),t=still?0:time,at=(a,h,z)=>[a,level+h,z]
 const block=(a,h,z,s,c,angle=0)=>v.cube(a,level+h,z,s,0,sin(angle*.5),0,cos(angle*.5),c,0,128,8)
 const edge=(a,b,w,c,k=1)=>line(a,b,w,c,k)
 const dot=(a,h,z,size,c,k)=>bead(at(a,h,z),size,c,k)
 const wire=(a,h,z,A,H,Z,w,c,k)=>edge(at(a,h,z),at(A,H,Z),w,c,k)
 // A trestle along the open avenue. Only the nearest stations need detail.
 for(let i=-35;i<=35;i+=1){
  if(abs(x-i)>30)continue
  block(i,.05,-3.95,1,P.slab)
  if(i%6===0){
   for(let j=-1;j>=-27;j-=2)block(i,j-.42,-3.95,2,P.slab)
   for(const e of [-1,1])wire(i,-2,-3.95,i+e*2.25,0,-3.95,.048,ice,.43)
  }
  if(i%2===0)block(i,.57,-3.95,.28,P.bell)
 }
 for(const side of [-1,1])wire(-35,.67,-3.95+side*.52,35,.67,-3.95+side*.52,.052,green,.85)
 // The train follows one continuous position on its rails. The doors slide
 // open at a platform and the lamps follow the front car.
 const open=max(0,1-abs(x-SPACING*Math.round(x/SPACING))*1.35)
 for(const q of [-1,1]){
   const a=x+q*2.88,z=-3.95
   for(let i=-5;i<=5;i++){
     const X=a+i*.48,end=abs(i)===5
     for(const e of [-1,0,1]){
       block(X,.97,z+e*.475,.48,P.steel)
       block(X,2.91,z+e*.475,.48,C.ra.main)
       if(e===0&&i%2===0)block(X,3.21,z,.35,P.slab)
     }
     for(const e of [-1,1]){
       const Z=z+e*.51,door=abs(i)<=1
       if(!door){
         block(X,1.45,Z,.48,C.oro.main)
         block(X,1.93,Z,.48,end?C.oro.main:C.aster.main)
         block(X,2.41,Z,.48,end?C.oro.main:P.glassWarm)
       }else if(i!==0){
         const d=a+i*(.32+open*.73)
         for(let h=0;h<3;h++)block(d,1.46+h*.48,Z+.08*e,.48,h===2?C.aster.light:C.aster.main)
       }
     }
     if(end)for(let h=0;h<3;h++)block(X,1.45+h*.48,z,.48,h===0?C.oro.main:C.aster.main)
   }
   for(const e of [-1,1]){
     const Z=z+.771*e
     for(const i of [-1,1]){
       const X=a+i*1.74
       wire(X-.66,1.75,Z,X+.66,1.75,Z,.042,green,1.1)
       wire(X,1.77,Z,X,2.65,Z,.035,white,.65)
     }
     wire(a-2.61,1.25,Z,a+2.61,1.25,Z,.035,gold,1.2)
     wire(a-2.61,2.76,Z,a+2.61,2.76,Z,.028,white,.9)
     dot(a+q*2.68,1.61,z+e*.46,.13,q===1?white:rose,1)
     for(const p of [-1,1])block(a+1.68*p,.82,z+e*.56,.39,P.steel,t)
   }
 }
 for(let n=0;n<3;n++){
   const a=(n-1)*SPACING,near=abs(x-a)<11
   if(!near&&small)continue
   const tally=pieces(counts[stops[n].key]),show=preview===n?6:tally
   const c=[green,ice,gold][n]
   // Bevelled platforms, two stairheads, luminous edge and route marker.
   for(let i=-6;i<=6;i++){
     for(let j=-2;j<=3;j++){
       if(abs(i)===6&&abs(j-.5)>2)continue
       if(n===0&&abs(i)<=3&&j>=0)continue
       block(a+i,-.22,j,1,(j+i)%4===0?P.slab:P.steel)
     }
     if(i%3===0)block(a+i,-1.15,-1,.9,P.steel)
   }
   for(const e of [-1,1]){
     for(let j=0;j<6;j++)block(a+e*5,-1.5-j*1.85,.55,1.85,P.slab)
     wire(a+e*5,-1.4,.55,a+e*5,-12,.55,.065,c,.45)
     wire(a+e*6,.35,-1.8,a+e*6,.35,2.88,.06,c,.85)
     for(let h=0;h<6;h++)block(a+e*5.8,.5+.53*h,-2.07,.53,P.bronze)
     block(a+e*5.8,3.82,-2.07,.72,P.lantern,.785)
     dot(a+e*5.8,3.85,-2.07,.34,c,1)
   }
   wire(a-6,.37,-2.46,a+6,.37,-2.46,.045,gold)
   if(!near)continue
   for(let k=0;k<6;k++){
     const has=k<show,built=k<tally,ink=built?gold:has?green:ice
     const b=a+(k-2.5)*1.16
     if(n===0){
       const h=.4+.63*sin((k+.5)*PI/6)
       for(let j=0;j<3;j++){
         if(has)block(b,h-.39,j+.55,1,built?C.oro.main:P.patina)
         else wire(b-.43,h+.04,j+.55,b+.43,h+.04,j+.55,.023,ink,.48)
       }
       for(const Z of [.04,3.08]){
         if(has)block(b,h+.27,Z,.34,P.bell)
         wire(b-.49,h+.09,Z,b+.49,h+.09,Z,.037,ink,has?1:.41)
         if(has){
           for(let j=0;j<3;j++)block(b,h+.47+.135*j,Z,.137,C.ra.deep)
           wire(b,h+.09,Z,b,h+.82,Z,.027,ink)
           wire(b-.57,h+.82,Z,b+.57,h+.82,Z,.039,ink)
           dot(b,h+.82,Z,.084,gold,1.1)
         }
       }
     }else if(n===1){
       const X=a+((k%3)-1)*2.53,Z=k<3?.28:2.69
       if(has){
         for(let j=0;j<2;j++)block(X,1+j*1.35,Z,1.39,j?P.glassEdge:P.patina,.34)
         for(let j=0;j<4;j++)block(X+.4*cos(j*1.57),3.18+.19*(j%2),Z+.4*sin(j*1.57),.68,j%2?C.mei.trim:C.mei.deep,.78*j)
         for(let j=0;j<5;j++){
           const d=j*PI*.4+k,dx=cos(d),dz=sin(d)
           curve(u=>at(X+dx*u*.98,3.45+u*.22+.39*sin(u*PI),Z+dz*u*.98),6,.056,green,.8)
           block(X+dx*.82,3.73,Z+dz*.82,.29,C.mei.trim,d)
         }
         block(X,3.77,Z,.35,k%2?C.ra.trim:P.glassRose,.57)
         dot(X,3.99,Z,.16,green,1.24)
       }
       curve(u=>at(X+1.1*cos(2*PI*u),.36,Z+1.1*sin(2*PI*u)),14,.038,ink,has?.95:.38)
     }else{
       const Z=1.18+.68*(k%2),h=2.05+(2.5-abs(k-2.5))*.75
       block(b,.61,Z,.72,P.bronze)
       wire(b,.56,Z,b,h,Z,.046,ink,has?1:.32)
       if(has){
         const posts=Math.ceil((h-.61)/.22)
         for(let j=1;j<posts;j++)block(b,.61+(h-.61)*j/posts,Z,.225,C.ra.deep)
         block(b,h-.34,Z,.57,P.bronze,.78)
         block(b,h,Z,.68,P.lantern,.78)
         block(b,h+.37,Z,.55,C.aster.main,.78)
         block(b,h+.62,Z,.25,C.ra.trim,.78)
         dot(b,h,Z,.38,gold,1+.18*sin(t*3+k))
         wire(b,h+.35,Z,b,h+1.12,Z,.051,gold,.75)
       }
     }
   }
   if(n===0)for(const Z of [.04,3.08])curve(u=>at(a+(u-.5)*7,.57+.76*sin(PI*u),Z),18,.04,green,.9)
   if(n===2&&show===6)curve(u=>at(a+3.72*cos(u*2*PI),4.87,1+1.36*sin(u*2*PI)),28,.047,gold,.88)
 }
}
