import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DURATION,STILLS,STILL_NAMES,BUDGET,poseAt,checkPathClear,
  createStuckAudit,auditStuckPeople,summarize,formatReport
} from './law.mjs'
import {applyAvenue,worldAt} from '../avenue/law.mjs'
import {makeAvenuePage,isBaselineFlight} from '../avenue/page.mjs'
import {makeFolk} from '../people/law.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'

// Build baseline and avenue Spark City ONCE (shared read-only across tests; createStuckAudit clones cells).
const sharedBaseTown=makeTown(worlds[0])
const sharedAveTown=makeTown(worlds[0])
const sharedAvenue=applyAvenue(sharedAveTown)

test('city-flight path covers street -> up -> over -> dive cleanly across 20 s and 8 fixed stills',()=>{
  assert.equal(DURATION,20)
  assert.equal(STILLS.length,8)
  assert.equal(STILL_NAMES.length,8)

  const phases=new Set()
  let prevEye=null
  for(let k=0;k<=200;k++){
    const t=DURATION*k/200
    const p=poseAt(t)
    phases.add(p.phase)
    assert.ok(p.eye.every(Number.isFinite),'finite eye at t='+t)
    assert.ok(p.f.every(Number.isFinite),'finite forward at t='+t)
    assert.ok(p.r.every(Number.isFinite),'finite right at t='+t)
    assert.ok(Number.isFinite(p.yaw)&&Number.isFinite(p.tilt)&&Number.isFinite(p.fov))
    assert.ok(p.fov>0.8&&p.fov<1.4,'reasonable vertical FOV')
    if(prevEye){
      const stepDist=Math.hypot(p.eye[0]-prevEye[0],p.eye[1]-prevEye[1],p.eye[2]-prevEye[2])
      assert.ok(stepDist<6,`continuous flight path without teleport jumps (step=${stepDist.toFixed(2)} m at t=${t})`)
    }
    prevEye=p.eye
  }
  for(const ph of ['street','up','over','dive'])assert.ok(phases.has(ph),'missing phase '+ph)
  for(const s of STILLS){
    const p=poseAt(s)
    assert.ok(p.eye[1]>=8,'still stays comfortably above water')
  }
})

test('city-flight path stays 100% clear of walls in BOTH baseline Spark City and the new avenue, with baseline breach parity',()=>{
  const baseCheck=checkPathClear(sharedBaseTown.grid)
  assert.equal(baseCheck.clear,true,'baseline Spark City hits: '+JSON.stringify(baseCheck.hits.slice(0,5)))

  // Baseline audit finds real avenue wall cells and breaches them (fast 6 s parity check at t = 3 s).
  const baseJob=createStuckAudit(sharedBaseTown,{seconds:6,breachAtSec:3,disturb:true})
  baseJob.step(Infinity)
  const baseRes=baseJob.result()
  assert.ok(baseRes.breachCount>=4,`baseline Spark City audit exercises wall breach (${baseRes.breachCount} cells)`)

  const aveCheck=checkPathClear(sharedAveTown.grid)
  assert.equal(aveCheck.clear,true,'avenue Spark City hits: '+JSON.stringify(aveCheck.hits.slice(0,5)))
})

test('zero people get stuck in 10 minutes on the avenue even under fighter fly-bys and wall damage, and all 4 crossings are walkable',()=>{
  // Every stepped canal crossing connects the West quay to the East quay directly on foot (< 35 steps).
  const folk=makeFolk({town:sharedAveTown.near,seed:81})
  for(const c of sharedAvenue.crossings){
    const wPt=worldAt(c.sM,0,-18),ePt=worldAt(c.sM,0,18)
    const wCell=folk.stand(folk.cell(wPt[0],wPt[2]),4)
    const eCell=folk.stand(folk.cell(ePt[0],ePt[2]),4)
    assert.ok(wCell>=0&&eCell>=0,`${c.id}: quay landings standable`)
    const path=folk.way(wCell,eCell)
    assert.ok(path.length>0&&path.length<35,`${c.id}: direct walkable path across canal (${path.length} steps)`)
  }
  const res=auditStuckPeople(sharedAveTown,{seconds:600,disturb:true})
  assert.equal(res.stuckCount,0,'stuck people: '+JSON.stringify(res.stuckPeople.slice(0,5)))
  assert.ok(res.totalDistanceM>500,'people actively walked the avenue over 10 minutes')
  assert.ok(res.disturbances>=5,'audit exercised fighter shocks, beams, and damaged wall recovery')
  assert.ok(res.breachCount>=4,'audit breached tower wall on cloned grid')
})

test('budget report enforces >=60 fps, >=45 worst 1%, 0 hitches >50ms (including >=500ms stalls), 0 hidden, 0 stuck',()=>{
  const good=summarize(Array.from({length:1200},()=>15.4),{hiddenPieces:0,stuckPeople:0,label:'avenue'})
  assert.equal(good.pass,true)
  assert.ok(good.fps>=BUDGET.fps)
  assert.ok(good.worst1Pct>=BUDGET.worst1Pct)
  assert.equal(good.hitchesOver50ms,0)
  const text=formatReport(good)
  assert.match(text,/pictures\/s:/)
  assert.match(text,/worst 1 %:/)
  assert.match(text,/hitches over 50 ms:\s+0/)
  assert.match(text,/pieces hidden in others:\s+0/)
  assert.match(text,/people stuck in 10 min:\s+0/)
  assert.match(text,/PASS/)

  // A single hitch over 50 ms — including a severe >=500 ms stall — must fail the budget.
  const hitched=summarize([...Array.from({length:1199},()=>15.0),55.0],{hiddenPieces:0,stuckPeople:0})
  assert.equal(hitched.pass,false)
  assert.equal(hitched.hitchesOver50ms,1)

  const stall=summarize([...Array.from({length:1199},()=>15.0),680.0],{hiddenPieces:0,stuckPeople:0})
  assert.equal(stall.pass,false)
  assert.equal(stall.hitchesOver50ms,1)
  assert.equal(stall.maxMs,680)

  // Low worst 1% must fail the budget.
  const dip=summarize([...Array.from({length:1150},()=>14.0),...Array.from({length:50},()=>26.0)],{hiddenPieces:0,stuckPeople:0})
  assert.equal(dip.pass,false)
  assert.ok(dip.worst1Pct<BUDGET.worst1Pct)

  // Any hidden piece, stuck person, or unchecked stuck audit fails the budget.
  assert.equal(summarize([14,15,15],{hiddenPieces:1,stuckPeople:0}).pass,false)
  assert.equal(summarize([14,15,15],{hiddenPieces:0,stuckPeople:1}).pass,false)
  assert.equal(summarize([14,15,15],{hiddenPieces:0,stuckPeople:0,stuckChecked:false}).pass,false)
})

test('city-flight pilot drives exact camera, records final-frame hitches honestly, pauses AI fighters cleanly, resolves whenReady on cancel, and supports ?city-flight=base',async()=>{
  assert.equal(isBaselineFlight('?open&city-flight=base'),true)
  assert.equal(isBaselineFlight('?open&city-flight'),false)

  const fakeArena={s:{minds:[false,true]}}
  const page=makeAvenuePage({town:null,view:null,arena:()=>fakeArena,search:'?open&city-flight'})
  assert.equal(page.autoStart,true)
  page.start()
  assert.equal(page.active,true)
  assert.deepEqual(fakeArena.s.minds,[false,false],'AI fighters paused during benchmark flight for clean apples-to-apples stills')

  const shot0=page.camera(1/60)
  assert.equal(shot0.pilot,true)
  assert.equal(shot0.dist,0)
  assert.equal(shot0.side,0)
  assert.ok(shot0.x.every(Number.isFinite))

  // Cancelling resolves whenReady() immediately (never hangs) and restores fighter AI!
  const cancelWait=page.whenReady()
  assert.equal(page.stop('cancelled'),true)
  assert.equal(page.active,false)
  assert.equal(page.camera(1/60),null)
  assert.deepEqual(fakeArena.s.minds,[false,true],'AI fighters restored on cancel')
  assert.equal(await cancelWait,null,'whenReady resolves immediately on cancel')

  // Holding at each of the 8 still instants works cleanly and pauses fighters.
  for(const s of STILLS){
    page.at(s)
    const sh=page.camera(1/60)
    assert.equal(sh.pose.t,s)
  }
  page.stop('done')

  // Slow frames (100 ms each = 200 frames -> exact 20 real seconds, NOT stretched to 40 s!),
  // AND a hitch on the VERY FINAL frame MUST be recorded honestly (never dropped!).
  page.start()
  let frames=0
  while(page.active&&frames<400){
    const rawMs=frames===199?620.0:100.0
    page.recordFrame(rawMs)
    page.camera(Math.min(.05,rawMs/1000))
    frames++
  }
  assert.equal(page.active,false)
  assert.equal(frames,200,'20-second flight finishes in exact 20 wall-clock seconds even under slow frames')
  const rep=await page.whenReady()
  assert.equal(rep.frames,200,'final frame was NOT dropped')
  assert.equal(rep.maxMs,620,'final-frame 620 ms stall was recorded honestly')
  assert.equal(rep.hitchesOver50ms,200)
  assert.equal(rep.pass,false,'slow/stalled flight fails budget')
})
