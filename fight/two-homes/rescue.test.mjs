import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP,MAX_MATCH_S} from './law.mjs'
import {LINK} from './reuse.mjs'

function body(m,id,localPos){
  const mate=m.s.fighters[id]
  Object.assign(mate,{state:'down',downTime:8,armour:.15,localPos:[...localPos]})
  return mate
}
test('a lit heart cannot reach an absent giver or receive light through another planet',()=>{
  const m=createMatch({seat:0}),me=m.s.fighters[0],mate=body(m,1,[0,4,0])
  const energy=me.charge,heart=m.s.planets[0].heartLightJ
  for(const [zone,planet,at] of [['planet',1,0],['planet',0,LINK+.01],['space',0,0]]){
    Object.assign(me,{zone,planet,localPos:[at,4,0]})
    assert.equal(m.tryRevive(mate.i,me.i).ok,false)
    assert.equal(me.charge,energy)
    assert.equal(m.s.planets[0].heartLightJ,heart)
    assert.equal(mate.state,'down')
  }
  Object.assign(me,{zone:'planet',planet:0,localPos:[LINK,4,0]})
  assert.ok(m.tryRevive(mate.i,me.i).ok)
  assert.ok(m.audit().lightErrJ<1)
})
test('give picks the nearest fallen friend before healthy people and records what happened',()=>{
  const m=createMatch({seat:0}),me=m.s.fighters[0]
  const mate=body(m,9,[5,4,0])
  m.s.fighters[1].localPos=[13,2,0]
  m.step({seat:0,give:true})
  assert.equal(mate.state,'up')
  assert.equal(m.events.find(e=>e.type==='revive')?.by,0)
  assert.equal(m.s.stats.firstCarryHomeAt,-1)
  assert.equal(me.revivesGiven,1)
  m.s.tick=Math.ceil(MAX_MATCH_S/STEP)
  m.step()
  assert.match(m.result.summary,/1 revival\b/)
  assert.doesNotMatch(m.result.summary,/carried home|same light/)
})
test('a tape gives the controls back to the pilot while the player watches',()=>{
  const m=createMatch({seat:0})
  m.run(1,()=>({seat:0,gather:true}))
  m.setSeat(-1)
  m.run(4)
  const b=createMatch({tape:JSON.parse(JSON.stringify(m.tape))})
  b.run(5)
  assert.equal(b.seat,-1)
  assert.deepEqual(b.s.fighters,m.s.fighters)
  assert.equal(b.stateHash(),m.stateHash())
})
test('no invalid impulse may destroy a charge, change sides or mint a seat',()=>{
  const m=createMatch({seat:0}),a=m.s.fighters[0]
  const keep=a.charge
  for(const n of [NaN,Infinity,-7])assert.equal(m.giveLight(0,1,n).ok,false)
  assert.equal(m.giveLight(0,1,1e6,1.3).ok,false)
  assert.equal(m.giveLight(0,10,1e6).ok,false)
  assert.equal(a.charge,keep)
  assert.throws(()=>m.step({seat:99}),/seat/)
  assert.throws(()=>m.step({seat:0,move:[0,NaN,0]}),/move/)
  assert.equal(m.s.tick,0)
})
