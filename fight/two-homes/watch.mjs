// Ra · the daylight stored in the common reserve crosses from Cinder at night.
// A planet, a player and one clock. Earlier saves join on the next full night.
import {MJ,END,invite,raise,settle,station,validStand,limits} from './stand.mjs'
const {min,round,floor}=Math
function warning(s,day=s.stats.day.number){
 // Every third ember falls heavy. Both crews face the same load.
 const wave=(s.sky+day*5)%3
 return [24,32,40][(wave+3)%3]*MJ
}
function direction(s,i){return ((s.sky+s.stats.day.number+i)&1)?-1:1}
export function night(s,emit,draw,back){
 const d=s.stats.day
 if(d.phase!=='Night'||s.tick%120!==0)return
 const now=s.time%600
 if(now===480&&d.watch?.[0].day!==d.number){
   const homes=s.planets.slice(0,2),eligible=homes.filter(p=>!p.broken&&p.heartAlive).length
   const each=eligible&&!s.planets[2].broken?min(warning(s),floor(s.atom.reserveJ/eligible)):0
   d.watch=homes.map(p=>{
     const g=invite(d.number,p.index,p.broken||!p.heartAlive?0:draw(each),direction(s,p.index))
     if(g.emberIn)emit('ember',{planet:p.index,hit:g.emberIn,at:s.planets[2].top.slice(),heading:g.heading})
     return g
   })
   if(each){d.dispatch='Embers from Cinder  ·  Reach your heart and raise a guardian';d.since=s.time}
 }
 if(now!==END||d.watch?.[0].day!==d.number)return
 for(const g of d.watch)settle(s,g,back,emit)
 const g=d.watch[s.fighters[s.seat]?.side??0]
 if(g.emberIn){
   const p=s.planets[g.side],n=g.by.length
   d.dispatch=p.name+'  ·  '+(g.blockedJ===g.emberIn?n+' held the sky':round(g.lostJ/MJ)+' MJ lost at the heart')
   d.since=s.time
 }
}
export function lend(s,f,it,emit){
 const d=s.stats.day,g=d.watch?.[f.side]
 if(!g?.emberJ||g.done||d.phase!=='Night')return
 const paid=raise(s,g,f,it,emit)
 if(paid){
   if(f.i===s.seat){
     const b=station(g,f.i)
     d.dispatch='You lent '+b.mj+' MJ  ·  '+b.role;d.since=s.time
   }
 }
}
export function nightCount(s){
 const d=s.stats.day
 if(!d.watch)return true
 const day=d.phase==='Night'?d.number:d.number-1
 return Array.isArray(d.watch)&&d.watch.length===2&&d.watch.every((g,i)=>
   validStand(s,g,i)&&g.day===day&&g.emberIn<=warning(s,day)&&
   g.heading===(((s.sky+day+i)&1)?-1:1))
}
export function fingerprint(s,mix){
 for(const g of s.stats.day?.watch||[]){
   mix(g.day);mix(g.side);mix(g.heading);mix(g.emberJ);mix(g.emberIn);mix(g.inJ)
   mix(g.outJ);mix(g.blockedJ);mix(g.lostJ);mix(round(g.dent*1e6));mix(g.done?1:0)
   for(const b of g.by){mix(b.i);mix(b.mj);mix(b.aim);mix(round(b.backJ))}
 }
}
export function forecast(s,side){
 const d=s.stats.day,g=d?.watch?.[side]
 if(!g?.emberIn)return null
 const stats=limits(g),seconds=END-(s.time-(g.day-1)*600)
 return {g,stats,seconds,where:g.heading<0?'west':'east',enough:g.done?g.blockedJ===g.emberIn:stats.catchJ>=g.emberJ}
}
