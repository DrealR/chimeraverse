import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from './law.mjs'
import {continueDay} from './book.mjs'
const start=()=>createMatch({seed:401,sky:401,doctrines:['solo','ship']})
test('closing at sea keeps the whole crossing, mining, cargo, passengers, lessons and both minds',()=>{
 const m=start()
 const proof=new Set()
 for(const tick of [1,2529,5660,7996,14400,14927,21172,30003,46455]){
   while(m.s.tick<tick&&!m.result)m.step()
   const text=m.book.save(),b=continueDay(createMatch,text,401)
   assert.ok(Buffer.byteLength(text)<70000)
   assert.equal(b.book.save(),text)
   if(m.s.fighters.some(f=>f.zone==='space'))proof.add('flight')
   if(m.s.fighters.some(f=>f.state==='carried'))proof.add('carry')
   if(m.s.planets.some(p=>p.nodes.some(n=>n.mined)))proof.add('mined')
   if(m.s.ships.some(sh=>sh.crew.length>1))proof.add('crew')
   if(m.s.tick===14400)proof.add('two minutes')
   if(m.result)proof.add('result')
   for(let k=0;k<131&&!m.result;k++){
     m.step();b.step()
     assert.equal(b.stateHash(),m.stateHash(),tick+' plus '+k)
     assert.deepEqual(b.events,m.events)
   }
   assert.equal(b.book.save(),m.book.save())
   for(const [i,p] of m.s.planets.entries()){
     assert.deepEqual(p.grid.cells,b.s.planets[i].grid.cells)
     assert.deepEqual(p.stockpile,b.s.planets[i].stockpile)
   }
   if(m.result)break
 }
 assert.deepEqual([...proof].sort(),['carry','crew','flight','mined','result','two minutes'])
})
test('restoring one held request cannot repeat a refusal, even with a new seat on the next frame',()=>{
 const m=start(),press={seat:5,wish:{id:7,job:'cross'},move:[-.01,1,-.12]}
 m.step(press)
 assert.equal(m.events.find(e=>e.type==='crew-wish').accepted,false)
 const r=continueDay(createMatch,m.book.save(),401)
 for(const p of [press,{seat:7,plan:'cradle'},{seat:-1},{seat:9,move:[1,1,0],boost:true},{seat:-1}]){
   m.step(p);r.step(p);assert.deepEqual(m.events,r.events)
   assert.ok(!r.events.some(e=>e.type==='crew-wish'))
 }
 r.run(2);m.run(2)
 assert.equal(m.book.save(),r.book.save())
})
test('the wrong sky, changed resources, broken links and an unknown clock cannot erase a day',()=>{
 const m=start();m.run(31)
 const text=m.book.save()
 for(const mutate of [o=>o.edition++,o=>o.sky++,o=>o.now.tick=1,o=>o.now.atom.reserveJ=0,
   o=>o.people[5].charge=0,o=>o.planets[0].dug.push(800000),o=>o.reports[0].activeCradle=9999,
   o=>o.pilots.pop(),o=>o.dice[0][0]++,o=>o.people[0].hero='someone else']){
   const data=JSON.parse(text);mutate(data)
   assert.throws(()=>continueDay(createMatch,JSON.stringify(data),401))
   assert.equal(m.book.save(),text)
 }
 assert.throws(()=>continueDay(createMatch,'{',401))
 assert.throws(()=>continueDay(createMatch,'{".":1,"__proto__":{}}',401))
 assert.equal(continueDay(createMatch,text,401).book.save(),text)
})

test('a changed seam, gravity, next choice, seat or facing direction is caught before making the planet',()=>{
 const m=start()
 m.step()
 const text=m.book.save()
 for(const change of [
  o=>o.planets[0].dug=[0],o=>o.planets[0].spec.gravity=.6,
  o=>o.people[0].face[0]+=1,o=>o.dice[0][1]++,o=>o.now.seat=7
 ]){
  const o=JSON.parse(text);change(o)
  let made=false
  assert.throws(()=>continueDay(p=>{made=true;return createMatch(p)},JSON.stringify(o),401))
  assert.equal(made,false)
 }
})
