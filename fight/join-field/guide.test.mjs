import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

async function meet(t,options={},first=()=>{}){
  const a=await windowAt(t)
  await a('run',1)
  const url=await a('share')
  await a('pick',24)
  const keeper=await a('key',2,'KeyW')
  assert.equal(keeper.seat,24)
  const b=await windowAt(t,url,options)
  await first(b)
  async function together(n=1) {
    let guest
    while(n--){
      await a('frame',2)
      guest=await b('frame',2)
    }
    return guest
  }
  for(let i=0;i<60;i++)if((await together()).shared?.painted)break
  assert.ok((await b()).shared.painted)
  return {a,b,keeper,together}
}
test('Up pressed behind the glass is spent on release, even when the first look arrives under that thumb',async t=>{
  const {a,b,together}=await meet(t,{pad:true},async b=>{
    const state=await b('holdPad',1,12)
    assert.ok(state.covered)
  })
  await b('liftPad',2,12)
  const safe=await together(5)
  assert.equal(safe.seat,-1,'wait for a fresh press in sight of the field')
  assert.equal(safe.follow,24)
  await b('pad',2,12)
  assert.equal((await together(6)).seat,25)
  assert.equal(await b('read'),await a('read'))
})
test('watching a borrowed fighter tells me which free one Up can actually give me, including after the ordinary hint ends',async t=>{
  const {a,b,keeper,together}=await meet(t,{pad:true})
  await b('pad',2,13)
  await b('pad',2,15)
  await together(5)
  const first=await b('words'),next=(await b('players'))[25]
  assert.ok(first.how.includes(next.name),JSON.stringify(first))
  assert.match(first.how,/up/i)
  assert.ok(first.how.includes(keeper.name))
  await b('frame',620)
  await together(5)
  assert.ok((await b('words')).how.includes(next.name))
  await b('pad',2,12)
  const flying=await together(6)
  assert.equal(flying.name,next.name)
  assert.equal((await a()).seat,keeper.seat)
  assert.equal(await b('read'),await a('read'))
})
test('my phone names the free fighter beside Join, and changing focus changes that offer without making the choice',async t=>{
  const {b,together}=await meet(t,{phone:true,calm:true})
  await together(4)
  const players=await b('players')
  const first=await b('words')
  assert.ok(first.how.includes(players[25].name),JSON.stringify(first))
  assert.match(first.how,/Join/)
  await b('pick',10)
  await together(3)
  const again=await b('words')
  assert.ok(again.how.includes(players[10].name),JSON.stringify(again))
  assert.equal((await b()).seat,-1)
  await b('tap',1,'Join')
  const flying=await together(4)
  assert.equal(flying.seat,10)
  assert.doesNotMatch((await b('words')).how,/Join/)
})
