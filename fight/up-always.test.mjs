// Tests for up-always: X takes you up from the first picture at any speed.
// Replays recorded X presses and verifies X held from every state:
// standing, running, boosting (bends upward & keeps speed), falling, water (press),
// near a planet (heavier, never dead, free of light), and one plain stop line when blocked.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {arena,still,STEP,ROOF} from './arena.mjs'
import {worlds,heart} from './voyage.mjs'
import {near as townOf} from './skyline.mjs'
import {makePad,HOLD} from './pad.mjs'
import {AT,AIR,COUNT} from './padmap.mjs'
import {nothingBroken} from './planet/breaker.mjs'
import {HUSH,LASTS,FULL} from './planet/last.law.mjs'

const {hypot,max,min,abs}=Math
const len=a=>hypot(a[0],a[1],a[2])
const city=()=>townOf(worlds[0].key,worlds[0].seed).grid
const gp=(axes=[0,0,0,0],...down)=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
const u=(o={})=>({...still,move:[0,0,0],jobs:{},on:[],...o})

function openWorld({n=12,charge=4e7,answers=true,extraWorlds=null,endless=false}={}){
  const W=extraWorlds??worlds
  const broken=endless?nothingBroken(W.length):null
  const a=arena({
    seed:W[0].seed??worlds[0].seed,
    minds:[false,false],
    whole:true,drops:true,covers:true,things:true,dives:true,seas:true,wakes:true,strong:true,pours:true,force:true,
    city:city(),
    climb:{home:0,worlds:W,answers},
    ...(endless?{endless:{broken,worlds:W,heart:heart.at}}:null)
  })
  const f=a.s.f[0],o=a.s.f[1]
  for(let k=0;k<72;k++)a.step([u(),u()])
  a.s.climb.atoms[0]=a.s.climb.atoms[1]=n
  a.s.climb.wings[0]=a.s.climb.wings[1]=n>=6
  f.charge=charge;o.charge=4e7
  return {a,s:a.s,f,o,c:a.climb()}
}

function makeAir(w,{x=[0,120,0],v=[0,0,0],inside=true,charge=4e7}={}){
  const {f,c}=w
  c.fly(0,true)
  c.side(0,inside)
  f.x=[...x];f.v=[...v];f.p=v.map(q=>q*f.mass);f.charge=charge;f.down=0;f.out=false;f.heldBy=[]
}

// Feed real makePad() frames (owned by climb.takes) straight into arena.step (2 steps per 60 Hz frame)
function drivePad(w,steps60,fn,{tilt=()=>0}={}){
  const p=makePad()
  p.read([gp()],true,1/60)
  p.owned(w.a.takes)
  const evs=[],ys=[],vs=[],charges=[]
  for(let k=0;k<steps60;k++){
    const f=w.f,c=w.c
    p.falling=!!c.state.G[0]?.pull?.dive
    p.over(false,false,f.onFoot?0:AIR)
    const {axes=[0,0,0,0],down=[]}=fn(k)
    const g=p.read([gp(axes,...down)],true,1/60)
    const riseTilt=tilt(k,g)
    // Mirrors play.mjs hands(): x, z, y + reins.rise
    const mv=[g.x,g.rise+riseTilt,-g.y]
    const hand=u({
      move:mv,
      boost:g.boost,
      guard:g.guard,
      gather:g.gather,
      power:g.power,
      jobs:[...g.asked],
      on:[...g.on]
    })
    for(let sub=0;sub<2;sub++){
      w.a.step([sub===0?hand:{...hand,jobs:[]},u()])
      for(const e of w.s.events)if(e.by===0||e.to===0)evs.push({...e,frame:k})
    }
    ys.push(f.x[1]);vs.push([...f.v]);charges.push(f.charge)
  }
  return {evs,ys,vs,charges}
}

test('Rattle law up_state covers all 65,536 pairs and matches priority order',async()=>{
  const hasLaw=existsSync(new URL('./up-always-rattle/laws.mjs',import.meta.url))
  assert.ok(hasLaw,'up-always-rattle/laws.mjs must exist')
  const {up_state}=await import('./up-always-rattle/laws.mjs')
  for(let b=0;b<256;b++)for(let m=0;m<256;m++){
    const got=up_state(b,m)
    const want=b>=128?1:b>=64?2:b>=32?3:b>=16?4:b>=8?5:m<=5?10+m:0
    assert.equal(got,want,`up_state(${b},${m})`)
  }
})

test('Replay recorded tick 10712 & 7781: pressing X while boosting or flying with downward camera tilt rises from frame 0',()=>{
  // Recorded tick 10712: boost=true, camera tilt=-0.31, X pressed and held.
  // Before fix: first 0.18s (11 frames at 60Hz) had move[1] <= 0 so altitude dropped and vy fell before rise kicked in!
  const w=openWorld()
  makeAir(w,{x:[0,180,0],v:[0,-25,-220]})
  const r=drivePad(w,45,k=>({axes:[0,-1,0,0],down:k===0?[AT.l3]:k>=2?[AT.cross]:[]}),{tilt:()=>-0.31})
  // On the very first frames X is held (frames 2..10, BEFORE HOLD=0.18s!), vy must already be turning upward, not dragged down by -0.31!
  assert.ok(r.vs[4][1]>r.vs[1][1]+5,`first pictures after X press must rise immediately: f1=${r.vs[1][1].toFixed(1)} -> f4=${r.vs[4][1].toFixed(1)}`)
  assert.ok(r.vs[10][1]>10,`still climbing inside first 0.18s before HOLD: vy@f10=${r.vs[10][1].toFixed(1)}`)
  assert.ok(r.ys.at(-1)>r.ys[1]+10,`climbed meaningfully: ${r.ys[1].toFixed(1)} -> ${r.ys.at(-1).toFixed(1)}`)
})

test('Replay short X presses (< 0.18s, ticks 3412 / 173621): even a 100ms hold in air climbs immediately',()=>{
  const w=openWorld()
  makeAir(w,{x:[0,150,0],v:[0,0,-80]})
  // Press X for 8 frames (0.133s < HOLD=0.18s): previously never set move[1]=1 at all!
  const r=drivePad(w,14,k=>({axes:[0,-1,0,0],down:k>=1&&k<=8?[AT.cross]:[]}))
  assert.ok(r.vs[8][1]>18,`8-frame X hold must climb actively (not decay): vy=${r.vs[8][1].toFixed(1)}`)
  assert.ok(r.ys[8]>r.ys[0]+2.5,`gained altitude during short hold: ${(r.ys[8]-r.ys[0]).toFixed(2)} m`)
})

test('L2+X and L1+X chords stay step (never hijacked as up)',()=>{
  const p=makePad();p.read([gp()],true,1/60);p.owned(['jump','rise','boost'])
  p.read([gp([0,0,0,0],AT.l2)],true,1/60)
  const l2x=p.read([gp([0,0,0,0],AT.l2,AT.cross)],true,1/60)
  assert.equal(l2x.power,'step')
  assert.ok(!l2x.on.includes('jump')&&!l2x.on.includes('rise'))
  const p2=makePad();p2.read([gp()],true,1/60);p2.owned(['jump','rise','boost'])
  p2.read([gp([0,0,0,0],AT.l1)],true,1/60)
  const l1x=p2.read([gp([0,0,0,0],AT.l1,AT.cross)],true,1/60)
  assert.equal(l1x.power,'step')
  assert.ok(!l1x.on.includes('jump')&&!l1x.on.includes('rise'))
})

test('Standing and running on ground: X held takes you up, and running + X rises from frame 0',()=>{
  // Running on ground + X held
  const wr=openWorld()
  const y0=wr.f.x[1]
  const rr=drivePad(wr,60,k=>({axes:[0,-1,0,0],down:k===0?[AT.l3]:k>=12?[AT.cross]:[]}))
  assert.ok(rr.vs[12][1]>8,`running + X rises on very first frame: vy=${rr.vs[12][1].toFixed(1)}`)
  assert.ok(rr.ys.at(-1)>y0+15,`running + X climbs high: ${(rr.ys.at(-1)-y0).toFixed(1)} m`)
  assert.equal(wr.s.climb.mode[0],'air')

  // Standing still on ground + X held (takes off cleanly within 1s)
  const ws=openWorld()
  const ys0=ws.f.x[1]
  const rs=drivePad(ws,75,k=>({axes:[0,0,0,0],down:k>=2?[AT.cross]:[]}))
  assert.ok(rs.ys.at(-1)>ys0+15,`standing + X held climbs high: ${(rs.ys.at(-1)-ys0).toFixed(1)} m`)
  assert.equal(ws.s.climb.mode[0],'air')
})

test('Boosting at slow, medium, and fast speeds: X bends path upward AND keeps speed, even if left stick centers',()=>{
  for(const sp of [80,220,420]){
    const w=openWorld()
    makeAir(w,{x:[0,180,0],v:[0,0,-sp]})
    const r=drivePad(w,60,k=>({axes:[0,-1,0,0],down:k===0?[AT.l3]:k>=6?[AT.cross]:[]}))
    const vStart=len(r.vs[5]),vMid=len(r.vs[30]),vEnd=len(r.vs.at(-1))
    assert.ok(r.vs[7][1]>5,`sp=${sp}: bends upward immediately on frame 1 of X: vy=${r.vs[7][1].toFixed(1)}`)
    assert.ok(r.ys.at(-1)>r.ys[5]+25,`sp=${sp}: climbed high: ${(r.ys.at(-1)-r.ys[5]).toFixed(1)} m`)
    assert.ok(vMid>=vStart*.88,`sp=${sp}: kept speed mid-climb (${vMid.toFixed(0)} vs ${vStart.toFixed(0)})`)
    assert.ok(vEnd>=vStart*.88,`sp=${sp}: kept speed at end (${vEnd.toFixed(0)} vs ${vStart.toFixed(0)})`)
  }
  // Stick returns to center while boosting and holding X -> boost MUST stay alive straight up!
  const p=makePad();p.read([gp()],true,1/60);p.over(false,false,AIR);p.owned(['jump','rise','boost'])
  p.read([gp([0,-1,0,0],AT.l3)],true,1/60)
  for(let i=0;i<6;i++)p.read([gp([0,-1,0,0],AT.cross)],true,1/60)
  const centered=p.read([gp([0,0,0,0],AT.cross)],true,1/60)
  assert.equal(centered.boost,true,'holding X with stick centered keeps boost alive straight up')
})

test('Falling (wings folded dive AND fast downward fall on feet): X held catches you from frame 0 and takes you up',()=>{
  // 1) Wings folded dive (m.dive = true) falling at -120 m/s
  const w1=openWorld()
  makeAir(w1,{x:[0,320,0],v:[0,-120,0]})
  w1.c.state.G[0].pull.dive=true
  const r1=drivePad(w1,60,k=>({axes:[0,0,0,0],down:k>=1?[AT.cross]:[]}))
  assert.equal(w1.c.state.G[0].pull.dive,false,'X opened wings immediately')
  assert.ok(r1.vs[2][1]>-100,`frame 1 already arresting fall: vy=${r1.vs[2][1].toFixed(1)}`)
  assert.ok(r1.vs.at(-1)[1]>20,`climbing cleanly after catch: vy=${r1.vs.at(-1)[1].toFixed(1)}`)

  // 2) Falling off a roof on feet (!g.fly && !g.on)
  const w2=openWorld()
  w2.c.fly(0,false);w2.f.x=[0,80,0];w2.f.v=[0,-30,0];w2.f.p=[0,-30*w2.f.mass,0];w2.f.onFoot=false;w2.c.state.G[0].on=false;w2.c.state.G[0].left=-9
  const r2=drivePad(w2,30,k=>({axes:[0,0,0,0],down:k>=1?[AT.cross]:[]}))
  assert.equal(w2.s.climb.mode[0],'air','caught into flight immediately')
  assert.ok(r2.vs[2][1]>5,`rising immediately from frame 1: vy=${r2.vs[2][1].toFixed(1)}`)
  assert.ok(r2.ys.at(-1)>r2.ys[0]+10,`climbed from fall: ${(r2.ys.at(-1)-r2.ys[0]).toFixed(1)} m`)
})

test('In water (press only): X press leaps out of surface and held X rises underwater from frame 0',()=>{
  const w=openWorld()
  w.c.fly(0,false)
  w.f.x=[240,0,0];w.f.v=[0,0,0];w.f.p=[0,0,0];w.f.onFoot=false
  // Let swim attach at surface
  for(let i=0;i<15;i++)w.a.step([u(),u()])
  assert.ok(w.c.state.G[0].swim,'in water at surface')
  const r=drivePad(w,20,k=>({axes:[0,0,0,0],down:k>=1?[AT.cross]:[]}))
  assert.ok(r.evs.some(e=>e.type==='leave'&&e.how==='leap'),'X press leapt out of water')
  assert.ok(r.ys[5]>1.5,`rose cleanly above water: y=${r.ys[5].toFixed(2)}`)
})

test('Near a planet (k=1, 0 light): gravity makes X heavier, NEVER dead, and moving stays free of light',()=>{
  // Compare climb gain over 1.2s with ZERO light (f.charge = 0) across:
  // (a) low thick air (k=0, g_eff=0), (b) 1g outer planet air (k=1, g=90), (c) 2g heavy planet (k=1, g=180)
  // Both cruising (no boost) and boosting!
  const heavyWorlds=worlds.map((w,i)=>i===0?{...w,gravity:2}:w)
  function climbGain({extraWorlds=null,y=120,boost=false}){
    const w=openWorld({charge:0,extraWorlds})
    makeAir(w,{x:[0,y,0],v:[0,0,0],charge:0})
    const y0=w.f.x[1]
    const r=drivePad(w,72,k=>({axes:[0,0,0,0],down:boost?(k===0?[AT.cross,AT.l3]:[AT.cross]):[AT.cross]}))
    return {dy:r.ys.at(-1)-y0,vy:r.vs.at(-1)[1],chargeLeft:w.f.charge,paid:w.s.total.paid,tired:r.evs.some(e=>e.type==='tired')}
  }
  const lowCruise=climbGain({y:120,boost:false})
  const p1Cruise=climbGain({y:worlds[0].air*1.12,boost:false})
  const p2Cruise=climbGain({extraWorlds:heavyWorlds,y:worlds[0].air*1.12,boost:false})
  assert.ok(p1Cruise.dy>12&&p1Cruise.vy>8,`1g planet cruise with 0 light must climb (not dead): dy=${p1Cruise.dy.toFixed(1)}, vy=${p1Cruise.vy.toFixed(1)}`)
  assert.ok(p2Cruise.dy>6&&p2Cruise.vy>4,`2g planet cruise with 0 light must climb (not dead): dy=${p2Cruise.dy.toFixed(1)}, vy=${p2Cruise.vy.toFixed(1)}`)
  assert.ok(p2Cruise.dy<p1Cruise.dy&&p1Cruise.dy<lowCruise.dy,`gravity makes it heavier: 2g(${p2Cruise.dy.toFixed(1)}) < 1g(${p1Cruise.dy.toFixed(1)}) < low(${lowCruise.dy.toFixed(1)})`)
  assert.equal(p1Cruise.paid,0,'moving near 1g planet costs 0 light')
  assert.equal(p2Cruise.paid,0,'moving near 2g planet costs 0 light')
  assert.equal(p1Cruise.tired,false,'never says tired just for moving up')

  // Also with full light: verify moving up spends 0 extra light vs hovering (passive presence cooling only, paid === 0)!
  const wf=openWorld({charge:3e7}),wi=openWorld({charge:3e7})
  makeAir(wf,{x:[0,worlds[0].air*1.12,0],v:[0,0,0],charge:3e7})
  makeAir(wi,{x:[0,worlds[0].air*1.12,0],v:[0,0,0],charge:3e7})
  const rf=drivePad(wf,72,()=>({axes:[0,0,0,0],down:[AT.cross]}))
  drivePad(wi,72,()=>({axes:[0,0,0,0],down:[]}))
  assert.equal(wf.s.total.paid,0,'climbing with full light near planet pays 0 J')
  assert.equal(wf.s.total.heat,0,'climbing with full light near planet adds 0 heat')
  assert.ok(abs(wf.f.charge-wi.f.charge)<200,`moving near planet stays free of light (only passive presence altitude drift): climb=${wf.f.charge.toFixed(0)} vs idle=${wi.f.charge.toFixed(0)}`)
  assert.ok(rf.ys.at(-1)>worlds[0].air*1.12+12,'climbed with full light too')

  // Also boosting straight up from rest near 1g & 2g planet with 0 light!
  const p1Boost=climbGain({y:worlds[0].air*1.12,boost:true})
  const p2Boost=climbGain({extraWorlds:heavyWorlds,y:worlds[0].air*1.12,boost:true})
  assert.ok(p1Boost.dy>20&&p1Boost.vy>15,`1g planet boost up must climb: dy=${p1Boost.dy.toFixed(1)}, vy=${p1Boost.vy.toFixed(1)}`)
  assert.ok(p2Boost.dy>10&&p2Boost.vy>8,`2g planet boost up must climb: dy=${p2Boost.dy.toFixed(1)}, vy=${p2Boost.vy.toFixed(1)}`)
  assert.ok(p2Boost.dy<p1Boost.dy,`2g boost heavier than 1g boost: ${p2Boost.dy.toFixed(1)} < ${p1Boost.dy.toFixed(1)}`)
  assert.equal(p1Boost.paid,0,'boost up near planet stays free of light')
})

test('When something really stops you (drained, held, down, roof), one plain line says what',async()=>{
  // 1) Held by rival (recorded tick 37845)
  const wh=openWorld()
  makeAir(wh,{x:[0,120,0]})
  wh.f.heldBy=[1];wh.o.hold={by:1,to:0,age:0,tire:0}
  const rh=drivePad(wh,12,k=>({down:k>=1?[AT.cross]:[]}))
  const sh=rh.evs.find(e=>e.type==='up-stop')
  assert.ok(sh&&sh.why==='held',`expected up-stop held, got ${JSON.stringify(sh)}`)

  // 2) Knocked down
  const wd=openWorld()
  makeAir(wd,{x:[0,120,0]})
  wd.f.down=2
  const rd=drivePad(wd,12,k=>({down:k>=1?[AT.cross]:[]}))
  const sd=rd.evs.find(e=>e.type==='up-stop')
  assert.ok(sd&&sd.why==='down',`expected up-stop down, got ${JSON.stringify(sd)}`)

  // 3) Drained after big beam (recorded ticks 97501, 146427)
  const we=openWorld({endless:true})
  makeAir(we,{x:[0,120,0]})
  we.f.last={phase:'empty',age:2,J:0,dir:[0,1,0],down:0}
  we.c.fly(0,false)
  const re=drivePad(we,12,k=>({down:k>=1?[AT.cross]:[]}))
  const se=re.evs.find(e=>e.type==='up-stop')
  assert.ok(se&&se.why==='drained',`expected up-stop drained, got ${JSON.stringify(se)}`)

  // 4) Solid roof right overhead
  const wr=openWorld()
  makeAir(wr,{x:[0,20,0],v:[0,0,0]})
  const gx=Math.floor(0/2+72),gz=Math.floor(0/2+72),gy=Math.floor(22/2)
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)wr.s.grid.set(gx+dx,gy,gz+dz,1)
  const rr=drivePad(wr,24,()=>({down:[AT.cross]}))
  const sr=rr.evs.find(e=>e.type==='up-stop')
  assert.ok(sr&&sr.why==='roof',`expected up-stop roof, got ${JSON.stringify(sr)}`)

  // Verify upStopLine produces one plain non-empty line for each reason
  const {upStopLine}=await import('./up-always.mjs')
  for(const why of ['drained','held','down','frozen','roof']){
    const line=upStopLine({why,who:'Oro'})
    assert.ok(typeof line==='string'&&line.length>5&&!line.includes('\n'),`${why}: ${line}`)
  }
  assert.match(upStopLine({why:'held',who:'Oro'}),/Oro/)
})

test('Real play.mjs page: downward camera tilt + X climbs and blocked X writes plain stop line to #caption',async()=>{
  if(!existsSync(new URL('./play.mjs',import.meta.url))||!existsSync(new URL('./fakepage.mjs',import.meta.url)))return
  const {openPage}=await import('./fakepage.mjs')
  const page=openPage({search:'?open',touch:false,wide:1280,tall:720})
  let cur=gp()
  globalThis.navigator.getGamepads=()=>[cur]
  try{
    await import('./play.mjs?upalways=1')
    const C=globalThis.chimera,s=()=>C.arena.s,me=()=>s().f[C.me],cap=()=>globalThis.document.getElementById('caption').textContent
    const run=(n,axes=[0,0,0,0],down=[])=>{cur=gp(axes,...down);for(let i=0;i<n;i++){C.pad();C.one(1/60)}}
    C.open();run(6)
    s().climb.atoms[0]=12;s().climb.wings[0]=true
    C.arena.climb().fly(0,true)
    me().x=[0,160,0];me().v=[0,0,-120];me().p=[0,0,-120*me().mass];me().charge=0
    // Pitch camera down with right stick, then boost + press X: must climb from frame 1 and spend 0 light
    run(12,[0,0,0,1],[])
    const y0=me().x[1]
    run(2,[0,-1,0,0],[AT.l3])
    run(24,[0,-1,0,0],[AT.cross])
    assert.ok(me().x[1]>y0+10,`page climb with downward tilt + X: ${y0.toFixed(1)} -> ${me().x[1].toFixed(1)}`)
    assert.equal(me().charge,0,'page climb spent 0 light')

    // Now rival holds player -> let initial hold hint settle, then pressing X writes one plain line to #caption
    me().heldBy=[1];s().f[1].hold={by:1,to:0,age:0,tire:0}
    run(12)
    run(4,[0,0,0,0],[AT.cross])
    assert.match(cap(),/has hold of you\. Break out first\./,`expected held caption, got: ${cap()}`)
  }finally{
    page.close()
  }
})

test('Deterministic: identical inputs produce identical arena print()',()=>{
  const run=()=>{
    const w=openWorld({charge:0})
    makeAir(w,{x:[0,worlds[0].air*1.12,0],v:[0,0,-200],charge:0})
    drivePad(w,40,k=>({axes:[0,-1,0,0],down:k===0?[AT.l3]:k>=4?[AT.cross]:[]}))
    return w.a.print()
  }
  assert.equal(run(),run())
})

test('Adversarial regressions: real Hold it frozen, self-Again never frozen, Step in Slow 1x clock, duel stop reasons & caption isolation, keyboard/touch boost straight',async()=>{
  const {upStopLine}=await import('./up-always.mjs')

  // 1) Real Hold it (tempo:true) freezes target -> pressing up emits up-stop why:'frozen' ("Held still in time.")
  {
    const a=arena({seed:11,minds:[false,false],whole:true,tempo:true,climb:{home:0,worlds,answers:true}})
    for(let k=0;k<72;k++)a.step([u(),u()])
    a.s.climb.atoms[0]=a.s.climb.atoms[1]=12;a.s.climb.wings[0]=a.s.climb.wings[1]=true
    a.climb().fly(0,true);a.climb().fly(1,true)
    const [f0,f1]=a.s.f
    f0.x=[0,160,0];f0.v=[0,0,0];f0.p=[0,0,0];f0.charge=3e7;f0.target=1
    f1.x=[18,160,0];f1.v=[0,0,0];f1.p=[0,0,0];f1.charge=3e7;f1.target=0;f1.face=[-1,0,0]
    let frozenEv=null
    for(let k=0;k<80;k++){
      a.step([u({move:[0,1,0],jobs:{rise:true},on:['rise']}),u({power:k===0?'hold':null,aim:[-1,0,0]})])
      frozenEv??=a.s.events.find(e=>e.type==='up-stop'&&e.by===0&&e.why==='frozen')
    }
    assert.ok(frozenEv,'real Hold it must emit up-stop why:frozen')
    assert.equal(upStopLine(frozenEv),'Held still in time.')
  }

  // 2) Self-Again rewind (f.clock === 0, again === BACK) while holding up must NEVER falsely emit up-stop
  {
    const a=arena({seed:12,minds:[false,false],whole:true,tempo:true,climb:{home:0,worlds,answers:true}})
    for(let k=0;k<180;k++)a.step([u({move:[0,0,-1]}),u()])
    const f0=a.s.f[0];f0.charge=3e7
    const stops=[]
    for(let k=0;k<80;k++){
      a.step([u({move:[0,1,0],power:k===0?'again':null,jobs:{rise:true},on:['rise']}),u()])
      stops.push(...a.s.events.filter(e=>e.type==='up-stop'&&e.by===0))
    }
    assert.equal(stops.length,0,`self-Again must never falsely emit up-stop, got ${JSON.stringify(stops)}`)
  }

  // 3) Step inside Slow bubble: f.step.until advances by exact 1x dt*(1-k) (never 2x) and completes cleanly
  {
    const a=arena({seed:13,minds:[false,false],whole:true,tempo:true})
    const [f0,f1]=a.s.f
    f0.x=[0,120,0];f0.v=[0,0,0];f0.p=[0,0,0];f0.charge=3e7;f0.target=1
    f1.x=[12,120,0];f1.v=[0,0,0];f1.p=[0,0,0];f1.charge=3e7;f1.target=0;f1.face=[-1,0,0]
    a.step([u(),u({power:'slow',aim:[-1,0,0]})])
    for(let k=0;k<95;k++)a.step([u(),u()])
    assert.ok((f0.clock??1)<.5,`f0 should be inside Slow bubble (clock=${f0.clock})`)
    f0.step={to:[500,120,0],until:a.s.time+.25}
    const before=f0.step.until,kClock=f0.clock
    a.step([u(),u()])
    assert.ok(f0.step,'step still active on first tick')
    const dUntil=f0.step.until-before,expected=STEP*(1-kClock)
    assert.ok(abs(dUntil-expected)<1e-6,`f.step.until must advance by 1x STEP*(1-k)=${expected.toFixed(6)}, got ${dUntil.toFixed(6)}`)
  }

  // 4) Duel mode (!rise): held, down, frozen (Hold it), and sky ROOF all emit up-stop under the same Rattle priority
  {
    const a=arena({seed:14,minds:[false,false],whole:true,tempo:true})
    const [f0,f1]=a.s.f
    f0.x=[0,120,0];f0.charge=3e7;f1.x=[12,120,0];f1.charge=3e7
    // Held
    f0.heldBy=[1];f1.hold={by:1,to:0,age:0,tire:0}
    a.step([u({move:[0,1,0]}),u()])
    const hEv=a.s.events.find(e=>e.type==='up-stop'&&e.by===0)
    assert.ok(hEv&&hEv.why==='held'&&hEv.who==='Oro',`duel held up-stop: ${JSON.stringify(hEv)}`)
    f0.heldBy=[];f1.hold=null
    // Down
    f0.down=1.2
    a.step([u({move:[0,1,0]}),u()])
    const dEv=a.s.events.find(e=>e.type==='up-stop'&&e.by===0)
    assert.ok(dEv&&dEv.why==='down',`duel down up-stop: ${JSON.stringify(dEv)}`)
    f0.down=0
    // Sky ROOF (after 0.12 s roof hold)
    f0.x=[0,ROOF,0];f0.v=[0,0,0];f0.p=[0,0,0]
    let rEv=null
    for(let k=0;k<24;k++){a.step([u({move:[0,1,0]}),u()]);rEv??=a.s.events.find(e=>e.type==='up-stop'&&e.by===0&&e.why==='roof')}
    assert.ok(rEv&&rEv.sky===true,`duel sky roof up-stop: ${JSON.stringify(rEv)}`)
    // Real Hold it in duel
    f0.x=[0,120,0];f1.x=[14,120,0];f1.face=[-1,0,0];f1.target=0;f0.upStopAt=-9;f0.upStopWhy=0
    let fEv=null
    for(let k=0;k<80;k++){a.step([u({move:[0,1,0]}),u({power:k===0?'hold':null,aim:[-1,0,0]})]);fEv??=a.s.events.find(e=>e.type==='up-stop'&&e.by===0&&e.why==='frozen')}
    assert.ok(fEv,`duel Hold it up-stop: ${JSON.stringify(fEv)}`)
  }

  // 5) Keyboard/touch boost (m[1] > 0.35 without u.lifts) preserves g.straight on 45-deg upward pitch
  {
    const w=openWorld()
    makeAir(w,{x:[0,180,0],v:[0,0,-120]})
    w.c.state.G[0].straight=1.0
    w.c.state.G[0].nose=[0,0,-1]
    for(let k=0;k<20;k++)w.a.step([u({move:[0,.707,-.707],boost:true}),u()])
    assert.ok(w.c.state.G[0].straight>1.05,`keyboard/touch 45-deg climb keeps g.straight growing (${w.c.state.G[0].straight.toFixed(3)})`)
  }

  // 6) Live play.mjs (?duel) isolates e.by !== me: opponent/guest up-stop NEVER leaks onto Player 1 #caption
  if(existsSync(new URL('./play.mjs',import.meta.url))&&existsSync(new URL('./fakepage.mjs',import.meta.url))){
    const {openPage}=await import('./fakepage.mjs')
    const page=openPage({search:'?duel',touch:false,wide:1280,tall:720})
    try{
      await import('./play.mjs?upalwaysduel=1')
      const C=globalThis.chimera,s=()=>C.arena.s,cap=()=>globalThis.document.getElementById('caption').textContent
      const run=n=>{for(let i=0;i<n;i++)C.one(1/120)}
      C.open();run(4)
      for(let i=0;i<900&&s().phase!=='fight';i++)run(1)
      page.down('KeyW');run(2);page.up('KeyW');run(4)
      s().minds[1-C.me]=false
      const me=s().f[C.me],foe=s().f[1-C.me]
      me.x=[0,120,0];me.v=[0,0,0];me.p=[0,0,0];me.down=0
      foe.x=[30,ROOF,0];foe.v=[0,0,0];foe.p=[0,0,0];foe.down=0
      // Wrap arena.step briefly so C.one() feeds human input for seat 1 (s.flown[1]=true) at ROOF,
      // genuinely routing arena's {type:'up-stop',by:1,why:'roof',sky:true} through play.mjs show(e)!
      const capEl=globalThis.document.getElementById('caption');capEl.textContent=''
      const origStep=C.arena.step
      let sawBy1=false
      C.arena.step=ins=>{origStep([ins?.[0]??u(),u({move:[0,1,0]})]);if(s().events.some(e=>e.type==='up-stop'&&e.by===foe.i))sawBy1=true}
      try{run(24)}finally{C.arena.step=origStep}
      assert.equal(sawBy1,true,'seat 1 genuinely emitted up-stop at ROOF during C.one()')
      assert.equal(cap().includes('The air runs out up here.'),false,`opponent up-stop must never leak to player 1 caption (got ${JSON.stringify(cap())})`)
      // Now player 1 is down and presses Space -> player 1 DOES see their own stop line
      me.down=1.5
      page.down('Space');run(6);page.up('Space');run(4)
      assert.equal(cap(),'Still down. Press again to get up.',`duel player 1 own down caption, got ${JSON.stringify(cap())}`)
    }finally{
      page.close()
    }
  }

  // 7) Simultaneous Hold it breakout (dodge/out) + rise/jump in ?open emits 0 false up-stop 'frozen' and climbs free
  {
    const a=arena({seed:17,minds:[false,false],whole:true,tempo:true,climb:{home:0,worlds,answers:true}})
    for(let k=0;k<72;k++)a.step([u(),u()])
    a.s.climb.atoms[0]=a.s.climb.atoms[1]=12;a.s.climb.wings[0]=a.s.climb.wings[1]=true
    a.climb().fly(0,true);a.climb().fly(1,true)
    const [f0,f1]=a.s.f
    f0.x=[0,160,0];f0.v=[0,0,0];f0.p=[0,0,0];f0.charge=4e7;f0.target=1
    f1.x=[18,160,0];f1.v=[0,0,0];f1.p=[0,0,0];f1.charge=4e7;f1.target=0;f1.face=[-1,0,0]
    // Let rival open Hold it on fighter 0 (stage === 2, open > 0.5) while fighter 0 does not press up yet
    let opened=false
    for(let k=0;k<80;k++){
      a.step([u(),u({power:k===0?'hold':null,aim:[-1,0,0]})])
      if(a.s.tempo.places.some(p=>p.kind==='hold'&&p.of===0&&p.stage===2&&p.open>.5)){opened=true;break}
    }
    assert.equal(opened,true,'Hold it reached open stage === 2 on fighter 0')
    const y0=f0.x[1]
    const evs=[]
    // Press dodge + rise simultaneously on the breakout tick and keep rising
    for(let k=0;k<20;k++){
      const w0=k===0?u({move:[0,1,0],jobs:{rise:true,dodge:true},on:['rise','dodge']}):u({move:[0,1,0],jobs:{rise:true}})
      a.step([w0,u()])
      evs.push(...a.s.events)
    }
    assert.equal(evs.some(e=>e.type==='slow'&&e.part==='out'&&e.by===0),true,'breakout emitted slow/out')
    assert.equal(evs.some(e=>e.type==='up-stop'&&e.by===0&&e.why==='frozen'),false,`simultaneous breakout + rise must emit 0 false frozen up-stop (got ${JSON.stringify(evs.filter(e=>e.type==='up-stop'))})`)
    assert.ok(f0.x[1]>y0+5,`fighter climbed free after breakout (${y0.toFixed(1)} -> ${f0.x[1].toFixed(1)})`)
  }
})
