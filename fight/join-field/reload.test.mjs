// Leave the old page behind. No object on either side of the socket
// migrates to the fresh page. It knows only its own tab's memory.
import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'
import {serverAt} from './server.rig.mjs'
import {invitation} from './invite.mjs'
const wait=ms=>new Promise(done=>setTimeout(done,ms))

test('a refresh inside a minute brings a standing fighter home to the same visiting tab',async t=>{
  const local=await serverAt(t)
  const a=await windowAt(t,local.page,local.window())
  await a('run',6)
  const url=await a('share')
  const {key}=invitation(url)
  const guest=(href,tab={})=>windowAt(t,href,{...local.window().worker,tab})
  async function move(b,n=1) {
    for(let j=0;j<n;j++){
      await b('frame',1);await wait(4);await a('frame',1)
    }
    const tick=(await a()).shared.step
    let p=await b()
    for(let i=0;i<100 && p.shared?.step<tick;i++){await wait(3);p=await b('frame',1)}
    return p
  }
  async function arrive(b){
    let p
    for(let n=0;n<130;n++){
      await a('frame',1);await wait(4)
      p=await b('frame',1)
      if(p.shared?.painted)break
    }
    assert.ok(p.shared?.painted,'the visitor reached the field')
    assert.equal(p.shared.firstStep,(await a()).shared.step,'the first drawing agrees')
    assert.ok(b.elapsed()<=5000,'five seconds to the first shared picture')
    return p
  }
  const b=await guest(url)
  await arrive(b)
  const chosen=24
  await b('pick',chosen)
  await b('key',1,'KeyW')
  const first=await move(b,8)
  assert.equal(first.seat,chosen)
  const prior=await b('tab')
  assert.equal(prior.href,local.page)
  assert.ok(!JSON.stringify(prior).includes(key),'nothing in the address, history or shelf during play')
  const reload=await b('unload')
  await wait(50)
  const away=await a('frame',45)
  assert.ok(away.caption.includes(first.name)&&away.caption.includes('away'),'the keeper lends the hand to its own mind')
  assert.equal((await a('players'))[chosen].out,false)
  assert.ok(!JSON.stringify(reload.state).includes(key))
  const c=await guest(reload.href,{...reload,type:'reload'})
  const again=await arrive(c)
  const ms=Math.round(c.elapsed())
  assert.equal(again.shared.owner,false)
  assert.equal(again.channels,0)
  const now=await move(c,12)
  assert.equal(now.seat,chosen)
  assert.equal(now.name,first.name)
  assert.equal(await a('read'),await c('read'))
  assert.ok(!JSON.stringify(await c('tab')).includes(key),'the new tab has spent the return')
  console.log('after refresh',ms,'ms at',again.shared.firstStep,first.name,'back at',now.tick)
  await c('key',1,'Comma')
  assert.equal((await move(c,7)).seat,-1)
  assert.ok(!JSON.stringify(await c('unload')).includes(key),'a deliberate release stays released')
  await a('close')
})
