// Whoever only gathers shows their own light and nothing else: no gravity ball round them, and no bent second picture of their boots and hands.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCharge} from './charge.look.mjs'
import {FULL} from './arena.mjs'
const grid={cell:1,X:64,Y:40,Z:64,inside:()=>true,get:(i,j,k)=>j===0?1:0}
test('a full charge bends nothing, and its own light is all there',()=>{
  const c=makeCharge(),bent=[],view={},x=[0,3.1,0],b={id:0,x,glow:{bright:1,radius:2,far:8},lens:{bend:.9},hush:0,music:{pulse:1}},pen={glow(){},lamp(){},ring(){},bend:(...a)=>bent.push(a)}
  for(let k=0;k<60;k++)c.draw(pen,{bodies:[b],stones:[],bolts:[],cracks:[],music:{pulse:1},light:0},{at:()=>x,door:()=>1,tint:()=>[.3,1.65,1.75],time:k/60,eye:[0,3,-9],f:()=>({charge:FULL,v:[0,0,0]}),view,grid})
  assert.equal(bent.length,0);assert.equal(typeof view.skin,'function');assert.equal(c.now.skins.length,1);assert.equal(c.now.rings.length,1);assert.ok(c.now.skins[0].grow>.9)
})
