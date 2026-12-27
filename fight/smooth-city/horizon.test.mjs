import {test} from 'node:test'
import assert from 'node:assert/strict'
import {front,wear} from './open.mjs'
import {makeTown} from '../town.mjs'
import {look} from '../view.mjs'
import {worlds} from '../voyage.mjs'
import {fakeGL} from '../fakepage.mjs'
import {farTown} from '../../city/skin/far.mjs'

test('the first street has the real landmarks, including the moving parts, before the worker can answer',async()=>{
  const t=makeTown(worlds[0]),g=t.grid
  front(t)
  const {gl}=fakeGL()
  const v={gl,look,cube(){},begin(){},mark(){},work(){}}
  const old=globalThis.Worker,asked=[]
  globalThis.Worker=class{postMessage(m){asked.push(m.do)}terminate(){}}
  const j=wear(v,{keeps:true,grids:[g]})
  try{
    assert.equal(await j.ready(g,0),true)
    j.begin()
    let turning=0
    assert.ok(j.far('spark',[0,0,0],()=>{turning++;return .17}))
    const eye=[0,20,0],off=[0,-20,0],frame={grid:g,world:0,eye,off,from:off,a:1,b:1,day(){},
      VP:[.0001,0,0,0,0,.0001,0,0,0,0,.0001,0,0,0,0,1],
      bag:{uT:0,uLamp:new Float32Array(32),uLampC:new Float32Array(24),uSee:new Float32Array(8),uSeeC:new Float32Array(6)}}
    assert.ok(j.prepare(frame))
    assert.ok(j.draw('main',frame))
    assert.ok(j.stats.across>5000)
    assert.ok(turning)
    assert.deepEqual(asked,['city'],'never ask for the town twice')
  }finally{j.end();globalThis.Worker=old}
})
test('grouping a near and far row separately keeps every island and every landmark',()=>{
  const t=makeTown(worlds[0])
  const o={key:t.near.key,seed:t.near.seed,lots:t.sky.lots,look}
  const old=farTown(o),split=farTown({...o,bands:true})
  assert.ok(split.parts.length>old.parts.length)
  assert.equal(split.triangles,old.triangles)
  assert.deepEqual(split.turning,old.turning)
  const points=o=>o.parts.reduce((n,p)=>n+p.data.length,0)
  assert.equal(points(split),points(old))
  for(const p of split.parts)assert.ok(p.box.every(Number.isFinite))
})

test('the still streets share one turn while the wheel gets its own',async()=>{
  const {horizon}=await import('./horizon.mjs')
  const {gl}=fakeGL()
  const city={world:0},cities=new Map([[{},city]]),turns=[]
  const mesh=(data,index)=>({n:index.length})
  const sky=horizon(gl,{mesh,give:(o,q)=>{if(q.uTurn)turns.push(q.uTurn)},cities,wears:()=>2})
  const parts=Array.from({length:30},()=>({data:[],index:[0,1,2],box:[142,0,142,146,1,146]}))
  const turning=[{...parts[0],pin:[3,1,2],across:[-1,0],i:3}]
  sky.put(city,{parts,turning,globe:[144,144,10000]})
  const eye=[0,0,0],VP=[.1,0,0,0,0,.1,0,0,0,0,-.1,0,0,0,0,1]
  assert.ok(sky.far('spark',eye,i=>i===3?.43:0,true))
  assert.equal(sky.draw({},VP,eye,null,1),31)
  assert.deepEqual(turns,[[1,0,1,0],[Math.cos(.43),Math.sin(.43),-1,0]])
})
