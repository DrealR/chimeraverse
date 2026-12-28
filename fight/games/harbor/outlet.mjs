// Breakwater drivers use the same throttle, fold time and turning circle as
// on the boulevard. Read the nearest five exits when a collision persists.
import {keep} from '../../kept.mjs'
import {sight} from './read-draw.mjs'
const axes=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]
const dist=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
const sample=(g,x,y,z)=>g.get(Math.floor(x/g.cell+g.X/2),Math.floor(y/g.cell),Math.floor(z/g.cell+g.Z/2))
export function outlet(g,p,q){
 const h=g.cell,span=Math.max(1,dist(p,q))
 let best=null
 for(const axis of axes){
    let free=0
    for(let n=1;n<=4;n++){
      if(sample(g,p[0]+axis[0]*n*h,p[1]+axis[1]*n*h,p[2]+axis[2]*n*h))break
      free=n
    }
    const toward=axis.reduce((v,a,k)=>v+a*(q[k]-p[k]),0)/span
    // Prefer a long open lane, then the direction of the intended mark.
    // If rubble closed all five lanes keep leaning into one wall. Only
    // actual contact with a legal boost can wear away a block in the arena.
    const score=free*3+toward+(free&&axis[1] ? .55 : 0)
    if(!best||score>best.score){
      const length=free?Math.max(24,h*free):25
      best={score,axis,into:!free,point:p.map((x,k)=>x+axis[k]*length)}
    }
 }
 return best
}
export function navigator(dt){
 let held=0,previous=-2,lift=null,start=-1,check=0
 const end=()=>{held=0;lift=null;check=0;return null}
 function leave(s,f,o){
   const t=s.tick,g=s.grid
   if(previous!==t-1)end()
   previous=t
   if(!g?.district||s.aloft||!o||f.out||o.out||f.side===o.side||f.down>0||f.hold||
       f.heldBy.length||f.act||f.step||f.within>=0||f.guard>=0||f.draw||f.seam||f.upFrozen||dist(f.x,o.x)<6)return end()
   if(!lift){
      if(!(t-f.rub>=0&&t-f.rub<18&&Math.hypot(...f.v)<8))return end()
      held+=dt
      if(held<.28)return null
      start=t
   }
   if(t>=check){
      check=t+Math.ceil(.084/dt)
      if(sight(f.x,o.x,(x,y,z)=>sample(g,x,y,z),g.cell))return end()
      if(!lift){lift=outlet(g,f.x,o.x);lift.from=f.x.slice()}
      else if((t-start)*dt>(lift.into?2.72:1.05)||dist(f.x,lift.from)>g.cell*1.55)return end()
      else if(lift.into){
        const open=outlet(g,f.x,o.x)
        if(!open.into){lift=open;lift.from=f.x.slice();start=t}
      }
   }
   return lift
 }
 return keep(leave,()=>({set:[held,previous,lift,start,check],held:[]}),v=>{[held,previous,lift,start,check]=v})
}
