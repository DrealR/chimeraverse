// The keeper deliberately holds still while the visitor changes their mind.
// These are the ordinary two game pages with their own presses and cameras.
import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

async function visit(t,options={},onWay=()=>{}){
  const a=await windowAt(t)
  await a('run',1)
  const url=await a('share')
  const b=await windowAt(t,url,options)
  assert.ok(b.initial.covered)
  await onWay(b)
  const both=async(n=1)=>{
    let p
    while(n--){
      await a('frame',2)
      p=await b('frame',2)
    }
    return p
  }
  for(let i=0;i<60;i++)if((await both()).shared?.painted)break
  assert.ok((await b()).shared?.painted)
  await both(4)
  const watching=async()=>{
    const p=await both(8)
    assert.ok(p.active,'still at the fight')
    assert.equal(p.home,null)
    assert.equal(p.seat,-1,'no surprise hand on the next step')
    assert.deepEqual((await a()).shared.names,[])
    assert.equal(await b('read'),await a('read'))
  }
  return {a,b,both,watching}
}

test('comma while a hand is on its way cancels the request and leaves the visitor watching',async t=>{
  const {b,both,watching}=await visit(t)
  const pending=await b('key',2,'KeyW')
  assert.equal(pending.seat,-1)
  const stay=await b('key',1,'Comma')
  assert.ok(stay.active,'comma must not send a waiting hand home')
  await watching()
  await b('key',1,'KeyW')
  assert.ok((await both(4)).seat>=0)
  await b('key',1,'Comma')
  await watching()
  assert.equal((await b('key',1,'Comma')).active,false,'a settled spectator can still leave')
})
test('a phone offers Let go immediately, while the keeper is still deciding',async t=>{
  const {b,watching}=await visit(t,{phone:true,calm:true})
  const wait=await b('tap',2,'Join')
  assert.equal(wait.seat,-1)
  assert.deepEqual(wait.buttons,['Leave','Let go'])
  assert.match(wait.caption,/Asking|Waiting/i)
  await b('tap',1,'Let go')
  await watching()
})
test('holding right before the keeper answers Up does not leave the field',async t=>{
  const {b,watching}=await visit(t,{pad:true})
  const wait=await b('pad',3,12)
  assert.equal(wait.seat,-1)
  assert.ok((await b('pad',48,15)).active,'stay for the answer')
  await watching()
})
test('a W press behind the glass cannot take a fighter before the first look',async t=>{
  const {b,both,watching}=await visit(t,{},async b=>{
    const hidden=await b('key',2,'KeyW')
    assert.ok(hidden.covered)
  })
  await watching()
  await b('key',2,'KeyW')
  assert.ok((await both(5)).seat>=0,'the first deliberate join is still heard')
})
