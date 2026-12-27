import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'
import {makeCloth} from '../../city/join/cloth.mjs'
import {KIN} from '../../city/skin/plan.mjs'
import {HOLE,punch} from '../../city/skin/scene.mjs'
import {makeTown} from '../town.mjs'
import {look} from '../view.mjs'
import {worlds} from '../voyage.mjs'
import {waiting} from './law.mjs'

test('a real Spark wound has its floors standing before the first edge comes back',()=>{
  const t=makeTown(worlds[0]),c=makeCloth({...t.grid,look})
  const {layers}=c.all(true)
  const ready=layers.filter(p=>p.inside)
  assert.ok(ready.length>10,'no inner walls ready')
  let bytes=0
  const floors=new Set()
  for(const {data,index} of ready){
    bytes+=data.byteLength+index.byteLength
    const f=new Float32Array(data.buffer),n=new Int8Array(data.buffer)
    for(const v of index){
      assert.equal(data[v*32+19],KIN.room)
      if(n[v*32+13]>108&&Math.abs(f[v*8]-195)<9&&Math.abs(f[v*8+2]-185)<9)floors.add(Math.round(f[v*8+1]))
    }
  }
  assert.ok(bytes<6e6)
  for(const y of [32,42,52])assert.ok(floors.has(y),'missing storey at '+y)
  const at=punch(t.grid,HOLE.spark[0][0],9),q=waiting(t.grid)
  assert.equal(at.length,128)
  for(const i of at)q.set(i,0)
  assert.equal(q.pick([68,53,8]).length,at.length,'a small hit can finish in one parcel')
  const m=c.mend(at,at.map(()=>0))
  assert.ok(m.layers.some(p=>p.index.some(v=>p.data[v*32+19]===KIN.room)))
  assert.ok(!m.layers.some(p=>p.inside))
  c.mend(at,at.map(()=>1))
  assert.equal(c.broken,0)
})

test('only a fresh opening uses the spare floors, in the water as well as on the street',async()=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*80*144)}
  const i=72+144*(72+144*5)
  g.cells[i]=17
  const calls=[]
  let wait=0
  const r=street({grid:g,keeps:true,walls:[corner(40,21)],layers:[{...corner(40,33),inside:true}],watch(k,a){
    if(k==='uniform1i'&&a[0]==='uWait')wait=a[1]
    if(k==='drawElements'&&a[1]===33)calls.push(wait)
  }})
  await r.open()
  r.picture()
  assert.deepEqual(calls,[],'the rooms are put away while the wall is whole')
  g.cells[i]=0
  r.join.hear(g,[i])
  r.join.begin()
  r.join.prepare(r.frame)
  r.join.draw('mirror',r.frame)
  r.join.draw('main',r.frame)
  assert.deepEqual(calls,[3,3])
  const {n,key}=r.sent.shift()
  r.answer({key,n,walls:[],layers:[corner(40,24)],cuts:[]})
  r.picture()
  assert.deepEqual(calls,[3,3],'the new room takes over at once')
  r.join.end()
})
