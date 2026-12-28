// Ra · one local warning you can read in the world, then a physical cost.
// The clock is simulation time, including after a save and replay.
import {ports} from './ports.mjs'
import {goods,distance,source} from './parcels.mjs'
import {outfit} from './keeps.mjs'
const extra=(s,side,slot,rate)=>Math.min(3,outfit(goods(s),side,slot))*rate
export const windbreak=(s,side)=>1-extra(s,side,1,.16)
export const armour=(s,f)=>f.zone==='planet'&&f.planet===f.side&&
 distance(f.localPos,s.planets[f.side].yardAt)<=54?1-extra(s,f.side,2,.075):1
export const spring=(s,f)=>f.planet===f.side&&distance(f.localPos,s.planets[f.side].yardAt)<=28?
 1+extra(s,f.side,3,.18):1
export const bellSpeed=(s,side)=>1+extra(s,side,4,.12)
const cycle=[13,17,15,19,21]
export function weather(s,i){
 if(!goods(s)||s.planets[i]?.broken)return null
 const span=cycle[i],now=(s.time+(s.seed%17)+i*3)%span
 const left=span-now
 return {warning:left<=4,active:left<=2,remaining:left,power:left<2?Math.sin(left*Math.PI/2):0,name:ports[i].danger}
}
export function conditions(s,f,floor){
 if(f.zone!=='planet'||!goods(s)||f.state!=='up'||f.launching)return null
 const h=weather(s,f.planet)
 if(!h?.warning)return null
 const gap=distance(f.localPos,source(s.planets[f.planet],floor))
 if(gap>=18)return null
 return {...h,intensity:h.power*Math.min(1,(18-gap)/6)}
}
export function exposure(s,f,floor,dt,pay){
 const h=conditions(s,f,floor)
 if(!h?.active)return 1
 const k=h.intensity*windbreak(s,f.side)*(f.guarding ? .14 : 1)
 // Light and heat return to the reserve. Wind is an acceleration, not
 // an offset that snaps back when the weather ends.
 switch(f.planet){
   case 0:pay(1.05e6*dt*k);break
   case 1:f.fatigue=Math.min(.50,f.fatigue+.16*dt*k);break
   case 2:return 1-.69*k
   case 3:f.v[0]+=43*dt*k;f.v[2]-=16*dt*k;break
   case 4:f.v[1]+=23*dt*k;return 1-.25*k
 }
 return 1
}
