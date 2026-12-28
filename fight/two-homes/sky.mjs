import {goods,inHand} from './parcels.mjs'
import {berth,route} from './atlas.mjs'
import {scatter} from './cargo.mjs'
import {lantern} from './lantern.mjs'
// Deji's shared sky. Times and distances refer to the same running match.
// The middle landing is sampled from the actual crossing. There is no second map.
import {battleWorld} from './cinder.mjs'
import {gain,START_SPEED,MAX_SPEED,GAIN} from './growth.mjs'
export const DAY=600,COUNT=30
export {homeSide} from './accord.mjs'
export const homeSlot=i=>i<20?i%10:10+i%5
export function bell(time){
 const seconds=time%DAY
 return {n:Math.floor(time/DAY)+1,name:seconds<90?'Morning':seconds<300?'Noon':seconds<480?'Evening':'Night',seconds}
}
export function middle(arch){
 const top=arch.sample(.5)
 top[1]-=38
 const {R}=battleWorld
 return {...battleWorld,role:'contested',top,at:[top[0],top[1]-R,top[2]],yardAt:[0,2,-32],deposits:{metalBlocks:144,stoneBlocks:180,lightVeins:80}}
}
export const foot=(p,margin=.005)=>p>=2?berth(p):p===0?margin:1-margin
export const bearing=f=>f.destPlanet>=2?(f.u<berth(f.destPlanet)?1:-1):f.destPlanet===1?1:-1
export function progress(f){
  if(f.destPlanet>=3||f.planet>=3){
    const end=berth(f.destPlanet),start=berth(f.planet),span=Math.abs(end-start)
    if(span)return Math.max(0,1-Math.abs(f.u-end)/span)
  }
  if(f.destPlanet===2)return 1-2*Math.abs(f.u-.5)
  const u=f.destPlanet===1?f.u:1-f.u
  return f.planet===2||f.fromMiddle?Math.max(0,2*u-1):u
}
export const reached=f=>f.destPlanet>=2?f.u===berth(f.destPlanet):f.destPlanet===1?f.u>=.999:f.u<=.001
export function sail(f,dir,step){
 const u=f.u+dir*step
 const end=berth(f.destPlanet)
 return f.destPlanet>=2?(dir>0?Math.min(end,u):Math.max(end,u)):Math.max(0,Math.min(1,u))
}
export function where(s,f,otherwise){
 if(!s.stats.day)return otherwise
 const home=f.side,cargo=f.carry??f.cargo
 if(f.planet!==home&&(f.carryingBody>=0||cargo?.metalKg>0||cargo?.stoneKg>0))return home
 if(f.planet!==home&&Number.isInteger(f.i)&&inHand(goods(s),f.i))return home
 const aimed=route(s,f)
 if(aimed>=0&&!cargo?.stoneKg&&!cargo?.metalKg&&!(f.carryingBody>=0))return aimed
 if(f.planet>=3)return home
 if(f.planet===2)return bell(s.time).name==='Evening'&&!s.planets[1-home].broken?1-home:home
 if(f.planet!==home||s.planets[2].broken||s.planets[home].broken)return otherwise
 // Every third scout breaks for the rival heart during the evening.
 if(bell(s.time).name==='Evening'&&f.slot%3===1)return otherwise
 return 2
}
export function newDay(planets){
 return {number:1,phase:'Morning',pace:Array(COUNT).fill(START_SPEED),
   claim:[0,0],held:[0,0],hauls:[0,0],trails:[],fall:[],shipped:[0,0],roots:[0,0],arks:planets.slice(0,2).map(lantern),
   source:Array(COUNT).fill(null),dispatch:'Ten scouts at Cinder Field',since:0}
}
export function pace(s,f){
 const day=s.stats.day
 return !day?1:1+.12*(day.pace[f.i]-START_SPEED)/(MAX_SPEED-START_SPEED)
}
function learned(day,i,why){if(i>=0&&i<day.pace.length)day.pace[i]+=gain(day.pace[i],GAIN[why])}
function message(s,line){
 const day=s.stats.day
 day.dispatch=line;day.since=s.time
}
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function remember(s,e){
 const d=s.stats.day
 if(e.type==='down'){
   const f=s.fighters[e.who]
   if(e.by>=0&&s.fighters[e.by].side!==f.side)learned(d,e.by,'win')
   if(f.carry.stoneKg||f.carry.metalKg){
     // The original wreckage account pays for any later salvage.
     s.wreckage.stoneKg+=f.carry.stoneKg;s.wreckage.metalKg+=f.carry.metalKg
     scatter(d,f,f.carry,d.source[f.i])
     f.carry.stoneKg=f.carry.metalKg=0;d.source[f.i]=null
   }
 }
 if(e.type==='revive'){learned(d,e.by,'rescue');message(s,(s.fighters[e.by]?.name??s.planets[e.side].name+' lantern')+' brought '+s.fighters[e.who].name+' back')}

}
export function passTime(s,emit){
 const d=s.stats.day,p=s.planets[2]
 for(const e of s.stepEvents)remember(s,e)
 if(s.tick%120!==0)return
 const clock=bell(s.time)
 if(clock.name!==d.phase){
   d.number=clock.n;d.phase=clock.name
   message(s,d.phase==='Night'?'Night  ·  Crews fly out for the fallen':d.phase==='Evening'?'Evening  ·  Defend your heart':d.phase==='Morning'?'Morning  ·  Bring Cinder ore to the yard':'Noon  ·  The race for Cinder Field')
   emit('turn-sky',{day:d.number,phase:d.phase,planet:p.index})
 }
 d.trails=d.trails.filter(t=>s.time-t.at<180)
 if(p.broken)return
 const feet=[0,0]
 for(const f of s.fighters){
   if(f.state!=='up'||f.zone!=='planet'||f.planet!==2||near(f.localPos,p.heartAt)>30)continue
   feet[f.side]++
 }
 if(p.owner>=0)d.held[p.owner]++
 for(const id of [0,1]){
   const mine=feet[id]>0&&feet[1-id]===0
   d.claim[id]=Math.max(0,Math.min(8,d.claim[id]+(mine?1:-1)))
   if(d.claim[id]===8&&p.owner!==id){
     p.owner=id;message(s,s.planets[id].name+' took the Cinder crossing')
     emit('crossing-held',{side:id,planet:2,at:[...p.top]})
   }
 }
}
