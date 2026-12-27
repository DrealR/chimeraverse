// A player can only answer the part of a word that has opened.
import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,near,ledger} from './road.mjs'
import {makeSpeech} from './flight.mjs'
import {wide} from '../size.mjs'
import {drawWords} from './light.mjs'
import {encounters} from './crossing.mjs'

const close=(x=5.8)=>{
  const a=street(),s=a.s
  s.f[0].charge=4e7
  s.f[0].x=[0,70,0]
  s.f[1].x=[x,70,0]
  return a
}
test('a wide breath cannot land five metres away while the mark is still at the lips',()=>{
  const a=close(),s=a.s
  const e=advance(a,8,i=>[{say:i?null:'wind push wide',aim:[1,0,0]},{}])
  assert.ok(!e.some(v=>v.part==='hit'),'an unseen word crossed the street')
  assert.equal(s.f[1].chips.length,0)
  const later=advance(a,40,()=>[{}, {guard:true}],'catch')
  assert.equal(later.at(-1)?.part,'catch')
  assert.ok(later.at(-1).tick>8)
  assert.equal(s.say.air[0].heldBy,1)
})
test('two distant mouths can see each other opening before the steam rises',()=>{
  const a=close(6.8),s=a.s
  s.f[1].charge=4e7
  const first=advance(a,6,i=>i?null:[{say:'fire push wide'},{say:'water push wide'}])
  assert.ok(!first.some(e=>e.part==='steam'))
  assert.equal(s.say.air.length,2)
  const e=advance(a,32,()=>null,'steam')
  assert.ok(e.some(e=>e.part==='steam'))
})
test('the edge of an unfurled veil has to get there before it can dim a beam',()=>{
  const a=close(30),s=a.s
  advance(a,1,()=>[{say:'dark hide wide',aim:[1,0,0]}])
  const q=s.say.air[0]
  const probe=makeSpeech({s,pals:()=>false,solid:()=>0,say:()=>{}})
  const beam={by:1,energy:10000}
  const point=()=>[q.x[0],q.x[1]+4,q.x[2]]
  assert.equal(probe.beam(beam,point()),false)
  near(beam.energy,10000)
  advance(a,33)
  assert.equal(probe.beam(beam,point()),true)
  ledger(s)
})
test('saying no on the catch itself leaves the word in neither hand',()=>{
  const a=street(),s=a.s
  advance(a,28,i=>i?null:[{say:'water push'}])
  const q=s.say.air[0]
  s.f[1].x=[q.x[0]+q.radius+wide(s.f[1])+.05,...q.x.slice(1)]
  const e=advance(a,1,()=>[{}, {guard:true,say:'no'}])
  assert.ok(e.some(x=>x.part==='block'))
  assert.ok(!e.some(x=>x.part==='catch'))
  assert.equal(s.say.air.length,0)
})
test('an almost invisible old word has already shed its work as heat',()=>{
  const a=street(),s=a.s
  advance(a,1,()=>[{say:'stone push wide',aim:[0,0,1]}])
  const q=s.say.air[0],paid=q.energy
  while(q.life-q.age>.04)advance(a,1)
  assert.ok(q.energy>0&&q.energy<paid*.1)
  assert.ok(s.say.heat>paid*.9)
  advance(a,8)
  assert.equal(s.say.air.length,0)
})
function catchWide(){
  const a=close(22)
  const e=advance(a,200,i=>[{say:i?null:'water push wide'},{guard:true}],'catch')
  assert.equal(e.at(-1)?.part,'catch')
  return a
}
const radiusDrawn=q=>{
  const strokes=[]
  drawWords({glow:(a,b,w,kind)=>{if(kind===4||kind===6)strokes.push(Math.hypot(...a.map((x,i)=>x-q.x[i]))) }},
      {air:[q],traces:[]},{eye:[-20,74,5],calm:true})
  return Math.max(...strokes)
}
test('a tap of guard cannot snap a big word down to the size of a hand',()=>{
  const a=catchWide(),q=a.s.say.air[0],before=radiusDrawn(q)
  advance(a,1)
  assert.equal(q.by,1)
  assert.ok(radiusDrawn(q)>before*.5)
})
test('the small mark just off a catching hand cannot hit a person with its full old width',()=>{
  const a=catchWide(),q=a.s.say.air[0]
  advance(a,34,()=>[{}, {guard:true}])
  advance(a,1)
  assert.equal(q.by,1)
  assert.ok(radiusDrawn(q)<1.6&&q.radius>1.6)
  q.prev=q.x
  const f={i:0,x:[q.x[0],q.x[1]+wide()+1.4,q.x[2]],v:[0,0,0],guard:-1}
  let hits=0
  const s={f:[f],tick:a.s.tick+1}
  const check=encounters({s,pals:()=>false,solid:()=>0,REACH:4,hit:()=>hits++})
  check([q],[{},{}],1/120)
  assert.equal(hits,0)
  q.age+=.22
  s.tick++
  check([q],[{},{}],1/120)
  assert.equal(hits,1)
})
