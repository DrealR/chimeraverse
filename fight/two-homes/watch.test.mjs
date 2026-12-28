// The same day from either side of a save. Includes the last crossing.
// The first rehearsal in sky 405 sent the rescuers away with full reserves.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from './law.mjs'
import {continueDay,pageCheck} from './book.mjs'
import {limits,MJ} from './stand.mjs'

const balance=m=>{
 const a=m.audit()
 assert.ok(a.minPoolJ>=-1e-6&&a.lightErrJ<1e-3&&a.stoneErrKg<1e-6&&a.metalErrKg<1e-6)
}
test('a smaller crew can reach the heart in time on the way to Cinder',()=>{
 const sky=405,m=createMatch({seed:sky,sky,forever:true}),s=m.s
 m.run(481);balance(m)
 const [early,late]=s.stats.day.watch
 assert.ok(early.emberJ>0&&early.emberJ===late.emberJ)
 m.run(31);balance(m)
 assert.ok(early.by.length>0);assert.equal(late.by.length,0)
 m.run(48);balance(m)
 assert.equal(late.by.length,8)
 assert.equal(late.inJ,96*MJ)
 // Eight shares are enough to pay for 40 MJ, but the arms are only
 // strong enough to hold 38.1. The last returning pilots decide this night.
 assert.ok(limits(late).catchJ<late.emberJ&&limits(late).catchJ>38*MJ)
 const saved=m.book.save(),b=continueDay(createMatch,saved,sky)
 assert.ok(b.book.save()===saved)
 const {check,...data}=JSON.parse(saved)
 data.now.stats.day.watch[1].by[0].mj++
 assert.throws(()=>continueDay(createMatch,JSON.stringify({...data,check:pageCheck(data)}),sky),/guardian/)
 for(const game of [m,b]){
   game.run(6);balance(game)
   const crew=game.s.stats.day.watch[1]
   assert.ok(crew.by.length>8&&limits(crew).catchJ>=crew.emberJ)
   game.run(10);balance(game)
   for(const g of game.s.stats.day.watch){
     assert.ok(g.done);assert.equal(g.emberIn,g.blockedJ)
     assert.ok(g.inJ>0&&g.backJ+g.spentJ<=g.inJ+.001)
     assert.equal(g.outJ,g.inJ);assert.equal(g.lostJ,0)
   }
   game.run(73);balance(game)
   assert.equal(game.s.stats.day.number,2)
 }
 assert.equal(m.stateHash(),b.stateHash())
 assert.ok(m.book.save()===b.book.save())
})
