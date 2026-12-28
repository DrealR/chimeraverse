// A slow, lone lens and a late second signal on a numbered line.
// The first request can already say what two real warm-ups just cost.
// Queue the second signal until after the picture to exercise that path.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
import {openPage} from '../fakepage.mjs'
import {localSockets} from './sockets.rig.mjs'
import {openRoom} from './room.mjs'
import {fieldDoor,invitation} from './invite.mjs'
import {fieldPage} from './page.mjs'
import {matchAt} from './field.mjs'
import {birth,openField} from './play.mjs'

async function until(check,why){
  for(let j=0;j<500;j++){
    if(check())return
    await pause(4)
  }
  assert.fail(why)
}
async function first(t,duration){
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const Socket=localSockets(t),was=globalThis.WebSocket
  const room=await openRoom()
  const url=new URL(room.link)
  Object.assign(location,{href:room.link,origin:url.origin,protocol:url.protocol,pathname:url.pathname})
  let now=15000,keeper,guest,followup
  t.mock.method(performance,'now',()=>now)
  globalThis.WebSocket=Socket
  const door=fieldDoor({...invitation(room.link),Socket,who:'keeper1',birth:birth(),say(k,v){
    if(k==='came')keeper.greet(v.who,true)
    if(k!=='seat')return
    const wire=door.way()
    const way={...wire,on:read=>wire.on(m=>{
      if(m.drawing===true)followup=()=>read(m)
      else read(m)
    })}
    keeper=openField({owner:true,id:'keeper1',now:()=>now,way})
  }})
  t.after(async()=>{
    guest?.close()
    keeper?.close()
    door.close()
    await room.close()
    screen.close()
    globalThis.WebSocket=was
  })
  await until(()=>keeper,'keeper at the numbered door')
  guest=fieldPage({game:{view:()=>({})},arrive(){},leave(){},join(){},release(){},follow(){}})
  guest.begin(matchAt(1,1),1)
  await until(()=>{keeper.flush();return guest.state?.ready},'first letter')
  for(let j=0;j<2;j++){
    guest.tick()
    assert.equal(guest.arriving,false)
    now+=duration
    guest.draw(true)
    now+=120
  }
  guest.tick()
  await until(()=>keeper.framing,'keeper offers the count')
  const n=keeper.field.n
  now+=42
  await until(()=>!guest.arriving,'visitor can draw')
  await until(()=>followup,'put the drawing acknowledgement aside')
  return {guest,keeper,n,wait:ms=>now+=ms,deliver:()=>followup()}
}

test('the first slow visitor keeps the offered step even if the drawing signal takes longer than the drawing',async t=>{
  const {guest,keeper,n,wait,deliver}=await first(t,85)
  wait(85)
  keeper.tick()
  guest.draw(true)
  assert.equal(guest.state.firstStep,n)
  assert.equal(keeper.field.n,n,'a lone lens lost the first count after only 127 ms')
  assert.equal(keeper.field.fingerprint(),guest.sum())
  deliver()
  wait(73)
  assert.ok(!keeper.framing,'the second signal cannot extend the 200 ms maximum')
  keeper.tick()
  assert.equal(keeper.field.n,n+1)
})
test('a quick lens that vanishes after the reply leaves the field moving after the usual 100 ms',async t=>{
  const {keeper,n,wait,deliver}=await first(t,12)
  wait(59)
  keeper.tick()
  assert.equal(keeper.field.n,n+1)
  deliver()
  assert.ok(!keeper.framing)
})
