import test from 'node:test'
import assert from 'node:assert/strict'
import {ports} from './ports.mjs'
import {manifest,weigh,lift,fade,trace,weightError,seal,roads,outfit} from './keeps.mjs'

test('hands cannot sign twice or sign for more than one unit',()=>{
 const a=manifest(ports)
 assert.equal(weightError(a),0)
 assert.equal(seal(a,30,0),true)
 const w=a.lots[4]
 assert.equal(weigh(4),368)
 assert.equal(lift(w,3),0)
 assert.equal(lift(w,5),4)
 assert.equal(lift(w,7),0)
 w.unit={where:'held',planet:4,ids:[1,2,3,4],home:0,path:[],t:0}
 assert.equal(weightError(a),368)
 assert.equal(seal(a,30,0),false,'on the ground and in hand at once')
 w.stock--
 assert.ok(seal(a,30,0))
 w.unit.ids[3]=3
 assert.equal(seal(a,30,0),false,'one hand cannot be two')
 w.unit.ids[3]=4
 a.lots[2].unit={...w.unit,ids:[4,6],planet:2}
 a.lots[2].stock--
 assert.equal(seal(a,30,0),false,'one grip cannot carry two goods')
})

test('one road at the first return, a brighter road after a second return, dark again in three minutes',()=>{
 const a=manifest(ports),p=[[.5,0,0],[.28,28,2],[0,-7,9]]
 assert.deepEqual(roads(a,0),[])
 trace(a,2,0,p,10)
 const first=roads(a,10)[0].glow
 assert.ok(first>0)
 assert.equal(roads(a,25)[0].glow,first-15)
 trace(a,2,0,p,25)
 p[1][1]=-30
 assert.ok(roads(a,25)[0].glow>first)
 assert.equal(roads(a,25)[0].path[1][1],28)
 assert.equal(roads(a,206).length,0)
 assert.equal(roads(a,325).length,0)
 fade(a,325)
 assert.deepEqual(a.traces,[])
})

test('each returning object changes only its own home',()=>{
 const a=manifest(ports)
 for(const w of a.lots){
   const home=w.origin===0?1:0
   assert.equal(outfit(a,home,w.origin),0)
   w.stock--;w.bank[home]++
   assert.equal(outfit(a,home,w.origin),1)
   assert.equal(outfit(a,1-home,w.origin),0)
 }
 assert.ok(seal(a,30,12))
 a.lots[1].bank[0]--
 assert.equal(weightError(a),88)
 assert.equal(seal(a,30,12),false)
})
