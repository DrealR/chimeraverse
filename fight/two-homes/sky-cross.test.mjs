import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from './law.mjs'
import {continueDay} from './book.mjs'

// A complete first night. No injected passenger, charge, imports or target.
test('a lantern carries one person across midnight, even if we close the window in flight',()=>{
  const sky=405,m=createMatch({seed:sky,sky,forever:true}),s=m.s
  let a
  for(let i=0;i<640&&!a;i++){
    m.run(1)
    a=s.stats.day.arks.find(q=>q.carryingBody>=0&&q.zone==='space')
  }
  assert.ok(a,'a real crossing')
  const passenger=a.carryingBody,prior=a.aid
  assert.equal(s.fighters[passenger].carriedBy,-2-a.side)
  const page=m.book.save(),b=continueDay(createMatch,page,sky)
  assert.equal(b.book.save(),page)
  for(let step=0;step<28;step++){
    m.run(5);b.run(5)
    assert.equal(m.stateHash(),b.stateHash())
  }
  assert.ok(a.aid>prior)
  assert.notEqual(a.carryingBody,passenger)
  assert.equal(s.stats.day.number,2)
  assert.ok(s.stats.day.hauls.every(n=>n>0))
  for(const q of s.stats.day.arks){
    assert.ok(q.built&&q.metalKg===156&&q.stoneKg===108)
    assert.ok(Math.abs(q.lightIn-q.outJ-q.charge)<.001)
  }
  const x=m.audit()
  assert.ok(x.metalErrKg<1e-6&&x.stoneErrKg<1e-6&&x.lightErrJ<1&&x.minPoolJ>=-1e-6)
  assert.equal(m.book.save(),b.book.save())
})
