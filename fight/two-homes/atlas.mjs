import {manifest} from './keeps.mjs'
import {soundLoad,loadStamp,inHand,walkingWith} from './parcels.mjs'
// Deji · a place is a landing on the original crossing, never a menu teleport.
// A slot is a persistent address. A pilot's side always refers to one of
// the two crews, even if their planet number is much larger.
import {ports} from './ports.mjs'
export {ports}
export const berth=i=>ports[i]?.u??(i===0?0:1)
export const station=p=>ports[p.index]?.key===p.key?ports[p.index]:null
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function arriveAt(arch,index){
 const w=ports[index]
 if(!w||index<3)throw RangeError('No such new shore')
 const {key,name,gravity,R,air,seed,sea,sky,land,cloud,glow,ring}=w
 // Use the underlying voyage even when grafting onto an earlier voyage.
 const top=arch.station(w.u)
 top[1]-=38
 return {key,name,gravity,R,air,seed,sea,sky,land,cloud,glow,ring,top,
   at:[top[0],top[1]-R,top[2]],role:'contested',yardAt:[0,2,32],
   deposits:{metalBlocks:52,stoneBlocks:82,lightVeins:42}}
}
export function checkMap(arch,planets){
 if(planets.length<5||planets.length>ports.length)throw RangeError('Uncharted stations')
 for(const p of planets){
   if(!station(p))throw RangeError('A station changed addresses')
   if(p.index<3)continue
   const expected=arriveAt(arch,p.index)
   if(p.R!==expected.R||p.gravity!==expected.gravity||p.spec.seed!==expected.seed||
     gap(p.top,expected.top)>.001||gap(p.at,expected.at)>.001)throw RangeError('A landing changed')
   for(let j=0;j<p.index;j++){
     const q=planets[j]
     if(gap(p.at,q.at)<p.R+q.R+1200)throw RangeError('Two skies overlap')
   }
 }
}
// The original voyage climbs most steeply at a quarter of the CLOCK.
// A quarter of the time is only 350 m along the ground. Set down at a
// surveyed place, then ease the arch flat over the crown of each new world.
export function fairway(points,p){
 const [x,y,z]=p.top
 for(let k=0;k<points.length;k+=3){
   const r=Math.hypot(points[k]-x,points[k+2]-z)/p.R
   if(r>=1.58)continue
   const t=Math.min(1,(1.58-r)/.88)
   points[k+1]+=(y+38-points[k+1])*t*t*(3-2*t)
 }
}
export function makeRoutes(planets,count){
 return {keys:planets.map(p=>p.key),signals:[null,null],aim:Array(count).fill(-1),haul:manifest(planets)}
}
export function goodRoutes(s){
 const d=s.stats.day?.routes,n=s.planets.length
 if(n<=3)return d===undefined
 const id=i=>Number.isSafeInteger(i)&&i>=0&&i<n
 return !!d&&Array.isArray(d.keys)&&d.keys.length===n&&s.planets.every(p=>d.keys[p.index]===p.key)&&
   Array.isArray(d.signals)&&d.signals.length===2&&d.signals.every((f,k)=>f===null||waiting(s,f,k))&&
   Array.isArray(d.aim)&&d.aim.length===s.fighters.length&&d.aim.every(i=>i===-1||id(i))&&
   s.fighters.every(f=>id(f.planet)&&id(f.destPlanet)&&Number.isFinite(f.u)&&f.u>=0&&f.u<=1)&&
   soundLoad(s)&&s.ships.every(a=>id(a.planet)&&(id(a.destPlanet)||a.destPlanet===-1))
}
export function countRoutes(s,mix){
 const d=s.stats.day?.routes
 if(d){loadStamp(d.haul,mix);for(const h of d.signals)mix(h??-1);for(const a of d.aim)mix(a);for(const key of d.keys)for(const c of key)mix(c.charCodeAt(0))}
}
export function choose(s,f,aim,emit){
 const d=s.stats.day?.routes,p=s.planets[aim]
 if(!d||!f||inHand(d.haul,f.i)||!f.kin.canFly||f.state!=='up'||f.zone!=='planet'||f.launching||
   (aim!==-1&&(!p||p.broken||aim===f.planet))||f.carryingBody>=0||f.carry.metalKg||f.carry.stoneKg)return false
 const team=walkingWith(d.haul,f.i)
 if(team&&team.origin!==aim){
   d.haul.teams=d.haul.teams.filter(t=>t!==team)
   for(const i of team.ids)if(d.aim[i]===team.origin)d.aim[i]=-1
 }
 d.aim[f.i]=aim
 const line=f.name+(p?' picked '+p.name:' is following the crew')
 s.stats.day.dispatch=line;s.stats.day.since=s.time
 emit('course-set',{by:f.i,planet:aim,at:[...f.worldPos]})
 return true
}
export function route(s,f){
 const d=s.stats.day?.routes
 if(!d)return -1
 const seat=Number.isInteger(f.i)?f.i:f.crew?.includes(s.seat)?s.seat:-1
 const p=s.planets[d.aim[seat]]
 return p&&!p.broken&&p.index!==f.planet?p.index:-1
}

export const CALL_J=16e6
const fallen=(s,f,i)=>f&&f.side===i&&f.state==='down'&&f.zone==='planet'&&f.planet>=3&&
 f.downTime>=4&&!s.planets[f.planet]?.broken&&!s.planets[i].broken
const waiting=(s,id,i)=>Number.isInteger(id)&&fallen(s,s.fighters[id],i)&&s.stats.day.arks[i].target!==id
export function signal(s,f){
 if(!s.stats.day?.routes?.signals||!f||!fallen(s,f,f.side))return ''
 const d=s.stats.day,a=d.arks?.[f.side]
 if(!a?.built||!s.planets[f.side].heartAlive)return ''
 if(a.target===f.i)return 'Coming'
 if(d.routes.signals[f.side]===f.i)return 'Sent'
 return d.routes.signals[f.side]===null?'Call':''
}
// A sent call waits in the same queue as the flight. Only the assigned
// pilot gets a star, and only once the lantern is actually between worlds.
export function dispatch(s,f){
 const state=signal(s,f)
 if(!state)return null
 const lamp=s.stats.day.arks[f.side],world=s.planets[f.planet].name
 let notice,tip,star=null
 if(state==='Call'){
   notice='Call for help · '+world
   tip='Down on '+world
 }else if(state==='Coming'){
   notice='Lantern inbound · '+world
   if(lamp.zone==='space')star={u:lamp.u,lat:lamp.spaceLat??0,alt:lamp.spaceAlt??0}
   tip=star?'Follow the gold star.':lamp.planet===f.planet?'Approaching your position.':'Leaving '+s.planets[lamp.planet].name+'.'
 }else{
   const busy=lamp.carryingBody>=0?'Returning with a passenger':
     lamp.target>=0||lamp.headland!==undefined?'Finishing a flight':
     lamp.zone!=='planet'||lamp.planet!==lamp.side?'Returning to port':''
   const charge=Math.floor(lamp.charge/1e5)/10
   notice='Call sent · '+(busy||(lamp.charge<CALL_J?charge+' / '+CALL_J/1e6+' MJ':'Flight queued'))
   tip=busy?busy+'. Your call is queued.':lamp.charge<CALL_J?
     'Lantern charge · '+charge+' / '+CALL_J/1e6+' MJ':'Flight queued. Watch for the gold star.'
 }
 return {state,notice,tip,star}
}
export function requestLift(s,f,emit){
 if(signal(s,f)!=='Call')return false
 const d=s.stats.day
 d.routes.signals[f.side]=f.i
 d.dispatch=f.name+' called from '+s.planets[f.planet].name
 d.since=s.time
 emit('signal-sent',{by:f.i,planet:f.planet,at:[...f.worldPos]})
 return true
}
export function clearSignals(s){
 const d=s.stats.day.routes
 if(!d)return
 for(let i=0;i<2;i++)if(d.signals[i]!==null&&!waiting(s,d.signals[i],i))d.signals[i]=null
}

// A dive may use the whole width of the crossing. Keep the pilot above
// the actual curve even between survey points and at full downward trim.
export function clearPass(planets,x){
 for(const p of planets){
   const r=p.R+8,y=x[1]-p.at[1]
   if(y>=r)continue
   const dx=x[0]-p.at[0],dz=x[2]-p.at[2]
   if(Math.abs(dx)>=r||Math.abs(dz)>=r)continue
   const h=r*r-dx*dx-dz*dz
   if(h>0&&(y<0||y*y<h))x[1]=p.at[1]+Math.sqrt(h)
 }
 return x
}
