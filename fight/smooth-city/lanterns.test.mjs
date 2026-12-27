import test from 'node:test'
import assert from 'node:assert/strict'
import {makeWares} from '../../city/join/wares.mjs'
import {paints} from '../city.mjs'
import {look} from '../view.mjs'
import {street,corner} from './street.rig.mjs'
import {distantWare} from './lanterns.mjs'

test('distant goods keep the same paint and a solid shape without tiny hoops and battens',()=>{
  for(const k of makeWares(paints,look).kinds){
    const small=distantWare(k)
    assert.ok(small.index.length/3<=32&&small.index.length>10)
    assert.ok(small.index.length<k.index.length)
    const types=new Set()
    for(let j=0;j<k.data.byteLength;j+=32)types.add(k.data[j+19])
    for(let j=0;j<small.data.byteLength;j+=32){
      assert.ok(types.has(small.data[j+19]),k.name)
      const pos=new Float32Array(small.data.buffer,small.data.byteOffset+j,3)
      assert.ok(Math.hypot(...pos)<=k.size,k.name)
    }
    for(const v of small.index)assert.ok(v<small.data.byteLength/32)
  }
})

test('the lanterns keep burning in a 500 m picture with one little shape apiece',async()=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const r=street({grid:g,grids:[g],fronts:new Map([[g,corner()]]),keeps:true})
  await r.open()
  const visit=h=>{
    r.frame.eye=[0,h,0];r.frame.off=[0,-h,0]
    r.join.begin()
    for(let i=0;i<60;i++)assert.equal(r.join.lump(i,5,-3,1.25,0,0,0,1,paints.lantern),true)
    r.join.prepare(r.frame);r.join.draw('main',r.frame);r.join.moving(r.frame)
    assert.equal(r.join.stats.wares,60)
    return r.join.stats.triangles
  }
  assert.ok(visit(20)>60*100)
  assert.ok(visit(500)<=1+60*32)
  r.join.end()
})
