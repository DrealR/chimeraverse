import test from 'node:test'
import assert from 'node:assert/strict'
import {wide} from '../size.mjs'
import {CELL,X,Z} from '../city.mjs'
import {makeSpeech} from './flight.mjs'
import {reach} from './paths.mjs'
import {street,advance,near} from './road.mjs'

test('on the very tick of boiling, only the remaining water sets the reach',()=>{
  const a=street(),s=a.s
  s.f[0].charge=8e6*.38*2.6/.82
  const e=advance(a,100,i=>i?null:[{say:'fire push'},{say:'water push'}],'steam')
  assert.equal(e.at(-1).part,'steam')
  assert.equal(s.say.air.length,1)
  const drop=s.say.air[0]
  assert.ok(drop.energy<drop.initial*.03)
  near(drop.radius,reach(drop))
})

function crossing(fuel){
  const fighters=[-50,50,0].map((x,i)=>({side:i%2,x:[x,71,0],mind:false}))
  const a=street({fighters,gentle:true}),s=a.s
  s.f[0].charge=fuel
  advance(a,1,()=>[{say:'fire push'},{say:'water push'},{}])
  const [fire,water]=s.say.air
  fire.age=water.age=.35
  fire.x=[0,71,0];fire.dir=[1,0,0]
  water.x=[fire.radius+water.radius+.05,71,0];water.dir=[-1,0,0]
  const walker=s.f[2],before=water.radius
  walker.x=[water.x[0]-wide(walker)-before-.14,71,0]
  const e=advance(a,1)
  assert.equal(e[0]?.part,'steam')
  return {s,e,walker,before}
}
test('a person outside the shrunken drop stays dry even within that one tick',()=>{
  const {s,e,walker}=crossing(9.6e6)
  assert.ok(!e.some(x=>x.part==='hit'&&x.to===2))
  assert.equal(s.say.air.length,1)
  near(walker.p[0],0)
})
test('a close enough person can still meet the smaller drop later in the same tick',()=>{
  const {e,walker,before}=crossing(1e6)
  const hit=e.find(x=>x.part==='hit'&&x.to===2)
  assert.ok(hit)
  assert.ok(hit.at[0]-walker.x[0]<wide(walker)+before-.02)
})

test('a second flame outside the remaining water cannot spend it twice',()=>{
  const fighters=[-46,46,-74].map((x,i)=>({side:i%2,x:[x,71,0],mind:false}))
  const a=street({fighters,gentle:true}),s=a.s
  s.f[0].charge=9.6e6
  advance(a,1,()=>[{say:'fire push'},{say:'water push'},{say:'fire push'}])
  const [flame,water,behind]=s.say.air
  for(const q of [flame,water,behind]){q.age=.35;q.dir=[q===water?-1:1,0,0]}
  water.x=[0,71,0]
  flame.x=[-water.radius-flame.radius-.05,71,0]
  behind.x=[-water.radius-behind.radius-.4,71,0]
  const rest=behind.energy,e=advance(a,1)
  assert.equal(e.filter(x=>x.part==='steam').length,1)
  assert.ok(water.energy>0)
  near(behind.energy,rest)
})

function veil(){
  const a=street(),s=a.s
  advance(a,88,i=>i?null:[{say:'dark hide wide'}])
  const q=s.say.air[0]
  q.x=q.prev=[-1,71.2,.1]
  const solid=p=>s.grid.get(Math.floor(p[0]/CELL)+X/2,Math.floor(p[1]/CELL),Math.floor(p[2]/CELL)+Z/2)
  const test=makeSpeech({s,pals:()=>false,solid,say:()=>{}})
  assert.ok(q.radius>4)
  return {s,q,test}
}
test('a veil has only its remaining width against a second beam in the same tick',()=>{
  const {q,test}=veil(),start=q.energy,width=q.radius
  assert.ok(test.beam({by:1,energy:start*.96},q.x))
  near(q.radius,width*.2)
  const b={by:1,energy:3000}
  assert.equal(test.beam(b,[q.x[0]+width*.6,...q.x.slice(1)]),false)
  assert.equal(b.energy,3000)
  near(q.energy,start*.04)
})
test('a solid pane separates the beam from the veil even when both fit under its radius',()=>{
  const {q,s,test}=veil(),start=q.energy
  s.grid.set(X/2,35,Z/2,2)
  const b={by:1,energy:3000}
  assert.equal(test.beam(b,[2.5,71.2,.1]),false)
  assert.equal(b.energy,3000)
  near(q.energy,start)
  s.grid.set(X/2,35,Z/2,0)
  assert.ok(test.beam(b,[2.5,71.2,.1]))
  assert.equal(b.energy,0)
  near(q.energy,start-3000)
})
