import {bellSpeed} from './weather.mjs'
import {berth,CALL_J} from './atlas.mjs'
import {beginSweep,sweep,choice,offer,releaseGuest,seek,welcome} from './accord.mjs'
import {works,serve} from './square.mjs'
// The rescue lantern is small enough for the yard. Its first volunteers build
// the frame from imported ore. It can fetch a fallen pilot, never stand them up
// remotely. Light must still cross the heart or cradle under the ordinary rule.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const plus=(a,b)=>a.map((x,i)=>x+b[i])
export function lantern(p){
  const local=plus(p.heartAt,[0,4,0])
  return {i:-1,side:p.index,built:false,stoneKg:0,metalKg:0,charge:0,zone:'planet',
    planet:p.index,localPos:local,worldPos:plus(p.top,local),face:[0,0,1],state:'up',
    carryingBody:-1,target:-1,aid:0,departed:0,spaceLat:0,spaceAlt:0,u:p.index,
    outJ:0,lightIn:0,by:[],cost:0}
}
export function chargeLantern(a,donor,cap,joules='charge'){
  const give=Math.max(0,Math.min(cap,donor[joules],60e6-a.charge))
  if(!give)return 0
  donor[joules]-=give
  a.charge+=give;a.lightIn+=give
  if(Number.isInteger(donor.i)){
    const known=a.by.find(q=>q.id===donor.i)
    if(known)known.j+=give
    else a.by.push({id:donor.i,j:give})
  }
  return give
}
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const along=berth
function step(v,to,speed){
  const gap=distance(v,to)
  if(!gap)return 0
  const distanceM=Math.min(gap,speed)
  for(let n=0;n<3;n++)v[n]+=(to[n]-v[n])*distanceM/gap
  return distanceM
}
function burn(a,n,returnLight){
  const used=Math.min(n,a.charge)
  a.charge-=used;a.outJ+=used;returnLight(used)
}
function move(a,s,planet,point,dt,give){
  const weight=a.carryingBody<0?1:1+s.fighters[a.carryingBody].mass/(a.stoneKg+a.metalKg)
  const speed=dt/Math.sqrt(weight)*bellSpeed(s,a.side)
  if(a.zone==='planet'){
    const p=s.planets[a.planet],exit=s.arch.sample(along(a.planet))
    const target=planet===a.planet?point:exit.map((v,i)=>v-p.top[i])
    const m=step(a.localPos,target,Math.min(speed*38,a.charge/300/weight))
    burn(a,m*300*weight,give)
    a.worldPos=plus(p.top,a.localPos)
    if(distance(a.localPos,target)>.001)return false
    if(planet===a.planet)return true
    a.zone='space';a.u=along(a.planet);a.to=planet
    return false
  }
  const target=along(planet),travel=Math.min(speed*870,a.charge/24/weight)
  const du=clamp(target-a.u,-travel/s.arch.totalM,travel/s.arch.totalM)
  burn(a,Math.abs(du)*s.arch.totalM*24*weight,give)
  a.u+=du
  s.arch.sample(a.u,0,0,a.worldPos)
  if(Math.abs(a.u-target)<1e-9){
    a.planet=planet;a.zone='planet'
    a.localPos=a.worldPos.map((v,i)=>v-s.planets[planet].top[i])
  }
  return false
}
export function flyLanterns(s,dt,emit,give,wake,draw){
  const d=s.stats.day
  for(const a of d.arks){
    if(!a.built)continue
    const home=s.planets[a.side],dock=plus(home.heartAt,[0,4,0])
    const guest=d.welcome?.calls[a.side]
    if(guest&&(home.broken||!home.heartAlive||d.phase!=='Evening'||guest.yes&&
       (a.carryingBody!==guest.i||a.charge<1e7))){
      releaseGuest(s,a,emit)
    }
    if(home.broken){
      delete a.headland
      continue
    }
    const here=a.zone==='planet'&&a.planet===a.side&&distance(a.localPos,dock)<1
    if(here){
      chargeLantern(a,home.stockpile,dt*1e6,'lightJ')
      if(a.charge<27e6)chargeLantern(a,home,Math.min(dt*5e5,home.heartLightJ-1e7),'heartLightJ')
      // The second siege used to leave the last passenger in port forever.
      // Intact lanterns can collect a little dawn light at the dock. They
      // can restart a heart once a day. Empty reserves and ruins stay dark.
      const morning=d.number>1&&d.phase==='Morning'
      if(morning&&draw&&a.charge<27e6&&(!home.heartAlive||home.heartLightJ<=1e7)){
        const got=draw(Math.min(27e6-a.charge,dt*4e5))
        a.charge+=got;a.lightIn+=got
      }
      if(!home.heartAlive&&a.charge>=20e6&&(!a.mended||morning&&(a.mendDay??1)<d.number)){
        a.mended=true;a.mendDay=d.number
        burn(a,8e6,give)
        home.heartHp=.36;home.heartAlive=true
        d.dispatch=home.name+' spent 8 MJ to restart its heart';d.since=s.time
        emit('heart-mended',{side:a.side,at:[...a.worldPos],paid:8e6})
      }
    }
    if(a.carryingBody>=0){
      if(!move(a,s,a.side,dock,dt,give))continue
      if(!home.heartAlive||a.charge<1e7)continue
      const f=s.fighters[a.carryingBody]
      if(f.carriedBy!==-2-a.side||f.state!=='carried')throw Error('Missing passenger')
      f.zone='planet';f.planet=a.side;f.localPos=[...home.heartAt]
      f.worldPos=plus(home.top,f.localPos);f.v.fill(0);f.state='down';f.carriedBy=-1
      const before=a.charge
      const res=f.side===a.side?wake(f.i,a):welcome(s,a,f,wake,emit)
      if(res.ok){
        a.aid++;a.outJ+=before-a.charge
        const b=works(s,a.side,'beacon')
        if(b&&a.called===b.day){
          serve(b,1);b.to=f.i;b.since=s.time
          emit('wish-home',{side:a.side,who:f.i,at:[...a.worldPos]})
        }
      }
      a.called=0
      a.carryingBody=-1;a.target=-1
      continue
    }
    const fly=point=>move(a,s,a.side,point,dt,give)
    if(a.headland!==undefined&&sweep(s,a,fly,emit))continue
    let target=s.fighters[a.target]
    const wait=choice(s,a,target,emit)
    if(wait==='stay'||wait==='wait')continue
    if(!target||target.zone!=='planet'||target.state!=='down'||s.planets[target.planet].broken){
      a.target=-1;target=null;a.called=0
      if(!here){
        move(a,s,a.side,dock,dt,give)
        continue
      }
      if(s.tick%120||a.charge<CALL_J||!home.heartAlive)continue
      let active=0,best=Infinity
      for(const f of s.fighters){
        if(f.side!==a.side)continue
        if(f.state==='up'||f.state==='aboard')active++
        if(f.state!=='down'||f.zone!=='planet'||f.downTime<4||s.planets[f.planet].broken)continue
        const dist=distance(a.worldPos,f.worldPos)
        if(dist<best){best=dist;target=f}
      }
      if(target&&active>4&&d.phase!=='Night'){
        const signal=works(s,a.side,'beacon')
        if(!signal||target.downTime<8)target=null
        else{signal.calls=(signal.calls??0)+1;a.called=signal.day}
      }
      // A person can call from a new moon in daylight. No recalled flight,
      // diverted passenger or free light. The 16 MJ launch gate still applies.
      const signal=d.routes?.signals[a.side],away=s.fighters[signal]
      if(away&&away.side===a.side&&away.state==='down'&&away.zone==='planet'&&away.planet>=3&&
         !s.planets[away.planet].broken){
        target=away;a.called=0
      }
      if(!target)target=seek(s,a)
      if(!target&&beginSweep(s,a)){sweep(s,a,fly,emit);continue}
      if(!target)continue
      a.target=target.i;a.departed=s.time
      emit('lantern-away',{side:a.side,who:a.target,at:[...a.worldPos]})
    }
    if(!move(a,s,target.planet,plus(target.localPos,[0,1,0]),dt,give))continue
    if(distance(a.worldPos,target.worldPos)>2)continue
    if(target.side!==a.side&&wait!=='yes'){
      if(wait!=='near'&&!offer(s,a,target,emit))a.target=-1
      continue
    }
    a.carryingBody=target.i;target.carriedBy=-2-a.side;target.state='carried';target.hidden=false
    d.dispatch=home.name+' sent a light for '+target.name;d.since=s.time
    emit('lantern-lift',{side:a.side,who:target.i,at:[...a.worldPos]})
  }
}
