import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pass,grace} from './carried.mjs'
import {speed} from './takeover.law.mjs'
const body=()=>({down:.5,x:[1,0,0],within:-1,heldBy:[]})
const tip=()=>({revision:2,looseAt:0,fixed:[0,0,0]})
const dt=1/120

test('the broken guard carries light while the body is helpless, without borrowing its array',()=>{
 const t=tip(),f=body()
 for(let k=1;k<=40;k++){
   f.x=[-k*.733,k*.015,k*.485]
   assert.equal(pass(t,f,k*dt,dt),true)
   assert.deepEqual(t.fixed,f.x)
   assert.notEqual(t.fixed,f.x)
 }
 const end=[...f.x]
 f.x[1]=100
 assert.equal(pass(t,f,41*dt,dt),false)
 assert.deepEqual(t.fixed,end)
})
test('the hand can be lost only once, with no homing after recovery, exit, hold, teleport or a new clash',()=>{
 for(const change of [{down:0},{out:true},{within:0},{heldBy:[1]},{seam:{}},{x:[speed*dt+.01,0,0]},{x:[NaN,0,0]}]){
   const t=tip(),f=body()
   assert.equal(pass(t,{...f,...change},dt,dt),false)
   assert.equal(pass(t,f,2*dt,dt),false)
   assert.deepEqual(t.fixed,[0,0,0])
 }
})
test('two old revisions keep the old address and the new grace expires',()=>{
 for(const revision of [0,1,3])assert.equal(pass({...tip(),revision},body(),dt,dt),false)
 assert.equal(pass(tip(),body(),grace+dt,dt),false)
 assert.equal(pass(tip(),body(),-dt,dt),false)
 assert.equal(pass(tip(),body(),0,0),false)
 assert.equal(pass(tip(),{...body(),x:[speed*dt,0,0]},grace,dt),true)
})
