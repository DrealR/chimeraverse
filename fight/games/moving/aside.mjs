import {need_rig} from './rig-check/laws.mjs'
export function opposing(s,seam){
  const ray=seam.it?.s
  if(!ray||seam.gone||ray.over||!Array.isArray(ray.lean))return []
  const riders=ray.lean.filter(k=>{
    const f=s.f[k.id]
    return k.on&&f&&!f.out&&!(f.within>=0)&&f.seam===seam
  })
  if(riders.length<2||!riders.some(k=>k.side!==riders[0].side))return []
  return riders
}
export function locked(s,i){
 const seam=s?.f?.[i]?.seam
 return !!seam&&!!s.seams?.includes(seam)&&opposing(s,seam).some(k=>k.id===i)
}
export function reserve(actors,ids,host){
 if(host<0||!actors.length||!ids.includes(host)||actors[0].i===host)return
 const other=actors.findIndex(a=>a.i===host)
 const free=other<0?actors.findIndex(a=>a.i<0):other
 if(free>0)[actors[0],actors[free]]=[actors[free],actors[0]]
}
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
