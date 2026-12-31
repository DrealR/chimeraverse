// Tick 800 of Breakwater 839. No more charge delivered by either original
// pilot, 51.49 MJ held where the light met. The fourth pilot has yet to fire.
import test from 'node:test'
import assert from 'node:assert/strict'
import {meetOf,makeMeeting} from '../meeting.light.mjs'
import {drawFront} from './takeover.light.mjs'
import {stem,lay} from '../stage.mjs'
import {section,radius} from './column.mjs'

const who=[{id:8,side:0},{id:12,side:1},{id:14,side:0},{id:13,side:1}]
const people={8:[235,10,-12],12:[233,11,142],14:[228,11,20],13:[215,9,-81]}
const body=i=>people[i],tint=i=>[i/10,1,1.6]
const fresh=()=>({who,at:[234,11,49],lines:[],age:5.7,gone:0,share:[.55,.45],
  fight:{energy:51.49e6,step:3,part:.5,front:{phase:'hold',disc:1}}})
const emit=(q,calm=false)=>meetOf(q,{body,tint,calm,time:6.7})
test('a charged collision still has a centre when the last hand has gone dark',()=>{
 const q=fresh(),before=JSON.stringify(q),m=emit(q)
 assert.ok(m&&m.R>4&&m.R<9&&m.light>0)
 assert.deepEqual(m.at,q.at)
 assert.ok(Math.abs(Math.hypot(...m.axis)-1)<1e-6)
 assert.equal(m.energy,q.fight.energy)
 assert.deepEqual(m.one,tint(8))
 assert.deepEqual(m.two,tint(12))
 const drawn=makeMeeting(),rays=[]
 assert(drawn.add(q,{body,tint}))
 assert(drawn.has(q))
 drawFront({light:r=>!!rays.push(r),glow(){}},q,{body,tint,palm:()=>null,stem,lay})
 assert.equal(rays.length,0)
 assert.deepEqual(emit(q),m)
 assert.equal(emit(q,true).shake,0)
 assert.equal(JSON.stringify(q),before)
})
test('no echo on a departure, a spent seam, a solo shot or a faulty record',()=>{
 for(const fix of [q=>q.gone=1,q=>q.over={},q=>q.fight=null,q=>q.fight.front.phase='drive',
   q=>q.fight.front.phase='run',q=>q.who=who.filter(h=>!h.side),q=>q.who=[],
   q=>q.at=[NaN,0,0],...[0,-1,NaN,Infinity].map(e=>q=>q.fight.energy=e)]){
   const q=fresh();fix(q);assert.equal(emit(q),null)
 }
 assert.equal(meetOf(fresh(),{body:()=>null,tint}),null)
})
test('the light cannot expand through the last nearby fighter when a hand drops out',()=>{
 const q=fresh(),base=emit(q)
 const close=meetOf(q,{tint,body:i=>i===13?[234,11,45]:body(i)})
 assert.ok(base&&close&&close.R<base.R&&close.R<2)
 const near=emit({...q,fight:{...q.fight,energy:3e6}})
 assert.ok(near&&near.R<base.R)
})
test('the broad part follows the power ratio, the same narrow point meets armour',()=>{
 const held=section(1,false),hit=section(1,true),full=section(2,false)
 assert.ok(held.w>=1.25&&held.w<=1.3)
 assert.equal(full.w,2*held.w)
 assert.equal(held.w,hit.w)
 assert.equal(hit.tip,.85*radius(1))
 assert.equal(held.tip,0)
 assert.ok(full.w*full.open<=.231)
})
test('a single teammate still feeding the clash owns that face of the light',()=>{
 for(const [side,id,other] of [[0,14,12],[1,13,8]]){
   const q=fresh()
   q.share=side?[.01,.99]:[.99,.01]
   q.lines=[{id,side,power:6e6,points:[body(id),q.at]}]
   const before=JSON.stringify(q),m=emit(q)
   assert.ok(m&&m.R>0)
   assert.deepEqual(side?m.two:m.one,tint(id))
   assert.deepEqual(side?m.one:m.two,tint(other))
   assert.equal(m.energy,q.fight.energy)
   assert.equal(JSON.stringify(q),before)
 }
})
