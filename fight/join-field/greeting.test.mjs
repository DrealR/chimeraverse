import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {openRoom} from './room.mjs'
import {localSockets} from './sockets.rig.mjs'
import {fieldDoor,invitation} from './invite.mjs'
import {openField,birth} from './play.mjs'
import {approach} from './approach.mjs'
import {matchAt} from './field.mjs'
import {fieldPage} from './page.mjs'

const wait=ms=>new Promise(f=>setTimeout(f,ms))
async function until(f,why) {
  for(let j=0;j<120&&!f();j++)await wait(5)
  assert.ok(f(),why)
}

test('the keeper greets just the admitted visitor while their page is still loading and waits for an actual request',async t=>{
  const view=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const game='http://127.0.0.1:9483/fight/?open&field=30&watch'
  Object.assign(location,{origin:new URL(game).origin,protocol:'http:',pathname:'/fight/',href:game})
  const Socket=localSockets(t),original=globalThis.WebSocket
  globalThis.WebSocket=Socket
  const room=await openRoom({game})
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>({link:room.link})}))
  const keeper=fieldPage({game:{view(){return {}}},arrive(){},leave(){},join(){},release(){},follow(){}})
  const doors=[]
  t.after(async()=>{
    for(const door of doors)door.close()
    keeper.close()
    await room.close()
    view.close()
    globalThis.WebSocket=original
  })
  const match=matchAt(1,1,'OnlyHere')
  keeper.begin(match,1)
  for(let j=0;j<14;j++)match.step()
  assert.equal(await keeper.share(),room.link)
  async function silent(who){
    const mail=[]
    const door=fieldDoor({...invitation(room.link),who,Socket,birth:birth()})
    doors.push(door)
    const way=door.way()
    way.on(m=>mail.push(m))
    await until(()=>door.state()==='in','the door admitted '+who)
    await until(()=>mail.some(m=>m.k==='here'),'the window gets an offer before asking who is there')
    const pair=mail.filter(m=>m.k==='here')
    assert.equal(pair.length,1)
    const [offer]=pair
    assert.equal(offer.to,who)
    assert.equal(offer.n,keeper.state.step)
    assert.equal(offer.line.length,1)
    assert.equal(offer.birth,birth())
    assert.equal(offer.w,'w'+offer.id)
    return {mail,way,offer}
  }
  const first=await silent('guest01')
  keeper.tick(null);keeper.flush()
  const second=await silent('guest02')
  assert.equal(first.mail.filter(m=>m.k==='here').length,1)
  assert.deepEqual(keeper.state.names,[])
  assert.equal(keeper.state.step,15)
  for(const w of [first,second])assert.ok(!w.mail.some(m=>m.k==='copy'))
  // The normal greeting and request remain valid for slow or lost offers.
  const id='guest02',w=second.offer.w
  second.way.send({id,w,k:'hello'})
  second.way.send({id,w,birth:birth(),k:'ask'})
  await until(()=>{keeper.flush();return second.mail.some(m=>m.k==='copy')},'the addressed copy arrives')
  assert.ok(!first.mail.some(m=>m.k==='copy'))
  assert.equal(second.mail.filter(m=>m.k==='copy').length,1)
  assert.deepEqual(keeper.state.names,[])
})

test('a numbered visit can ask the confirmed keeper for the field before the first page or offer arrives',async t=>{
  const Socket=localSockets(t)
  const room=await openRoom()
  const info=invitation(room.link)
  const door=fieldDoor({...info,Socket,who:'keeper1',birth:birth()})
  let entrance,owner
  t.after(async()=>{entrance?.room?.close();entrance?.door.close();owner?.close();door.close();await room.close()})
  await until(()=>door.state()==='in','owner admitted')
  const letters=[],sent=[],way=door.way()
  owner=openField({owner:true,id:'keeper1',now:()=>performance.now(),
    way:{...way,on:f=>way.on(m=>{letters.push(m.k);f(m)}),send:m=>{
      sent.push(m.k)
      if(m.k!=='here')way.send(m)
    }}})
  for(let i=0;i<12;i++)owner.tick()
  owner.flush()
  entrance=approach(info,'guest01',Socket)
  await until(()=>{owner.flush();return entrance.room?.ready},'an admitted window needs no separate search for the keeper')
  assert.equal(letters[0],'ask')
  assert.equal(sent.filter(k=>k==='copy').length,1)
  assert.equal(entrance.room.field.fingerprint(),owner.field.fingerprint())
  assert.equal(entrance.room.seat,-1)
  assert.equal(entrance.room.field.n,12)
  assert.equal(owner.field.places.size,0)
})

test('before painting the walls, a direct page gives the knock and the sealed request a turn',async t=>{
  const {beforePaint}=await import('./page.mjs')
  const Socket=localSockets(t),sent=[]
  const room=await openRoom()
  const info=invitation(room.link)
  const keeper=fieldDoor({...info,Socket,who:'keeper1',birth:birth()})
  let visitor
  t.after(async()=>{visitor?.room?.close();visitor?.door.close();keeper.close();await room.close()})
  await until(()=>keeper.state()==='in','the keeper is ready')
  class Guest extends Socket {
    send(b){sent.push(b.byteLength);super.send(b)}
  }
  visitor=approach(info,'guest01',Guest)
  await beforePaint(visitor)
  assert.equal(visitor.door.state(),'in')
  assert.equal(sent.length,2,'the knock and the request both left while the lens was still free')
  assert.ok(visitor.room&&!visitor.room.ready,'there is no wait for a reply')
})

test('a quiet door has a short head start and a solo page has no wait',async()=>{
  const {beforePaint}=await import('./page.mjs')
  let ticks=0
  const turn=async()=>{ticks++},clock=()=>ticks*3
  await beforePaint(null,turn,clock)
  await beforePaint({door:{state:()=>'shut'}},turn,clock)
  assert.equal(ticks,0)
  await beforePaint({door:{state:()=>'going'}},turn,clock)
  assert.ok(ticks>0&&ticks<=32)
})
