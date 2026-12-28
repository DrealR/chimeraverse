import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newField,readField,REST} from './field.mjs'
import {hands,lasting,pack,unpack,merge} from '../one-world/words.mjs'
import {openField} from './play.mjs'

test('a request left behind at the bell cannot take somebody in the next field, even after a copy',()=>{
  const f=newField({seed:88,round:3})
  const id='watcher1',line=[[id,0]]
  const press=(v,m=f)=>m.live({n:m.n+1,line,hands:[hands(v)]},id)
  for(const b of f.match.s.f)if(b.i!==1)b.out=true
  press({})
  assert.ok(f.match.result)
  for(let i=0;i<REST;i++)press({})
  press({seat:4,fieldRound:3})
  assert.equal(f.round,4)
  assert.equal(f.seat(id),-1,'the choice was for the old field')
  assert.equal(f.match.tape.length,0)
  const {world,sum}=f.copy(),g=readField(world,sum)
  for(const m of [f,g]){
    press({seat:4,fieldRound:3},m)
    assert.equal(m.seat(id),-1)
    press({seat:4,fieldRound:4},m)
    assert.equal(m.seat(id),4)
    assert.ok(!('fieldRound' in m.match.hands[4]))
  }
  assert.equal(f.fingerprint(),g.fingerprint())
})
test('only a seat press carries its field number through a tight queue and into the numbered steps',()=>{
  const take=hands({seat:3,fieldRound:42})
  assert.equal(take.fieldRound,42)
  assert.deepEqual(merge(take,{}),take)
  assert.deepEqual(lasting(take),{})
  assert.deepEqual(unpack(pack([{hands:[take],words:[]}]),1)[0].hands[0],take)
  for(const fieldRound of [-1,0,.5,1e7+1,'2',NaN,{}])assert.deepEqual(hands({fieldRound}),{})
})
test('the page itself signs the choice with this round and never takes that value from a steering hand',()=>{
  const steps=[]
  const a=openField({owner:true,id:'keeper1',round:3,way:{send(){},on(){},close(){}},now:()=>0,after:(g,s)=>steps.push(s)})
  a.take(1)
  a.tick({fieldRound:9})
  a.tick({fieldRound:10})
  assert.equal(steps[0].hands[0].fieldRound,3)
  assert.ok(!('fieldRound' in steps[1].hands[0]))
  a.close()
})
