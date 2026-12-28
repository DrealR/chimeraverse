import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'
import {openPage} from '../fakepage.mjs'
import {fieldPage} from './page.mjs'
import {matchAt} from './field.mjs'
import {windows,invite} from './invite.mjs'
import {makeOutdoors,dawn,forget} from '../outdoors.mjs'
import {worlds,heart} from '../voyage.mjs'
import {skyFor} from '../daylight.mjs'

test('first play the orders that passed a late visitor, then send one sunrise to the helper',async t=>{
  const url='http://127.0.0.1:9483/fight/?open&field=30&watch',key='k'.repeat(22)
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{href:invite(url,{key}),origin:new URL(url).origin,pathname:'/fight/',protocol:'http:'})
  const old=globalThis.Worker
  let grid,ms=11000
  const jobs=[]
  t.mock.method(performance,'now',()=>ms)
  globalThis.Worker=class {
    postMessage(m){if(m.cells)jobs.push({city:m.cells.length,visible:b.state?.painted})}
  }
  const outdoors=makeOutdoors(screen.gl)
  const sky=skyFor(worlds[0],heart.at.map((n,i)=>n-worlds[0].top[i]),3)
  const show=()=>outdoors.begin({grid,world:0,show:true,eye:[0,1600,0],apart:true,time:0,sky})
  const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  for(let i=0;i<690;i++)a.tick()
  a.flush()
  const b=fieldPage({game:{view:()=>({outdoors})},arrive(f){grid=f.match.s.grid;dawn(grid,0)},
    leave(){},join(){},release(){},follow(){}})
  t.after(()=>{b.close();a.close();if(grid)forget(grid);screen.close();globalThis.Worker=old})
  b.begin(matchAt(1,1),1)
  for(let i=0;i<100&&!b.state?.ready;i++){a.flush();await new Promise(f=>setTimeout(f,6))}
  assert.ok(b.state?.ready&&grid)
  assert.equal(jobs.length,0,'the arriving fight has priority over the sunlight job')
  for(let i=0;i<30&&!b.state.painted;i++){
    b.tick()
    const covered=b.arriving
    if(!covered)show()
    b.draw(!covered)
    a.flush();b.flush()
    await new Promise(f=>setTimeout(f,3))
    ms+=20
  }
  assert.ok(b.state.painted)
  assert.equal(b.state.firstStep,a.field.n)
  assert.equal(b.sum(),a.field.fingerprint())
  assert.equal(jobs.length,0)
  b.tick()
  show()
  show()
  assert.deepEqual(jobs,[{city:grid.cells.length,visible:true}])
})
