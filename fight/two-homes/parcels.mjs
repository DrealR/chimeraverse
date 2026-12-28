// Mei · a treasure has exactly one address. It first exists in the rock,
// then between hands, in free flight, or at a hearth. This is separate from
// loose building ore and never adds energy to a fighter.
import {ports} from './ports.mjs'
import {lift,seal,trace,outfit} from './keeps.mjs'
export const goods=s=>s.stats.day?.routes?.haul
export const inHand=(a,i)=>a?.lots.find(w=>w.unit?.ids?.includes(i))
export const walkingWith=(a,i)=>a?.teams.find(t=>t.ids.includes(i))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const empty=f=>f.state==='up'&&f.kin.canCarry&&f.carryingBody<0&&!f.carry.metalKg&&!f.carry.stoneKg
export const ready=(s,f)=>empty(f)&&!f.launching&&f.zone==='planet'&&f.stagger<=0&&!inHand(goods(s),f.i)
export const sailMark=f=>[f.u,f.spaceLat,f.spaceAlt]
export function source(p,floor){
 const [x,z]=ports[p.index].near
 return [x,floor(p,x,z)+1.25,z]
}
export function placement(s,w,floor){
 const u=w.unit
 if(!u)return w.stock&&!s.planets[w.origin].broken?{planet:w.origin,pos:source(s.planets[w.origin],floor)}:null
 if(u.where==='held')return {carrier:s.fighters[u.ids[0]]}
 if(u.where==='loose')return {planet:u.planet,pos:u.pos}
 return {sail:u.sail}
}
export function soundLoad(s){
 const a=goods(s)
 if(!a)return s.planets.length<=3
 if(!seal(a,s.fighters.length,s.time))return false
 for(const w of a.lots){
   const u=w.unit
   if(u?.where!=='held')continue
   const chief=s.fighters[u.ids[0]]
   if(chief.planet!==u.planet||u.home!==chief.side||!['space','planet'].includes(chief.zone))return false
   for(const i of u.ids){
     const f=s.fighters[i],t=walkingWith(a,i)
     if(!empty(f)||f.side!==u.home||f.planet!==chief.planet||f.zone!==chief.zone||
         (t&&(t.origin!==w.origin||t.home!==u.home||t.leg!=='return'))||
         (f.zone==='space'&&(f.destPlanet!==u.home||f.u!==chief.u))||
         distance(f.worldPos,chief.worldPos)>12)return false
   }
 }
 return a.teams.every(t=>t.ids.every(i=>s.fighters[i].side===t.home&&s.fighters[i].state==='up'))
}
export function loadStamp(a,mix){
 if(!a)return
 for(const code of JSON.stringify(a))mix(code.charCodeAt(0))
}
export function closest(s,f,floor){
 const a=goods(s)
 if(!a||f.zone!=='planet')return null
 let best=Infinity,find=null
 for(const w of a.lots){
   if(w.origin===f.side)continue
   const p=placement(s,w,floor)
   if(p?.planet!==f.planet)continue
   const gap=distance(f.localPos,p.pos)
   if(gap<best){best=gap;find={w,gap,point:p.pos}}
 }
 return find
}
export function tell(s,line){
 s.stats.day.dispatch=line;s.stats.day.since=s.time
}
// A trail is made from measured samples on a homeward leg. No samples
// until lift-off. Marking a point, dropping cargo or just seeing it is free.
export function sample(u,f){
 const m=sailMark(f),points=u.path,last=points.at(-1)
 if(!last||Math.abs(m[0]-last[0])>.049){
   if(points.length<21)points.push(m)
   else points[20]=m
 }
}
export const beacon=(s,side)=>14+Math.min(3,outfit(goods(s),side,0))*4
export function bank(s,w,emit){
 const a=goods(s),u=w.unit
 if(u?.where!=='held')return false
 const p=s.planets[u.home],lead=s.fighters[u.ids[0]],port=ports[w.origin]
 if(p.broken||lead.zone!=='planet'||lead.planet!==u.home||distance(lead.localPos,p.yardAt)>beacon(s,u.home))return false
 w.bank[u.home]++;w.unit=null
 if(u.path.length)trace(a,w.origin,u.home,[...u.path,[u.home,0,0]],s.time)
 a.teams=a.teams.filter(t=>t.origin!==w.origin||t.home!==u.home)
 tell(s,lead.name+' brought '+port.treasure.toLowerCase()+' home · '+port.effect)
 emit('home-treasure',{by:lead.i,crew:u.ids.slice(),side:u.home,origin:w.origin,kg:port.mass,at:[...lead.worldPos]})
 return true
}
export function liftHere(s,w,leader,helpers,floor,emit){
 const a=goods(s),n=lift(w,6),p=placement(s,w,floor)
 if(!a||!n||!ready(s,leader)||leader.side===w.origin||p?.planet!==leader.planet||
    s.planets[p.planet].broken||distance(leader.localPos,p.pos)>8)return false
 if(w.unit?.last===leader.i&&s.time-w.unit.depart<.55)return false
 const team=[leader.i]
 for(const f of helpers){
   if(team.length===n)break
   if(f.i===s.seat||team.includes(f.i)||!ready(s,f)||f.side!==leader.side||f.planet!==p.planet||
      distance(f.localPos,p.pos)>8||distance(f.localPos,leader.localPos)>10)continue
   const other=walkingWith(a,f.i)
   if(!other||other.origin===w.origin)team.push(f.i)
 }
 if(team.length!==n)return false
 const prior=w.unit,home=leader.side,old=walkingWith(a,leader.i)
 if(old&&old.origin!==w.origin)return false
 const stole=prior&&prior.home!==home
 if(!prior)w.stock--
 w.unit={where:'held',ids:team,home,planet:p.planet,t:s.time,path:prior&&!stole?prior.path:[]}
 for(const t of a.teams)if(t.home===home&&t.origin===w.origin)t.leg='return'
 for(const i of team){
   const f=s.fighters[i]
   f.wantStrike=f.wantBeam=false;f.strikeAnim=0
   s.stats.day.routes.aim[i]=-1
 }
 const what=ports[w.origin].treasure.toLowerCase()
 tell(s,leader.name+(stole?' stole ':prior?' caught ':' lifted ')+what+' · '+n+(n===1?' carrier':' carriers'))
 emit(stole?'treasure-stolen':prior?'treasure-caught':'treasure-lifted',{by:leader.i,crew:team.slice(),side:home,origin:w.origin,at:[...leader.worldPos]})
 return true
}
export function letGo(s,w,toss,emit){
 const u=w.unit
 if(u?.where!=='held')return false
 const a=goods(s),f=s.fighters[u.ids[0]],{home,path}=u
 const base={home,path,last:f.i,t:s.time,planet:f.planet}
 let receiver
 if(f.zone==='space'){
   w.unit={...base,where:'drift',dest:f.destPlanet,sail:sailMark(f)}
 }else{
   const pos=f.localPos.slice();pos[1]+=1.55
   const v=[0,0,0]
   if(toss){
     let best=26
     for(const mate of s.fighters){
       if(mate.planet!==f.planet||mate.side!==home||!ready(s,mate))continue
       const gap=distance(pos,mate.localPos)
       if(gap<best&&gap>2){receiver=mate;best=gap}
     }
     const time=receiver?Math.max(.24,best/27):.65
     const goal=receiver?receiver.localPos:pos.map((x,j)=>x+f.face[j]*14)
     for(let j=0;j<3;j++)v[j]=(goal[j]-pos[j])/time
     v[1]+=.5*s.planets[f.planet].medium.fallG*time+1/time
   }
   w.unit={...base,where:'loose',depart:s.time,pos,v}
 }
 a.teams=a.teams.filter(t=>!t.ids.some(i=>u.ids.includes(i)))
 tell(s,f.name+(toss?' threw ':' dropped ')+ports[w.origin].treasure.toLowerCase())
 emit(toss?'treasure-thrown':'treasure-dropped',{by:f.i,to:receiver?.i??-1,origin:w.origin,at:[...f.worldPos]})
 return true
}

// One physics body even for a four-hand load. Steering comes from the
// leader. Each hand pays for its own body plus an equal share of the load.
export function align(s,w,floor,sync){
 const u=w.unit,f=s.fighters[u.ids[0]],others=u.ids.slice(1)
 u.planet=f.planet
 if(f.zone==='space')sample(u,f)
 for(let j=0;j<others.length;j++){
   const mate=s.fighters[others[j]],off=[-2.15,2.15,0][j]
   for(const k of ['planet','zone','destPlanet','u','launching','legFromPlanet','fromMiddle','crossStartedAt'])mate[k]=f[k]
   mate.spaceLat=Math.max(-50,Math.min(50,f.spaceLat+off));mate.spaceAlt=Math.max(-40,f.spaceAlt-(j===2?2:0))
   for(let k=0;k<3;k++){mate.v[k]=f.v[k];mate.face[k]=f.face[k]}
   if(f.zone==='planet'){
     const x=f.localPos[0]+off,z=f.localPos[2]+(j===2?2.3:0)
     mate.localPos[0]=x;mate.localPos[1]=Math.max(f.localPos[1],floor(s.planets[f.planet],x,z));mate.localPos[2]=z
   }
   mate.wantStrike=mate.wantBeam=mate.gathering=mate.guarding=false
   mate.idleTime=0;mate.lastActionAt=s.time
   sync(mate)
 }
}
export function flight(s,w,dt,floor,emit){
 const a=goods(s),u=w.unit
 if(!u||u.where==='held')return
 if(u.where==='drift'){
   const target=ports[u.dest].u,left=target-u.sail[0]
   if(Math.abs(left)>dt/65){u.sail[0]+=Math.sign(left)*dt/65;return}
   w.unit={home:u.home,planet:u.dest,t:u.t,last:u.last,depart:s.time,where:'loose',
           path:u.path,pos:[u.sail[1],38+u.sail[2],0],v:[0,0,0]}
   return
 }
 const p=s.planets[u.planet],{pos,v}=u
 if(p.broken||s.time-u.t>54||Math.hypot(pos[0],pos[2])>410||Math.abs(pos[1])>1750){
   w.stock++;w.unit=null;a.miss++
   emit('treasure-lost',{origin:w.origin,side:u.home,by:u.last})
   return
 }
 if(v[0]||v[1]||v[2]||pos[1]>floor(p,pos[0],pos[2])+.56){
   v[1]-=p.medium.fallG*dt
   for(let j=0;j<3;j++)pos[j]+=dt*v[j]
   const ground=floor(p,pos[0],pos[2])+.55
   if(pos[1]<ground){
     pos[1]=ground
     v[1]=v[1]<-3?-v[1]*.27:0
     for(const j of [0,2])v[j]=Math.abs(v[j])>.15?v[j]*.86:0
   }
 }
 // No fast grabs through a wall. The first hand physically in reach wins.
 if((s.tick%4)===0){
   for(const f of s.fighters){
     if(f.planet!==u.planet||f.zone!=='planet'||!ready(s,f)||f.side===w.origin||
        (u.last===f.i&&s.time-u.depart<1.1)||distance(f.localPos,pos)>2.85)continue
     if(liftHere(s,w,f,s.fighters,floor,emit))return
   }
 }
}
