// Mei · some people find, some carry, others watch the way home.
// Only volunteer minds receive a route. No job supplies the player's input.
import {ports} from './ports.mjs'
import {goods,inHand,walkingWith,ready,closest,placement,liftHere,letGo,tell,distance,bank,align,flight} from './parcels.mjs'
import {lift,fade,light,outfit} from './keeps.mjs'
const goal=(t,f)=>t.leg==='return'?f.side:t.origin
const spare=(s,f)=>f.i!==s.seat&&ready(s,f)&&f.kin.canFly&&!walkingWith(goods(s),f.i)
const minHands=w=>Math.max(2,lift(w,6))
const interest=(s,w,side)=>{
 const a=goods(s)
 // More glow means this path has just worked. Either crew can see it.
 let heat=0
 for(const t of a.traces)if(t.origin===w.origin)heat=Math.max(heat,light(t,s.time))
 return heat
}
export function assembleCrew(s,f,w,emit){
 const a=goods(s),home=f.side,origin=w.origin,need=minHands(w)
 if(!a||origin===home||w.unit?.ids||!ready(s,f)||!f.kin.canFly||walkingWith(a,f.i)||s.planets[origin].broken||
    (!w.stock&&!w.unit)||a.teams.some(t=>t.home===home&&t.origin===origin))return false
 const ids=[f.i],all=s.fighters.filter(m=>m!==f&&m.side===home&&spare(s,m)&&m.planet===f.planet)
 all.sort((m,n)=>distance(m.localPos,f.localPos)-distance(n.localPos,f.localPos)||m.i-n.i)
 const target=Math.min(6,need+1+(interest(s,w,home)>100?1:0))
 for(const m of all){if(ids.length===target)break;ids.push(m.i)}
 if(ids.length<need)return false
 a.teams.push({home,origin,at:s.time,ids,leg:'seek'})
 if(ids.includes(s.seat)&&f.planet!==origin)s.stats.day.routes.aim[s.seat]=origin
 const follows=interest(s,w,home)>0
 tell(s,f.name+(follows?' followed a trail to ':' is leading '+ids.length+' to ')+ports[origin].name)
 emit('crew-formed',{side:home,origin,by:f.i,crew:ids.slice(),follows,at:[...f.worldPos]})
 return true
}
export function allot(s,emit){
 const a=goods(s),phase=s.time%600
 if(phase<90||phase>=271)return
 for(const side of [0,1]){
   let n=a.teams.filter(t=>t.home===side).length
   if(n>=2)continue
   const options=a.lots.filter(w=>w.origin!==side&&w.stock&&!w.unit&&!s.planets[w.origin].broken&&
     !a.teams.some(t=>t.origin===w.origin&&t.home===side))
   const day=Math.floor(s.time/600)
   const score=w=>interest(s,w,side)*.5+(w.origin>=2?10:0)+((s.seed+w.origin*7+side*3+day+n*4)%11)-
                    7*outfit(a,side,w.origin)
   options.sort((u,v)=>score(v)-score(u)||u.origin-v.origin)
   for(const w of options){
     const pool=s.fighters.filter(f=>spare(s,f)&&f.side===side&&(f.planet===w.origin||f.planet===side))
     pool.sort((a,b)=>Number(b.planet===w.origin)-Number(a.planet===w.origin)||b.charge-a.charge||a.i-b.i)
     let success=false
     for(const f of pool)if(assembleCrew(s,f,w,emit)){n++;success=true;break}
     if(n>=2||success)break
   }
 }
}
export function planFor(s,f,floor,launch){
 const a=goods(s),t=walkingWith(a,f.i),w=inHand(a,f.i),side=f.side
 if(!t&&!w)return null
 const it={move:[0,0,0],target:-1,targetShip:-1,boardShip:-1,grabBody:-1,giveTo:-1,launchShip:-1}
 const dest=w?side:goal(t,f),lot=w??a.lots[t.origin]
 if(f.zone==='space'){
   it.boost=true
   // Steer through the nearest measured point, not a line to a menu pin.
   const road=a.traces.find(r=>r.origin===lot.origin&&light(r,s.time)>0)
   if(road){
     let m=road.path[0]
     for(const q of road.path)if(Math.abs(q[0]-f.u)<Math.abs(m[0]-f.u))m=q
     it.move[2]=Math.max(-1,Math.min(1,(m[1]-f.spaceLat)*.65))
     it.move[1]=Math.max(-1,Math.min(1,(m[2]-f.spaceAlt)*.65))
   }
   return it
 }
 const near=dest===f.planet
 // A human captain chooses when to leave and who gets the first lift.
 // A free lookout stays at the shoulder while a carrier gathers to launch.
 const caller=t&&t.ids[0]===s.seat?s.fighters[s.seat]:null
 const lead=lot.unit?.ids?s.fighters[lot.unit.ids[0]]:caller
 if(!w&&caller&&t.leg==='seek'&&!near&&caller.zone==='planet'&&
    caller.planet===f.planet&&!caller.launching){it.gather=true;return it}
 const lookout=!w&&t&&f.i===t.ids.at(-1)&&t.ids.length>lift(lot,6)
 if(lookout&&lead&&lead.zone==='planet'&&f.planet===lead.planet&&f.planet===t.origin){
   let foe=null,d=55
   for(const rival of s.fighters){
     if(rival.side===f.side||rival.zone!=='planet'||rival.planet!==f.planet||rival.state!=='up')continue
     const near=distance(rival.localPos,lead.localPos)
     if(near<d){d=near;foe=rival}
   }
   if(foe){
      const range=distance(f.localPos,foe.localPos)
      it.target=foe.i;it.strike=range<=10;it.beam=range>10&&range<=52&&f.charge>=4e6
      if(!it.beam&&!it.strike)it.gather=true
      const point=foe.localPos.map((v,i)=>v*.35+lead.localPos[i]*.65)
      for(let k=0;k<3;k++)it.move[k]=(point[k]-f.localPos[k])/Math.max(5,distance(point,f.localPos))
      return it
   }
   if(t.leg==='return'&&!lead.launching){it.gather=true;return it}
 }
 if(!near){
   s.stats.day.routes.aim[f.i]=dest
   if(f.charge>=launch+1e6||f.launching)it.launchSolo=true
   else it.gather=true
   return it
 }
 let point=s.planets[dest].yardAt
 if(!w&&t.leg==='seek'){
   const here=placement(s,lot,floor)
   if(here?.planet!==f.planet){it.guard=true;return it}
   point=here.pos
 }
 const gap=distance(point,f.localPos)
 if(gap<3.2){it.gather=true;return it}
 const scale=1/Math.max(6,gap)
 for(let i=0;i<3;i++)it.move[i]=(point[i]-f.localPos[i])*scale
 it.boost=gap>45&&f.charge>1.5e6
 return it
}

export function cargoKey(s,f,kind,floor,emit){
 const a=goods(s),w=inHand(a,f.i)
 if(!a||f.state!=='up')return false
 if(w){
   if(kind==='throw'&&f.zone!=='planet'){
     tell(s,'Throw from solid ground. You still have '+ports[w.origin].treasure.toLowerCase()+'.')
     return false
   }
   if(kind==='take'&&bank(s,w,emit))return true
   return letGo(s,w,kind==='throw'&&f.zone==='planet',emit)
 }
 if(kind!=='take'||!ready(s,f))return false
 const party=walkingWith(a,f.i)
 const close=closest(s,f,floor)
 if(party&&party.leg==='seek'&&party.origin===f.planet&&close?.w.origin===party.origin&&close.gap>8){
   tell(s,'Fly within 8 m of '+ports[party.origin].treasure.toLowerCase()+' to lift.')
   return false
 }
 if(close&&close.gap<=8){
   if(liftHere(s,close.w,f,s.fighters,floor,emit))return true
   if(!party)assembleCrew(s,f,close.w,emit)
   tell(s,ports[close.w.origin].treasure+' needs '+lift(close.w,6)+' hands · gather here')
   return false
 }
 if(party){
    for(const i of party.ids)if(s.stats.day.routes.aim[i]===party.origin)s.stats.day.routes.aim[i]=-1
    a.teams=a.teams.filter(t=>t!==party)
    s.stats.day.routes.aim[f.i]=-1
    tell(s,f.name+' left the expedition')
    return true
 }
 const i=s.stats.day.routes.aim[f.i]
 const lot=a.lots[i>=0?i:f.planet===f.side?2:f.planet]
 if(!lot||!assembleCrew(s,f,lot,emit)){
   tell(s,'Find free hands nearby · '+(lot?minHands(lot):2)+' needed')
   return false
 }
 return true
}
export function assembleLoads(s,floor,emit){
 const a=goods(s)
 if(!a)return
 for(const w of a.lots){
   const u=w.unit
   if(u?.ids?.some(i=>!emptyForLoad(s.fighters[i],u)))letGo(s,w,false,emit)
 }
 for(let j=a.teams.length-1;j>=0;j--){
   const t=a.teams[j],w=a.lots[t.origin]
   const bad=t.ids.some(i=>s.fighters[i].state!=='up'||s.fighters[i].side!==t.home)
   if(bad||s.time-t.at>148||(t.leg==='seek'&&(!w.stock&&!w.unit||w.unit?.ids&&w.unit.home!==t.home))||
       (t.leg==='return'&&!w.unit?.ids)){
     for(const i of t.ids)if(i!==s.seat&&s.stats.day.routes.aim[i]===goal(t,s.fighters[i]))s.stats.day.routes.aim[i]=-1
     a.teams.splice(j,1)
   }
 }
 if(s.tick%120===0)fade(a,s.time)
 if(s.tick%720===0)allot(s,emit)
 if(s.tick%12!==0)return
 for(const t of a.teams){
   if(t.leg!=='seek'||t.ids[0]===s.seat)continue
   const candidates=t.ids.map(i=>s.fighters[i])
   for(const f of candidates){
     if(f.i===s.seat||f.planet!==t.origin||!ready(s,f))continue
     if(liftHere(s,a.lots[t.origin],f,candidates,floor,emit))break
   }
 }
}
const emptyForLoad=(f,u)=>f.state==='up'&&f.side===u.home&&f.carryingBody<0&&!f.carry.stoneKg&&!f.carry.metalKg
export function finishLoads(s,dt,floor,sync,emit){
 const a=goods(s)
 if(!a)return
 for(const w of a.lots){
   if(!w.unit)continue
   if(!w.unit.ids){flight(s,w,dt,floor,emit);continue}
   if(w.unit.ids.some(i=>!emptyForLoad(s.fighters[i],w.unit)))letGo(s,w,false,emit)
   else{align(s,w,floor,sync);bank(s,w,emit)}
 }
 for(let j=a.teams.length-1;j>=0;j--){
   const t=a.teams[j]
   if(t.ids.some(i=>s.fighters[i].state!=='up'||s.fighters[i].side!==t.home))a.teams.splice(j,1)
 }
}
