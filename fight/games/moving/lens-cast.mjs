// The Games Keeper. The main shot normally reserves the bodies ahead of
// time. A late camera change is the exception. Reuse the exact pose and
// restore its hands here, without replacing the shared main-camera list.
import {need_rig} from './rig-check/laws.mjs'
export function lensCast(list,lead,other=-1){
 if(!list||!Number.isInteger(lead)||lead<0)return list
 let copy=null
 for(let n=0;n<list.length;n++){
   const b=list[n]
   if(!b.rush||b.i!==lead&&(other<0||b.i!==other))continue
   // Leave the wreckage attached to its original debris ledger.
   if(!need_rig(b.lod,+(!!b.rush.alive&&!b.shed)))continue
   copy??=list.slice()
   copy[n]={...b,lod:0,featured:b.i===lead?2:1}
 }
 return copy??list
}
// A machine picked by a last-moment cut goes first in the existing budget
// of four close meshes. Keep the primary shot's distance for every other rig.
export function castOrder(a,b){
 return (b.featured??0)-(a.featured??0)||a.lod-b.lod||a.distance-b.distance
}
