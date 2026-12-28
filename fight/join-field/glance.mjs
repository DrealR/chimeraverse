// A request for a look, never a change of hands. The pad has already
// applied the player's own layout. Its combat moves are free only up in
// the stands. In a body use the camera move and leave the lock alone.
import {clear,ringside} from '../games/harbor/angles.mjs'
import {onScreen} from '../games/camera.mjs'
const {cos,sin,atan2,hypot,abs,min,max,tan}=Math
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const direction=(a,b)=>atan2(sin(b-a),cos(b-a))
const smooth=t=>t*t*(3-2*t)
export function shortcut(stick,playing){
  if(playing)return stick?.view&&!stick.zoom?'find':null
  const asked=stick?.asked
  if(asked?.includes('jump'))return 'find'
  if(asked?.includes('quick'))return asked.includes('heavy')?null:'with'
  if(asked?.includes('heavy'))return 'against'
  return null
}
// Starting a look on a held stick must work in flight. Only a fresh
// direction, move or camera request ends it. Never change a press.
export function listening(start={}){
  const held=['KeyA','KeyD','KeyW','KeyS','KeyE','KeyQ','Space']
  let keys=held.filter(k=>start.keys?.has(k)),x=start.stick?.x??0,y=start.stick?.y??0
  return input=>{
    const stick=input.stick
    if(stick?.stroke||stick?.lock||stick?.jump||stick?.zoom||hypot(...(stick?.look??[]))>.12)return true
    const next=held.filter(k=>input.keys?.has(k))
    if(next.some(k=>!keys.includes(k)))return true
    keys=next
    const u=stick?.x??0,v=stick?.y??0
    if(hypot(u,v)<.18)x=y=0
    return hypot(u,v)>.2&&hypot(x-u,y-v)>.25
  }
}
export function offerFor(people,seen,chosen){
  const live=people.filter(p=>!p.me&&!p.away)
  return (live.find(p=>p.i===seen)??live.find(p=>p.i===chosen)??live[0])?.i??-1
}

// Keep the level horizon while the two eyes meet. A nearly opposite
// view must go round in yaw, never collapse to a zero direction vector.
function between(a,b,t,i){
  const yaw=q=>atan2(q.f[0],-q.f[2]),pitch=q=>atan2(q.f[1],hypot(q.f[0],q.f[2]))
  const u=yaw(a)+direction(yaw(a),yaw(b))*t,v=pitch(a)+(pitch(b)-pitch(a))*t
  return {eye:mix(a.eye,b.eye,t),r:[cos(u),0,sin(u)],f:[sin(u)*cos(v),sin(v),-cos(u)*cos(v)],
    fov:a.fov+t*(b.fov-a.fov),mode:'friend',friend:i,whole:false,far:a.far+t*(b.far-a.far)}
}

// Out on an open street we can often see both coats in one picture.
// In a tight alley stay with Harbor's close view of the invited hand.
function framed(shot,p,aspect){
  const centre=onScreen(shot,p,aspect)
  const tip=onScreen(shot,[p[0],p[1]+2.35,p[2]],aspect)
  return centre.z>2&&Math.max(abs(centre.x),abs(tip.x))<.8&&centre.y>-.67&&tip.y<.49
}
function pair(shot,a,b,aspect,blocked,prior){
  if(!b)return shot
  const fits=p=>framed(shot,p,aspect)&&clear(p,shot.eye,blocked,.9)
  if(!prior?.wide&&fits(a)&&fits(b))return shot
  const d=b.map((v,k)=>v-a[k]),gap=hypot(...d)
  if(gap>110||gap<.5)return shot
  const aim=mix(a,b,.5),flat=hypot(d[0],d[2]),fov=aspect<.8?1.07:.94
  // Leave room above the higher helmet for its name and the top rail.
  aim[1]+=2+abs(d[1])*.055
  const reach=max(9,(flat*.5+2)/(tan(fov/2)*aspect*.70),(abs(d[1])*.5+2.65)/(tan(fov/2)*.54))
  const u=flat>.5?atan2(d[2],d[0]):atan2(shot.r[2],shot.r[0])
  const prefer=prior&&sin(u)*prior.f[0]-cos(u)*prior.f[2]<0?-1:1
  for(const sign of [prefer,-prefer])for(const tilt of [.22,.58]){
    const f=[sign*sin(u)*cos(tilt),-sin(tilt),-sign*cos(u)*cos(tilt)]
    const eye=aim.map((v,k)=>v-f[k]*reach)
    const wide={eye,r:[sign*cos(u),0,sign*sin(u)],f,fov,far:reach,whole:false,wide:true}
    if(!framed(wide,a,aspect)||!framed(wide,b,aspect))continue
    if(!clear(a,eye,blocked,.85)||!clear(b,eye,blocked,.85))continue
    return wide
  }
  return shot
}

export function glance(g,calm=false) {
  let framePair=null
  let i=-1,stay=0,amount=0,shade=0,quiet=false,prior=null
  let from=null,last=null
  const home=()=>{stay=0}
  // A second call starts where the first one has actually reached.
  // Calm uses the same interval, with the change hidden by the shade.
  function turn(){
    from=amount?last:null
    prior=null
    amount=0
    quiet=calm
  }
  function find(target){
    if(!Number.isInteger(target)||!g.s.f[target]||g.s.f[target].out||g.result)return false
    if(i!==target){turn();i=target}
    stay=2.8
    return true
  }
  function frame(base,at,follow,playing,dt,aspect,solid){
    if(i<0)return base
    if(!playing||i===follow||!at[i]||g.result){i=-1;shade=amount=0;return base}
    if(g.s.f[i].out)home()
    stay=max(0,stay-dt)
    amount=min(1,max(0,amount+(stay?dt/.42:-dt/.32)))
    if(!amount){if(!stay)i=-1;shade=0;return stay&&from?from:base}
    const blocked=p=>!!solid(...p)
    // When the two coats already have a wide shot, check that view
    // first against today's street. A vertical pair still needs Harbor
    // for its bearing. Forget an unused close-up before the next alley.
    const a=at[i],b=at[follow]
    const wide=prior?.wide&&b&&hypot(b[0]-a[0],b[2]-a[2])>.5
    let shot=wide?pair(null,a,b,aspect,blocked,prior):null
    if(shot)framePair=null
    else{
      framePair??=ringside({calm})
      // The invited fighter may be on the far side of a wall. Use the public
      // game's own lens. Never substitute the old eye for a failed approach.
      const right=atan2(base.r[2],base.r[0])
      let close=null
      for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI]){
        const u=right+turn,tilt=.24
        const r=[cos(u),0,sin(u)],f=[sin(u)*cos(tilt),-sin(tilt),-cos(u)*cos(tilt)]
        const eye=a.map((v,k)=>v+(k===1?1.3:0)-f[k]*10)
        if(!blocked(eye)&&clear(a,eye,blocked,.7)){
          close={eye,r,f,fov:.96,far:10,whole:false}
          break
        }
      }
      const harbor=framePair(g,{follow:i,foe:follow,at,base:close,dt,aspect,solid,playing:false})
      if(!harbor){shade=0;return base}
      shot=wide?harbor:pair(harbor,a,b,aspect,blocked,prior)
    }
    if(prior&&amount===1&&stay&&hypot(...shot.eye.map((v,k)=>v-prior.eye[k]))>max(20,dt*550))turn()
    const start=from??base
    if(!prior&&!clear(start.eye,shot.eye,blocked))quiet=true
    if(prior&&!quiet){
      // Smooth the lens in the moving frame of its subject. Smoothing
      // eye position alone makes a fast climber outrun the old angle.
      const t=1-Math.exp(-dt*14)
      const p=mix(prior.eye.map((v,k)=>v+(at[i][k]-prior.subject[k])),shot.eye,t)
      const test={...shot,eye:p}
      // pair already checked both rays for this exact eye on this frame.
      if((!shot.wide||p.some((v,k)=>v!==shot.eye[k]))&&
        framed(test,at[i],aspect)&&(!shot.wide||framed(test,at[follow],aspect))&&
        clear(at[i],p,blocked,.8)&&(!shot.wide||clear(at[follow],p,blocked,.8)))shot.eye=p
    }
    prior={...shot,subject:[...at[i]]}
    shade=quiet?1-smooth(abs(2*amount-1)):0
    if(amount===1)from=null
    last=quiet&&amount<.5?start:quiet||amount===1?{...shot,mode:'friend',friend:i}:between(start,shot,smooth(amount),i)
    return last
  }
  return {find,home,frame,get shade(){return shade},get target(){return i}}
}
