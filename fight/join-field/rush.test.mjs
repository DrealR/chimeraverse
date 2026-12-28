import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {openField,birth} from './play.mjs'
import {openRoom} from './room.mjs'
import {matchAt} from './field.mjs'
import {fieldPage} from './page.mjs'
import {fieldDoor,invitation} from './invite.mjs'
import {localSockets} from './sockets.rig.mjs'

test('a slow warm-up can use the remaining time for the first picture, never a second wait',t=>{
  let ms=0
  const mail=[],ears=[]
  const make=(id,owner=false)=>openField({owner,id,now:()=>ms,way:{
    on:f=>ears[+!owner]=f,send:m=>mail.push([+owner,m]),close(){}}})
  const deliver=()=>{for(let m; (m=mail.shift());)ears[m[0]](m[1])}
  const a=make('keeper1',true),b=make('guest01')
  t.after(()=>{b.close();a.close()})
  deliver();a.flush();deliver()
  ms=220
  a.tick();a.flush();deliver();b.tick()
  const at=b.field.n
  b.frame();deliver()
  assert.equal(a.field.n,at)
  assert.ok(b.framed)
  ms+=14
  assert.ok(b.showing(true))
  deliver()
  ms+=120
  assert.ok(a.framing,'a first drawing that takes over 100 ms can still meet its step')
  a.tick()
  assert.equal(a.field.n,at)
  assert.ok(!b.showing(true))
  mail.push([0,{k:'alive',w:'wkeeper1',id:b.id,n:at,drawing:true,slow:true}])
  deliver()
  ms=420
  assert.ok(!a.framing,'the absolute limit is still 200 ms')
  a.tick();a.flush();deliver();b.tick()
  assert.equal(a.field.n,at+1)
  assert.equal(a.field.fingerprint(),b.field.fingerprint())
  b.frame();deliver()
  assert.ok(!a.framing)
})

const wait=ms=>new Promise(f=>setTimeout(f,ms))
async function until(f,why){
  for(let i=0;i<200&&!f();i++)await wait(5)
  assert.ok(f(),why)
}

test('a burst of pictures before the page can yield does not put sixteen letters ahead of the next release',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const game='http://127.0.0.1:9483/fight/?open&field=30&watch'
  Object.assign(location,{origin:new URL(game).origin,protocol:'http:',pathname:'/fight/',href:game})
  const Socket=localSockets(t),old=globalThis.WebSocket
  globalThis.WebSocket=Socket
  const host=await openRoom({game})
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>({link:host.link})}))
  const a=fieldPage({game:{view(){return {}}},arrive(){},leave(){},join(){},release(){},follow(){}})
  let door,b
  t.after(async()=>{b?.close();door?.close();a.close();await host.close();globalThis.WebSocket=old;screen.close()})
  a.begin(matchAt(1,1,'OnlyHere'),1)
  const id='guest01',link=await a.share()
  door=fieldDoor({...invitation(link),who:id,birth:birth(),Socket})
  await until(()=>door.state()==='in','room opens')
  const way=door.way(),letters=[]
  b=openField({id,now:()=>performance.now(),way:{...way,on:f=>way.on(m=>{
    if(m.k==='steps')letters.push([m.at,m.list.length])
    f(m)
  })}})
  await until(()=>{a.flush();return b.ready},'visitor sees the field')
  function frame(){a.tick();a.tick();a.flush()}
  const arrive=async n=>{
    await until(()=>b.peer.high()===n,'all orders up to '+n+' reach the receiver')
    while(b.peer.behind())b.tick()
    assert.equal(b.field.n,n)
    assert.equal(b.field.fingerprint(),a.sum())
  }
  frame()
  await arrive(2)
  assert.ok(a.take(24))
  letters.length=0
  for(let i=0;i<16;i++)frame()
  await arrive(34)
  assert.ok(letters.length<=2,'heard '+letters.length+' separate messages before release')
  assert.equal(letters[0][0],3)
  assert.equal(letters.reduce((n,q)=>n+q[1],0),32)
  assert.equal(a.state.names[0],'Cobalt II')
  assert.ok(a.release())
  frame()
  await arrive(36)
  assert.deepEqual(a.state.names,[])
  assert.equal(b.field.places.size,0)
  // Long manual runs also stay in order across comparisons and flushes.
  for(let i=0;i<132;i++)frame()
  await arrive(300)
})
