import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {serverAt} from './server.rig.mjs'
import {windowAt} from './page.rig.mjs'

// Let the owner admit guests but do not seal the first step until
// after their lenses have opened. The visitor has no private fight to
// grow or dress. The numbers must all come from the real match.
async function opening(t){
  const yard=await serverAt(t)
  const owner=await windowAt(t,yard.page,yard.window())
  await owner('run',2)
  const url=await owner('share')
  const come=async(phone=false)=>{
    const line=yard.window()
    const b=await windowAt(t,url,{...line.worker,phone,pad:true})
    let v=b.initial
    for(let j=0;j<50&&!v.shared;j++){await wait(3);v=await b('frame',1)}
    assert.ok(v.active&&v.covered&&v.shared&&!v.shared.owner&&!v.shared.ready)
    assert.equal(v.seat,-1)
    assert.equal(v.tick,undefined,'the visitor built a second, unseen match')
    assert.equal(v.own,undefined,'no private Chimera should ever be put into this field')
    assert.ok(v.buttons.includes('Leave')&&!v.buttons.includes('Join'))
    return b
  }
  return {owner,come}
}
test('a confirmed visitor waits for one real cast and takes a hand only on a fresh press',async t=>{
  const {owner,come}=await opening(t)
  const b=await come()
  await b('key',2,'KeyW')
  await b('holdPad',2,12)
  let here
  for(let i=0;i<160;i++){
    await owner('frame',1)
    await wait(5)
    here=await b('frame',2)
    if(here.shared?.painted)break
  }
  assert.ok(here.shared?.painted)
  assert.equal(here.many,30)
  assert.equal(here.own,-1)
  assert.equal(here.seat,-1)
  await b('liftPad',1,12)
  for(let i=0;i<4;i++){
    await owner('frame',1);await b('frame',1)
  }
  assert.equal((await b()).seat,-1)
  await b('pad',1,12)
  for(let i=0;i<8;i++){
    await owner('frame',1);await wait(3);await b('frame',2)
  }
  const goal=(await owner()).shared.step
  for(let i=0;i<50&&(await b()).shared.step<goal;i++){await wait(4);await b('frame',2)}
  assert.ok((await b()).seat>=0)
  assert.equal(await owner('read'),await b('read'))
})
test('the empty lens still offers the way home by touch, comma and the pad',async t=>{
  const {owner,come}=await opening(t)
  const leaves=[['tap',2,'Leave'],['key',1,'Comma'],['holdPad',65,15]]
  for(const args of leaves){
    const b=await come(args[0]==='tap')
    const v=await b(...args)
    assert.ok(!v.active)
    assert.equal(v.home,'http://127.0.0.1:9483/fight/?open')
    assert.equal((await b('frame',6)).tick,undefined)
  }
  assert.ok((await owner()).active)
  assert.equal((await owner()).many,30)
})
