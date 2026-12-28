import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {windowAt} from './page.rig.mjs'
import {invitation} from './invite.mjs'
import {serverAt} from './server.rig.mjs'

test('a forty-second invitation follows the live keeper and brings the same hand back through the door',async t=>{
  const local=await serverAt(t),p=local.window(),q=local.window()
  const a=await windowAt(t,local.page,p)
  await a('run',40)
  assert.equal(local.posted(),0)
  assert.equal((await a()).tick,4800)
  const link=await a('share')
  assert.equal(invitation(link).at,'127.0.0.1')
  assert.equal((await a()).shared.step,4800)
  await a('hide',true)
  const b=await windowAt(t,link,{...q.worker,pad:true})
  let seen
  for(let attempts=0;attempts<400;attempts++){
    seen=await b('frame',1)
    if(seen.shared?.painted)break
    await wait(8)
  }
  const keeper=await a('hide',false)
  assert.ok(seen.shared?.painted)
  assert.equal(keeper.shared.step,seen.shared.step)
  assert.ok(seen.shared.step>4800)
  assert.equal(seen.shared.owner,false)
  assert.equal(seen.seat,-1)
  assert.equal(keeper.channels+seen.channels,0)
  assert.equal(local.posted(),1)
  assert.equal(q.opens(),1)
  const crew=await b('players'),fallen=crew.find(f=>f.out)
  const who=crew.find(f=>!f.out&&!keeper.shared.names.includes(f.name))
  assert.ok(fallen,'a fighter has fallen before first sight')
  assert.ok(who,'a standing fighter is free at first sight')
  assert.equal(fallen.out,true)
  assert.equal(who.out,false)
  console.log('First sight',seen.shared.step,'after',Math.round(b.elapsed()),'ms,',fallen.name,'out,',who.name,'up')

  async function across(n){
    for(let i=0;i<n;i++){
      await b('frame',1)
      await wait(3)
      await a('frame',1)
    }
    const step=(await a()).shared.step
    let state=await b()
    for(let i=0;i<120&&state.shared.step<step;i++){
      await wait(3)
      state=await b('frame',1)
    }
    assert.equal(state.shared.step,step)
    assert.equal(await b('read'),await a('read'))
    return state
  }
  await across(0)
  await b('pick',who.i)
  await b('pad',2,12)
  const joined=await across(6)
  assert.equal(joined.seat,who.i)
  assert.equal((await a()).caption,who.name)
  q.cut()
  const alone=await a('frame',39)
  assert.ok(alone.caption.includes('away'))
  assert.equal((await a('players'))[who.i].out,false)
  for(let n=0;n<80&&q.opens()<2;n++)await wait(10)
  assert.equal(q.opens(),2)
  const back=await across(12)
  assert.equal(back.seat,who.i)
  assert.equal(back.name,who.name)
  assert.equal((await a()).caption,who.name)
  console.log('Joined',joined.tick,'away',alone.tick,'back',back.tick,back.name,await b('read'))
  await b('key',1,'Comma')
  assert.equal((await across(6)).seat,-1)
  assert.equal(local.posted(),1)
  await b('close')
  await a('close')
})
