import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

// Stand in the field rather than setting a hand in the match for the test.
async function visit(t,device={}){
  const a=await windowAt(t)
  await a('run',1)
  const url=await a('share')
  await a('pick',24)
  const owner=await a('key',1,'KeyW')
  assert.equal(owner.seat,24)
  const b=await windowAt(t,url,device)
  const both=async(n=1)=>{
    let p
    for(let i=0;i<n;i++){
      await a('frame',2)
      p=await b('frame',2)
    }
    return p
  }
  let first
  for(let i=0;i<70;i++){
    first=await both()
    if(first.shared?.painted)break
  }
  assert.ok(first.shared?.painted)
  assert.equal(first.seat,-1)
  assert.deepEqual(first.shared.names,[owner.name])
  assert.equal(first.tick,(await a()).tick)
  return {a,b,owner,first,both}
}
test('a friend already flying is in the first picture and a deliberate follow lasts beyond the director’s turn',async t=>{
  const {a,b,owner,first,both}=await visit(t)
  assert.equal(first.follow,owner.seat,'let me see my friend first')
  assert.equal((await b('key',1,'KeyS')).follow,-1)
  const right=await b('key',1,'KeyD')
  assert.equal(right.follow,owner.seat)
  const watch=await b('frame',770)
  assert.equal(watch.follow,owner.seat,'no cut to an unrelated fight after twelve seconds')
  assert.equal(watch.seat,-1)
  const other=await b('key',1,'KeyA')
  assert.notEqual(other.follow,owner.seat,'a choice to move on still wins')
  assert.equal((await a()).seat,owner.seat)
  await both(3)
  assert.equal(await b('read'),await a('read'))
})
test('only from the wide view do the pad arrows find the live hand before a stranger',async t=>{
  const {a,b,owner}=await visit(t,{pad:true})
  for(const button of [14,15]){
    assert.equal((await b('pad',3,13)).follow,-1)
    assert.equal((await b('pad',3,button)).follow,owner.seat,'follow a hand from above')
    assert.notEqual((await b('pad',3,button)).follow,owner.seat,'follow a neighbour from nearby')
  }
  assert.equal((await b()).seat,-1)
  assert.equal((await a()).seat,owner.seat)
})
test('a touch on a friend’s silhouette follows, never takes, and disappears when they let go',async t=>{
  const {a,b,owner,both}=await visit(t,{phone:true,calm:true})
  await b('tap',2,'‹')
  const near=await b()
  assert.notEqual(near.follow,owner.seat)
  assert.ok(near.buttons.includes(owner.name),'the name is an action for a watching friend')
  const chosen=await b('tap',1,owner.name)
  assert.equal(chosen.follow,owner.seat)
  assert.equal(chosen.seat,-1)
  assert.equal((await a()).seat,owner.seat)
  assert.equal((await b('tap',1,owner.name)).follow,-1,'tap again for the wide look')
  await a('key',1,'Comma')
  const quiet=await both(5)
  assert.equal(quiet.seat,-1)
  assert.ok(!quiet.buttons.includes(owner.name))
  assert.equal(await b('read'),await a('read'))
})
