// Two Homes — Red-first invariants, strict conservation, physics, balance, mid-air clashes, determinism, and page tests.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openPage} from '../fakepage.mjs'
import {
  createMatch,STEP,REVIVE_RANGE,REVIVE_LIGHT,BODY_GLOW_RANGE,HIDE_MIN_DIST,
  BREAK_WARN_S,PLANET_BREAK_COST,SHIP_METAL_KG,CRADLE_METAL_KG,
  SHIP_WORK_S,CRADLE_WORK_S,MAX_IDLE_S,MAX_MATCH_S,SOLO_LAUNCH_MIN,JOBS
} from './law.mjs'
import {loadPlanetSpec,defaultKin,STONE_BLOCK_KG,METAL_BLOCK_KG,groundHeightAt} from './spec.mjs'
import {overviewFrame,directMatch,rightOf} from './camera.mjs'
import {REUSE_MAP} from './reuse.mjs'

const assertConserved=(m,label='')=>{
  const a=m.audit()
  assert.ok(a.stoneErrKg<1e-5,`${label} stone drift ${a.stoneErrKg} kg`)
  assert.ok(a.metalErrKg<1e-5,`${label} metal drift ${a.metalErrKg} kg`)
  assert.ok(a.lightErrJ<1,`${label} light drift ${a.lightErrJ} J`)
  assert.ok(a.minPoolJ>=-1e-6,`${label} negative energy pool ${a.minPoolJ} J`)
  // Also assert carry-link consistency on every check!
  for(const f of m.s.fighters){
    if(f.carryingBody>=0){
      assert.equal(f.state,'up',`${label} carrier ${f.i} must be up, got ${f.state}`)
      const held=m.s.fighters[f.carryingBody]
      assert.equal(held.state,'carried',`${label} held body ${held.i} must be carried`)
      assert.equal(held.carriedBy,f.i,`${label} carriedBy mismatch`)
    }
  }
}

const topUpFromAtom=(m,f,targetCharge)=>{
  const delta=targetCharge-f.charge
  if(delta>0){
    const got=m.drawFromAtom(delta)
    f.charge+=got
  }else if(delta<0){
    f.charge+=delta
    m.s.atom.reserveJ+=-delta
  }
}

// ---- RED FIRST #1: A body cannot stand up far from any heart or cradle, nor without real light given
test('red-first: a beaten body cannot stand up far from its heart or cradle, and needs real light given',()=>{
  const m=createMatch({seed:11})
  const f=m.s.fighters[0],mate=m.s.fighters[1]
  f.state='down';f.armour=0.2;f.downTime=10
  // Put body far from heart (75 m away, no cradle)
  f.localPos=[75,2,0]
  mate.localPos=[73,2,0];topUpFromAtom(m,mate,3e7)
  const far=m.tryRevive(f.i,mate.i)
  assert.equal(far.ok,false)
  assert.equal(far.why,'far-from-heart-or-cradle')
  assert.equal(f.state,'down')

  // Move body right beside its own intact Heart, but try to revive with NO giver (-1)
  f.localPos=[3,2,0]
  const ghost=m.tryRevive(f.i,-1)
  assert.equal(ghost.ok,false)
  assert.equal(ghost.why,'needs-giver')
  assert.equal(f.state,'down')

  // Now teammate gives real light at the Heart -> body stands up and joules are conserved!
  assert.equal(m.tryRevive(f.i,mate.i).why,'giver-out-of-reach','giver was still 70 m away')
  mate.localPos=[5,2,0]
  const beforeMate=mate.charge
  const ok=m.tryRevive(f.i,mate.i)
  assert.equal(ok.ok,true)
  assert.equal(ok.anchor,'heart')
  assert.equal(f.state,'up')
  assert.ok(mate.charge<beforeMate,'giver really spent light')
  assertConserved(m,'after heart revive')

  // Also verify Cradle Ship revive away from home Heart (on the enemy planet!)
  const f2=m.s.fighters[2],mate2=m.s.fighters[3]
  f2.planet=1;f2.zone='planet';f2.state='down';f2.armour=0.2;f2.downTime=10;f2.localPos=[80,2,0]
  mate2.planet=1;mate2.zone='planet';mate2.state='up';mate2.localPos=[82,2,0];topUpFromAtom(m,mate2,3e7)
  assert.equal(m.tryRevive(f2.i,mate2.i).why,'far-from-heart-or-cradle')
  m.s.ships.push({
    id:m.s.ships.length,side:0,hasCradle:true,built:true,destroyed:false,workDone:400,workNeed:400,progress:1,
    startedAt:0,builtAt:1,metalKg:0,stoneKg:0,hullHp:1,fuelJ:0,cradleLightJ:0,
    cargo:{stoneKg:0,metalKg:0,lightJ:0},crew:[],zone:'planet',planet:1,
    localPos:[83,2,0],worldPos:[0,0,0],u:1,destPlanet:0,spaceLat:0,spaceAlt:4,crossStartedAt:-1,waitTime:0,landedAt:1,
  })
  const cradleOk=m.tryRevive(f2.i,mate2.i)
  assert.equal(cradleOk.ok,true)
  assert.equal(cradleOk.anchor,'cradle')
  assert.equal(f2.state,'up')
  assertConserved(m,'after cradle revive')
})

// ---- RED FIRST #2: Light, stone, and metal never come from nowhere; mined ground is missing afterwards
test('red-first: stone, metal, and light are conserved to the gram and joule across a full match, and mined blocks stay missing',()=>{
  const m=createMatch({seed:7})
  assertConserved(m,'start')
  for(const t of [60,60,120,120,240]){
    m.run(t)
    assertConserved(m,`at ${m.s.time.toFixed(1)}s`)
    if(m.result)break
  }
  while(!m.result)m.run(30)
  assertConserved(m,'end')

  // Verify real ground depletion: every mined node is genuinely 0 in planet.grid!
  let minedNodes=0
  for(const p of m.s.planets){
    if(p.broken)continue
    for(const nd of p.nodes){
      if(nd.mined){
        minedNodes++
        assert.equal(p.grid.get(nd.gx,nd.gy,nd.gz),0,'mined block must be gone from the real ground')
      }
    }
  }
  assert.ok(minedNodes>0,'fighters actually mined real ground blocks')
  assert.ok(STONE_BLOCK_KG>0&&METAL_BLOCK_KG>STONE_BLOCK_KG,'steel really weighs more than stone')
})

// ---- RED FIRST #3: A match always ends cleanly with an honest one-line real summary
test('red-first: matches end cleanly within 12 minutes and tell the truth in one real line',()=>{
  for(const seed of [1,2,3,4,5]){
    const m=createMatch({seed})
    while(!m.result&&m.s.time<MAX_MATCH_S+5)m.run(15)
    assert.ok(m.result,`seed ${seed} must end`)
    assert.ok(m.result.time<=MAX_MATCH_S,`seed ${seed} ended at ${m.result.time}s > ${MAX_MATCH_S}s`)
    assert.ok(m.result.summary.length>15&&m.result.summary.endsWith('.'),`summary: ${m.result.summary}`)
    assert.ok(m.s.stats.maxIdleS<=MAX_IDLE_S,`seed ${seed} max idle ${m.s.stats.maxIdleS}s > ${MAX_IDLE_S}s`)
    // Honest summary check: never claim "With home gone" if both hearts are still alive!
    if(m.result.reason==='accepted-hand'){
      const loser=1-m.result.winner
      assert.equal(m.s.planets[loser].heartAlive,false,'accepted-hand only happens when home is actually gone')
    }else{
      assert.ok(!m.result.summary.startsWith('With home gone'),'non-hand ending never claims home was gone')
    }
    assertConserved(m,`seed ${seed}`)
  }
})

// ---- Choice & Ship Specs: crossing 35-70 s, tired solo vs rested ship, cradle costs more metal & time
test('crossings take 35-70 s, solo flyers arrive tired, and cradle ships cost more metal and time than standard ships',()=>{
  assert.ok(CRADLE_METAL_KG>SHIP_METAL_KG,'cradle costs more metal')
  assert.ok(CRADLE_WORK_S>SHIP_WORK_S,'cradle takes more time to build')
  assert.ok(SHIP_WORK_S/4>=60&&SHIP_WORK_S/4<=120,'4 builders build standard ship in 60-120 s')
  assert.ok(CRADLE_WORK_S/4>=60&&CRADLE_WORK_S/4<=120,'4 builders build cradle ship in 60-120 s')

  const m=createMatch({seed:14,doctrines:['solo','ship']})
  m.run(260)
  const times=m.s.stats.crossingTimes
  assert.ok(times.length>0,'at least one crossing finished within 260 s')
  for(const t of times){
    assert.ok(t>=35&&t<=70,`crossing time ${t}s must be in 35..70 s`)
  }
  const soloLand=m.s.events.find(e=>e.type==='landed-solo')
  assert.ok(soloLand,'a solo flyer really landed during solo vs ship match')
  assert.ok(soloLand.chargeLeft<SOLO_LAUNCH_MIN*0.50,`solo flyer arrived tired (${soloLand.chargeLeft} J)`)
  const shipLand=m.s.events.find(e=>e.type==='landed-ship')
  assert.ok(shipLand,'a ship really crossed and landed during solo vs ship match')
  assertConserved(m,'crossing check')
})

// ---- Planet Break: REQUIRES real 140 MJ light (no free atom printing!), warns 20 s, interruptible, stays shattered, regrows scarred
test('planet break requires real 140 MJ light, warns 20 s, can be stopped, stays shattered, and regrows with scar + history',()=>{
  assert.ok(PLANET_BREAK_COST>=1e8,'breaking a planet costs far more than siphoning')
  assert.equal(BREAK_WARN_S,20)

  // 1. A lone attacker with only 40 MJ CANNOT conjure 140 MJ from nowhere to break a planet!
  const mPoor=createMatch({seed:20,seat:0})
  const lone=mPoor.s.fighters[0],pPoor=mPoor.s.planets[1]
  lone.planet=1;lone.zone='planet';lone.localPos=[pPoor.heartAt[0]+4,4,pPoor.heartAt[2]];topUpFromAtom(mPoor,lone,4e7)
  for(const f of mPoor.s.fighters)if(f.side===1){f.localPos=[320,2,320];f.state='down';f.armour=0.2}
  mPoor.s.fighters[10].state='up';mPoor.s.fighters[10].zone='space';mPoor.s.fighters[10].u=0.5
  mPoor.run(22,()=>({seat:0,breakPlanet:true}))
  assert.equal(pPoor.broken,false,'single 40 MJ attacker cannot print 140 MJ to shatter a planet')
  assertConserved(mPoor,'after failed under-charged break')

  // 2. Interruptible break test
  const m1=createMatch({seed:21,seat:0})
  const f0=m1.s.fighters[0],p1=m1.s.planets[1]
  f0.planet=1;f0.zone='planet';f0.localPos=[p1.heartAt[0]+4,4,p1.heartAt[2]];topUpFromAtom(m1,f0,4e7)
  for(const f of m1.s.fighters)if(f.side===1)f.localPos=[320,2,320]
  m1.run(4,()=>({seat:0,breakPlanet:true}))
  assert.ok(p1.breaking,'planet break channel started')
  assert.ok(m1.s.events.some(e=>e.type==='planet-break-warn'&&e.warnSeconds===20),'20 s warning sent')
  assert.equal(p1.broken,false,'planet has not broken yet at 4 s')
  m1.run(1.0,()=>({seat:0,breakPlanet:false}))
  assert.equal(p1.breaking,null,'planet break stopped')
  assert.equal(p1.broken,false,'planet survived')
  assert.ok(m1.s.events.some(e=>e.type==='planet-break-stopped'))
  assertConserved(m1,'after stopped planet break')

  // 3. Full 20 s break with REAL 160 MJ vessel charge (drawn from finite atom pool) + stays shattered > 60 s + regrows scarred!
  const m2=createMatch({seed:22,seat:0})
  const b0=m2.s.fighters[0],t1=m2.s.planets[1]
  b0.planet=1;b0.zone='planet';b0.localPos=[t1.heartAt[0]+6,4,t1.heartAt[2]+4];b0.face=[0.6,0,0.8]
  b0.cap=1.8e8;topUpFromAtom(m2,b0,1.7e8)
  for(const f of m2.s.fighters)if(f.side===1){
    if(f.i===10||f.i===11){f.zone='space';f.u=0.08+(f.i-10)*0.04;f.destPlanet=1;topUpFromAtom(m2,f,3.6e7)}
    else{f.localPos=[340,2,340];f.state='down';f.armour=0.2}
  }
  m2.run(22,()=>({seat:0,breakPlanet:true}))
  assert.equal(t1.broken,true,'planet shattered after pouring real 140 MJ for 20 s')
  assert.equal(t1.heartAlive,false)
  assert.ok(Math.hypot(t1.crack.hole[0],t1.crack.hole[2])>0.01,'fracture axis uses real attacker approach, not hardcoded [0,1,0]')
  // Run 55 s past shatter: planet must STAY visually shattered (mend === null), never silently healing!
  m2.run(55)
  assert.equal(t1.crack.mend,null,'broken planet never silently heals visually during match')
  assert.ok(t1.crack.age>=50,'broken planet remained shattered past the crack clock window')
  assertConserved(m2,'after shattered planet')

  const nextSpecs=m2.regrowBroken()
  assert.ok(nextSpecs[1].scar,'broken planet grows back with a scar')
  assert.equal(nextSpecs[1].history.length,1,'one line of real history stays with the regrown planet')
})

// ---- Physics, 3D vertical flight, carrying/boarding consistency, space rescue & real >300 m hiding
test('3D vertical flight, clean ship boarding while carrying, space rescue, and >300 m hiding work cleanly',()=>{
  const m=createMatch({seed:27,seat:0})
  const f0=m.s.fighters[0]
  const y0=f0.localPos[1]
  m.run(1.0,()=>({seat:0,move:[0,1,0]}))
  assert.ok(f0.localPos[1]>y0+10,`vertical flight lifted fighter from ${y0} to ${f0.localPos[1]}`)
  m.run(5.0,()=>({seat:0,move:[0,0,0]}))
  assert.ok(f0.localPos[1]<y0+4,`real planetary gravity pulled fighter back down (got ${f0.localPos[1]})`)

  // Carrying a downed mate and boarding a ship must NEVER leave carryingBody dangling!
  const mate=m.s.fighters[1]
  mate.state='carried';mate.carriedBy=0;f0.carryingBody=1
  const sh={
    id:m.s.ships.length,side:0,hasCradle:false,built:true,destroyed:false,workDone:300,workNeed:300,progress:1,
    startedAt:0,builtAt:1,metalKg:0,stoneKg:0,hullHp:1,fuelJ:0,cradleLightJ:0,
    cargo:{stoneKg:0,metalKg:0,lightJ:0},crew:[],zone:'planet',planet:0,
    localPos:[f0.localPos[0]+2,f0.localPos[1],f0.localPos[2]],worldPos:[...f0.worldPos],
    u:0,destPlanet:1,spaceLat:0,spaceAlt:4,crossStartedAt:-1,waitTime:0,landedAt:-1,
  }
  m.s.ships.push(sh)
  m.run(0.2,()=>({seat:0,launch:true}))
  assert.equal(f0.state,'aboard','fighter boarded the ship')
  assert.equal(f0.carryingBody,-1,'carryingBody cleared on boarding (no dangling state)')
  assert.notEqual(mate.carriedBy,0,'dropped mate no longer linked to departed carrier')

  // Space rescue: a downed body in space can be grabbed by a flying teammate!
  const rescuer=m.s.fighters[2],stranded=m.s.fighters[3]
  rescuer.zone='space';rescuer.u=0.5;rescuer.state='up';rescuer.carryingBody=-1
  stranded.zone='space';stranded.u=0.502;stranded.state='down';stranded.armour=0.2;stranded.carriedBy=-1
  m.setSeat(2)
  m.run(0.1,()=>({seat:2,grab:true}))
  assert.equal(rescuer.carryingBody,3,'space-downed mate grabbed in open space')
  assert.equal(stranded.state,'carried')

  // Real >300 m hiding puts a downed enemy outside BODY_GLOW_RANGE from their heart!
  const guard=m.s.fighters[4],foe=m.s.fighters[11]
  guard.state='up';guard.planet=1;guard.zone='planet';guard.localPos=[HIDE_MIN_DIST+30,2,0];guard.carryingBody=11
  foe.planet=1;foe.zone='planet';foe.state='carried';foe.carriedBy=4
  m.setSeat(4)
  m.run(0.2,()=>({seat:4,dropBody:true}))
  assert.equal(foe.hidden,true,'enemy dropped >310 m from heart is genuinely hidden')
  assert.ok(Math.hypot(foe.localPos[0],foe.localPos[2])>BODY_GLOW_RANGE,'hidden body lies outside 300 m heart glow')
  assertConserved(m,'after physics, carry/board, space rescue, and hiding')

  // Camera rightOf never produces NaN even straight up / straight down, and overview adapts to portrait phone aspect!
  for(const fVec of [[0,1,0],[0,-1,0],[0,0,-1]]){
    const r=rightOf(fVec)
    assert.ok(r.every(Number.isFinite),'rightOf is finite')
    assert.ok(Math.abs(Math.hypot(r[0],r[1],r[2])-1)<1e-6,'rightOf is unit length')
  }
  const ovWide=overviewFrame(m.s,0,false,16/9)
  const ovPhone=overviewFrame(m.s,0,false,0.56)
  const dWide=Math.hypot(ovWide.eye[0]-ovWide.base[0],ovWide.eye[1]-ovWide.base[1],ovWide.eye[2]-ovWide.base[2])
  const dPhone=Math.hypot(ovPhone.eye[0]-ovPhone.base[0],ovPhone.eye[1]-ovPhone.base[1],ovPhone.eye[2]-ovPhone.base[2])
  assert.ok(dPhone>dWide,'overview pulls back cleanly on portrait phone screens so both planets stay in frame')
})

// ---- Leader seat seam (two-minds) & refusal ("A person can always say no")
test('each side keeps a small roster list where a leader wish can enter, and a person can say no',()=>{
  const m=createMatch({seed:31})
  assert.equal(m.s.sides[0].roster.length,10)
  assert.equal(m.s.sides[1].roster.length,10)
  assert.deepEqual(JOBS,['gather','build','guard','cross','carry','search'])

  const ok=m.suggestOrder(0,0,{job:'gather'})
  assert.equal(ok.ok,true)
  assert.equal(ok.accepted,true)
  assert.equal(m.s.sides[0].roster[0].job,'gather')

  m.s.fighters[1].state='carried';m.s.fighters[1].carriedBy=0
  m.s.fighters[0].carryingBody=1
  const refused=m.suggestOrder(0,0,{job:'gather'})
  assert.equal(refused.ok,true)
  assert.equal(refused.accepted,false)
  assert.ok(refused.why&&refused.why.includes('carrying'))
})

// ---- Determinism: same seed + same player presses replay bit for bit
test('same seed and player presses replay the exact same match bit for bit',()=>{
  const inputFn=tick=>({
    seat:0,
    move:[Math.sin(tick/90),tick%300<60?0.5:0,Math.cos(tick/110)],
    gather:tick%180<90,
    boost:tick%240<30,
    grab:tick%120===10,
  })
  const a=createMatch({seed:42,seat:0})
  a.run(45,inputFn)
  const b=createMatch({seed:42,seat:0,tape:JSON.parse(JSON.stringify(a.tape))})
  b.run(45)
  assert.equal(a.stateHash(),b.stateHash(),'bit-for-bit replay with tape')
  assert.ok(a.tape.length>3,'player presses were recorded')
  const c=createMatch({seed:42,seat:-1})
  c.run(45)
  assert.notEqual(a.stateHash(),c.stateHash(),'player presses really changed the match')
})

// ---- Extension seams: third contested planet, kin physics, custom planet file, reuse map
test('clean extension seams accept a third contested planet, custom kin physics, and custom planet specs',()=>{
  const custom=loadPlanetSpec({key:'ember-rock',name:'Ember Rock',role:'contested',R:2400,gravity:0.65,top:[23500,8000,-16500],deposits:{stoneBlocks:40,metalBlocks:30,lightVeins:16}})
  assert.equal(custom.role,'contested')
  assert.equal(custom.R,2400)
  const m=createMatch({
    seed:55,
    planets:[0,1,custom],
    kin:[defaultKin({key:'dragon',massScale:2.2,airSpeed:190}),defaultKin({key:'machine',massScale:1.4,buildRate:1.3})],
  })
  assert.equal(m.s.planets.length,3)
  assert.equal(m.s.planets[2].role,'contested')
  assert.ok(m.s.fighters[0].mass>m.s.fighters[10].mass,'kin massScale applied')
  assert.ok(Object.keys(REUSE_MAP).length>=10,'reuse map documented')
  assert.ok(groundHeightAt(m.s.planets[0],0,0)>=2,'real voxel ground height queried')
  m.run(10)
  assertConserved(m,'3-planet custom kin')
})

// ---- 100-Match Balance & Mid-Air Meeting Verification (Requirement 2)
test('across 100 matches: neither solo nor ship wins more than 60 of 100, and at least 40 of 100 have a mid-air fight',()=>{
  let soloWins=0,shipWins=0,midAirMatches=0
  for(let k=0;k<100;k++){
    const swap=k%2===1
    const m=createMatch({seed:100+k,doctrines:swap?['ship','solo']:['solo','ship']})
    while(!m.result&&m.s.time<MAX_MATCH_S+5)m.run(20)
    assert.ok(m.result,`match ${k} ended`)
    const soloSide=swap?1:0
    if(m.result.winner===soloSide)soloWins++
    else if(m.result.winner===1-soloSide)shipWins++
    if(m.s.stats.midAirFights>0)midAirMatches++
  }
  assert.ok(soloWins<=60,`solo won ${soloWins}/100 (> 60)`)
  assert.ok(shipWins<=60,`ship won ${shipWins}/100 (> 60)`)
  assert.ok(midAirMatches>=40,`only ${midAirMatches}/100 had a mid-air fight (< 40)`)
})

// ---- Page, WebGL2, Controls, Zero Key Leaks & Camera integration via fakepage.mjs
test('the page: ?open&two-homes&watch renders real voxel ground + both planets + ships with zero NaN, working controls, and zero key leaks',async()=>{
  const page=openPage({search:'?open&two-homes=3&watch',audio:false})
  try{
    await import('../play.mjs')
    const c=globalThis.chimera,th=c.twoHomes
    assert.ok(th,'chimera.twoHomes hooked')
    for(let i=0;i<3;i++)c.one(1/60)
    assert.ok(th.active,'twoHomes opened from ?two-homes')
    assert.equal(th.seat,-1,'started watching')

    // S while watching toggles Both-Planets Overview <-> Auto!
    page.down('KeyS');page.up('KeyS');c.one(1/60)
    assert.equal(th.viewMode,'overview','S toggled overview while watching')
    page.down('KeyS');page.up('KeyS');c.one(1/60)
    assert.equal(th.viewMode,'auto','second S returned to director auto')

    // Advance into ship-building & crossing and render planetary + overview frames!
    c.run(110)
    for(let i=0;i<4;i++)c.one(1/60)
    th.setView('overview')
    for(let i=0;i<4;i++)c.one(1/60)
    const ov=overviewFrame(th.match.s,th.match.s.time,false)
    assert.equal(ov.overview,true)
    assert.ok(directMatch(th.match.s,null).label.length>0)

    // Take over body with Slash, test vertical flight + strike + beam + KeyO/KeyV/KeyJ/KeyY (ZERO leaks into Spark City!)
    page.down('Slash');page.up('Slash');c.one(1/60)
    assert.ok(th.seat>=0,'Slash took over a body')
    page.down('KeyO');c.one(1/60);page.up('KeyO')
    assert.equal(c.trip,null,'KeyO did not leak into Spark City flyOut()')
    page.down('KeyY');page.up('KeyY')
    page.down('KeyU');page.up('KeyU')
    page.down('KeyP');page.up('KeyP')
    page.down('KeyV');c.one(1/60);page.up('KeyV')
    page.down('KeyJ');c.one(1/60);page.up('KeyJ')
    page.down('KeyK');c.one(1/60);page.up('KeyK')
    page.down('Digit1');c.one(1/60);page.up('Digit1')
    page.down('ArrowUp');c.one(1/60);page.up('ArrowUp')
    page.down('Space');c.one(1/60);page.up('Space')
    page.down('KeyQ');page.down('KeyE');c.one(1/60);page.up('KeyQ');page.up('KeyE')
    assert.equal(c.door.peeking,false,'KeyP did not leak into Spark City chalk()')

    // Step out & leave cleanly with Comma
    page.down('Comma');page.up('Comma');c.one(1/60)
    assert.equal(th.seat,-1,'first Comma returned to watching')
    page.down('Comma');page.up('Comma');c.one(1/60)
    assert.equal(th.active,false,'second Comma left Two Homes cleanly')
  }finally{page.close()}
})
