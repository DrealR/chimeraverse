// Connects Spark City's avenue and the 20-second city-flight pilot to play.mjs.
//
// Rule: city-flight flies itself via the game's own pilot—never by pressing keys.
//       Every frame duration (including the final frame and >= 500 ms stalls) is
//       recorded honestly, and wall-clock time advances accurately even on slow frames.
//       The 10-minute stuck-person audit runs incrementally off the rAF path
//       so ending a flight never freezes the page.
//       A player can always say no (Escape or any movement/look/wheel input cancels).
import {applyAvenue,auditHiddenPieces,brokenTowers,cellOf,worldAt} from './law.mjs'
import {DURATION,STILLS,STILL_NAMES,BUDGET,poseAt,summarize,formatReport,createStuckAudit,auditStuckPeople} from './flight.mjs'
import {makeAvenueDraw} from './draw.mjs'
const {hypot,min,max}=Math

export {applyAvenue}
export const isBaselineFlight=(search='')=>/[?&]city-flight=base(?:&|$)/.test(search)

export function makeAvenuePage({town,view,arena,prepared=null,onDirty=null,calm=false,search='',caption=()=>{}}){
  const avenue=town?.avenue??null
  const baseline=isBaselineFlight(search)
  let renderer=null
  function attach(v,pair=null){
    renderer?.end?.()
    renderer=avenue&&v?.gl?makeAvenueDraw(v.gl,avenue,{calm,prepared:pair}):null
    if(v)v.avenue=renderer?(gl,kind,o)=>o.grid?.district?undefined:renderer.draw(kind,o):null // the field of thirty has streets of its own
  }
  attach(view,prepared)

  // --- city-flight pilot state
  let active=false,t=0,frameMs=[],lastRawSec=0,lastReport=null,stillAt=null,customPose=null,runLabel=baseline?'baseline':'avenue'
  let cachedStuck=null,pendingStuck=null,reportReady=null,resolveReady=null,savedMinds=null
  const autoStart=/[?&]city-flight(?:=[^&]*)?(?:&|$)/.test(search)

  function pauseFighters(){
    const s=arena?.()?.s
    if(!s?.minds||savedMinds)return
    savedMinds=s.minds.slice()
    for(let i=0;i<s.minds.length;i++)s.minds[i]=false
  }

  function restoreFighters(){
    if(!savedMinds)return
    const s=arena?.()?.s
    if(s?.minds){
      for(let i=0;i<savedMinds.length&&i<s.minds.length;i++)s.minds[i]=savedMinds[i]
    }
    savedMinds=null
  }

  function ensureStuckAuditAsync(){
    if(cachedStuck)return Promise.resolve(cachedStuck)
    if(pendingStuck)return pendingStuck
    if(!town)return Promise.resolve(cachedStuck={stuckCount:0,stuckPeople:[],crossingsUsed:0,totalDistanceM:0,disturbances:0,breachCount:0})
    const job=createStuckAudit(town,{seconds:600,disturb:true})
    pendingStuck=new Promise(resolve=>{
      // 2400 law ticks = 20 s of street time (200 folk steps, ~3 ms) -> 30 slices, zero rAF hitch!
      // Use MessageChannel when available to avoid browser 4 ms nested-setTimeout clamping.
      let ch=null
      const nextTick=fn=>{
        if(ch){ch.port2.postMessage(0)}else{setTimeout(fn,0)}
      }
      const slice=()=>{
        if(job.step(2400)){
          if(ch){ch.port1.onmessage=null;ch.port1.close?.();ch.port2.close?.();ch=null}
          cachedStuck=job.result()
          pendingStuck=null
          resolve(cachedStuck)
        }else{
          nextTick(slice)
        }
      }
      if(typeof MessageChannel==='function'){
        try{ch=new MessageChannel();ch.port1.onmessage=slice}catch{ch=null}
      }
      nextTick(slice)
    })
    return pendingStuck
  }

  function start({label=baseline?'baseline':'avenue',at=null,quietFighters=true}={}){
    if(resolveReady){const prev=resolveReady;resolveReady=null;prev(lastReport)}
    active=true;t=at??0;stillAt=at;customPose=null;frameMs=[];lastRawSec=0;lastReport=null;runLabel=label
    if(quietFighters)pauseFighters()
    reportReady=new Promise(r=>{resolveReady=r})
    caption(`city-flight (${label}): 20 s run (Esc or move to cancel)`,2.4)
    return true
  }

  function stop(reason='cancelled'){
    if(!active)return false
    active=false;stillAt=null;customPose=null;lastRawSec=0
    restoreFighters()
    if(resolveReady){const done=resolveReady;resolveReady=null;done(lastReport)}
    if(reason==='cancelled')caption('city-flight stopped — controls are yours',1.6)
    return true
  }

  // Freeze pilot cleanly at one fixed instant t (e.g. one of the 8 still instants).
  function at(sec){
    active=true;t=max(0,min(DURATION,sec));stillAt=t;customPose=null;lastRawSec=0
    pauseFighters()
    return poseAt(t)
  }

  // Aim the pilot camera at a fixed point (used for inspecting broken walls and interiors).
  function aim(eye,look,fovDeg=60){
    const dx=look[0]-eye[0],dy=look[1]-eye[1],dz=look[2]-eye[2],l=hypot(dx,dy,dz)||1,flat=hypot(dx,dz)||1
    const yaw=Math.atan2(dx,-dz),tilt=Math.atan2(dy,flat),fov=fovDeg*Math.PI/180
    active=true;stillAt=-1;lastRawSec=0
    customPose={t:0,phase:'inspect',eye:[...eye],look:[...look],f:[dx/l,dy/l,dz/l],r:[Math.cos(yaw),0,Math.sin(yaw)],yaw,tilt,roll:0,fov,speed:0}
    return customPose
  }

  // Honest frame-time recorder: called BEFORE one() in play.mjs so even the final
  // frame (and any >= 500 ms stall) is recorded and advances real wall-clock flight time.
  function recordFrame(rawMs){
    if(!active||stillAt!==null)return
    if(Number.isFinite(rawMs)&&rawMs>0){
      frameMs.push(rawMs)
      lastRawSec=rawMs/1000
    }
  }

  function step(dt){
    if(!active)return null
    if(stillAt===-1&&customPose)return customPose
    if(stillAt!==null)return poseAt(stillAt)
    // Advance by true wall-clock frame delta when recorded (never stretches 20 s under slow frames).
    const stepSec=lastRawSec>0?lastRawSec:dt
    lastRawSec=0
    t=min(DURATION,t+stepSec)
    const p=poseAt(t)
    if(t>=DURATION){
      active=false
      restoreFighters()
      const grid=arena()?.s.grid
      const hidden=avenue?auditHiddenPieces(avenue,grid).hiddenCount:0
      const samples=frameMs.slice()
      const doneResolve=resolveReady
      resolveReady=null
      if(cachedStuck){
        lastReport=summarize(samples,{hiddenPieces:hidden,stuckPeople:cachedStuck.stuckCount,label:runLabel,stuckChecked:true})
        console.log(formatReport(lastReport))
        caption(`city-flight: ${lastReport.fps} fps (1% ${lastReport.worst1Pct}, hitches ${lastReport.hitchesOver50ms}, stuck ${lastReport.stuckPeople}) — ${lastReport.pass?'PASS':'OVER BUDGET'}`,3.6)
        doneResolve?.(lastReport)
      }else{
        // Publish live frame & hidden-piece report immediately without blocking rAF, then seal stuck count asynchronously.
        lastReport=summarize(samples,{hiddenPieces:hidden,stuckPeople:0,label:runLabel,stuckChecked:false})
        caption(`city-flight: ${lastReport.fps} fps (1% ${lastReport.worst1Pct}, hitches ${lastReport.hitchesOver50ms}, checking stuck…)`,2.4)
        ensureStuckAuditAsync().then(folk=>{
          lastReport=summarize(samples,{hiddenPieces:hidden,stuckPeople:folk.stuckCount,label:runLabel,stuckChecked:true})
          console.log(formatReport(lastReport))
          caption(`city-flight: ${lastReport.fps} fps (1% ${lastReport.worst1Pct}, hitches ${lastReport.hitchesOver50ms}, stuck ${lastReport.stuckPeople}) — ${lastReport.pass?'PASS':'OVER BUDGET'}`,3.6)
          doneResolve?.(lastReport)
        })
      }
    }
    return p
  }

  // Build a camera shot compatible with play.mjs's lens() / view.draw() when pilot is active.
  function camera(dt){
    if(!active)return null
    const p=step(dt)
    if(!p)return null
    const wide=max(0,min(1,(p.fov*180/Math.PI-58)/26))
    return {x:p.eye,yaw:p.yaw,tilt:p.tilt,lean:p.roll,dist:0,side:0,wide,cut:false,pilot:true,pose:p}
  }

  // Helper to punch a clean breach in a tower's avenue-facing exterior wall (ground shop or upper floor).
  function breakWall(towerIndex=1,heightM=22,radiusM=5.2){
    const s=arena()?.s,g=s?.grid
    if(!avenue||!g)return {removed:0,at:null,viewFrom:null,tower:null}
    const t=avenue.towers[towerIndex]??avenue.towers[0]
    const anchor=avenue.signs.find(sg=>sg.towerId===t.id)
    const cx=anchor?anchor.wallAt[0]:(t.box[0]+t.box[3])*.5
    const cz=anchor?anchor.wallAt[2]:(t.box[2]+t.box[5])*.5
    const dirty=new Set()
    let removed=0
    const [gx0,gy0,gz0]=cellOf(cx-radiusM,heightM-radiusM,cz-radiusM)
    const [gx1,gy1,gz1]=cellOf(cx+radiusM,heightM+radiusM,cz+radiusM)
    for(let y=max(1,gy0);y<=min(g.Y-4,gy1);y++)for(let z=max(1,gz0);z<=min(g.Z-2,gz1);z++)for(let x=max(1,gx0);x<=min(g.X-2,gx1);x++){
      if(!g.get(x,y,z))continue
      const wx=(x+.5-g.X/2)*2,wy=(y+.5)*2,wz=(z+.5-g.Z/2)*2
      if(hypot(wx-cx,wy-heightM,wz-cz)<=radiusM){
        const i=g.at(x,y,z)
        g.set(x,y,z,0)
        s.dirty.add(i)
        dirty.add(i)
        removed++
      }
    }
    if(dirty.size)onDirty?.(g,dirty)
    renderer?.dirty(g)
    // Position camera directly in front of the breached facade looking cleanly inside
    const viewFrom=[cx+t.side*-16.5,heightM+1.2,cz]
    return {removed,at:[cx,heightM,cz],viewFrom,tower:t.id}
  }

  // Non-blocking full audit (reuses cached 10-minute stuck audit if already run).
  async function fullAuditAsync(){
    const g=arena()?.s.grid
    const hidden=avenue?auditHiddenPieces(avenue,g):{hiddenCount:0,violations:[],checkedCount:0}
    const folk=await ensureStuckAuditAsync()
    const broken=avenue?brokenTowers(avenue,g).length:0
    return {
      hiddenPieces:hidden.hiddenCount,
      stuckPeople:folk.stuckCount,
      crossingsUsed:folk.crossingsUsed??0,
      disturbances:folk.disturbances??0,
      breachCount:folk.breachCount??0,
      brokenTowers:broken,
      budget:BUDGET,
      lastReport
    }
  }

  // Synchronous full audit (uses cached result if available, otherwise computes synchronously).
  function fullAudit(){
    const g=arena()?.s.grid
    const hidden=avenue?auditHiddenPieces(avenue,g):{hiddenCount:0,violations:[],checkedCount:0}
    if(!cachedStuck)cachedStuck=town?auditStuckPeople(town,{seconds:600,disturb:true}):{stuckCount:0,stuckPeople:[],crossingsUsed:0,disturbances:0,breachCount:0}
    const broken=avenue?brokenTowers(avenue,g).length:0
    return {
      hiddenPieces:hidden.hiddenCount,
      stuckPeople:cachedStuck.stuckCount,
      crossingsUsed:cachedStuck.crossingsUsed??0,
      disturbances:cachedStuck.disturbances??0,
      breachCount:cachedStuck.breachCount??0,
      brokenTowers:broken,
      budget:BUDGET,
      lastReport
    }
  }

  return {
    avenue,
    baseline,
    attach,
    dirty:g=>renderer?.dirty(g),
    start,stop,at,aim,camera,recordFrame,breakWall,fullAudit,fullAuditAsync,
    whenReady:()=>reportReady??Promise.resolve(lastReport),
    get active(){return active},
    get autoStart(){return autoStart},
    get time(){return t},
    get lastReport(){return lastReport},
    get stats(){return renderer?.stats??null},
    STILLS,STILL_NAMES,DURATION,BUDGET,poseAt,formatReport
  }
}
