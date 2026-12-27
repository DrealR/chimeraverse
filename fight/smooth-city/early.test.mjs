import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'
import * as rooms from './rooms.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'

test('a first blow before the worker speaks looks into the building too',async()=>{
  const grid={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const j=72+144*(72+144*5)
  grid.cells[j]=17
  const first={...corner(40,15),inside:corner(40,21)}
  const calls=[]
  let mode=0,ready=0
  const r=street({keeps:true,auto:false,grid,grids:[grid],fronts:new Map([[grid,first]]),watch(k,a){
    if(k==='uniform1i'&&a[0]==='uWait')mode=a[1]
    if(k==='uniform1f'&&a[0]==='uShow')ready=a[1]
    if(k==='drawElements'&&a[1]===21)calls.push([mode,ready])
  }})
  await r.open()
  r.picture()
  assert.deepEqual(calls,[])
  grid.cells[j]=0
  r.join.hear(grid,[j]);r.picture()
  assert.deepEqual(calls,[[3,1]],'the rough city has the same floors')
  r.worker.onerror({message:'lost at sea'})
  r.picture()
  assert.deepEqual(calls.at(-1),[3,1])
  grid.cells[j]=17
  r.join.hear(grid,[j]);r.picture()
  assert.equal(calls.length,2,'Mend can shut the door before an answer')
  r.join.end()
})

test('the early floor, ceiling or wall always bears on a real stone',()=>{
  assert.equal(typeof rooms.earlyRooms,'function')
  for(const world of worlds.slice(0,3)){
    const t=makeTown(world)
    const before=t.grid.cells.slice(),m=rooms.earlyRooms(t.near)
    const p=new Float32Array(m.data.buffer),n=new Int8Array(m.data.buffer)
    const levels=new Set()
    assert.ok(m.index.length>2000)
    assert.ok(m.data.byteLength+m.index.byteLength<1.6e6)
    assert.equal(m.index.length%6,0)
    for(let i=0;i<m.index.length;i+=6){
      const a=m.index[i],v=[...new Set(m.index.subarray(i,i+6))]
      assert.equal(v.length,4)
      assert.equal(m.data[a*32+19],11)
      const centre=[0,1,2].map(j=>v.reduce((sum,b)=>sum+p[b*8+j],0)/4)
      const normal=[0,1,2].map(j=>n[a*32+12+j]/127)
      for(const u of v){
        const point=[0,1,2].map(j=>centre[j]*.02+p[u*8+j]*.98)
        const side=s=>point.map((x,j)=>Math.floor((x+s*normal[j])/2))
        assert.ok(t.grid.get(...side(-1)),'the floor touches stone')
        assert.equal(t.grid.get(...side(1)),0,'the room is open')
      }
      if(world.key==='spark'&&normal[1]>.9&&Math.abs(centre[0]-195)<10&&Math.abs(centre[2]-185)<10)levels.add(centre[1])
    }
    if(world.key==='spark')for(const y of [32,42,52])assert.ok(levels.has(y),'a real floor at '+y)
    assert.deepEqual(t.grid.cells,before)
    console.log(world.key,m.index.length/3,'early triangles and',m.data.byteLength+m.index.byteLength,'bytes')
  }
})
