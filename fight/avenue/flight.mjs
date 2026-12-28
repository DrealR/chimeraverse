// city-flight: one fixed 20-second pilot path over Spark City's avenue
// (street level -> up -> over -> dive), plus pure frame-budget, buried-piece
// and 10-minute stuck-person audits (sync and non-blocking sliced).
//
// Rule: identical path and 8 still instants on every version, flown by the
//       game's own pilot without touching the user's keyboard or controller.
import {worldAt,soOf,cellOf,OPEN,auditHiddenPieces} from './law.mjs'
import {makeFolk,EVERY} from '../people/law.mjs'
import {CELL} from '../city.mjs'
const {hypot,min,max,floor,atan2,sin,cos,abs,PI}=Math

export const DURATION=20 // seconds
export const STILLS=Object.freeze([1.5,4.2,6.8,9.5,12.2,14.8,17.2,19.3])
export const STILL_NAMES=Object.freeze([
  's1-street-entry','s2-deep-canyon','s3-harbour-mouth','s4-crown-climb',
  's5-skyline-over','s6-harbour-over','s7-canyon-dive','s8-harbour-arrive'
])
export const BUDGET=Object.freeze({
  fps:60,
  worst1Pct:45,
  maxHitchMs:50,
  maxHidden:0,
  maxStuck:0
})

// Keyframes: [timeSec, phase, eyeWorld, lookTargetWorld, fovDeg]
// Every segment's peak smoothstep velocity stays <= 45 m/s (<= 4.5 m per 0.1 s sample)
// and stays within |o| <= 14 m (strictly clear inside the 36 m open canal canyon on both
// baseline Spark City and the new avenue).
const KEYS=Object.freeze([
  [0.0,  'street', worldAt(30,   9.5,  0),  worldAt(120, 14, 0), 62],
  [2.8,  'street', worldAt(74,  10.5,  0),  worldAt(175, 18, 0), 62],
  [5.6,  'street', worldAt(122, 13.5,  0),  worldAt(220, 26, 0), 64],
  [8.0,  'up',     worldAt(138, 44.0,  4),  worldAt(72,  38, 0), 64],
  [10.5, 'up',     worldAt(130,114.0, 10),  worldAt(48,  48, 0), 62],
  [12.8, 'over',   worldAt(86, 152.0, 14),  worldAt(30,  36, 0), 60],
  [15.0, 'over',   worldAt(30, 134.0,  8),  worldAt(110, 28, 0), 62],
  [17.6, 'dive',   worldAt(52,  60.0,  2),  worldAt(135, 16, 0), 66],
  [20.0, 'dive',   worldAt(96,  11.5,  0),  worldAt(210, 18, 0), 62]
])

const mix3=(a,b,e)=>[a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e,a[2]+(b[2]-a[2])*e]
const unit3=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]}
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

// Exact deterministic camera pose at time t in [0, 20].
export function poseAt(tRaw){
  if(!Number.isFinite(tRaw))throw new RangeError('city-flight time must be finite')
  const t=max(0,min(DURATION,tRaw))
  let i=0
  while(i<KEYS.length-2&&KEYS[i+1][0]<t)i++
  const [t0,phase,p0,l0,fov0]=KEYS[i]
  const [t1,,p1,l1,fov1]=KEYS[i+1]
  const u=t1>t0?(t-t0)/(t1-t0):0
  const e=u*u*(3-2*u)
  const eye=mix3(p0,p1,e)
  const look=mix3(l0,l1,e)
  const d=[look[0]-eye[0],look[1]-eye[1],look[2]-eye[2]]
  const f=unit3(d)
  const r=unit3(cross3(f,[0,1,0]))
  const flat=hypot(d[0],d[2])||1
  const yaw=atan2(d[0],-d[2])
  const tilt=atan2(d[1],flat)
  const fov=(fov0+(fov1-fov0)*e)*PI/180
  // Instantaneous speed from smoothstep derivative 6*u*(1-u)/(t1-t0)
  const de=t1>t0?6*u*(1-u)/(t1-t0):0
  const speed=hypot(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2])*de
  return {t,phase,eye,look,f,r,yaw,tilt,roll:0,fov,speed}
}

// Verify the entire 20-second flight path stays clear of every solid block in a grid.
export function checkPathClear(grid,{steps=400,radius=1.2}={}){
  const hits=[]
  for(let k=0;k<=steps;k++){
    const t=DURATION*k/steps
    const {eye,phase}=poseAt(t)
    const pts=[eye,[eye[0]+radius,eye[1],eye[2]],[eye[0]-radius,eye[1],eye[2]],[eye[0],eye[1]+radius,eye[2]],[eye[0],eye[1]-radius,eye[2]],[eye[0],eye[1],eye[2]+radius],[eye[0],eye[1],eye[2]-radius]]
    for(const p of pts){
      const [cx,cy,cz]=cellOf(p[0],p[1],p[2])
      if(grid.get(cx,cy,cz)){hits.push({t,phase,eye,cell:[cx,cy,cz]});break}
    }
  }
  return {clear:hits.length===0,hits}
}

// Pick 4 real solid exterior wall cells beside the harbour avenue on ANY Spark City grid
// (works identically on both new avenue and unmodified baseline Spark City!).
function findAvenueWallCells(town,grid){
  const t=town.avenue?.towers?.[1]
  if(t?.wallCells?.length)return t.wallCells.slice(0,4)
  const found=[]
  for(let y=3;y<=7&&found.length<4;y++){
    for(let s=62;s<=92&&found.length<4;s+=4){
      for(const o of [-22,-24,-26,22,24,26]){
        const [wx,wy,wz]=worldAt(s,y*CELL+1,o)
        const [cx,cy,cz]=cellOf(wx,wy,wz)
        if(cx>=1&&cx<grid.X-1&&cz>=1&&cz<grid.Z-1&&grid.get(cx,cy,cz)){
          const idx=grid.at(cx,cy,cz)
          if(!found.includes(idx))found.push(idx)
          if(found.length>=4)break
        }
      }
    }
  }
  return found
}

// Incremental 10-minute street-folk audit (used both synchronously in Node tests and sliced
// across macrotasks in the browser so it NEVER stalls a frame). When disturb is true,
// injects sweeping fighters, shock events, beams, and a temporary wall breach on a cloned
// grid so fleeing, ducking, hiding, and damaged-wall recovery are genuinely tested on BOTH
// baseline and new Spark City.
export function createStuckAudit(town,{seconds=600,seed=81,stuckWindowSec=20,disturb=true,breachAtSec=180}={}){
  const srcNear=town.near??town
  const gridCopy=disturb?{...srcNear.grid,cells:srcNear.grid.cells.slice()}:srcNear.grid
  const simNear=disturb?{...srcNear,grid:gridCopy}:srcNear
  const folk=makeFolk({town:simNear,seed})
  const people=folk.S.people
  const s={time:0,tick:0,events:[],beams:[],dirty:new Set(),loose:{n:0,x:[],v:[]},f:[]}
  const tracks=people.map(p=>({
    ax:p.x,az:p.z,since:0,stuck:false,offStreet:false,dist:0,
    lastX:p.x,lastZ:p.z,lastO:soOf(p.x,p.z)[1],crossings:0
  }))
  const totalTicks=floor(seconds*120)
  const breachTick=floor(breachAtSec*120)
  let tick=0,totalDist=0,crossingsUsed=0,disturbances=0,breached=false

  // Real solid avenue-side wall cells to breach at breachTick (identical disturbance on baseline and new Spark City).
  const breachTarget=findAvenueWallCells(town,gridCopy)

  // Reusable fighter structs so the 72,000-tick audit allocates near-zero garbage in hot loops.
  const fA={i:0,x:[0,4.2,0],v:[4.5,0,-11.5],within:-1,charge:0}
  const fB={i:1,x:[0,5.0,0],v:[-4.5,0,11.5],within:-1,charge:0}

  function feedDisturbance(t){
    if(s.events.length)s.events.length=0
    if(s.beams.length)s.beams.length=0
    if(s.dirty.size)s.dirty.clear()
    if(s.f.length)s.f.length=0
    if(!disturb)return
    // Two brief fighter fly-bys down the avenue (t in [40,68] and [240,268]) — updated only on folk step cadence
    if(tick%EVERY===0&&((t>=40&&t<=68)||(t>=240&&t<=268))){
      const u=t<=68?(t-40)/28:(t-240)/28
      const sPos=48+u*84,sOpp=132-u*84
      const a=worldAt(sPos,4.2,-12.5),b=worldAt(sOpp,5.0,12.5)
      fA.x[0]=a[0];fA.x[1]=a[1];fA.x[2]=a[2]
      fB.x[0]=b[0];fB.x[1]=b[1];fB.x[2]=b[2]
      s.f.push(fA,fB)
    }
    // Shock events & beam (one-shot at exact ticks)
    if(tick===48*120){s.events.push({type:'clash',at:worldAt(70,10,0),by:0,to:1,energy:2e6});disturbances++}
    if(tick===52*120){s.beams.push({born:t,from:worldAt(64,12,-10),dir:[.36,0,-.93],by:0});disturbances++}
    if(tick===55*120){s.events.push({type:'slam',at:worldAt(78,3,-12),by:0,to:1,energy:5e6});disturbances++}
    if(tick===250*120){s.events.push({type:'blast',at:worldAt(100,8,12),by:1,to:0,energy:8e6});disturbances++}
    // Damaged wall cells at breachTick on the cloned grid
    if(!breached&&tick===breachTick&&breachTarget.length){
      breached=true
      for(const idx of breachTarget){gridCopy.cells[idx]=0;s.dirty.add(idx)}
      s.events.push({type:'crumble',at:worldAt(72,10,-20),by:0,energy:3e6})
      disturbances++
    }
  }

  function step(maxTicks=Infinity){
    const end=min(totalTicks,tick+maxTicks)
    while(tick<end){
      tick++
      s.tick=tick;s.time=tick/120
      feedDisturbance(s.time)
      folk.tick(s)
      if(tick%(EVERY*10)!==0)continue // check every 1.0 s of street time
      for(let k=0;k<people.length;k++){
        const p=people[k],tr=tracks[k]
        if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z)){tr.stuck=true;continue}
        if(p.inside){tr.ax=p.x;tr.az=p.z;tr.since=s.time;continue}
        const c=folk.cell(p.x,p.z)
        if(!folk.street(c))tr.offStreet=true
        const stepDist=hypot(p.x-tr.lastX,p.z-tr.lastZ)
        tr.dist+=stepDist;totalDist+=stepDist
        tr.lastX=p.x;tr.lastZ=p.z
        const [sm,om]=soOf(p.x,p.z)
        if(sm>=24*CELL&&sm<=68*CELL&&tr.lastO*om<0&&abs(om-tr.lastO)<12){
          tr.crossings++;crossingsUsed++
        }
        tr.lastO=om
        const tryingToMove=p.path.length>0||p.act==='walk'||p.act==='carry'||p.act==='run'
        if(!tryingToMove){tr.ax=p.x;tr.az=p.z;tr.since=s.time;continue}
        if(hypot(p.x-tr.ax,p.z-tr.az)>=.5){tr.ax=p.x;tr.az=p.z;tr.since=s.time}
        else if(s.time-tr.since>=stuckWindowSec)tr.stuck=true
      }
    }
    return tick>=totalTicks
  }

  function result(){
    const stuckPeople=people.filter((_,k)=>tracks[k].stuck||tracks[k].offStreet).map(p=>({
      i:p.i,name:p.name,stuck:tracks[p.i].stuck,offStreet:tracks[p.i].offStreet,at:[p.x,p.y,p.z]
    }))
    return {
      seconds,
      totalPeople:people.length,
      stuckCount:stuckPeople.length,
      stuckPeople,
      totalDistanceM:Math.round(totalDist),
      crossingsUsed,
      disturbances,
      breachCount:breached?breachTarget.length:0
    }
  }

  return {step,get done(){return tick>=totalTicks},get progress(){return totalTicks?tick/totalTicks:1},result}
}

// Run Spark City street folk for 10 full minutes (600 s) synchronously (used in Node tests).
export function auditStuckPeople(town,opts={}){
  const job=createStuckAudit(town,opts)
  job.step(Infinity)
  return job.result()
}

// Summarize raw frame durations (ms) + structural audits against the city-flight budget.
// Never drops slow frames or hitches: every finite rawMs > 0 is counted.
export function summarize(frameMs,{hiddenPieces=0,stuckPeople=0,label='city-flight',stuckChecked=true}={}){
  const list=frameMs.filter(v=>Number.isFinite(v)&&v>0)
  if(!list.length)return {
    label,frames:0,fps:0,worst1Pct:0,hitchesOver50ms:0,meanMs:0,p99Ms:0,maxMs:0,
    hiddenPieces,stuckPeople,stuckChecked,pass:false
  }
  const sorted=[...list].sort((a,b)=>b-a)
  const meanMs=list.reduce((a,b)=>a+b,0)/list.length
  const p99Idx=min(sorted.length-1,max(0,floor(sorted.length*.01)))
  const p99Ms=sorted[p99Idx]
  const maxMs=sorted[0]
  const fps=1000/meanMs
  const worst1Pct=1000/p99Ms
  const hitchesOver50ms=list.filter(d=>d>BUDGET.maxHitchMs).length
  const pass=!!stuckChecked&&fps>=BUDGET.fps&&worst1Pct>=BUDGET.worst1Pct&&hitchesOver50ms===0&&hiddenPieces<=BUDGET.maxHidden&&stuckPeople<=BUDGET.maxStuck
  return {
    label,
    frames:list.length,
    fps:+fps.toFixed(1),
    worst1Pct:+worst1Pct.toFixed(1),
    hitchesOver50ms,
    meanMs:+meanMs.toFixed(2),
    p99Ms:+p99Ms.toFixed(2),
    maxMs:+maxMs.toFixed(2),
    hiddenPieces,
    stuckPeople,
    stuckChecked:!!stuckChecked,
    pass
  }
}

export function formatReport(s){
  return [
    `city-flight (${s.label}) — ${s.pass?'PASS':'OVER BUDGET'}`,
    `  pictures/s:              ${s.fps} (budget >= ${BUDGET.fps})`,
    `  worst 1 %:               ${s.worst1Pct} (budget >= ${BUDGET.worst1Pct})`,
    `  hitches over 50 ms:      ${s.hitchesOver50ms} (budget 0, worst ${s.maxMs} ms)`,
    `  pieces hidden in others: ${s.hiddenPieces} (budget 0)`,
    `  people stuck in 10 min:  ${s.stuckChecked?s.stuckPeople:'checking…'} (budget 0)`
  ].join('\n')
}

export {auditHiddenPieces}
