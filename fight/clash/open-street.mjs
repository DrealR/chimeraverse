// Keep the chosen side of a duel. A short building can cover the whole
// shaft even when most of the path to each fighter is empty.
import {rise_clear} from './street-rule.mjs'
const at=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
export function obscured(eye,point,solid){
 const d=Math.hypot(point[0]-eye[0],point[1]-eye[1],point[2]-eye[2])
 const n=Math.min(320,Math.ceil(d))
 for(let i=1;i<n&&d*(1-i/n)>.35;i++)if(solid(at(eye,point,i/n)))return true
 return false
}
export function score(eye,o,solid){
 if(solid(eye))return 42
 // The collision has priority over both hands and all six strands.
 let cost=obscured(eye,o.at,solid)?21:0
 for(const end of [o.me,o.foe]){
  if(obscured(eye,end,solid))cost+=7
  for(const k of [.25,.5,.75])if(obscured(eye,at(end,o.at,k),solid))cost++
 }
 return cost
}
// The near three-quarter shot wins over the wide shot at the last step.
// Keep its own direction, framing and damping. A second spring above it can
// climb a roof without drifting back down every time a ray becomes clear.
const tiers=[3,5,7,8,10,12]
const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
export function street(shot,was,o,solid,dt,compose){
 const low=Math.min(o.me[1],o.foe[1]),start=was?.above??0
 if(low<0||low>260&&!start||typeof solid!=='function')return shot
 const step=Math.min(.1,Math.max(0,dt||0)),eye=shot.view.eye
 let target=low>260?0:was?.ledge??0,check=(was?.checkIn??0)-step
 if(!start&&!target&&check>1e-6)return {...shot,checkIn:check}
 const dx=o.foe[0]-o.me[0],dz=o.foe[2]-o.me[2],gap=Math.hypot(dx,dz)
 // Travel toward the pair while gaining height. The apparent size of
 // the lead suffers if the whole lever arm just gets longer.
 const shift=(p,n)=>{
  const along=Math.min(n,8)/Math.max(32,gap)
  return [p[0]+dx*along,p[1]+n*.75,p[2]+dz*along]
 }
 const far=length(eye,o.me)
 const fit=p=>length(p,o.me)<=far*1.08&&compose(p)
 if(low<=260&&check<=1e-6){
  check=.1
  let cost=score(shift(eye,target),o,solid)
  for(const rise of tiers){
   if(!cost)break
   if(rise<=target)continue
   const candidate=shift(eye,rise),next=score(candidate,o,solid)
   if(rise_clear(cost,next)&&fit(candidate)){cost=next;target=rise}
  }
 }
 const above=start+Math.max(-30*step,Math.min(30*step,(target-start)*(1-Math.exp(-14*step))))
 // If the fighters carry the camera into a cornice, look for the
 // closest safe spot on the same rail before giving up the whole rise.
 if(above<.001)return {...shot,checkIn:check}
 const frame=n=>{
  const p=shift(eye,n)
  return !solid(p)&&fit(p)
 }
 let height=above,view=frame(height)
 if(!view&&start){
  for(const n of [start,start-.375,start+.375,start-.75,start+.75,start-1,start+1]){
   if(n<=0||n>12||n===above)continue
   view=frame(n)
   if(view){height=n;break}
  }
 }
 if(!view)return {...shot,checkIn:check}
 return {...shot,view,flat:shot.offset,offset:shift(shot.offset,height),ledge:target,above:height,checkIn:check}
}
