// Mei · cargo has one owner at every step. The home collection is permanent.
// A lit track is a record of a crossing, not a route drawn in advance.
import {ports} from './ports.mjs'
import {lift_party,path_glow} from './watch-share.mjs'

export const RESERVE=18
const count=(n,end)=>Number.isSafeInteger(n)&&n>=0&&n<end
const validPath=p=>Array.isArray(p)&&p.length<=22&&p.every(q=>Array.isArray(q)&&q.length===3&&
 q.every(Number.isFinite)&&q[0]>=0&&q[0]<=1&&Math.abs(q[1])<=51&&Math.abs(q[2])<=46)
const when=(t,now)=>Number.isFinite(t)&&t>=0&&t<=now+.0001
const coords=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=2000)
export const weigh=i=>ports[i].mass
export const lift=(w,n)=>lift_party(Math.ceil(weigh(w.origin)/2),n)
export const manifest=planets=>({
 lots:planets.map((_,origin)=>({origin,stock:RESERVE,bank:[0,0],unit:null})),
 traces:[],teams:[],miss:0
})
export const outfit=(a,side,origin)=>a?.lots[origin]?.bank[side]??0
export const weightError=a=>a?.lots.reduce((sum,w)=>sum+Math.abs(w.stock+w.bank[0]+w.bank[1]+(w.unit?1:0)-RESERVE)*weigh(w.origin),0)??0
export function light(t,now){
 return path_glow(t.strength,Math.min(255,Math.max(0,Math.floor(now-t.at))))
}
export function fade(a,now){
 a.traces=a.traces.filter(t=>light(t,now)>0)
}
export function roads(a,now){
 return a?a.traces.map(t=>({...t,glow:light(t,now)})).filter(t=>t.glow):[]
}
export function trace(a,origin,home,points,at){
 if(points.length<2)return
 const old=a.traces.find(t=>t.origin===origin&&t.home===home)
 const strength=Math.min(180,76+(old?light(old,at):0))
 const path=points.map(q=>q.slice())
 if(old)Object.assign(old,{strength,at,path})
 else a.traces.push({origin,home,path,strength,at})
}

export function seal(a,n,now){
 if(!a||!Array.isArray(a.lots)||a.lots.length!==ports.length||!Array.isArray(a.traces)||a.traces.length>2*ports.length||
    !Array.isArray(a.teams)||a.teams.length>Math.floor(n/2)||!count(a.miss,Number.MAX_SAFE_INTEGER))return false
 const sign=new Set(),took=new Set(),mapped=new Set()
 const hand=(ids,set,max)=>Array.isArray(ids)&&ids.length>0&&ids.length<=max&&ids.every(i=>count(i,n)&&!set.has(i)&&set.add(i))
 for(const [i,w] of a.lots.entries()){
   if(!w||w.origin!==i||!count(w.stock,RESERVE+1)||!Array.isArray(w.bank)||w.bank.length!==2||
      w.bank.some((b,j)=>!count(b,RESERVE+1)||i===j&&b>0))return false
   const u=w.unit
   if(u===null)continue
   if(!u||!count(u.home,2)||!count(u.planet,a.lots.length)||!when(u.t,now)||!validPath(u.path))return false
   if(u.where==='held'){
     if(u.home===i||!hand(u.ids,took,4)||u.ids.length!==lift(w,u.ids.length)||u.pos||u.v)return false
   }else if(u.where==='loose'){
     if(!coords(u.pos)||!coords(u.v)||u.ids||!count(u.last,n)||!when(u.depart,now))return false
   }else if(u.where==='drift'){
     if(!count(u.last,n)||u.ids||!validPath([u.sail])||!count(u.dest,a.lots.length)||u.dest===u.planet)return false
   }else return false
 }
 for(const t of a.traces){
   if(!t||!count(t.origin,ports.length)||!count(t.home,2)||t.home===t.origin||!when(t.at,now)||
    !validPath(t.path)||t.path.length<2||!count(t.strength,181)||!t.strength||!outfit(a,t.home,t.origin))return false
   const id=t.origin*2+t.home
   if(mapped.has(id))return false
   mapped.add(id)
 }
 for(const crew of a.teams){
   if(!crew||!count(crew.home,2)||!count(crew.origin,ports.length)||crew.origin===crew.home||
      !when(crew.at,now)||!hand(crew.ids,sign,6)||crew.ids.length<2||!['seek','return'].includes(crew.leg))return false
 }
 return !weightError(a)
}
