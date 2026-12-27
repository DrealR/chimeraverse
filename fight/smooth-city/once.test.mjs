import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'

test('the second look at the same island in one picture still draws one island',async()=>{
  const p={...corner(40,39),box:[142,0,142,146,4,146]}
  const r=street({keeps:true,parts:[p]})
  assert.ok(await r.open())
  function draw(shifts){
    r.join.begin()
    for(const x of shifts)assert.ok(r.join.far('spark',[x,0,0],()=>0))
    assert.ok(r.join.prepare(r.frame))
    assert.ok(r.join.draw('main',r.frame))
    return r.join.stats.across
  }
  const single=draw([0])
  assert.equal(single,13)
  assert.equal(draw([0,0]),single)
  assert.equal(draw([0,2,2]),single*2,'a separate position still belongs in the picture')
  assert.equal(draw([0]),single)
  r.join.end()
})
test('Spark has clear water between its far sites and only one shaft per near plot',()=>{
  const t=makeTown(worlds[0]),near=t.near.stood,lots=t.sky.lots
  assert.ok(near.length>90&&lots.length>1200)
  assert.ok(near.some(v=>!v[4]&&v[5]>=.75),'two bronze tips on one plot')
  for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){
    const [x,z,w]=near[i],[a,b,r]=near[j]
    assert.ok(Math.max(Math.abs(x-a),Math.abs(z-b))>w+r+1)
  }
  for(let i=0;i<lots.length;i++)for(let j=i+1;j<lots.length;j++){
    const a=lots[i],b=lots[j]
    assert.ok((a.x-b.x)**2+(a.z-b.z)**2>=((a.w+b.w)*.5)**2)
  }
})
