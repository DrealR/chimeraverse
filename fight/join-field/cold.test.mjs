// Measure work at the point of Share. A read of every plate in a
// district is observable for dozens of milliseconds on the drawing lane.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {matchAt,prepare,readField} from './field.mjs'
import {printer,packet} from './packet.mjs'
import {Helper} from './helper.rig.mjs'
import {open} from '../one-world/wire.mjs'

test('an early untouched watch needs no synchronous world copy on Share, including after the first hundred steps',async t=>{
  const g=matchAt(9,1,'Private Name'),begin=prepare(g,1)
  for(let j=0;j<125;j++)g.step()
  const f=begin(),initial=f.n
  let reads=0
  const real=f.copy
  f.copy=(...args)=>{reads++;return real(...args)}
  const p=printer(f,Helper)
  t.after(()=>p?.close())
  assert.ok(p)
  assert.equal(reads,0,'let the helper read the world')
  const line=[['keeper1',0],['visitor2',1]]
  for(let k=0;k<18;k++){
    const s={n:f.n+1,hands:[null,k?{move:[1,0,0]}:{seat:4,fieldRound:1}],words:[],line}
    f.live(s,'keeper1')
    p.step(s)
  }
  const letter=await open(await packet({k:'copy',id:'keeper1',to:'visitor2',w:'wkeeper1',n:f.n,line,r:1,b:initial,...p.copy()}))
  assert.equal(reads,0)
  assert.equal(letter.sum,f.fingerprint())
  assert.equal(letter.world.watched,initial)
  assert.equal(letter.world.presses.length,18)
  assert.doesNotMatch(JSON.stringify(letter),/Private Name/)
  assert.equal(readField(letter.world,letter.sum).fingerprint(),f.fingerprint())
})
test('a private flight or a long watch keeps the existing checked snapshot at Share',()=>{
  for(const late of [false,true]){
    const g=matchAt(7,1,'Only here'),begin=prepare(g,1)
    if(late)for(let j=0;j<601;j++)g.step()
    else{g.step({seat:3});g.step({seat:-1})}
    const f=begin()
    let first
    class Read {postMessage(q){first=q}terminate(){}}
    const p=printer(f,Read)
    assert.ok(first.start?.world?.rows)
    assert.equal(first.start.sum,f.fingerprint())
    p.close()
  }
})
