import {landed} from './square.mjs'
// Per-hand amounts follow the real rocks. These are provenance tags, never
// an additional stockpile. A partly filled hold may take a fraction.
export const stone='stoneKg',metal='metalKg'
export const empty=()=>({stoneKg:0,metalKg:0})
export const weight=b=>b?b.stoneKg+b.metalKg:0
export function tagMine(day,id,node){
  if(!day||node.kind==='light')return
  const tagged=day.source[id]??=empty()
  tagged[stone]+=node[stone];tagged[metal]+=node[metal]
}
export function putAboard(day,f,sh,takenMetal,takenStone){
  if(!day||!day.source[f.i])return
  const tag=day.source[f.i]
  const bag=sh.fromCinder??=empty()
  for(const k of [stone,metal]){
    const take=Math.min(k===metal?takenMetal:takenStone,tag[k])
    tag[k]-=take;bag[k]+=take
  }
  if(!weight(tag))day.source[f.i]=null
}
export function receive(s,p,side,tag,by,emit){
  if(!tag||!weight(tag)||p.index!==side||p.broken)return
  const kg=weight(tag),d=s.stats.day
  d.hauls[side]++;d.shipped[side]+=kg
  d.trails.push({at:s.time,to:side,by,kg})
  if(d.trails.length>16)d.trails.shift()
  const courier=s.fighters[by]?.name??'A ship'
  d.dispatch=courier+' brought '+Math.round(kg)+' kg to '+p.name;d.since=s.time
  // Reserve the first load for a lantern that can fetch the last pilot.
  const a=d.arks[side]
  for(const k of [stone,metal]){
    const use=Math.min(tag[k],p.stockpile[k],Math.max(0,(k===stone?108:156)-a[k]))
    p.stockpile[k]-=use;a[k]+=use
    landed(d,p,k,tag[k]-use)
  }
  tag.stoneKg=0;tag.metalKg=0
  if(!a.built&&a.stoneKg===108&&a.metalKg===156){
    a.built=true
    d.dispatch=p.name+' built a rescue lantern';d.since=s.time
    emit('lantern-built',{by,side,kg:weight(a),at:[...a.worldPos]})
  }
}
export function unload(s,p,sh,emit){
  if(!sh.fromCinder)return
  receive(s,p,sh.side,sh.fromCinder,sh.crew[0]??-1,emit)
  sh.fromCinder=null
}
// The ledger has already been credited when this tag is installed.
export function scatter(d,f,bag,from){
  if(!weight(bag))return
  d.fall.push({side:f.side,at:[...f.worldPos],zone:f.zone,planet:f.planet,localPos:[...f.localPos],u:f.u,
    spaceLat:f.spaceLat,spaceAlt:f.spaceAlt,from,stoneKg:bag.stoneKg,metalKg:bag.metalKg})
  if(d.fall.length>36)d.fall.shift()
}
export function recover(s,f,emit,sweep){
  const d=s.stats.day
  if(!d||!d.fall.length||f.carryingBody>=0||weight(f.carry)||f.state!=='up')return false
  for(const [i,q] of d.fall.entries()){
    if(q.zone!==f.zone)continue
    const gap=f.zone==='planet'?q.planet===f.planet?
      Math.hypot(...q.localPos.map((v,k)=>f.localPos[k]-v)):Infinity:
      (sweep?sweep(f,q):Math.hypot(...q.at.map((v,k)=>f.worldPos[k]-v)))
    if(!(gap<=6))continue
    for(const k of [stone,metal]){
      if(q[k]>s.wreckage[k])throw Error('Cannot lift cargo twice')
      s.wreckage[k]-=q[k];f.carry[k]+=q[k]
    }
    d.source[f.i]=q.from;d.fall.splice(i,1)
    if(f.zone==='space'&&f.destPlanet!==f.side&&!s.planets[f.side].broken){
      f.destPlanet=f.side;f.crossStartedAt=s.time;f.legFromPlanet=false
    }
    emit('picked-up',{by:f.i,kg:weight(q),stolen:q.side!==f.side,at:[...f.worldPos]})
    return true
  }
  return false
}

// A dropped load belongs to the wreckage ledger until another hand lifts
// it. Only its coordinates change. In space the same drifting point stays
// on the arch, as with a downed pilot. Lost terrain takes its cache with it.
export function settle(day,planets,dt,ground,gravity){
  for(let j=day.fall.length-1;j>=0;j--){
    const q=day.fall[j]
    if(q.zone!=='planet')continue
    const p=planets[q.planet]
    if(p.broken){day.fall.splice(j,1);continue}
    const y=ground(p,q.localPos[0],q.localPos[2])
    if(q.localPos[1]===y&&!q.vy)continue
    q.vy=(q.vy??0)-dt*gravity*p.gravity
    q.localPos[1]=Math.max(y,q.localPos[1]+q.vy*dt)
    if(q.localPos[1]===y)q.vy=0
    q.at[1]=p.top[1]+q.localPos[1]
  }
}
