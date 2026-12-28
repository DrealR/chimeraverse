// The key on the glass must also reach a seated fighter, even on a short tap.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openPage} from '../fakepage.mjs'
import {invite,MJ} from './stand.mjs'
import {actions,course} from './helm.mjs'
import {PLAY_KEYS} from './page.mjs'
test('every displayed shortcut is accepted while seated',()=>{
 for(const [name,key,pad,code] of Object.values(actions)){
   assert.ok(code&&PLAY_KEYS.has(code),name+' is missing '+key)
 }
 for(const key of ['KeyP','KeyY','F9','KeyM'])assert.ok(!PLAY_KEYS.has(key))
})


test('a short tap on the printed Raise key lends once, aims and stays in the same seat',async()=>{
 const game=openPage({search:'?open&forever=405&born=lantern',audio:false})
 try{
   await import('../play.mjs')
   const c=globalThis.chimera,h=c.twoHomes
   for(let n=0;n<4;n++)c.one(1/60)
   const {s,tape}=h.match,me=s.fighters[h.seat],p=s.planets[me.side],d=s.stats.day
   const seat=h.seat
   s.tick=552*120;s.time=552;d.phase='Night'
   d.watch=[invite(1,0,0,1),invite(1,1,40*MJ,-1)]
   const g=d.watch[1]
   assert.equal(me.side,1)
   Object.assign(me,{state:'up',zone:'planet',planet:me.side,charge:20.5*MJ,localPos:p.heartAt.slice(),
      worldPos:p.heartAt.map((v,i)=>v+p.top[i]),carriedBy:-1,carryingBody:-1,carry:{stoneKg:0,metalKg:0}})
   p.stockpile.stoneKg=72;p.stockpile.metalKg=144
   const a=course(s,me)
   assert.equal(a.act,'raise')
   const press=()=>{game.down(actions[a.act][3]);game.up(actions[a.act][3]);c.one(1/60)}
   press()
   assert.ok(tape.some(step=>step[2]?.raise),'the shortcut never reached the recorder')
   assert.equal(g.inJ,12*MJ);assert.equal(g.by.length,1);assert.equal(g.by[0].i,seat)
   assert.ok(me.charge>=8*MJ&&me.charge<9*MJ)
   game.down('KeyD');press();game.up('KeyD')
   assert.equal(g.by[0].aim,1);assert.equal(g.inJ,12*MJ)
   press()
   assert.equal(g.by[0].aim,-1);assert.equal(g.inJ,12*MJ)
   assert.equal(h.seat,seat);assert.equal(c.trip,null)
 }finally{game.close()}
})
