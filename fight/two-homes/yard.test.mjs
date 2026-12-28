import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP,CRADLE_STONE_KG,CRADLE_METAL_KG,CRADLE_WORK_S,SHIP_STONE_KG,SHIP_METAL_KG,SHIP_WORK_S,REVIVE_LIGHT} from './law.mjs'
import {course} from './helm.mjs'

test('first-hull rescue crew can mine, build, load light and depart without a free hull',()=>{
  for(const side of [0,1]){
    const doctrines=['ship','ship'];doctrines[side]='cradle'
    const m=createMatch({seed:136+side,doctrines,seat:-1})
    const shipEvent=type=>m.s.events.find(e=>e.side===side&&e.type===type)
    for(let i=0;i<220/STEP&&!m.result&&!shipEvent('launch-ship');i++)m.step()
    assert.equal(shipEvent('ship-started')?.hasCradle,true)
    assert.equal(shipEvent('ship-built')?.hasCradle,true)
    const depart=shipEvent('launch-ship')
    assert.ok(depart?.hasCradle&&depart.crew>0,JSON.stringify(depart))
    const ship=m.s.ships[depart.ship]
    assert.ok(ship.workNeed===CRADLE_WORK_S&&ship.workNeed>SHIP_WORK_S)
    assert.ok(ship.cradleLightJ>=REVIVE_LIGHT)
    assert.ok(m.audit().lightErrJ<1)
    assert.equal(m.audit().metalErrKg,0)
    assert.equal(m.audit().stoneErrKg,0)
  }
})
test('the guide and the yard demand the same extra ore for a rescue hull',()=>{
  const m=createMatch({seed:35,doctrines:['cradle','ship'],seat:0}),f=m.s.fighters[0],p=m.s.planets[0]
  const goal=()=>course(m.s,f,'cradle').title
  assert.match(goal(),/metal/)
  Object.assign(p.stockpile,{metalKg:SHIP_METAL_KG,stoneKg:SHIP_STONE_KG})
  assert.match(goal(),/metal/)
  p.stockpile.metalKg=CRADLE_METAL_KG
  assert.match(goal(),/stone/)
  p.stockpile.stoneKg=CRADLE_STONE_KG
  assert.match(goal(),/cradle/i)
})

test('seed 137 · a Lantern crew hears a changed plan on the next tick, including in replay',()=>{
  const doctrines=Object.freeze(['ship','solo'])
  const m=createMatch({seed:137,seat:10,doctrines}),home=m.s.sides[1]
  m.step({seat:10,move:[0,0,0]})
  const n=home.roster.slice(1).filter(r=>r.job==='build').length
  const order={seat:10,plan:'cradle'}
  m.step(order);order.plan='rescue'
  assert.equal(home.doctrine,'cradle')
  assert.equal(m.s.sides[0].doctrine,'ship')
  assert.ok(home.roster.slice(1).filter(r=>r.job==='build').length>n)
  assert.equal(m.events.find(e=>e.type==='crew-plan')?.by,10)
  m.step({seat:10})
  m.step({seat:-1})
  assert.equal(m.tape[1][2].plan,'cradle')
  assert.equal(m.tape.at(-1)[1],-1)
  const until=()=>m.s.events.find(e=>e.type==='launch-ship'&&e.side===1)
  for(let i=0;i<220/STEP&&!m.result&&!until();i++)m.step()
  assert.equal(until()?.hasCradle,true)
  const replay=createMatch({seed:137,doctrines,tape:JSON.parse(JSON.stringify(m.tape))})
  for(let i=0;i<m.s.tick;i++)replay.step()
  assert.equal(replay.stateHash(),m.stateHash())
  assert.deepEqual(replay.s.events,m.s.events)
  assert.equal(replay.s.sides[1].doctrine,'cradle')
  assert.deepEqual(doctrines,['ship','solo'])
  assert.equal(m.audit().metalErrKg,0)
  assert.equal(m.audit().stoneErrKg,0)
  assert.ok(Math.abs(m.audit().lightErrJ)<1)
})
test('a spectator cannot order a ship, and leaving the planet leaves the crew in charge',()=>{
  const m=createMatch({seed:137,seat:10,doctrines:['ship','solo']})
  for(const plan of ['toString','__proto__',null,false,'steal'])assert.throws(()=>m.step({plan}),/invalid crew plan/)
  assert.throws(()=>m.step({seat:-1,plan:'ship'}),/invalid crew plan/)
  assert.throws(()=>createMatch({tape:[[1,-1,{plan:'cradle'}]]}),/invalid crew plan/)
  assert.equal(m.s.tick,0)
  const f=m.s.fighters[10]
  f.planet=0
  m.step({plan:'cradle'})
  assert.equal(m.s.sides[1].doctrine,'solo')
  assert.deepEqual(m.events.filter(e=>e.type==='crew-plan'),[])
})
