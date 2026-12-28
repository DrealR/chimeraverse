import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {windowAt} from './page.rig.mjs'
import {invite,windows} from './invite.mjs'
import {fieldPage} from './page.mjs'
import {matchAt} from './field.mjs'
import {openField} from './play.mjs'

const url='http://127.0.0.1:9483/fight/?open&field=30&watch',key='h'.repeat(22)
test('the visitor keeps the home path separate even when clearing the visiting memory',async t=>{
  const b=await windowAt(t,invite(url,{key}))
  assert.equal(await b('forget'),'home')
  await b('close')
})

test('a slow trip home cannot wake an empty private town behind the invitation',async t=>{
  const b=await windowAt(t,invite(url,{key}))
  const home=await b('town')
  const v=await b('tap',1,'Leave')
  assert.equal(v.active,false)
  assert.equal(v.home,'http://127.0.0.1:9483/fight/?open')
  await b('frame',20)
  assert.deepEqual(await b('town'),home)
  await b('close')
})

for(const phone of [true,false])test('the whole street is ready in the first picture on '+(phone?'a phone':'a wide screen'),async t=>{
  const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>performance.now()})
  t.after(()=>a.close())
  const b=await windowAt(t,invite(url,{key}),{phone,calm:phone})
  let v
  for(let i=0;i<120&&!v?.shared?.painted;i++){
    a.tick();a.tick();a.flush()
    await new Promise(f=>setTimeout(f,5))
    v=await b('frame',1)
  }
  assert.ok(v?.shared?.painted)
  assert.equal(v.shared.firstStep,a.field.n)
  assert.equal(await b('read'),a.field.fingerprint())
  const {faces,wait}=await b('walls')
  console.log(phone?'phone':'wide','first picture at',v.shared.firstStep,'faces',faces,'parts waiting',wait)
  assert.ok(faces>0)
  assert.equal(wait,0,'the first street has finished arriving')
  await b('close')
})

test('a visitor uses the field ground without tracing footpaths in empty private towns',async t=>{
  const b=await windowAt(t,invite(url,{key}))
  const towns=await b('paths')
  assert.ok(towns.length>1)
  assert.deepEqual(towns,towns.map(()=>false))
  assert.equal((await b('frame',1)).many,30)
  await b('close')
  const a=await windowAt(t,url)
  assert.ok((await a('paths')).every(Boolean),'private towns still have their footpaths')
  await a('close')
})

test('an invited eye starts fitting its metal while waiting and an ordinary watch does not',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  let opened=0,waiting
  t.after(()=>{waiting?.close();screen.close()})
  const gl={createVertexArray(){},canvas:{addEventListener(kind){
    if(kind==='webglcontextrestored')opened++
  }},isContextLost:()=>true}
  const game={view:()=>({gl})}
  location.href=url
  fieldPage({game}).close()
  assert.equal(opened,0)
  location.href=invite(url,{key})
  waiting=fieldPage({game})
  assert.equal(opened,1,'one set of Harbor bodies should already be on the way')
  const {metal}=await import('../games/harbor/metal.mjs')
  metal(gl)
  assert.equal(opened,1,'the stage uses that same set')
})

test('a direct visit spends no time starting an unseen fight back home',async t=>{
  const b=await windowAt(t,invite(url,{key}))
  assert.ok(b.initial.active&&b.initial.covered)
  const home=await b('town')
  assert.ok(home.length>0)
  assert.deepEqual(home,home.map(()=>0))
  await b('frame',6)
  assert.deepEqual(await b('town'),home)
  await b('close')
})

test('a long trip leaves time for the second drawing even when the daylight is slow',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{href:invite(url,{key}),origin:new URL(url).origin,pathname:'/fight/',protocol:'http:'})
  let ms=11000
  t.mock.method(performance,'now',()=>ms)
  const owner=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  const guest=fieldPage({game:{view(){return {outdoors:{lit:()=>false}}}},
    arrive(){},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{guest.close();owner.close();screen.close()})
  guest.begin(matchAt(1,1),1)
  for(let n=0;n<100&&!guest.state?.ready;n++){
    owner.flush()
    await new Promise(f=>setTimeout(f,5))
  }
  assert.ok(guest.state?.ready)
  ms+=3200
  guest.tick()
  assert.equal(guest.arriving,false,'first drawing begins under cover')
  guest.draw(true)
  ms+=110
  guest.tick()
  assert.ok(guest.arriving,'still give the city its chance to light up')
  ms+=90
  guest.tick()
  assert.equal(guest.arriving,false,'start warming the second drawing')
  guest.draw(true)
  assert.equal(guest.state.painted,false,'a warmed picture is not the shared one')
})

test('the first full light can warm the district before asking the keeper to hold a step',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{href:invite(url,{key}),origin:new URL(url).origin,pathname:'/fight/',protocol:'http:'})
  let ms=13000,lit=false
  t.mock.method(performance,'now',()=>ms)
  const owner=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  const guest=fieldPage({game:{view(){return {outdoors:{lit:()=>lit}}}},
    arrive(){},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{guest.close();owner.close();screen.close()})
  guest.begin(matchAt(1,1),1)
  for(let n=0;n<100&&!guest.state?.ready;n++){
    owner.flush()
    await new Promise(f=>setTimeout(f,5))
  }
  assert.ok(guest.state?.ready)
  ms+=3100
  for(let i=0;i<2;i++){
    guest.tick()
    assert.equal(guest.arriving,false,'ordinary warm-up under the open sky')
    ms+=80
    guest.draw(true)
    ms+=190
  }
  lit=true
  guest.tick()
  assert.equal(guest.arriving,false,'prepare the newly lit city under cover')
  ms+=260
  guest.draw(true)
  assert.equal(guest.state.painted,false)
  await new Promise(f=>setTimeout(f,10))
  assert.ok(!owner.framing,'the keeper has not waited for the city lights')
  ms+=100
  guest.tick()
  for(let i=0;i<100&&!owner.framing;i++)await new Promise(f=>setTimeout(f,5))
  assert.ok(owner.framing,'only the final drawing requests a common step')
  for(let i=0;i<100&&guest.arriving;i++)await new Promise(f=>setTimeout(f,5))
  assert.equal(guest.arriving,false)
  guest.draw(true)
  assert.ok(guest.state.painted)
  assert.equal(owner.field.n,guest.state.firstStep)
})

test('if the light arrives during the last handshake the first view keeps its warmed sky for that picture only',async t=>{
  const {makeOutdoors,dawn,forget}=await import('../outdoors.mjs')
  const {makeDaylight}=await import('../daylight.mjs')
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{href:invite(url,{key}),origin:new URL(url).origin,pathname:'/fight/',protocol:'http:'})
  const original=globalThis.Worker
  let ms=16000,grid,light,sky
  const clock=t.mock.method(performance,'now',()=>ms)
  globalThis.Worker=class {
    postMessage(q){
      if(!q.cells)return
      sky=q.sky
      const day=makeDaylight(q,{sky,look:q.look,rounds:q.rounds,disc:q.disc}).keep()
      light=()=>this.onmessage({data:{id:q.id,day,done:true}})
    }
  }
  const outdoors=makeOutdoors(screen.gl)
  const owner=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  const guest=fieldPage({game:{view:()=>({outdoors})},arrive(f){grid=f.match.s.grid;dawn(grid,0)},
    leave(){},join(){},release(){},follow(){}})
  t.after(()=>{guest.close();owner.close();forget(grid);globalThis.Worker=original;screen.close()})
  guest.begin(matchAt(1,1),1)
  for(let i=0;i<100&&!guest.state?.ready;i++){
    owner.flush()
    await new Promise(f=>setTimeout(f,5))
  }
  assert.ok(guest.state.ready&&light)
  const show=()=>outdoors.begin({grid,world:0,show:true,eye:[0,1600,0],apart:true,time:0,sky})
  ms+=3200
  for(let i=0;i<2;i++){
    guest.tick()
    assert.equal(guest.arriving,false)
    show()
    assert.equal(outdoors.ready,false,'still under the open sky')
    ms+=80
    guest.draw(true)
    ms+=190
  }
  guest.tick()
  for(let i=0;i<100&&!owner.framing;i++)await new Promise(f=>setTimeout(f,5))
  assert.ok(owner.framing,'the keeper agreed to hold one step')
  light()
  assert.ok(outdoors.lit(grid),'the full light just arrived')
  for(let i=0;i<100&&guest.arriving;i++)await new Promise(f=>setTimeout(f,5))
  assert.equal(guest.arriving,false)
  clock.mock.restore()
  show()
  assert.equal(outdoors.ready,false,'do not put the new light on the card during this one drawing')
  guest.draw(true)
  assert.ok(guest.state.painted)
  assert.equal(owner.field.n,guest.state.firstStep)
  await Promise.resolve()
  show()
  assert.ok(outdoors.ready,'the next picture uses the actual light')
})

test('a page delayed after its warm-up asks for the new count and opens only there',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{href:invite(url,{key}),origin:new URL(url).origin,pathname:'/fight/',protocol:'http:'})
  let ms=21000
  t.mock.method(performance,'now',()=>ms)
  const owner=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  const guest=fieldPage({game:{view:()=>({})},arrive(){},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{guest.close();owner.close();screen.close()})
  const until=async(check,why)=>{
    for(let i=0;i<120&&!check();i++)await new Promise(f=>setTimeout(f,5))
    assert.ok(check(),why)
  }
  guest.begin(matchAt(1,1),1)
  await until(()=>{owner.flush();return guest.state?.ready},'field arrived')
  for(let i=0;i<2;i++){
    guest.tick()
    assert.equal(guest.arriving,false)
    ms+=70
    guest.draw(true)
    ms+=160
  }
  guest.tick()
  await until(()=>owner.framing,'keeper answers the warmed page')
  const n=owner.field.n
  ms+=211
  assert.ok(!owner.framing,'the first count expired')
  for(let i=0;i<4;i++)owner.tick()
  owner.flush()
  await until(()=>guest.state.behind===4,'the page woke four steps late')
  assert.equal(guest.state.painted,false)
  guest.tick()
  assert.equal(guest.state.step,n+4)
  assert.ok(guest.arriving,'still covered while asking for a fresh count')
  await until(()=>owner.framing,'keeper shares the new step')
  await until(()=>!guest.arriving,'fresh drawing is ready')
  guest.draw(true)
  assert.equal(guest.state.firstStep,n+4)
  assert.equal(guest.state.firstStep,owner.field.n)
  assert.equal(guest.sum(),owner.field.fingerprint())
  guest.tick()
  await until(()=>!owner.framing,'the page acknowledged that step')
})
