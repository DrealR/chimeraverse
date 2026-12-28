// Seed seven at the boundary of the opening replay has real colliding
// beams, with the ball of light and the hands on it still in the city.
import '../first.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {matchAt,prepare,readField} from './field.mjs'
import {open,press} from '../one-world/wire.mjs'

function meeting(){
  const g=matchAt(7,1,'Only here'),begin=prepare(g,1)
  for(let i=0;i<601;i++)g.step()
  assert.ok(g.s.seams.length)
  return begin()
}
test('a late visitor sees the same meeting of beams down to the energy in the seam and its next 168 steps',async()=>{
  const a=meeting()
  const {world,sum}=a.copy()
  const parcel=await open(await press(world))
  assert.equal(parcel.seams,a.match.s.seams.length)
  const b=readField(parcel,sum)
  const ledger=g=>g.match.s.seams.map(q=>q.it.ledger())
  assert.notEqual(a.match.s.seams[0].it,b.match.s.seams[0].it)
  assert.deepEqual(ledger(a),ledger(b))
  console.log('At',a.n,'seams',ledger(a).length,'energy',ledger(a)[0].seam)
  const line=[['keeper1',0],['visitor1',1]]
  for(let j=0;j<168;j++){
    const hands=j?[{},{}]:[{}, {seat:15}]
    for(const f of [a,b])f.live({n:f.n+1,hands,line,words:[]})
    assert.deepEqual(ledger(a),ledger(b))
    if(j%24===23)assert.equal(b.fingerprint(),a.fingerprint())
  }
})
test('the list of seams must fit the field, and the old hands and rules stay untouched on a bad arrival',()=>{
  const a=meeting()
  const {world,sum}=a.copy()
  for(const seams of [-1,0,1e9,1.5,'1',world.seams+1])
    assert.throws(()=>readField({...world,seams},sum))
  assert.equal(a.fingerprint(),sum)
  assert.equal(readField(world,sum).fingerprint(),sum)
})
