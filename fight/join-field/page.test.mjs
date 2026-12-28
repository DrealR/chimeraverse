import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'
import {invitation} from './invite.mjs'

test('two field pages share mid-flight, follow independently and join by pad and keys',async t=>{
  const a=await windowAt(t)
  assert.equal(a.initial.channels,0)
  assert.equal(a.initial.own,2)
  await a('run',6)
  const watch=await a()
  const url=await a('share')
  assert.ok(invitation(url)?.key)
  const owner=await a()
  assert.equal(owner.tick,watch.tick)
  assert.equal(owner.own,-1)
  assert.equal(owner.channels,1)
  const b=await windowAt(t,url,{pad:true})
  async function both(n=3) {await a('frame',n);return b('frame',n)}
  let seen
  for(let n=0;n<50;n++) {
    seen=await both(2)
    if(seen.shared?.ready && seen.shared.painted && seen.tick>=watch.tick)break
  }
  console.log('link to the first shared test-page drawing',Math.round(b.elapsed()),'ms, step',seen.tick)
  assert.ok(seen.shared?.ready && seen.shared.painted)
  assert.equal(seen.shared.behind,0)
  assert.equal(seen.tick,(await a()).tick)
  assert.ok(seen.tick>=watch.tick)
  assert.equal(seen.seat,-1)
  assert.equal(seen.many,30)
  assert.equal(seen.own,-1)
  const old=seen.follow
  const right=await b('pad',5,15)
  assert.notEqual(right.follow,old)
  const left=await b('pad',5,14)
  assert.notEqual(left.follow,right.follow)
  const wanted=left.follow
  await b('pad',5,12)
  for(let j=0;j<5;j++)seen=await both()
  assert.equal(seen.seat,wanted)
  assert.equal((await a()).seat,-1)
  assert.ok((await a()).shared.names.includes(seen.name))
  assert.ok(seen.shared.names.includes(seen.name))
  let pick=await a('key',2,'KeyA')
  const first=pick.follow
  pick=await a('key',2,'KeyD')
  assert.notEqual(pick.follow,first)
  await a('pick',wanted)
  const taken=await a('key',2,'KeyW')
  assert.ok(taken.seat>=0 && taken.seat!==wanted)
  assert.equal((await b()).seat,wanted)
  await a('key',2,'Comma')
  assert.equal((await a()).seat,-1)
  await b('pad',56,15)
  for(let j=0;j<7;j++)seen=await both()
  assert.equal(seen.seat,-1)
  assert.equal(seen.active,true)
  for(let j=0;j<40 && (await a()).tick!==seen.tick;j++)seen=await b('frame',2)
  assert.equal(seen.tick,(await a()).tick)
  assert.equal(await a('read'),await b('read'))
  await b('close')
  await a('close')
})
