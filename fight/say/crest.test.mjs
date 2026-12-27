import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,near} from './road.mjs'
import {gap} from './paths.mjs'
import {X,Z} from '../city.mjs'
const hands=[{},{guard:true}]
function water(){
  const a=street()
  const e=advance(a,155,i=>i?hands:[{say:'water push'},{guard:true}],'catch').at(-1)
  assert.equal(e.part,'catch')
  return a
}

test('in open air a guard brings the drop above the brow, still pointing at the speaker',()=>{
  const a=water(),s=a.s,q=s.say.air[0],paid=s.say.paid,start=q.energy,f=s.f[1]
  for(let n=0;n<40;n++){
    const prev=q.x
    advance(a,1,()=>hands)
    assert.ok(gap(q.x,prev)<.46,'a catch must ease up, too')
  }
  assert.ok(q.x[1]-f.x[1]>1.65,'see the middle above the brow')
  assert.ok(q.hand[1]<q.x[1]&&q.x[1]-q.hand[1]<1.8)
  assert.ok(q.energy<start)
  const direction=q.intent
  advance(a,1)
  assert.equal(q.by,1)
  near(gap(direction,q.dir),0,.015)
  const hit=advance(a,180,()=>null,'hit').at(-1)
  assert.equal(hit.part,'hit')
  assert.equal(hit.to,0)
  near(s.say.paid,paid)
})
test('a drop at rest forgets the incoming trail before a late return',()=>{
  const a=water(),q=a.s.say.air[0]
  advance(a,90,()=>hands)
  assert.ok(q.tail.length>0&&q.tail.every(x=>gap(q.x,x)<.12),'there is no sharp line back across the body')
  advance(a,1)
  assert.ok(q.tail.every(x=>gap(q.x,x)<.12))
})
test('a low ceiling keeps the catch low without letting it through the pane',()=>{
  const a=water(),s=a.s,f=s.f[1],q=s.say.air[0]
  const i=X/2+Math.floor(f.x[0]/2)
  f.x=[f.x[0],70.75,0]
  for(let x=i-3;x<=i+1;x++)for(let z=-1;z<=1;z++)s.grid.set(x,36,Z/2+z,5)
  for(let k=0;k<42;k++){
    advance(a,1,()=>hands)
    assert.ok(q.x[1]<72&&q.heldBy===1&&q.energy>0)
  }
  assert.ok(q.x[1]>71.6,'use the room that remains')
  assert.equal(s.grid.get(i,36,Z/2),5)
  assert.equal(f.chips.length,0)
})
