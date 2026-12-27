import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,near} from './road.mjs'
import {drawWords} from './light.mjs'
import {len,sub,unit} from './law.mjs'

const hold=z=>[{}, {guard:true,move:[0,0,z]}]
function catchIt(){
  const a=street()
  const e=advance(a,150,i=>i?hold(0):[{say:'water push wide'},{guard:true}],'catch')
  assert.equal(e.at(-1)?.part,'catch')
  return a
}
function ink(a,calm=false,copies=1){
  const lines=[],q=a.s.say.air[0],book={air:Array(copies).fill(q),traces:[]}
  drawWords({glow:(...x)=>lines.push(x)},book,{calm,phone:true,eye:[22,75,14]})
  assert.ok(lines.length<=300)
  return lines
}
const gold=([,,,,r,g,b])=>r>g&&g>b&&r>.04
const intensity=lines=>lines.reduce((v,[,,,,r,g,b])=>v+r+g+b,0)
test('the two sides of a held drop point along its actual release, also on a calm phone',()=>{
  for(const z of [1,-1,0]){
    const a=catchIt(),q=a.s.say.air[0]
    advance(a,35,()=>hold(0))
    advance(a,1,()=>hold(z))
    const before=structuredClone(q)
    for(const calm of [false,true]){
      const rays=ink(a,calm).filter(gold).flatMap(([x,y])=>[sub(x,q.x),sub(y,q.x)])
      const tips=rays.filter(d=>len(d)>1.2&&len(sub(unit(d),q.intent))<.03)
      assert.ok(tips.length>=2,'both edges meet at the far tip')
      assert.ok(!rays.some(d=>len(d)>3),'no long laser sight')
      assert.ok(ink(a,calm,16).filter(gold).length>=16*2)
    }
    assert.deepEqual(q,before)
    const out=advance(a,1,()=>[{}, {move:[0,0,z]}])
    assert.equal(out.at(-1).part,'throw')
    near(len(sub(q.dir,before.intent)),0,.012)
    assert.equal(ink(a).filter(gold).length,0)
  }
})
test('choosing to wait lets the price of a throw fade from the hand before it slips away',()=>{
  for(const release of [false,true]){
    const a=catchIt(),q=a.s.say.air[0],E=q.energy
    advance(a,65,()=>hold(0))
    const light=intensity(ink(a))
    advance(a,92,()=>hold(0))
    assert.ok(q.energy>0&&q.energy<E*.06)
    assert.ok(intensity(ink(a))<light*.2)
    if(release){
      advance(a,1)
      assert.equal(q.by,1)
      assert.ok(q.energy<E*.04)
    }else{
      const events=advance(a,10,()=>hold(0))
      assert.ok(events.some(e=>e.part==='let'))
      assert.equal(a.s.say.air.length,0)
    }
  }
})
