// Planet Tour: seamless world-to-world champion flight, mid-transit combat,
// per-world weight/air/water physics, voluntary fight convergence, persistent scars,
// and four plain crossing records for the Games Keeper. Keeper: Deji.
//
// Pure law and deterministic simulation; no DOM, no wall clock, no randomness beyond seed.
import {worlds,voyage,height,heart,nearest,ease,forward,opening} from '../voyage.mjs'
import {arena,still,STEP,FULL,MIDDLE,BOUND} from '../arena.mjs'
import {energyOf,velocity} from '../clash.mjs'
import {open as spaceOpen,nudge as coreNudge} from '../planet/way-out.mjs'
import {tour_phase,converge_choice} from './tour-rattle/laws.mjs'

const {min,max,abs,hypot,exp,sqrt,floor,round,cos,sin,atan2,PI}=Math
const clamp=(x,lo,hi)=>x<lo?lo:x>hi?hi:x
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const len=a=>hypot(a[0],a[1],a[2])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,1,0]}

export const MIN_TRIP=20,MAX_TRIP=40
export const AIR_RHO0=1.225 // kg/m3 reference sea-level air density on Spark City (gravity 1, air 820 m)
export const BODY_CDA=0.18  // m2 effective aerodynamic drag area of a flying fighter
export const MERGE_DIST=58  // m mutual range where two separate fights become one
export const BREAKOUT_SPAN=160 // m max separation for two foes chasing each other out of the air

export const ROUTE=Object.freeze(worlds.slice(0,3))
const BREAKWATER=Object.freeze({...worlds[0],key:'breakwater',name:'Breakwater City'})

// Resolve a world descriptor by key, name, index, or custom physical object.
export function resolveWorld(w){
  if(typeof w==='number')return ROUTE[((w%ROUTE.length)+ROUTE.length)%ROUTE.length]
  if(typeof w==='string'){
    const k=w.toLowerCase()
    if(k==='breakwater'||k==='breakwater city')return BREAKWATER
    return ROUTE.find(q=>q.key===k||q.name.toLowerCase()===k)??ROUTE[0]
  }
  if(w&&typeof w==='object'&&Number.isFinite(w.R)&&Array.isArray(w.top)){
    const at=Array.isArray(w.at)?w.at:sub(w.top,[0,w.R,0])
    return {...ROUTE[0],...w,at}
  }
  return ROUTE[0]
}

// Physical medium of any world derived strictly from its own weight, air, and water numbers.
// Never branches on world name: any planet with {gravity, air, sea, R} works automatically.
export function mediumOf(world,{district=false}={}){
  const w=resolveWorld(world)
  const g=clamp(Number.isFinite(w.gravity)?w.gravity:1,0.2,4.0)
  const airScale=clamp(Number.isFinite(w.air)?w.air:820,200,3000)
  const R=max(500,Number.isFinite(w.R)?w.R:6000)
  const sea=Array.isArray(w.sea)&&w.sea.length===3?w.sea:ROUTE[0].sea
  const airRatio=g*(820/airScale) // barometric sea-level density ratio rho0 ~ g / H
  const ceilingRatio=airScale/820
  const waterRatio=clamp(0.75+0.25*g+(sea[0]-sea[1])*0.8,0.6,2.0)
  const beamFades=clamp(20*(0.6+4.0*sea[1]),8,36)
  const escapeY=district
    ? clamp(1280*ceilingRatio,1210,1340)
    : clamp(250*ceilingRatio,210,285)
  const airAt=y=>airRatio*exp(-max(0,y)/airScale)
  const dragAt=y=>0.018*airAt(y)
  return Object.freeze({
    key:w.key,name:w.name,R,top:w.top,at:w.at,
    gravity:g,
    fallG:14*g,          // m/s2 gravity on downed/falling bodies (14 at 1g)
    awakeG:9.8*(g-1),    // m/s2 residual weight pull on awake fliers relative to 1g baseline
    stoneG:9.8*1.7*g,    // m/s2 gravity on loose rubble
    chipG:16*g,          // m/s2 gravity on armour chips
    airScale,
    airRatio,
    ceilingRatio,
    airAt,
    dragAt,
    waterRatio,
    waterDensity:1025*waterRatio,
    beamFades,
    escapeY,
  })
}

// Crossing duration (20 to 40 s) derived smoothly from the real distance between two worlds.
export function travelDuration(fromWorld,toWorld){
  const A=resolveWorld(fromWorld),B=resolveWorld(toWorld)
  const span=len(sub(B.top,A.top))
  if(span<100)return 22
  return round(clamp(20+(span/90000)*18,MIN_TRIP,MAX_TRIP)*10)/10
}

// Phase byte wrapper backed directly by the Rattle-compiled tour_phase(stage, height) law.
export function phaseOf(stage,ratio){
  const s=clamp(floor(stage),0,255)
  const h=clamp(round(ratio*255),0,255)
  return tour_phase(s,h)
}

// Exact physical energy cost of one step dt along the way between two worlds (in Joules).
// Gravity climb work against World A's inverse-square well + aerodynamic drag inside either
// world's exponential atmosphere + optional follower catch-up thrust work. Zero drag in vacuum.
export function stepWayCost({mass=400,fromMedium,toMedium,heightA=0,heightB=1e9,vyA=0,speed=65,catchSpeed=0,catchAccel=0,dt=STEP}){
  const m=max(40,mass)
  const rA=fromMedium.R/(fromMedium.R+max(0,heightA))
  // Real Newtonian climb work against World A's gravity well (independent of atmosphere scale height)
  const wellFade=heightA<3600?exp(-max(0,heightA)/1000):0
  const climbJ=vyA>0&&wellFade>1e-5?m*(9.8*fromMedium.gravity)*rA*rA*wellFade*vyA*dt:0
  const rho=max(
    heightA<fromMedium.airScale*6?fromMedium.airAt(max(0,heightA)):0,
    heightB<toMedium.airScale*6?toMedium.airAt(max(0,heightB)):0
  )
  const vAir=min(max(0,speed),260)
  const dragJ=rho>1e-5?0.5*(AIR_RHO0*rho)*BODY_CDA*vAir*vAir*vAir*dt:0
  const catchJ=catchAccel>0&&catchSpeed>0?m*catchAccel*catchSpeed*dt:0
  return {climbJ,dragJ,catchJ,totalJ:climbJ+dragJ+catchJ}
}

// Detect whether two opposing fighters have chased each other up out of the world's air.
export function checkBreakout(s,medium,{minTime=0}={}){
  if(!s||!medium||s.phase!=='fight'||s.time<minTime)return null
  const esc=medium.escapeY,F=s.f
  let best=null,bestY=-1
  for(let i=0;i<F.length;i++){
    const a=F[i];if(a.out||a.within>=0||a.x[1]<esc*0.85)continue
    for(let j=i+1;j<F.length;j++){
      const b=F[j];if(b.out||b.within>=0||b.side===a.side||b.x[1]<esc*0.85)continue
      const gap=len(sub(b.x,a.x))
      if(gap>BREAKOUT_SPAN)continue
      const chasing=a.target===b.i||b.target===a.i||gap<70
      if(!chasing)continue
      const lowY=min(a.x[1],b.x[1])
      const hByte=clamp(floor((lowY/esc)*200),0,255)
      if(tour_phase(0,hByte)===1&&lowY>bestY){
        bestY=lowY
        best={leader:a.x[1]>=b.x[1]?a.i:b.i,chaser:a.x[1]>=b.x[1]?b.i:a.i,at:[(a.x[0]+b.x[0])*0.5,(a.x[1]+b.x[1])*0.5,(a.x[2]+b.x[2])*0.5],height:lowY}
      }
    }
  }
  return best
}

// ------------------------------------------------------------- voluntary fight convergence
// Group active standing fighters into distinct spatial fights (<0.05 ms for 30 bodies).
export function detectClusters(s,{radius=MERGE_DIST}={}){
  const up=s.f.filter(f=>!f.out&&f.within<0)
  const n=up.length
  if(!n)return []
  const parent=Int32Array.from({length:n},(_,i)=>i)
  const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x}
  const join=(a,b)=>{const ra=find(a),rb=find(b);if(ra!==rb)parent[rb]=ra}
  const r2=radius*radius,rLink2=(radius*1.35)*(radius*1.35)
  for(let a=0;a<n;a++){
    const fa=up[a]
    for(let b=a+1;b<n;b++){
      const fb=up[b]
      const dx=fb.x[0]-fa.x[0],dy=fb.x[1]-fa.x[1],dz=fb.x[2]-fa.x[2],d2=dx*dx+dy*dy+dz*dz
      const linked=fa.target===fb.i||fb.target===fa.i||fa.hold?.to===fb.i||fb.hold?.to===fa.i
      if(d2<=r2||(linked&&d2<=rLink2))join(a,b)
    }
  }
  const map=new Map()
  for(let a=0;a<n;a++){
    const root=find(a),f=up[a]
    let c=map.get(root)
    if(!c){c={id:f.i,members:[],sides:new Set(),cx:0,cy:0,cz:0,energy:0};map.set(root,c)}
    c.members.push(f.i);c.sides.add(f.side)
    c.cx+=f.x[0];c.cy+=f.x[1];c.cz+=f.x[2]
    if(f.act?.live)c.energy+=0.45
    if(f.draw||f.seam)c.energy+=0.75
    if(f.hold||f.heldBy.length)c.energy+=0.35
    const spd=len(f.v);if(spd>90)c.energy+=0.25
  }
  for(const e of s.events??[]){
    if(!e.at)continue
    const w=e.type==='seam-open'||e.type==='clash'||e.type==='boom'?0.9:e.type==='hit'||e.type==='burn'||e.type==='shock'||e.type==='slam'?0.5:0
    if(!w)continue
    let nearestC=null,bestD=90
    for(const c of map.values()){
      const m=c.members.length
      const d=hypot(e.at[0]-c.cx/m,e.at[1]-c.cy/m,e.at[2]-c.cz/m)
      if(d<bestD){bestD=d;nearestC=c}
    }
    if(nearestC)nearestC.energy+=w
  }
  const out=[]
  for(const c of map.values()){
    const m=c.members.length
    out.push({
      id:c.id,
      members:c.members,
      hasFoes:c.sides.size>=2,
      center:[c.cx/m,c.cy/m,c.cz/m],
      energy:min(3,c.energy),
    })
  }
  return out
}

// Fast line-of-sight check (~2 m step) so 6 m / 2 m solid walls reliably block sight.
function canSee(a,b,solid){
  if(!solid)return true
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=hypot(dx,dy,dz)
  if(d<2)return true
  const steps=clamp(Math.ceil(d/2),6,120)
  for(let k=1;k<steps;k++){
    const t=k/steps
    if(solid(a[0]+dx*t,a[1]+dy*t,a[2]+dz*t))return false
  }
  return true
}

// What fighter i hears and sees of nearby separate fights, and their voluntary choice via Rattle converge_choice.
// Never moves or pulls a fighter: returns only a voluntary steering choice (0 = ignore).
export function senseFights(s,i,clusters,{solid=null,medium=null,temper=null,seat=-1}={}){
  const f=s.f[i]
  if(!f||f.out||f.within>=0||i===seat||!clusters||clusters.length<2)return {choice:0,weight:0,signal:0,busy:255,heard:false,seen:false,targetCluster:null,dir:[0,0,0]}
  const myCluster=clusters.find(c=>c.members.includes(i))
  const airDensity=medium?clamp(medium.airAt(f.x[1]),0.12,1.6):1
  const hearScale=sqrt(airDensity)
  // Commitment / reluctance byte (0..255): downed/grappled/mid-swing/seam => >=200 (never chooses to leave).
  let busy=52
  if(f.down>0||f.hold||f.heldBy.length||f.act?.live||f.seam||f.draw){
    busy=240
  }else{
    const foe=f.target>=0?s.f[f.target]:null
    if(foe&&!foe.out&&foe.side!==f.side){
      const dOwn=len(sub(foe.x,f.x))
      busy=dOwn<20?190:dOwn<44?125:dOwn<80?82:52
    }
    if(temper){
      busy+=round((temper.care??0.5)*36)+(temper.alone?42:0)-(round((temper.bold??0.5)*22))
    }
  }
  busy=clamp(round(busy),0,255)
  let best=null
  for(const c of clusters){
    if(c===myCluster||!c.hasFoes)continue
    // Live check so a stale cluster cache never targets a fight whose opposing side just fell.
    if(!c.members.some(m=>!s.f[m]?.out&&s.f[m]?.side!==f.side))continue
    const diff=sub(c.center,f.x),d=len(diff)
    if(d<1e-3)continue
    const loud=0.35+0.65*min(1,c.energy)
    const hearRange=(135+c.energy*65)*hearScale
    const hear=d<hearRange?clamp(1-d/hearRange,0,1)*loud:0
    const sightRange=235
    const seen=d<sightRange&&canSee(f.x,c.center,solid)
    const see=seen?clamp(1-d/sightRange,0,1)*(0.45+0.55*min(1,c.energy)):0
    const raw=max(hear,see,min(1,(hear+see)*0.75))
    const signal=clamp(round(raw*255),0,255)
    const choice=converge_choice(signal,busy)
    if(choice>0&&(!best||choice>best.choice)){
      best={choice,weight:choice/255,signal,busy,heard:hear>0.05,seen,targetCluster:c,dir:[diff[0]/d,diff[1]/d,diff[2]/d]}
    }
  }
  return best??{choice:0,weight:0,signal:0,busy,heard:false,seen:false,targetCluster:null,dir:[0,0,0]}
}

// Blend a fighter's voluntary convergence choice into their normal controller input u (no force, no teleport).
export function applyConvergenceInput(s,i,u,clusters,opts={}){
  if(!u||i===opts.seat)return u
  const pick=senseFights(s,i,clusters,opts)
  if(pick.choice<=0||!pick.targetCluster)return u
  const k=clamp(pick.weight*0.85,0.18,0.85)
  const m=Array.isArray(u.move)?u.move:[0,0,0]
  const blended=[m[0]*(1-k)+pick.dir[0]*k,m[1]*(1-k)+pick.dir[1]*k,m[2]*(1-k)+pick.dir[2]*k]
  const l=len(blended)
  // Optionally pick the nearest opposing fighter inside the heard/seen fight cluster
  const me=s.f[i]
  let nearFoe=u.target
  if(pick.weight>0.3){
    let bestD=Infinity
    for(const j of pick.targetCluster.members){
      const o=s.f[j]
      if(!o||o.out||o.side===me.side)continue
      const d=len(sub(o.x,me.x))
      if(d<bestD){bestD=d;nearFoe=j}
    }
  }
  return {...u,move:l>1e-6?[blended[0]/l,blended[1]/l,blended[2]/l]:pick.dir,boost:u.boost||pick.weight>0.35,target:nearFoe}
}

// ------------------------------------------------------------- lone body in space recovery
// Guaranteed non-degenerate unit vector orthogonal to u (never [0,0,0] even if u is vertical).
function orthoAxis(u){
  return unit(abs(u[1])<0.9?cross(u,[0,1,0]):cross(u,[1,0,0]))
}

// One body alone anywhere in open space always finds the way to a real tour world (or active arch),
// steering cleanly around the Super Atom heart and every planet shell, never locking onto phantom worlds.
export function findWay(body,{route=ROUTE,activeCrossing=null}={}){
  const pos=Array.isArray(body?.x)&&body.x.length===3&&body.x.every(Number.isFinite)?body.x:[0,5000,0]
  const phase=tour_phase(5,0) // guaranteed 5 by Rattle contract
  const candidates=(Array.isArray(route)&&route.length?route:ROUTE).map(resolveWorld)
  let targetWorld=activeCrossing?resolveWorld(activeCrossing.to):candidates[0]
  if(!activeCrossing){
    let bestH=Infinity
    for(const w of candidates){
      const h=height(w,pos)
      if(h<bestH){bestH=h;targetWorld=w}
    }
  }
  const goal=activeCrossing
    ? activeCrossing.archPoint()
    : [targetWorld.top[0],targetWorld.top[1]+70,targetWorld.top[2]]
  const toGoal=sub(goal,pos),dist=len(toGoal)
  const hWorld=height(targetWorld,pos)
  const arrived=!activeCrossing?hWorld<=85&&dist<=180:dist<=140
  if(arrived)return {phase,targetWorld,goal,dir:[0,-1,0],speed:0,dist,height:hWorld,arrived:true}

  let dir=unit(toGoal)
  let clearBound=max(0,hWorld)

  // 1) Exact Super Atom heart shell avoidance (handles starting inside/at heart.at, skimming, or vertical rays).
  const safeHeart=heart.size*1.18
  const fromH=sub(pos,heart.at),hDist=len(fromH)
  clearBound=min(clearBound,max(0,hDist-heart.size))
  if(hDist<safeHeart){
    const outH=hDist>1e-3?fromH.map(c=>c/hDist):[1,0,0]
    const tangRaw=sub(dir,outH.map(c=>c*dot(dir,outH)))
    const tangH=len(tangRaw)>1e-3?unit(tangRaw):orthoAxis(outH)
    if(hDist<heart.size*1.06){
      dir=unit(add(outH,tangH,0.28))
    }else if(dot(dir,outH)<0.25){
      dir=unit(add(tangH,outH,0.38))
    }
  }else{
    const toH=sub(heart.at,pos),proj=dot(toH,dir)
    if(proj>0&&proj<dist){
      const closest=add(pos,dir,proj),off=sub(closest,heart.at),offLen=len(off)
      if(offLen<safeHeart){
        const radial=offLen>1e-3?off.map(c=>c/offLen):orthoAxis(dir)
        const skirt=add(heart.at,radial,safeHeart*1.12)
        dir=unit(sub(skirt,pos))
      }
    }
  }

  // 2) Exact planet shell avoidance across ALL worlds in route (only allow direct cap descent within ~10 deg of city pole).
  for(const w of candidates){
    const fromC=sub(pos,w.at),rNow=len(fromC)
    clearBound=min(clearBound,max(0,rNow-w.R))
    if(rNow<w.R+10){
      dir=rNow>1e-3?fromC.map(c=>c/rNow):[0,1,0]
      break
    }
    const radialOut=fromC.map(c=>c/rNow)
    const isTarget=w.key===targetWorld.key&&len(sub(w.top,targetWorld.top))<1
    const overCityCap=isTarget&&dot(radialOut,[0,1,0])>=0.985
    if(overCityCap)continue
    const safeR=w.R+140
    if(rNow<w.R+1200&&dot(dir,radialOut)<0.05){
      const projG=dot(toGoal,radialOut)
      const tangRaw=sub(toGoal,radialOut.map(c=>c*projG))
      const tang=len(tangRaw)>1e-3?unit(tangRaw):orthoAxis(radialOut)
      const push=coreNudge(rNow,w.R,0.5)
      const lift=push>0||rNow<safeR+80?0.48:0.20
      dir=unit(add(tang,radialOut,lift))
    }else if(rNow>=safeR){
      const toC=sub(w.at,pos),proj=dot(toC,dir)
      if(proj>0&&proj<dist){
        const closest=add(pos,dir,proj),off=sub(closest,w.at),offLen=len(off)
        if(offLen<safeR){
          const radial=offLen>1e-3?off.map(c=>c/offLen):orthoAxis(dir)
          const skirt=add(w.at,radial,safeR+200)
          dir=unit(sub(skirt,pos))
        }
      }
    }
  }

  // Space-slip speed from way-out.mjs: far out, space carries you fast; near arrival or shells, slows cleanly to prevent tunneling.
  const slip=spaceOpen(max(0,hWorld))
  const desired=clamp(dist*0.45,55,1400*slip)
  return {phase,targetWorld,goal,dir,speed:desired,dist,height:hWorld,clearBound,arrived:false}
}

export function stepLoneBody(body,dt=1/60,opts={}){
  // Repair non-finite coordinates/velocities first so no body can ever loop on NaN/Infinity.
  if(!Array.isArray(body.x)||body.x.length!==3||!body.x.every(Number.isFinite))body.x=[0,5000,0]
  if(!Array.isArray(body.v)||body.v.length!==3||!body.v.every(Number.isFinite))body.v=[0,0,0]
  const guide=findWay(body,opts)
  if(guide.arrived){
    body.v=[0,0,0]
    return guide
  }
  const mass=max(40,body.mass??400)
  const want=guide.dir.map(c=>c*guide.speed)
  const prevV=body.v
  const k=1-exp(-dt*4.5)
  const nextV=[prevV[0]+(want[0]-prevV[0])*k,prevV[1]+(want[1]-prevV[1])*k,prevV[2]+(want[2]-prevV[2])*k]
  const stepDist=len(nextV)*dt
  const maxStep=min(guide.dist,max(28,guide.clearBound*0.45+24))
  const clampScale=stepDist>maxStep&&stepDist>1e-6?maxStep/stepDist:1
  body.v=nextV.map(c=>c*clampScale)
  body.x=add(body.x,body.v,dt)
  // Keep charge strictly non-negative; small local manoeuvring work paid honestly when inside atmosphere.
  if(Number.isFinite(body.charge)){
    const med=mediumOf(guide.targetWorld)
    const bill=stepWayCost({mass,fromMedium:med,toMedium:med,heightA:max(0,guide.height),heightB:max(0,guide.height),vyA:max(0,body.v[1]),speed:len(body.v),dt})
    const paid=min(body.charge,bill.totalJ)
    body.charge-=paid
    body.spentJ=(body.spentJ??0)+paid
  }
  return findWay(body,opts)
}

// ------------------------------------------------------------- persistent damage across tour
export function createWorldScars(){
  const saved=new Map()
  return {
    has(key){return saved.has(String(key))},
    save(key,grid){
      const k=String(key)
      const prev=saved.get(k)
      const origin=prev?.origin??grid.cells.slice()
      const cells=grid.cells.slice()
      let broken=0
      for(let i=0;i<cells.length;i++)if(origin[i]>0&&cells[i]===0)broken++
      saved.set(k,{origin,cells,broken})
      return broken
    },
    seedOrigin(key,grid){
      const k=String(key)
      if(!saved.has(k))saved.set(k,{origin:grid.cells.slice(),cells:grid.cells.slice(),broken:0})
    },
    restore(key,grid){
      const k=String(key),rec=saved.get(k)
      if(!rec||rec.cells.length!==grid.cells.length)return null
      const changed=new Set()
      for(let i=0;i<grid.cells.length;i++){
        if(grid.cells[i]!==rec.cells[i]){grid.cells[i]=rec.cells[i];changed.add(i)}
      }
      return changed
    },
    brokenCount(key){return saved.get(String(key))?.broken??0},
    clear(){saved.clear()},
  }
}

// ------------------------------------------------------------- seamless world-to-world crossing
// Carries the champion and all standing followers (or a mid-fight breakout pack)
// from World A to World B over 20..40 s with zero cut, real mid-transit space combat,
// exact SI joule accounting, and four plain record facts on arrival.
export function createCrossing({fromWorld,toWorld,fighters,leader=0,reason='win',seed=1,seconds=null,seat=-1,onRecord=null}){
  const A=resolveWorld(fromWorld),B=resolveWorld(toWorld)
  const medA=mediumOf(A),medB=mediumOf(B)
  const dur=clamp(Number.isFinite(seconds)?seconds:travelDuration(A,B),MIN_TRIP,MAX_TRIP)
  const leadStart=fighters[leader]?.x??[0,70,0]
  const fromAt=[A.top[0]+clamp(leadStart[0],-180,180),A.top[1]+max(70,leadStart[1]),A.top[2]+clamp(leadStart[2],-180,180)]
  // Guarantee >= 480 m horizontal arch span (e.g. Breakwater City <-> Spark City on same planet) so dir rotates smoothly with zero apex flip!
  let toAt=[B.top[0],B.top[1]+70,B.top[2]]
  if(hypot(toAt[0]-fromAt[0],toAt[2]-fromAt[2])<480){
    const sx=leadStart[0]>=0?-1:1,sz=leadStart[2]>=0?-1:1
    toAt=[B.top[0]+sx*360,B.top[1]+70,B.top[2]+sz*320]
  }
  const arch=voyage(fromAt,toAt,{seconds:dur,start:65,end:65})

  // Track EVERY starting fighter so zero bodies are ever dropped or double-counted (even on a 0-survivor draw).
  const total=fighters.length
  const standing=fighters.filter(f=>!f.out).map(f=>f.i)
  const leadIdx=standing.length?(standing.includes(leader)?leader:standing[0]):clamp(leader,0,max(0,total-1))
  const leadPos=fighters[leadIdx]?.x??[0,70,0]
  const travelers=standing.length
    ? [leadIdx,...standing.filter(i=>i!==leadIdx).sort((p,q)=>len(sub(fighters[p].x,leadPos))-len(sub(fighters[q].x,leadPos)))]
    : []
  const outAtStart=fighters.filter(f=>f.out).map(f=>f.i)

  // Per-fighter crossing state with exact joule ledger.
  const roster=fighters.map(f=>{
    const rank=travelers.indexOf(f.i)
    // Leader starts at lag=0; chaser/nearest starts right beside them; followers stagger cleanly up to 3.2 s and catch up!
    const lag=rank<=0?0:rank===1&&reason==='breakout'?0.18:min(3.2,0.55+(rank-1)*0.11)
    const angle=(f.i*2.39996)%(2*PI),ringR=rank===0?0:4.5+min(10,rank*0.45)
    const offset=rank===0?[0,0,0]:[cos(angle)*ringR,(rank%3-1)*2.4,sin(angle)*ringR]
    const departCharge=clamp(Number.isFinite(f.charge)?f.charge:8e6,0,FULL)
    return {
      i:f.i,name:f.name??`Chimera ${f.i+1}`,side:f.side??f.i,mass:max(40,f.mass??400),
      out:!!f.out,outInTransit:false,rank,lag,initialLag:lag,offset,
      departCharge,charge:departCharge,
      climbJ:0,dragJ:0,catchJ:0,fightSpentJ:0,fightGainedJ:0,ambientJ:0,
      worldPos:rank>=0?[...fromAt]:add(A.top,f.x),
      localPos:[MIDDLE[0]+offset[0],MIDDLE[1]+offset[1],MIDDLE[2]+offset[2]],
      v:[0,65,0],
    }
  })

  // Check whether opposing sides are traveling together -> real mid-transit space fight!
  const activeSides=new Set(travelers.map(i=>roster[i].side))
  const fightingTransit=activeSides.size>=2&&travelers.length>=2

  // Real space-frame arena (`city: 'sky'`) for the leading combat vanguard (up to 6 opposing fighters
  // nearest the breakout pair, keeping full 30-body transit well under <1 ms/picture while the rest
  // pursue along the arch and pay exact SI way costs!).
  let spaceArena=null,spaceMap=[],spacePrevCharge=[]
  const spaceSlot=new Int16Array(total).fill(-1)
  if(fightingTransit){
    const leadSide=roster[leadIdx].side
    const foesFirst=travelers.filter(i=>roster[i].side!==leadSide)
    const alliesFirst=travelers.filter(i=>roster[i].side===leadSide)
    const chosen=[leadIdx]
    if(foesFirst.length)chosen.push(foesFirst[0])
    if(seat>=0&&travelers.includes(seat)&&!chosen.includes(seat))chosen.push(seat)
    for(const fi of travelers){
      if(chosen.length>=6)break
      if(!chosen.includes(fi))chosen.push(fi)
    }
    // Ensure at least two opposing sides in vanguard
    if(new Set(chosen.map(i=>roster[i].side)).size<2&&foesFirst.length&&alliesFirst.length){
      chosen[chosen.length-1]=foesFirst[0]
    }
    spaceMap=chosen
    const seatSpecs=spaceMap.map((fi,k)=>{
      spaceSlot[fi]=k
      const r=roster[fi]
      return {
        name:r.name,
        side:r.side,
        mass:r.mass,
        x:[MIDDLE[0]+r.offset[0],MIDDLE[1]+r.offset[1],MIDDLE[2]+r.offset[2]],
        mind:true,
      }
    })
    spaceArena=arena({seed:(seed^0x5a7e)>>>0,city:'sky',whole:true,grabs:true,force:true,wakes:true,gentle:true,turns:false,fighters:seatSpecs})
    spacePrevCharge=spaceMap.map((fi,k)=>{
      spaceArena.s.f[k].charge=roster[fi].departCharge
      return roster[fi].departCharge
    })
  }

  let elapsed=0,done=false,phase=1,acc=0,converged=0,prevClusters=0,midFightHits=0,record=null
  let now=arch.at(0),dir=[0,1,0],trailDir=[0,1,0],zero=sub(now.x,MIDDLE),substeps=0

  function updateArch(t,dt=0){
    const tc=clamp(t,0,dur)
    now=arch.at(tc)
    const pAhead=arch.at(min(dur,tc+0.02)),pBack=arch.at(max(0,tc-0.02))
    const rawDir=unit(sub(pAhead.x,pBack.x))
    dir=rawDir
    if(dt>0){
      const k=1-exp(-dt*2.4)
      const mix=[trailDir[0]+(rawDir[0]-trailDir[0])*k,trailDir[1]+(rawDir[1]-trailDir[1])*k,trailDir[2]+(rawDir[2]-trailDir[2])*k]
      trailDir=len(mix)>1e-3?unit(mix):orthoAxis(trailDir)
    }else{
      trailDir=rawDir
    }
    zero=sub(now.x,MIDDLE)
    const hA=height(A,now.x),hB=height(B,now.x),u=tc/dur
    // Drive formal phase transitions through Rattle tour_phase(stage, height)
    if(phase===1){
      const ratio=clamp(hA/max(1,medA.airScale*1.15),0,1)
      phase=phaseOf(reason==='breakout'?4:1,ratio)
    }else if(phase===2){
      phase=phaseOf(2,clamp(u/0.86,0,1))
    }else if(phase===3){
      const ratio=clamp(hB/max(1,medB.airScale*1.15),0,1)
      phase=phaseOf(3,ratio)
      if(u>=1)phase=4
    }
    if(tc>=dur){phase=4;done=true}
  }

  function stepPhysics(dt,externalInputs=null){
    if(done)return
    const prevNow=now
    elapsed=min(dur,elapsed+dt)
    updateArch(elapsed,dt)
    const hA=height(A,now.x),hB=height(B,now.x)
    const vyA=(hA-height(A,prevNow.x))/max(dt,1e-6)
    const archSpeed=now.v

    // 1) Step real space-frame combat while opposing sides are still actively fighting in transit.
    // Stop stepping spaceArena once its fight ends so arena mend never overwrites traveler charges.
    if(spaceArena&&spaceArena.s.phase==='fight'){
      const inputs=externalInputs?spaceMap.map(fi=>externalInputs[fi]??null):null
      spaceArena.step(inputs)
      for(const e of spaceArena.s.events){
        if(e.type==='hit'||e.type==='burn'||e.type==='clash'||e.type==='spring'||e.type==='grab'||e.type==='seam-open')midFightHits++
      }
      // Track voluntary convergence inside the space fight at 10 Hz
      if(substeps%12===0){
        const clusters=detectClusters(spaceArena.s,{radius:BOUND*1.2})
        const activeC=clusters.filter(c=>c.hasFoes).length
        if(prevClusters>1&&activeC===1)converged++
        prevClusters=activeC
      }
      // Reconcile exact arena charge delta into each traveler's joule book
      for(let k=0;k<spaceMap.length;k++){
        const fi=spaceMap[k],r=roster[fi],sf=spaceArena.s.f[k]
        const delta=sf.charge-spacePrevCharge[k]
        if(delta<0)r.fightSpentJ+=-delta
        else if(delta>0)r.fightGainedJ+=delta
        r.charge=sf.charge
        r.outInTransit=!!sf.out
        r.out=!!sf.out
        spacePrevCharge[k]=sf.charge
      }
    }

    // 2) Step each traveler along the arch, closing follower lag smoothly and billing exact SI way cost.
    // Use O(1) tangent offset from the leader's arch sample `now` (avoids 30 binary searches per substep).
    for(const fi of travelers){
      const r=roster[fi]
      let catchSpeed=0,catchAccel=0
      if(r.lag>0&&!r.out){
        // Followers boost gently to catch up to the leader/pack during transit (never overshooting lag < 0)
        const closeRate=r.charge>1.5e6?0.22:0.10
        const dl=min(r.lag,closeRate*dt)
        if(dl>0){
          r.lag-=dl
          catchSpeed=min(120,dl/dt*85)
          catchAccel=18
        }
      }
      // Guarantee every follower finishes catching up before touchdown so nobody is left behind!
      if(elapsed>dur*0.82&&r.lag>0){
        const leftT=max(dt,dur-elapsed)
        r.lag=max(0,r.lag*(1-min(1,dt/leftT)))
      }
      const trailDist=min(360,r.lag*min(archSpeed,180))
      const px=now.x[0]-trailDir[0]*trailDist,py=now.x[1]-trailDir[1]*trailDist,pz=now.x[2]-trailDir[2]*trailDist
      const bodyHA=max(0,hA-r.lag*max(0,vyA)),bodyHB=max(0,hB+r.lag*10)
      const bill=stepWayCost({
        mass:r.mass,fromMedium:medA,toMedium:medB,
        heightA:bodyHA,heightB:bodyHB,
        vyA:max(0,vyA),speed:archSpeed,catchSpeed,catchAccel,dt,
      })
      r.climbJ+=bill.climbJ;r.dragJ+=bill.dragJ;r.catchJ+=bill.catchJ
      // Pay honestly from fighter's light tank; any shortfall when exhausted is drawn from open-space ambient light & booked!
      const paid=min(r.charge,bill.totalJ)
      const ambient=bill.totalJ-paid
      r.charge-=paid
      r.ambientJ+=ambient
      const k=spaceSlot[fi]
      if(spaceArena&&k>=0){
        const sf=spaceArena.s.f[k]
        sf.charge=r.charge
        spacePrevCharge[k]=r.charge
        const trScale=min(18,r.lag*14)
        r.localPos=[sf.x[0]-trailDir[0]*trScale,sf.x[1]-trailDir[1]*trScale,sf.x[2]-trailDir[2]*trScale]
        r.worldPos=add(zero,r.localPos)
        // The arena stops on its final blow. The arch keeps flying. A
        // frozen local velocity would burn even after the wings slow down.
        r.v=spaceArena.s.phase==='fight'?add(dir.map(c=>c*archSpeed),sf.v):dir.map(c=>c*archSpeed)
      }else{
        const trScale=min(42,r.lag*22)
        r.localPos=[MIDDLE[0]+r.offset[0]-trailDir[0]*trScale,MIDDLE[1]+r.offset[1]-trailDir[1]*trScale,MIDDLE[2]+r.offset[2]-trailDir[2]*trScale]
        r.worldPos=[px+r.offset[0],py+r.offset[1],pz+r.offset[2]]
        r.v=dir.map(c=>c*archSpeed)
      }
    }

    // One traveller per identity, one place in space per body. Seat order in
    // the sky can differ from manifest order. Resolve AFTER every travel
    // ledger has settled, so neither charging nor simulation order changes.
    for(let k=0;k<spaceMap.length;k++){
      const carrier=spaceArena.s.f[k].within
      if(!(carrier>=0))continue
      const rider=roster[spaceMap[k]],host=roster[spaceMap[carrier]]
      rider.localPos=host.localPos.slice()
      rider.worldPos=host.worldPos.slice()
      rider.v=host.v.slice()
    }

    if(done&&!record){
      // Exact four plain facts for the owner of the records (games/harbor/circuit.mjs)
      record=Object.freeze({
        from:A.name,
        to:B.name,
        who:Object.freeze([...travelers]),
        seconds:round(elapsed*100)/100,
      })
      onRecord?.(record)
    }
  }

  function step(dt,externalInputs=null){
    if(done)return record
    acc+=min(max(0,dt),0.1)
    while(acc>=STEP-1e-9&&!done){
      acc-=STEP
      substeps++
      stepPhysics(STEP,externalInputs)
    }
    return record
  }

  // Exact arrival energy audit for every traveler: verifies depart - wayCost - fightSpent + fightGained + ambient === charge
  function audit(){
    let maxErr=0,totalWayJ=0,totalAmbientJ=0
    for(const fi of travelers){
      const r=roster[fi]
      const wayJ=r.climbJ+r.dragJ+r.catchJ
      const expected=r.departCharge-wayJ-r.fightSpentJ+r.fightGainedJ+r.ambientJ
      const err=abs(r.charge-expected)
      if(err>maxErr)maxErr=err
      totalWayJ+=wayJ;totalAmbientJ+=r.ambientJ
    }
    const accounted=new Set([...travelers,...outAtStart])
    return {
      total,
      travelers:travelers.length,
      outAtStart:outAtStart.length,
      lost:total-accounted.size,
      maxJouleErr:maxErr,
      totalWayJ,
      totalAmbientJ,
      midFightHits,
      converged,
      substeps,
      done,
      phase,
      seconds:round(elapsed*100)/100,
    }
  }

  // Smooth camera frame during crossing (zero cut, safe even when travelers is empty on a mutual-KO draw)
  function eyeFor(followIdx,aspect=1.78){
    const target=roster[followIdx]?.rank>=0?roster[followIdx]:roster[leadIdx]
    const focus=target?.rank>=0?target.localPos:[MIDDLE[0],MIDDLE[1],MIDDLE[2]]
    const fDir=forward(arch.heading,now.tilt)
    const rDir=[cos(arch.heading),0,sin(arch.heading)]
    const dist=16+now.wide*10
    const eye=[focus[0]-fDir[0]*dist+rDir[0]*3.5,focus[1]-fDir[1]*dist+3.2,focus[2]-fDir[2]*dist+rDir[2]*3.5]
    const {fov}=opening(now.wide,aspect)
    return {eye,f:fDir,r:rDir,fov,yaw:arch.heading,tilt:now.tilt,cut:false,mode:'tour'}
  }

  function combatState(fi){
    const r=roster[fi],k=spaceSlot[fi]
    if(spaceArena&&k>=0){
      const sf=spaceArena.s.f[k]
      return {i:fi,v:r.v,face:sf.face,out:sf.out,guard:sf.guard,act:sf.act,draw:sf.draw,seam:sf.seam,hold:sf.hold,heldBy:sf.heldBy,down:sf.down,gather:sf.gather}
    }
    return {i:fi,v:r.v,face:dir,out:r.out,guard:-1,act:null,draw:null,seam:null,hold:null,heldBy:[],down:0,gather:false}
  }

  return {
    from:A,to:B,medA,medB,reason,seconds:dur,arch,travelers,outAtStart,roster,
    get elapsed(){return elapsed},
    get u(){return clamp(elapsed/dur,0,1)},
    get phase(){return phase},
    get done(){return done},
    get now(){return now},
    get dir(){return dir},
    get zero(){return zero},
    get record(){return record},
    get spaceArena(){return spaceArena},
    travelerAt:k=>roster[spaceMap[k]],
    get fightingTransit(){return fightingTransit},
    archPoint:()=>now.x,
    combatState,
    step,audit,eyeFor,
  }
}

// Deterministic multi-world tour controller (tracks scars, records, crossings, and convergence).
export function createTourState({route=ROUTE,onRecord=null}={}){
  const stops=route.map(w=>resolveWorld(w))
  const scars=createWorldScars()
  const records=[]
  let active=null
  return {
    stops,scars,records,
    get active(){return active},
    startCrossing(opts){
      active=createCrossing({
        ...opts,
        onRecord:rec=>{records.push(rec);onRecord?.(rec);opts.onRecord?.(rec)},
      })
      return active
    },
    clearCrossing(){active=null},
  }
}
