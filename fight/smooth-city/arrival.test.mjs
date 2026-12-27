import {test} from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'
import {look} from '../view.mjs'
import {outline} from './outline.mjs'
import {distanceShare} from './law.mjs'

test('the first city and the city seen from above share the same streets in each world',()=>{
  for(const world of worlds.slice(0,3)){
    const town=makeTown(world)
    const before=town.grid.cells.slice()
    const mesh=outline(town.near,look)
    assert.ok(mesh.index.length/3<45000,'a light skyline '+mesh.index.length/3)
    assert.ok(mesh.index.length/3>2000,'a real town')
    const f=new Float32Array(mesh.data.buffer)
    const kinds=new Set()
    for(let v=0;v<mesh.data.length;v+=32){
      const i=v/4,x=f[i],y=f[i+1],z=f[i+2]
      assert.ok(x>=-1&&x<=289&&z>=-1&&z<=289&&y>=-5&&y<163)
      kinds.add(mesh.data[v+19])
    }
    for(const i of mesh.index)assert.ok(i<mesh.data.length/32)
    assert.ok(kinds.has(7),'pavement')
    assert.ok(kinds.has(world.key==='lantern'?2:3),'windows')
    assert.ok(kinds.has(world.key==='bell'?8:5),'roofs')
    assert.deepEqual(town.grid.cells,before)
    const again=outline(town.near,look)
    assert.deepEqual(mesh.data,again.data)
    assert.deepEqual(mesh.index,again.index)
  }
})

test('the street is there even when the worker has not answered yet',async()=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const fronts=new Map([[g,corner()]])
  const r=street({auto:false,grid:g,grids:[g],keeps:true,fronts})
  assert.equal(await r.open(),true)
  assert.ok(r.join.busy(g),'still making the fine wall')
  for(let i=0;i<150;i++){
    assert.deepEqual(r.picture(),{main:true,far:true})
    r.join.step(.08)
  }
  assert.ok(r.join.stats.triangles)
  const m=r.sent.find(m=>m.do==='city')
  r.answer({key:m.key,far:{parts:[],turning:[],globe:[144,144,6000]}})
  r.answer({key:m.key,n:0,walls:[corner()],layers:[],cuts:[],done:true})
  let last=1
  for(let i=0;i<100;i++){
    assert.deepEqual(r.picture(),{main:true,far:true})
    const q=r.join.stats.outline
    assert.ok(q<=last&&last-q<.1,'the finish comes without a jump')
    last=q
  }
  assert.equal(last,0)
  assert.equal(r.join.busy(g),false)
  r.frame.eye=[0,500,0]
  r.frame.off=[0,-500,0]
  r.picture()
  assert.equal(r.join.stats.outline,1)
  assert.equal(r.join.stats.triangles,1)
  r.join.end()
})
test('the skyline eases into the distance, and a zoom keeps the fine walls',()=>{
  assert.equal(distanceShare([0,100,0],1),0)
  assert.equal(distanceShare([0,500,0],1),1)
  assert.equal(distanceShare([0,500,0],6),0)
  assert.equal(distanceShare([0,120,-520],1),1)
  let last=0
  for(let h=100;h<520;h++){
    const q=distanceShare([0,h,0],1)
    assert.ok(q>=last&&q-last<.03)
    last=q
  }
})
