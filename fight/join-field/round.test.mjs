import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {newField,readField,REST} from './field.mjs'
import {press,open} from '../one-world/wire.mjs'
const owner='keeper1',friend='visitor1',line=[[owner,0],[friend,1]]
const tick=(g,hands=[{},{}])=>g.live({n:g.n+1,line,hands},friend)

test('the bell belongs to the match, including a visitor opening the link during the break',async()=>{
  const a=newField({seed:81,round:4})
  tick(a,[{seat:6},{seat:12}])
  assert.equal(a.match.seat,12)
  // A controlled end to a real match, followed by all 1,920 rest steps.
  for(const f of a.match.s.f)if(f.i!==12)f.out=true
  tick(a)
  assert.ok(a.match.result)
  assert.equal(a.match.seat,-1)
  assert.equal(a.places.size,0)
  const last=a.n
  for(let j=0;j<REST-3;j++)tick(a)
  const {world,sum}=a.copy()
  const b=readField(await open(await press(world)),sum)
  assert.equal(b.rest,REST-3)
  assert.equal(b.match.exhibition,true)
  for(let j=0;j<3;j++)for(const g of [a,b]) {
    tick(g,[{seat:6},{seat:12}])
    assert.equal(g.match.seed,81)
    assert.equal(g.round,4)
    assert.equal(g.places.size,0)
  }
  assert.equal(a.n,last+REST)
  assert.equal(a.fingerprint(),b.fingerprint())
  for(const g of [a,b]) {
    tick(g)
    assert.equal(g.round,5)
    assert.equal(g.match.seed,82)
    assert.equal(g.match.s.tick,1)
    assert.equal(g.match.s.f.length,30)
    assert.equal(g.match.seat,-1)
    assert.equal(!!(g.match.tape.length||g.match.exhibition),false)
    assert.equal(g.n,last+REST+1)
  }
  const next=a.copy()
  assert.equal(next.world.start,last+REST)
  assert.ok(next.world.presses)
  const c=readField(next.world,next.sum)
  for(const g of [a,b,c])tick(g,[{seat:1},{seat:1}])
  assert.equal(a.fingerprint(),b.fingerprint())
  assert.equal(a.fingerprint(),c.fingerprint())
  assert.equal(c.seat(friend),2)
})
