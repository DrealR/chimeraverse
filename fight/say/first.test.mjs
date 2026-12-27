import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../arena.mjs'
import {energyOf} from '../clash.mjs'
import {city} from '../city.mjs'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6, a+' ≠ '+b)
const road=()=>arena({minds:[false,false],city:city(1,'sky')}) // empty street, outside the wind of the little sky ring
test('wind push starts at the lips, spends once, and reaches the other body later',()=>{
  const a=road(),[f,o]=a.s.f,had=f.charge
  a.step([{say:'wind push'}])
  const s=a.s,q=s.say?.air[0]
  assert.ok(q,'a word has left the mouth')
  assert.ok(q.x[1]>f.x[1] && q.x[0]>f.x[0] && q.x[0]-f.x[0]<1)
  assert.ok(f.charge<had&&f.p[0]<0&&o.p[0]===0)
  const cost=had-f.charge
  near(s.total.paid,cost)
  assert.ok(energyOf(f)+q.energy<=cost+1e-6)
  let hit
  for(let i=0;i<240&&!hit;i++){
    a.step()
    hit=s.events.find(e=>e.type==='word'&&e.part==='hit')
  }
  assert.equal(hit?.to,1)
  assert.ok(s.time>.2&&o.p[0]>0)
  assert.ok(energyOf(o)<=cost)
  near(s.total.paid,cost)
  near(s.say.work+s.say.heat,cost)
})
test('an empty voice or an empty reservoir never launches anything',()=>{
  for(const text of [null,'',' ','wind push']){
    const a=road(),f=a.s.f[0]
    if(text==='wind push')f.charge=0
    a.step([{say:text}])
    assert.equal(a.s.say?.air.length??0,0)
    assert.equal(a.s.total.paid,0)
  }
})
