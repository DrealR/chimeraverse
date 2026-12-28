import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeWhole} from '../one-world/whole.mjs'
import {matchAt,prepare,readField} from './field.mjs'
import {told,writers} from '../kept.mjs'
const whole=makeWhole({told,hidden:writers})
test('the walk names the initial web in small pieces, without changing any name or alias',()=>{
 const a={shape:[{},{}]},b={left:a.shape[0],map:new Map()}
 b.map.set(a,b)
 const roots=[a,b],before=whole.births(roots),walk=whole.births(roots,true)
 assert.equal(walk.by.size,2)
 assert.equal(walk.more(1),true)
 assert.equal(walk.by.size,3)
 while(walk.more(1)){}
 assert.deepEqual(walk.by,before.by)
 assert.deepEqual(walk.names,before.names)
 assert.equal(whole.made(walk),whole.made(before))
})
test('no warm-up is necessary. An immediate private step or invitation seals all original names',()=>{
 for(const first of ['early hand','early letter','full walk']){
   const g=matchAt(23,1,'Sundown'),start=prepare(g,1,true)
   assert.equal(start.more(1),true)
   if(first==='early hand')g.step()
   if(first==='full walk')while(start.more(32)){}
   const a=start()
   assert.equal(start.more(1),false)
   const packet=a.copy({packed:true}),b=readField(packet.world,packet.sum)
   assert.equal(b.fingerprint(),a.fingerprint())
   const press={n:a.n+1,line:[['first01',0]],hands:[{seat:7}]}
   a.live(press);b.live(press)
   assert.equal(b.fingerprint(),a.fingerprint())
 }
})
