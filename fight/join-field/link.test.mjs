// Full game server request, sealed field door and two actual play pages.
// The test replaces the forbidden TCP listener and browser socket only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'
import {invitation} from './invite.mjs'
import {serverAt} from './server.rig.mjs'

const wait=ms=>new Promise(f=>setTimeout(f,ms))
test('a link from the game server follows a running keeper, then gives the same fighter back',async t=>{
  const local=await serverAt(t)
  const p=local.window(),q=local.window()
  const a=await windowAt(t,local.page,p)
  assert.equal(local.posted(),0)
  assert.equal(a.initial.channels,0)
  await a('run',40)
  const watch=await a()
  assert.equal(watch.tick,4800)
  const url=await a('share')
  assert.equal(local.posted(),1)
  assert.equal(invitation(url)?.at,'127.0.0.1')
  assert.equal((await a()).shared.step,4800)
  await a('hide',true)
  const b=await windowAt(t,url,q)
  let f
  for(let j=0;j<400;j++){
    f=await b('frame',1)
    if(f.shared?.painted)break
    await wait(8)
  }
  const elapsed=b.elapsed(),owner=await a('hide',false)
  console.log('moving keeper, link to first drawing',Math.round(elapsed),'ms at',f.shared?.step,'keeper now',owner.shared.step)
  assert.ok(f.shared?.painted)
  assert.equal(f.channels,0)
  assert.equal(f.shared.owner,false)
  assert.equal(local.posted(),1)
  assert.ok(f.shared.step>watch.tick)
  assert.equal(f.shared.step,owner.shared.step,'the first drawing and the lone hidden keeper share one step')
  async function catchUp(){
    const goal=(await a()).shared.step
    let seen=await b()
    for(let k=0;k<120&&seen.shared.step<goal;k++){await wait(3);seen=await b('frame',1)}
    assert.equal(seen.shared.step,goal)
    assert.equal(await a('read'),await b('read'))
    return seen
  }
  await catchUp()
  const frame=async n=>{
    for(let j=0;j<n;j++){
      await b('frame',1)
      await wait(3)
      await a('frame',1)
    }
    return catchUp()
  }
  // Chai falls at this turn of the match. Use the same survivor as the
  // paired 60-second trial so that the return is actually exercised.
  const r=(await b('players'))[24]
  assert.equal(r.out,false)
  await b('pick',r.i)
  await b('key',1,'KeyW')
  const joined=await frame(6)
  assert.equal(joined.seat,r.i)
  assert.equal((await a()).caption,r.name)
  q.cut()
  await a('frame',39)
  const quiet=await a()
  console.log('line cut',r.name,'at',joined.shared.step,'now',quiet.shared.step,'caption',quiet.caption,'fell',(await a('players'))[r.i].out)
  assert.ok(quiet.caption.includes('away'))
  for(let n=0;n<80&&q.opens()<2;n++)await wait(10)
  assert.equal(q.opens(),2)
  const back=await frame(12)
  assert.equal(back.seat,r.i)
  assert.equal((await a()).caption,r.name)
  await b('key',1,'Comma')
  const released=await frame(6)
  assert.equal(released.seat,-1)
  await b('close');await a('close')
})
