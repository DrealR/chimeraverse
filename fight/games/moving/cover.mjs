// Relay the contest to a single home desk. A fight still needs two
// active, opposing hands. A cooling remnant cannot pull the camera back.
// Decisions live on the director, never in the arena or the replay.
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
export function cover(s,picks,books,desks){
  if(!s?.seams?.length)return null
  const selected=new Map()
  for(const seam of s.seams){
    const riders=opposing(s,seam)
    if(!riders.length)continue
    // Preserve the cut that already shows the meeting, including a
    // surviving fighter borrowed from a desk with nobody left.
    let index=picks.findIndex(m=>riders.some(k=>m.current===k.id))
    if(index>=0){selected.set(index,picks[index].current);continue}
    let next=-1,best=-Infinity
    for(const {id} of riders){
      const n=desks.findIndex(d=>books[d].includes(id)),m=picks[n]
      if(!m||selected.has(n))continue
      const c=s.f[m.current],age=s.time-m.at
      // Give a fall its original 830 ms and allow the opening sweep
      // its first half-second. Thereafter leave at least 2.6 s per shot.
      if(c&&(c.out||c.seam||c.hold||c.act?.live||age<(m.turn===1?.58:2.6)))continue
      const score=Math.min(8,age)-.2*m.seen[id]
      if(score>best){index=n;next=id;best=score}
    }
    if(index>=0)selected.set(index,next)
  }
  return selected.size?selected:null
}
