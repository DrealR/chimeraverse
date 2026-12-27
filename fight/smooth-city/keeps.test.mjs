import test from 'node:test'
import assert from 'node:assert/strict'
import {street} from './street.rig.mjs'

for(const phone of [false,true])test('the '+(phone?'hand':'wide')+' view keeps its roofs through 18 slow seconds and a recovery',async()=>{
  const r=street({keeps:true,phone})
  assert.ok(await r.open())
  assert.equal(r.picture().main,true)
  for(let i=0;i<360;i++){
    r.join.step(.05)
    assert.deepEqual(r.picture(),{main:true,far:true})
    if(i===89)assert.equal(r.join.fine,phone?0:1)
  }
  for(let i=0;i<90;i++){r.join.step(.016);assert.equal(r.picture().main,true)}
  assert.equal(r.join.fine,0)
  assert.equal(r.join.off,'')
  assert.equal(r.worker.dead,false)
  r.join.end()
})
test('without the promise to keep it, slow glass still fades back to the first look',async()=>{
  const r=street()
  assert.ok(await r.open())
  r.picture()
  for(let i=0;i<370;i++){
    r.join.step(.05)
    const {main,far}=r.picture()
    assert.equal(far,main)
    if(i===89)assert.equal(r.join.fine,1)
    if(i===179)assert.equal(r.join.fine,0)
  }
  assert.match(r.join.off,/slow/)
  assert.equal(r.worker.dead,true)
  assert.deepEqual(r.picture(),{main:false,far:false})
  r.join.end()
})
test('the first ready picture has exactly one town, across the water as well as near',async()=>{
  const r=street({keeps:true})
  assert.ok(await r.open())
  assert.deepEqual(r.picture(),{main:true,far:true})
  r.join.end()
})
