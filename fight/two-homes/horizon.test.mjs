import assert from 'node:assert/strict'
import test from 'node:test'
import {silhouette,compass,horizon} from './horizon.mjs'
import {PLANET_PLAY_RADIUS,buildPlanetState} from './spec.mjs'
import {away} from './silk.mjs'

test('three distant skylines leave every playable metre open and the small picture uses fewer triangles',()=>{
 const costs=[]
 for(let k=0;k<3;k++){
   const rich=silhouette(k),low=silhouette(k,true)
   costs.push(rich.indices.length)
   assert.ok(low.indices.length<.8*rich.indices.length)
   for(const {vertices,indices} of [rich,low]){
     assert.ok(indices.length/3<11000)
     assert.ok(vertices.every(Number.isFinite))
     assert.equal(vertices.length/10,Math.max(...indices)+1)
     // Convex half-plane containing the entire triangle must clear the player circle.
     for(let j=0;j<indices.length;j+=3){
       const x=vertices[indices[j]*10],z=vertices[indices[j]*10+2],r=Math.hypot(x,z)
       for(let t=j;t<j+3;t++){
         const a=indices[t]*10
         assert.ok((vertices[a]*x+vertices[a+2]*z)/r>PLANET_PLAY_RADIUS+34)
       }
     }
   }
 }
 assert.equal(new Set(costs).size,3)
})
test('the compass is a different stone finish all the way to the shipyard. It cannot mint copper or raise a step.',()=>{
 for(let k=0;k<2;k++){
   const p=buildPlanetState(k,k,7),g=p.grid
   const seams=JSON.stringify(p.nodes),before=g.cells.slice()
   compass(p)
   assert.deepEqual(JSON.stringify(p.nodes),seams)
   let changed=0
   for(let i=0;i<before.length;i++)if(before[i]!==g.cells[i]){
     assert.equal(before[i]&7,6);assert.equal(g.cells[i]&7,6);changed++
   }
   assert.ok(changed>120)
   const once=g.cells.slice()
   compass(p)
   assert.deepEqual(once,g.cells)
   assert.equal(horizon({},p,false),null)
   assert.equal(horizon({createVertexArray(){}},{...p,broken:true},false),null)
 }
})
test('one draw belongs to its home. Let the yard return on completion.',()=>{
 const prior=()=>false,gl={yard:prior},view={gl},sky=()=>true
 assert.equal(away(view,{},null,()=>gl.yard(),sky),true)
 assert.equal(gl.yard,prior)
})
