// Only a guard torn loose by an outside blow keeps a trail on the body.
// The wave still has to cover every metre at its normal speed. On release
// the last contact stays in space. Whoever is there on arrival takes it.
import {carry} from './carried.rule.mjs'
import {speed,length,sub} from './takeover.law.mjs'

export const grace=.5
export function pass(t,f,now,dt){
 if(t.looseAt==null)return false
 const age=now-t.looseAt
 const free=f&&!f.out&&!(f.within>=0)&&!f.seam&&!f.heldBy?.length
 const continuous=dt>0&&age>=0&&age<=grace&&f?.x?.length===3&&length(sub(f.x,t.fixed))<=speed*dt+1e-7
 const bits=(free?1:0)|(f?.down>0?2:0)|(continuous?4:0)
 if(!carry(t.revision,bits)){
   delete t.looseAt
   return false
 }
 t.fixed=[...f.x]
 return true
}
