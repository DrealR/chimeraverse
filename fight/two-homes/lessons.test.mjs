import assert from 'node:assert/strict'
import test from 'node:test'
import {createMatch} from './law.mjs'
import {makeLessons,travellingRoles,trigger,price,giftMeter} from './lessons.mjs'
import {NEED,SEEN} from '../games/grow.mjs'

test('Achilles may decline a crossing, build, then choose again. The same decision survives replay.',()=>{
 for(const side of [0,1]){
   const seed=100,sky=100,by=side*10+5,id=side*10+8
   const m=createMatch({sky,seed,seat:by}),entry=m.s.sides[side].roster[id%10]
   const ask=job=>m.step({seat:by,wish:{id,job}})
   const replies=()=>m.s.events.filter(e=>e.type==='crew-wish')
   ask('cross');ask('cross')
   assert.equal(replies().length,1)
   assert.match(replies()[0].why,/low on light/)
   assert.equal(entry.wish,null)
   const input={id,job:'build'}
   m.step({seat:by,wish:input})
   input.job='guard'
   assert.equal(entry.wish.job,'build')
   assert.equal(entry.job,'build')
   for(let i=0;i<20;i++)m.step({seat:by})
   assert.equal(entry.wish.job,'build')
   ask('auto')
   assert.equal(entry.wish,null)
   m.step({seat:id})
   m.step({seat:-1})
   for(let i=0;i<16;i++)m.step()
   assert.deepEqual(replies().map(e=>[e.by,e.to,e.job,e.accepted]),[[by,id,'cross',false],[by,id,'build',true],[by,id,'auto',false]])
   const r=createMatch({seed,sky,tape:JSON.parse(JSON.stringify(m.tape))})
   for(let i=0;i<m.s.tick;i++)r.step()
   assert.deepEqual(r.s.events,m.s.events)
   assert.equal(r.stateHash(),m.stateHash())
   assert.deepEqual(r.s.lessons.save(),m.s.lessons.save())
 }
})
test('no orders by a spectator, on behalf of a rival, for oneself or for a missing pilot',()=>{
 const m=createMatch({sky:100})
 for(const [seat,id,job] of [[-1,9,'build'],[2,2,'carry'],[9,10,'cross'],[10,9,'auto'],[1,-1,'guard'],[11,20,'carry'],
   [1,2.5,'guard'],[2,1,'toString'],[8,2,'steal'],[7,'1','auto']]){
   const wish={id,job}
   assert.throws(()=>m.step({seat,wish}),/invalid crew wish/)
   assert.throws(()=>createMatch({sky:100,tape:[[1,seat,{wish}]]}),/invalid crew wish/)
 }
 assert.equal(m.s.tick,0)
 m.s.fighters[8].state='down'
 m.step({seat:5,wish:{id:8,job:'build'}})
 assert.ok(!m.s.events.some(e=>e.type==='crew-wish'))
})
test('only actions that happened teach the next day. A saved level cannot change a punch.',()=>{
 const m=createMatch({sky:100,seed:115})
 const a={...m.s,tick:0,stepEvents:[]},book=makeLessons(a)
 const doIt=(...events)=>{a.tick++;a.stepEvents=events;book.observe();book.observe()}
 doIt({type:'arrow-miss',by:1,to:17},{type:'beam',by:-1,to:4},{type:'gift',by:1,hero:'robin'})
 assert.equal(book.person(1).count,0)
 for(let i=0;i<NEED[2];i++)doIt({type:'arrow-hit',by:1,to:17},{type:'revive',by:8,who:5})
 assert.equal(book.level(1),3)
 assert.equal(book.person(1).best,'bow')
 assert.equal(book.person(1).count,NEED[2])
 assert.deepEqual(book.person(17).kin,[])
 assert.equal(book.person(5).kin[0].n,NEED[2])
 assert.ok(NEED[2]>=SEEN)
 assert.equal(book.person(8).saved,NEED[2])
 doIt({type:'launch-solo',who:5,to:1})
 assert.equal(book.person(5).ways.flight,1)
 assert.ok(!book.person(5).visits.some(e=>e.id===1))
 a.result={winner:0}
 doIt({type:'end'})
 assert.equal(book.person(5).wins,1)
 assert.equal(book.person(10).wins,0)
 const saved=JSON.parse(JSON.stringify(book.save()))
 const next=createMatch({seed:115,sky:100,lessons:saved})
 assert.equal(next.s.lessons.person(8).saved,NEED[2])
 assert.equal(createMatch({sky:101,lessons:saved}).s.lessons.person(8).saved,0)
 for(let i=0;i<100;i++){m.step();next.step()}
 assert.equal(m.stateHash(),next.stateHash())
 assert.deepEqual(m.s.events,next.s.events)
 saved.people[8].saved=-1
 assert.throws(()=>makeLessons(a,saved),/Bad record/)
 assert.equal(book.person(8).saved,NEED[2])
})
test('both worlds have four stories each and a real control for each gift',()=>{
 const {s}=createMatch({sky:100})
 for(const side of [0,1])assert.equal(travellingRoles(s,side).length,4)
 for(const f of travellingRoles(s,-1)){
   assert.ok(trigger(f.hero))
   assert.ok(giftMeter(s,f).includes(price(f.hero)))
   f.nextGift=s.tick+120
   assert.match(giftMeter(s,f),/1\.0 s/)
 }
})
