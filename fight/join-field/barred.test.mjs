import '../first.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {openPage} from '../fakepage.mjs'
import {makeOutdoors,dawn,forget} from '../outdoors.mjs'
import {matchAt} from './field.mjs'
import {enterLight,inSight} from './light.mjs'
import {worlds,heart} from '../voyage.mjs'
import {skyFor} from '../daylight.mjs'

test('a browser that refuses the daylight helper after first sight cannot freeze the next picture for a whole sunrise',t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const old=globalThis.Worker
  const grid=matchAt(1,1).s.grid,light=makeOutdoors(screen.gl)
  const sky=skyFor(worlds[0],heart.at.map((n,i)=>n-worlds[0].top[i]),3)
  const draw=()=>light.begin({grid,world:0,show:true,eye:[0,1600,0],apart:true,time:0,sky})
  let tried=0
  t.after(()=>{globalThis.Worker=old;forget(grid);screen.close()})
  globalThis.Worker=class {constructor(){tried++;throw Error('Workers not available')}}
  enterLight(grid,true)
  dawn(grid,0)
  draw()
  assert.equal(light.ready,false)
  assert.equal(tried,0)
  inSight(grid)
  draw()
  assert.equal(tried,1)
  assert.equal(light.ready,false,'carry on drawing under the open sky after a refused job')
  for(let i=0;i<700&&!light.ready;i++)draw()
  assert.equal(light.ready,true)
  assert.equal(tried,1)
})
