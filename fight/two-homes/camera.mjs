import {homeSide,pending} from './accord.mjs'
import {minutes,point} from './square.mjs'
import {report} from './forum.mjs'
import {limits,END} from './stand.mjs'
// Cameras for Two Homes:
//   - 'auto': director telling one whole match (first ship leaving, meeting halfway, body carried home, planet break, last minute)
//   - 'overview': both planets seen at once with ships and flyers glowing between them
//   - 'follow': smooth follow of any chosen fighter or ship
//   - 'planet0' / 'planet1': high overlook of either home planet's heart and shipyard
//   - 'player': over-the-shoulder control when a player takes a body
//
// Rule: camera only reads state and never takes controls away from a player.
const {hypot,min,max,abs,sin,cos,exp,atan2}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const len=a=>hypot(a[0],a[1],a[2])
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,-1]}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// Non-degenerate right vector even at straight-up / straight-down vertical pitch.
export const rightOf=f=>unit(cross(f,abs(f[1])<0.95?[0,1,0]:[1,0,0]))
const mix3=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]

export const MODES=Object.freeze(['auto','overview','follow','planet0','planet1'])
export const HOLD_MIN=4.5 // s minimum hold before director switches shot (no rapid cuts)

// Compute the wide two-planets-at-once camera framing both round worlds and the ships between them (desktop & phone).
export function overviewFrame(s,time=0,calm=false,aspect=16/9){
  const p0=s.planets[0],p1=s.planets[1]
  const c0=p0.at,c1=p1.at
  const mid=[(c0[0]+c1[0])*0.5,(c0[1]+c1[1])*0.5+5200,(c0[2]+c1[2])*0.5]
  const chord=unit(sub(c1,c0))
  const side=unit([-chord[2],0,chord[0]])
  const sway=calm?0:sin(time*0.08)*0.12
  const dirSide=unit([side[0]*cos(sway)-chord[0]*sin(sway),0,side[2]*cos(sway)-chord[2]*sin(sway)])
  const fov=1.05
  const dist=max(64000,min(118000,41000/max(0.35,Math.tan(fov*0.5)*max(0.5,aspect))))
  const eye=add(add(mid,dirSide,dist),[0,dist*0.22,0])
  const f=unit(sub(mid,eye))
  const r=rightOf(f)
  return {eye,f,r,fov,yaw:atan2(f[0],-f[2]),base:mid,city:-1,planetIndex:-1,inSpace:true,overview:true,subject:s.planets.length>3?'All worlds':'Both worlds'}
}

// Pick the most compelling moment for the match director.
// The director follows the crew with the bigger shortfall and holds the
// shot through impact. A player's own camera and a manual follow stay free.
export function lastLight(s,held=null){
 const pair=s.stats?.day?.watch
 if(!pair)return null
 let best=null
 for(const g of pair){
   const remain=END-(s.time-(g.day-1)*600),p=s.planets[g.side]
   if(!g.emberIn||remain>13||remain< -5||p.broken)continue
   const guard=g.done?g.blockedJ:limits(g).catchJ
   const rank=held?.kind==='stand'&&held.id===g.side?Infinity:
     (g.by.length?1e9:0)+max(0,g.emberIn-guard)+(g.day+g.side)%2
   const label=p.name+'  ·  '+(g.done?(g.blockedJ===g.emberIn?'The sky held':'The heart was hit'):
     g.by.length?'Hands to the '+(g.heading>0?'east':'west'):'Ember above the heart')
   if(!best||best.rank<rank)best={kind:'stand',id:g.side,priority:9.5,rank,label}
 }
 return best
}
export function handLens(s,i,yaw,zoom,aspect,calm){
 const p=s.planets[i],g=s.stats.day.watch[i]
 const left=END-(s.time-600*(g.day-1))
 const h=max(14,limits(g).height)
 const t=min(1,max(0,(13-left)/13)),k=t*t*(3-2*t)
 const az=(calm?.33:.62-.58*k)*g.heading+yaw-.4
 const d=h*(calm?2.1:2.1-.16*k)*max(.9,zoom)*max(1,.88/max(.22,aspect))
 const heart=add(p.top,p.heartAt),aim=add(heart,[0,h*.53,0])
 const eye=add(aim,[d*sin(az),d*(calm?.135:.26-.37*k),d*cos(az)])
 eye[1]=max(eye[1],p.top[1]+7)
 const f=unit(sub(aim,eye))
 return {eye,aim,f,r:rightOf(f),fov:.94,yaw:atan2(f[0],-f[2]),base:p.top,city:p.worldIndex,
   planetIndex:i,overview:false,inSpace:false,followId:-1,guard:i}
}

function meeting(s){
 const d=s.stats?.day,secs=s.time%600
 if(d?.phase!=='Morning'||secs>55||!d.quays)return null
 const now=secs<36?Math.floor(secs/9):Math.floor((secs-36)/9)+1
 for(let j=0;j<=1;j++){
   const i=(d.number+now+j)%2,a=minutes(s,i)
   if(!a?.cards.length||s.planets[i].broken||a.closed&&!a.choice)continue
   const label=s.planets[i].name+'  ·  '+report(s,i)+(a.closed?'':'  ·  Open Crew')
   return {kind:'square',id:i,label,priority:9.5}
 }
 return null
}
export function squareLens(s,i,yaw,zoom,aspect,calm){
 const p=s.planets[i],a=minutes(s,i),dir=i?-1:1
 const near=a.closed&&a.choice,focus=near?point(s,i,a.choice):null
 const room=near?21:38
 const d=room*max(.76,zoom)*max(.88,1.04/max(.32,aspect))
 const az=dir*1.57+(calm?0:sin((s.time%600)*.12)*.14)+yaw-.4
 const aim=focus?add(focus,[0,1.18,0]):add(p.top,[dir*11,5,a.cards.length===2&&!a.cards.some(w=>w.kind==='wall')?-4:0])
 const eye=add(aim,[sin(az)*d*.84,d*.46,cos(az)*d*.84])
 const f=unit(sub(aim,eye))
 return {eye,aim,f,r:rightOf(f),fov:.9,yaw:atan2(f[0],-f[2]),base:p.top,city:p.worldIndex,
   planetIndex:i,overview:false,inSpace:false,followId:-1,square:i,
   subject:p.name+'  ·  '+report(s,i)+(a.closed?'':'  ·  Open Crew')}
}

function invitationShot(s,current){
  const calls=s.stats?.day?.welcome?.calls
  if(!calls)return null
  const c=calls.find(c=>c&&current?.id===c.i)||calls.find(Boolean)
  if(!c)return null
  const who=s.fighters[c.i].name,host=s.planets[c.host].name
  return {kind:'fighter',id:c.i,priority:9.25,invitation:true,
    label:c.yes?who+' riding to '+host:host+' offers '+who+' a place'}
}
export function directMatch(s,currentSubject){
  // 1. Active 20-second planet break warning!
  for(let k=0;k<s.planets.length;k++){
    const p=s.planets[k]
    if(p.breaking)return {kind:'planet',id:k,label:`${p.name} — planet break warning`,priority:10}
  }

  const last=lastLight(s,currentSubject)
  if(last)return last
  const town=meeting(s)
  if(town)return town
  // The choice belongs to the person lying there. Keep the entire ride
  // in view without displacing a selected camera or a planet warning.
  const guest=invitationShot(s,currentSubject)
  if(guest)return guest
  // 2. Mid-air clash halfway between the planets!
  for(let i=0;i<s.fighters.length;i++){
    const a=s.fighters[i]
    if(a.state!=='up'||a.zone!=='space')continue
    for(let j=0;j<s.fighters.length;j++){
      const b=s.fighters[j]
      if(b.side===a.side||b.state!=='up'||b.zone!=='space')continue
      if(abs(a.u-b.u)<0.12)return {kind:'fighter',id:a.i,label:`Mid-air clash — ${a.name} & ${b.name}`,priority:9}
    }
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.destroyed||sh.side===a.side||sh.zone!=='space')continue
      if(abs(sh.u-a.u)<0.12)return {kind:'ship',id:sh.id,label:`Ship intercepted — ${a.name}`,priority:9}
    }
  }
  // 3. Two opposing ships meeting halfway!
  for(let k=0;k<s.ships.length;k++){
    const a=s.ships[k]
    if(a.destroyed||a.zone!=='space')continue
    for(let j=k+1;j<s.ships.length;j++){
      const b=s.ships[j]
      if(b.destroyed||b.side===a.side||b.zone!=='space')continue
      if(abs(a.u-b.u)<0.14)return {kind:'ship',id:a.id,label:'Ships meeting halfway',priority:9}
    }
  }
  // 4. First ship launching or any ship rising out of atmosphere!
  for(let k=0;k<s.ships.length;k++){
    const sh=s.ships[k]
    if(!sh.destroyed&&sh.zone==='space'&&(sh.u<0.22||sh.u>0.78)){
      return {kind:'ship',id:sh.id,label:`${s.sides[sh.side].name} ${sh.hasCradle?'cradle ship':'ship'} crossing`,priority:8}
    }
  }
  // 5. A downed body being carried home by a friend!
  for(let i=0;i<s.fighters.length;i++){
    const f=s.fighters[i]
    if(f.state==='up'&&f.carryingBody>=0&&s.fighters[f.carryingBody]?.side===f.side){
      return {kind:'fighter',id:f.i,label:`${f.name} carrying ${s.fighters[f.carryingBody].name} home`,priority:8}
    }
  }
  // 5b. Last-minute endgame showdown (home dark or <= 3 standing on either side)!
  let up0=0,up1=0
  for(let i=0;i<s.fighters.length;i++){
    const f=s.fighters[i]
    if(f.state==='up'||f.state==='aboard'){if(f.side===0)up0++;else up1++}
  }
  if(!s.planets[0].heartAlive||!s.planets[1].heartAlive||up0<=3||up1<=3){
    const focusSide=(!s.planets[0].heartAlive||up0<=3)?0:1
    for(let i=0;i<s.fighters.length;i++){
      const f=s.fighters[i]
      if(f.side===focusSide&&f.state==='up'){
        return {kind:'fighter',id:f.i,label:`Last stand — ${f.name}`,priority:7}
      }
    }
  }
  // 6. Both-planets overview when ships are crossing the middle!
  let anyShipInSpace=false
  for(let k=0;k<s.ships.length;k++)if(!s.ships[k].destroyed&&s.ships[k].zone==='space'){anyShipInSpace=true;break}
  if(anyShipInSpace&&Math.floor(s.time/22)%3===0){
    return {kind:'overview',id:-1,label:'Between both worlds',priority:6}
  }
  // 7. Heart under attack!
  for(let k=0;k<s.planets.length;k++){
    const p=s.planets[k]
    if(p.heartAlive&&!p.broken){
      for(let i=0;i<s.fighters.length;i++){
        const f=s.fighters[i]
        if(f.state==='up'&&f.zone==='planet'&&f.planet===k&&f.side!==p.owner){
          return {kind:'fighter',id:f.i,label:`Raid on ${p.name}`,priority:6}
        }
      }
    }
  }
  // 8. Ship under construction or busy gatherer
  for(let k=0;k<s.ships.length;k++){
    const sh=s.ships[k]
    if(!sh.destroyed&&!sh.built){
      return {kind:'ship',id:sh.id,label:`Building ${sh.hasCradle?'cradle ship':'ship'} on ${s.planets[sh.planet].name}`,priority:4}
    }
  }

  if(currentSubject&&currentSubject.kind==='fighter'&&s.fighters[currentSubject.id]?.state==='up'){
    return currentSubject
  }
  for(let i=0;i<s.fighters.length;i++){
    if(s.fighters[i].state==='up')return {kind:'fighter',id:i,label:s.fighters[i].name,priority:1}
  }
  return {kind:'fighter',id:0,label:'Spark City',priority:1}
}

// Follow in the pilot's own moving frame. Never ease a world-space position
// after liftoff. At cruise, a tenth of a second would leave the eye 100 m behind.
import {localToGrid,groundHeightAt} from './spec.mjs'
// Walk the columns from the soles outwards, including a cell touched for
// less than one pixel. Every point above this low ray is clear as well.
export function liftOver(p,mark,centre,distance,az,elevation){
  const x=mark[0]-p.top[0],z=mark[2]-p.top[2],foot=mark[1]-p.top[1]+.42
  const dx=-sin(az),dz=cos(az),sx=Math.sign(dx),sz=Math.sign(dz)
  const [startX,,startZ]=localToGrid(x,0,z)
  const grid=p.grid,cell=grid.cell,high=Math.PI/2
  const stepX=sx?cell/abs(dx):Infinity,stepZ=sz?cell/abs(dz):Infinity
  let a=startX,c=startZ
  let tx=sx?((a-grid.X/2+(sx>0?1:0))*cell-x)/dx:Infinity
  let tz=sz?((c-grid.Z/2+(sz>0?1:0))*cell-z)/dz:Infinity
  // Keep the optical centre above the sea even when looking up from below.
  const sea=Math.asin(max(-1,min(1,(.62+p.top[1]-mark[1]-centre)/distance)))
  let slope=max(elevation,sea),entry=0
  while(entry<=distance*cos(slope)+1e-7){
    const end=min(tx,tz,distance*cos(slope))
    if(grid.inside(a,0,c)){
      // groundHeightAt reads the current cells, including holes from mining.
      const top=groundHeightAt(p,(a+.5-grid.X/2)*cell,(c+.5-grid.Z/2)*cell)
      if(top>0){
        const dy=top+.14-foot
        const reach=dy>0?entry:end
        if(dy>0&&reach<1e-6)return high
        // The optical centre is above the soles. The lower ray terminates
        // at the eye, so omitting the added height gives a safe upper bound.
        if(reach>1e-7)slope=max(slope,atan2(dy,reach))
      }
    }
    entry=min(tx,tz)
    if(tx<=entry+1e-10){a+=sx;tx+=stepX}
    if(tz<=entry+1e-10){c+=sz;tz+=stepZ}
  }
  return slope
}

function orbitLens(){
  let last=null,raise=0
  return (s,f,az,elevation,distance,dt,key)=>{
    const free=f.zone==='space'
    const riding=f.state==='aboard'
    const p=free?null:s.planets[f.planet]
    const mark=riding?s.ships[f.shipId]?.worldPos??f.worldPos:f.worldPos
    const centre=riding?1.1:free?.8:f.state==='up'?2.55:1.5
    const aim=add(mark,[0,centre,0])
    const ray=t=>t>=Math.PI/2-1e-7?add(aim,[0,distance,0]):add(aim,[-sin(az)*cos(t),sin(t),cos(az)*cos(t)],distance)
    if(last!==key){last=key;raise=0}
    // A wall can interrupt the descent at once. Let the boom settle slowly
    // when the sightline is clear. Keep horizontal movement tied to the stick.
    raise=max(0,raise-dt*1.1)
    let pitch=min(Math.PI/2,elevation+raise)
    if(p&&!p.broken){
      pitch=max(pitch,liftOver(p,mark,centre,distance,az,elevation))
      raise=pitch-elevation
    }
    const eye=ray(pitch),forward=unit(sub(aim,eye))
    return {eye,aim,forward,right:[cos(az),0,sin(az)]}
  }
}

// A view can follow anyone. Only a pilot from the player's home can take
// the controls. A wide shot or a rival must not steal the saved seat.
export function boardPilot(crew,home,first,focus,s){
  const free=f=>f&&(home<0||(f.i===undefined?f.side:homeSide(f.i))===home)&&(f.state==='up'||f.state==='aboard'||s&&pending(s,f.i))
  if(free(crew[focus]))return crew[focus]
  if(free(crew[first]))return crew[first]
  return crew.find(free)??null
}

export function makeCamera({calm=false}={}){
  let mode='auto',orbitAt=orbitLens()
  let followId=0,crewSize
  let yaw=0.4,tilt=0.31,zoom=1
  let curEye=null,curLook=null
  let held=null,heldFor=0

  function frame(s,dt,{seat=-1,look=[0,0],drag=[0,0],scale=1,aspect=16/9}={}){
    crewSize=s.fighters.length
    yaw+=look[0]*dt+drag[0]*0.005
    tilt=min(1.35,max(-0.55,tilt-look[1]*dt-drag[1]*0.004))
    zoom=min(2.4,max(0.55,zoom*scale))

    // Player in-body camera
    if(seat>=0&&s.fighters[seat]){
      const f=s.fighters[seat]
      const targetPos=f.worldPos
      const inSpace=f.zone==='space'
      const dist=(f.state==='aboard'?30:inSpace?20:15)*zoom
      const shot=orbitAt(s,f,yaw,tilt,dist,dt,'player:'+seat+':'+f.zone)
      curEye=shot.eye;curLook=shot.aim
      return {
        eye:curEye,f:shot.forward,r:shot.right,fov:0.92,yaw,followId:seat,
        base:inSpace?targetPos:s.planets[f.planet].top,
        city:inSpace?-1:s.planets[f.planet].worldIndex,
        planetIndex:inSpace?-1:f.planet,
        inSpace,overview:false,
        subject:`You · ${f.name}`,
      }
    }

    if(mode==='overview'){
      const ov=overviewFrame(s,s.time,calm,aspect)
      curEye=ov.eye;curLook=ov.base
      return ov
    }

    if(mode==='planet0'||mode==='planet1'){
      const pIdx=mode==='planet0'?0:1
      const p=s.planets[pIdx]
      const a=yaw+(calm?0:s.time*0.05)
      const wantEye=[p.top[0]+sin(a)*82*zoom,p.top[1]+48*zoom,p.top[2]+cos(a)*82*zoom]
      const wantLook=[p.top[0]+p.heartAt[0],p.top[1]+6,p.top[2]+p.heartAt[2]]
      const k=curEye?1-exp(-dt*(calm?3:7)):1
      curEye=curEye?mix3(curEye,wantEye,k):wantEye
      curLook=curLook?mix3(curLook,wantLook,k):wantLook
      const fv=unit(sub(curLook,curEye)),rv=rightOf(fv)
      return {eye:curEye,f:fv,r:rv,fov:0.92,yaw:atan2(fv[0],-fv[2]),base:p.top,city:p.worldIndex,planetIndex:pIdx,inSpace:false,overview:false,subject:p.name}
    }

    // Director ('auto') or explicit 'follow'
    let pick
    if(mode==='follow'){
      const f=s.fighters[followId]??s.fighters[0]
      pick={kind:'fighter',id:f.i,label:`${f.name} · ${s.sides[f.side].roster[f.slot].job}`}
    }else{
      heldFor+=dt
      const cand=directMatch(s,held)
      if(held?.invitation||!held||heldFor>=HOLD_MIN||(cand.priority>=9&&cand.priority>held.priority)){
        if(!held||cand.kind!==held.kind||cand.id!==held.id){
          held=cand;heldFor=0
        }else{
          held=cand
        }
      }
      pick=held
    }

    if(pick.kind==='square'){
      const a=minutes(s,pick.id)
      if(a&&s.time%600<=55&&(!a.closed||a.choice)){
        const shot=squareLens(s,pick.id,yaw,zoom,aspect,calm)
        curEye=shot.eye;curLook=shot.aim
        return shot
      }
      held=null;heldFor=0
      pick=directMatch(s,null)
    }
    if(pick.kind==='stand'){
      const lens=lastLight(s,pick)
      if(lens&&lens.id===pick.id){
        const shot=handLens(s,pick.id,yaw,zoom,aspect,calm)
        curEye=shot.eye;curLook=shot.aim
        return {...shot,subject:lens.label}
      }
      held=null;heldFor=0
      pick=directMatch(s,null)
    }
    if(pick.kind==='overview'){
      const ov=overviewFrame(s,s.time,calm,aspect)
      curEye=ov.eye;curLook=ov.base
      return {...ov,subject:pick.label}
    }

    if(pick.kind==='fighter'||pick.kind==='ship'){
      const ship=pick.kind==='ship'
      const who=ship?s.ships[pick.id]:s.fighters[pick.id]
      if(!who)return overviewFrame(s,s.time,calm,aspect)
      const free=who.zone==='space',p=free?null:s.planets[who.planet]
      const az=yaw+(calm||mode==='follow'?0:s.time*.056)
      const range=(ship||who.state==='aboard'?34:free?25:21)*zoom
      const shot=orbitAt(s,who,az,tilt,range,dt,pick.kind+':'+pick.id+':'+who.zone)
      curEye=shot.eye;curLook=shot.aim
      return {eye:curEye,f:shot.forward,r:shot.right,fov:.94,yaw:az,base:free?who.worldPos:p.top,
        city:free?-1:p.worldIndex,planetIndex:free?-1:who.planet,inSpace:free,overview:false,
        followId:ship?-1:pick.id,subject:pick.label,invitation:!!pick.invitation}
    }
    let focus,inSpace,city,planetIndex,base,dist
    if(pick.kind==='planet'){
      const p=s.planets[pick.id]
      focus=[p.top[0]+p.heartAt[0],p.top[1]+8,p.top[2]+p.heartAt[2]]
      inSpace=false;city=p.worldIndex;planetIndex=pick.id;base=p.top;dist=64*zoom
    }else return overviewFrame(s,s.time,calm,aspect)

    const orbit=yaw+(calm?0:s.time*0.08)
    const wantEye=[focus[0]+sin(orbit)*cos(tilt)*dist,focus[1]+sin(tilt)*dist+4,focus[2]+cos(orbit)*cos(tilt)*dist]
    if(!inSpace&&base)wantEye[1]=max(wantEye[1],base[1]+4)
    const jump=curEye&&len(sub(wantEye,curEye))>260
    const k=!curEye||jump?1:1-exp(-dt*(calm?4:7))
    curEye=curEye&&!jump?mix3(curEye,wantEye,k):wantEye
    curLook=curLook&&!jump?mix3(curLook,focus,k):focus
    const fv=unit(sub(curLook,curEye))
    const rv=rightOf(fv)
    return {
      eye:curEye,f:fv,r:rv,fov:0.94,yaw:atan2(fv[0],-fv[2]),
      base,city,planetIndex,inSpace,overview:false,
      subject:pick.label,
    }
  }

  return {
    frame,
    get mode(){return mode},
    setMode(m){if(MODES.includes(m)){mode=m;curEye=null;held=null;heldFor=0}},
    cycleMode(){const idx=(MODES.indexOf(mode)+1)%MODES.length;this.setMode(MODES[idx]);return mode},
    get follow(){return followId},
    setFollow(i,n){followId=n?((i%n)+n)%n:i;mode='follow'},
    stepFollow(delta,n=crewSize){this.setFollow(followId+delta,n)},
    reset(){curEye=curLook=null;held=null;heldFor=0;orbitAt=orbitLens();yaw=.4;tilt=.31;zoom=1},
  }
}
