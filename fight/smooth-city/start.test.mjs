import test from 'node:test'
import assert from 'node:assert/strict'
import {corner,street} from './street.rig.mjs'
import {front,wear} from './open.mjs'
import {makeView} from '../view.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'
import {openPage} from '../fakepage.mjs'

function rig(options={}){
  const grid={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  grid.cells[1]=1
  return street({keeps:true,auto:false,grid,grids:[grid],fronts:new Map([[grid,corner()]]),...options})
}
test('the first street stays smooth if no worker can start',async()=>{
  const r=rig({spawn(){throw Error('no threads')}})
  assert.equal(await r.open(),true)
  assert.deepEqual(r.picture(),{far:true,main:true})
  assert.equal(r.join.busy(r.g),false)
  r.g.cells[1]=0
  r.join.hear(r.g,[1]);r.picture()
  assert.equal(r.join.stats.maskBytes,4)
  assert.match(r.join.stats.why,/no threads/)
  r.join.end()
})
test('losing a worker during the handoff leaves the street and its first holes in place',async()=>{
  const r=rig()
  assert.ok(await r.open())
  r.picture()
  r.worker.onerror({message:'stopped'})
  r.g.cells[1]=0
  r.join.hear(r.g,[1])
  assert.deepEqual(r.picture(),{main:true,far:true})
  assert.equal(r.join.stats.maskBytes,4)
  assert.equal(r.join.stats.outline,1)
  assert.equal(r.join.busy(r.g),false)
  r.join.end()
})
test('an active smooth view never builds a second city in cubes',async()=>{
  const page=openPage({byHand:true}),v=makeView(page.get('sky')),t=makeTown(worlds[0]),g=t.grid
  const old=globalThis.Worker
  globalThis.Worker=class{postMessage(){}terminate(){}}
  try{
    front(t)
    const j=wear(v,{keeps:true,grids:[g]})
    await j.ready(g,0)
    assert.equal(v.work(g,1e9),0)
    const dirty=new Set([g.cells.findIndex(v=>v)])
    g.cells[[...dirty][0]]=0
    v.mark(g,dirty)
    assert.equal(dirty.size,0)
    assert.equal(v.work(g,1e9),0)
    j.end()
    assert.ok(v.work(g,1e9)>0,'the original view still works on its own')
  }finally{globalThis.Worker=old;page.close()}
})
