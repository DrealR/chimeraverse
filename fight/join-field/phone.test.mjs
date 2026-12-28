import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'
import {invitation} from './invite.mjs'
const delay=n=>new Promise(f=>setTimeout(f,n))
test('a folded keeper keeps time, a quiet phone hands back its fighter and an ended link stays closed',async t=>{
  const a=await windowAt(t)
  assert.deepEqual(a.initial.buttons,['Share field'])
  await a('run',7)
  await a('tap',2,'Share field')
  const link=await a('link')
  assert.ok(invitation(link))
  const b=await windowAt(t,link,{phone:true,calm:true})
  assert.equal(b.initial.covered,true)
  const together=async n=>{let p;for(let k=0;k<n;k++){await a('frame',2);p=await b('frame',2)}return p}
  let seen
  for(let i=0;i<50;i++){
    seen=await together(1)
    if(seen.shared?.painted)break
  }
  assert.ok(seen.shared?.painted)
  assert.equal(seen.covered,false)
  assert.equal(seen.tier,'least','in a page without a helper the ready suits can fly straight away')
  assert.deepEqual(seen.buttons,['Leave','‹','›','Join'])
  const old=seen.follow
  seen=await b('tap',3,'‹')
  assert.notEqual(seen.follow,old)
  const left=seen.follow
  seen=await b('tap',3,'›')
  assert.notEqual(seen.follow,left)
  const wanted=seen.follow
  await b('tap',2,'Join')
  seen=await together(3)
  assert.equal(seen.seat,wanted)
  assert.deepEqual(seen.buttons,['Leave','Let go'])
  assert.ok((await a()).caption.includes(seen.name))
  const mark=await a('hide',true)
  for(let i=0;i<30 && (await a()).tick<=mark.tick;i++)await delay(50)
  assert.ok((await a('hide',false)).tick>mark.tick)
  await together(2)
  await b('hide',true)
  const away=await a('frame',42)
  assert.ok(away.caption.includes('away'),away.caption)
  await b('hide',false)
  seen=await together(12)
  assert.equal(seen.seat,wanted)
  assert.ok(!(await a()).caption.includes('away'))
  await b('tap',1,'Let go')
  seen=await together(3)
  assert.equal(seen.seat,-1)
  await a('tap',1,'End share')
  assert.equal((await a()).active,false)
  assert.equal((await a()).home,null)
  for(let i=0;i<40 && !(await b()).shared?.warning;i++)await delay(10)
  const closed=await b('frame',2)
  assert.match(closed.shared.warning,/closed/)
  assert.deepEqual(closed.buttons,['Leave'])
  assert.equal((await b('tap',1,'Leave')).active,false)
  assert.equal((await b()).home,'http://localhost/fight/?open')
  assert.equal((await b('frame',1)).tier,'phone','hand the previous view back to the town')
  await b('close');await a('close')
})
