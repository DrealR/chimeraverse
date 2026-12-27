import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,near} from './road.mjs'
import {room} from '../room.mjs'

test('the ordinary guard catches the other voice and letting go sends the remaining light back',()=>{
  for(const from of [0,1]){
    const a=street(),s=a.s,to=1-from
    const hands=i=>[0,1].map(k=>k===from?(i?{}:{say:'wind push'}):{guard:true})
    const e=advance(a,190,hands,'catch').at(-1)
    assert.equal(e.part,'catch')
    assert.equal(e.by,to)
    const q=s.say.air[0],amount=q.energy,paid=s.total.paid
    assert.equal(q.heldBy,to)
    assert.ok(!s.f[to].chips.length)
    advance(a,24,()=>hands(1))
    assert.ok(q.energy<amount)
    assert.equal(advance(a,12,()=>null,'throw').at(-1).by,to)
    assert.equal(q.by,to)
    const hit=advance(a,200,()=>null,'hit').at(-1)
    assert.equal(hit.part,'hit')
    assert.equal(hit.to,from)
    near(s.total.paid,paid)
  }
})
test('keep guarding or say no to let a word go cold, without throwing it at anybody',()=>{
  for(const end of ['no',null]){
    const a=street(),s=a.s
    const guard=()=>[{}, {guard:true}]
    advance(a,180,i=>i?guard():[{say:'light push'},{guard:true}],'catch')
    assert.equal(s.say.air[0].heldBy,1)
    const events=advance(a,250,i=>i?guard():[{}, {guard:true,say:end}])
    assert.ok(events.some(e=>e.part==='let'))
    assert.ok(!events.some(e=>e.part==='throw'))
    assert.equal(s.say.air.length,0)
  }
})
test('a live swing bats the word out of the air before it bites',()=>{
  const a=street(),s=a.s
  advance(a,30,i=>i?null:[{say:'fire push'}])
  s.f[1].act={kind:'strike',shape:'right',ready:.1,age:.12,tip:120,left:1,live:true,until:1.6,at:0}
  const e=advance(a,100,()=>null,'bat').at(-1)
  assert.equal(e?.part,'bat')
  assert.equal(e.by,1)
  assert.equal(s.say.air[0].by,1)
  assert.ok(s.say.air[0].dir[0]<0)
  assert.equal(s.f[1].chips.length,0)
})
test('out, down, mid-step or inside another body, nobody can buy a cast',()=>{
  for(const bad of [{out:true},{down:.5},{step:{to:[20,70,120],until:2}},{within:1}]){
    const a=street(),f=a.s.f[0]
    Object.assign(f,bad)
    const e=advance(a,1,()=>[{say:'wind push'}])[0]
    assert.equal(e?.part,'refuse')
    assert.equal(a.s.total.paid,0)
  }
})

test('the rival who follows you from city to city can see a flame and pay for water',()=>{
  const mind=room('wizard',{side:1,seed:52})
  const a=street({minds:[false,mind]}),s=a.s
  const e=advance(a,92,i=>[i?{}:{say:'fire push',aim:[1,0,0]},null])
  const answer=e.find(x=>x.by===1&&x.part==='speak')
  assert.equal(answer?.key,'water push')
  assert.ok(answer.tick>=25)
  assert.ok(s.f[1].charge<8e6)
  assert.ok(e.some(x=>x.part==='steam'))
})
test('hands on that same rival, an independent mind, or a mind with its own complete rules all keep control',()=>{
  const own=room('wizard',{seed:52}),complete=room('wizard',{seed:52})
  complete.whole=true
  for(const mind of [own,complete,()=>({})]){
    const a=street({minds:[false,mind]})
    const e=advance(a,90,i=>[i?{}:{say:'fire push',aim:[1,0,0]},mind===own?{}:null])
    assert.ok(!e.some(x=>x.by===1&&x.part==='speak'))
  }
})
