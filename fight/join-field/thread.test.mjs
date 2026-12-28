// Keep the invitation and hands real. Let only the watching page miss
// enough turns to need a new copy. No camera state travels in that copy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

async function meet(t){
  const a=await windowAt(t)
  await a('run',1)
  const link=await a('share')
  await a('pick',13)
  assert.equal((await a('key',1,'KeyW')).seat,13)
  const b=await windowAt(t,link,{pad:true})
  const together=async(n=1)=>{
    let state
    while(n--){
      await a('frame',2)
      state=await b('frame',2)
    }
    return state
  }
  for(let i=0;i<60;i++)if((await together()).shared?.painted)break
  const first=await together(4)
  assert.ok(first.shared.painted)
  assert.equal(first.follow,13)
  const gap=async()=>{
    const start=(await b()).tick
    for(let j=0;j<11;j++)await a('run',1)
    const visitor=await together(8)
    assert.ok(visitor.tick>start+1320)
    assert.equal((await a()).tick,visitor.tick)
    assert.equal(visitor.seat,-1)
    assert.equal((await a()).seat,13)
    assert.equal(await a('read'),await b('read'))
    console.log('After a new copy',start,visitor.tick,'watching',visitor.follow)
    return visitor
  }
  return {a,b,gap,together}
}
test('the sight of a chosen friend survives a complete change of copy in the same round',async t=>{
  const {b,gap}=await meet(t)
  await b('pad',2,13)
  assert.equal((await b('pad',2,15)).follow,13)
  assert.equal((await gap()).follow,13)
})
test('a wide lens chosen with Down stays wide past a new copy and the director’s usual turn',async t=>{
  const {b,gap,together}=await meet(t)
  assert.equal((await b('pad',2,13)).follow,-1)
  assert.equal((await gap()).follow,-1)
  assert.equal((await b('frame',776)).follow,-1)
  await together(4)
  assert.equal((await b('pad',2,14)).follow,13)
})
