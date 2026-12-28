import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
import {HUSH} from '../one-world/door.page.mjs'
import {invitation,fieldDoor} from './invite.mjs'
import {birth,openField} from './play.mjs'
import {newField} from './field.mjs'
import {openRoom} from './room.mjs'
import {localSockets} from './sockets.rig.mjs'

// The event loop has been occupied for a beat. The field's last
// sealed piece is already in hand. Delay only the local reading.
async function until(check){
  for(let j=0;j<400&&!check();j++)await pause(5)
  assert.ok(check())
}
async function visit(t){
  let time=0,look,reading=false,release,guest,door
  const now=()=>time,Socket=localSockets(t),room=await openRoom()
  const info={...invitation(room.link),birth:birth(),now,Socket}
  const house=fieldDoor({...info,who:'keeper1'})
  const gate=new Promise(resolve=>{release=resolve})
  const Unpack=globalThis.DecompressionStream
  t.after(async()=>{
    release();globalThis.DecompressionStream=Unpack
    guest?.close();door?.close();house.close();await room.close()
  })
  await until(()=>house.state()==='in')
  door=fieldDoor({...info,who:'guest01',
    later(fn,ms){if(ms===1000)look=fn;return fn},stop(){}})
  await until(()=>door.state()==='in')
  const way=door.way()
  guest=openField({id:'guest01',admitted:'keeper1',now,way})
  const field=newField()
  async function crossing(){
    globalThis.DecompressionStream=class{
      constructor(format){
        const stream=new Unpack(format)
        this.writable=stream.writable
        this.readable=stream.readable.pipeThrough(new TransformStream({
          async transform(chunk,out){reading=true;await gate;out.enqueue(chunk)}
        }))
      }
    }
    house.way().send({k:'copy',w:'wkeeper1',id:'keeper1',to:'guest01',r:1,b:0,n:0,
      line:[['keeper1',0]],...field.copy()})
    await until(()=>reading)
    assert.ok(way.receiving())
  }
  return {guest,field,release,crossing,at(ms){time=ms;look();return door.state()}}
}
test('checking the line during a slow local read cannot throw away the field after its last sealed piece',async t=>{
  const {guest,field,release,crossing,at}=await visit(t)
  await crossing()
  assert.equal(at(HUSH+10),'in')
  release()
  await until(()=>guest.ready)
  assert.equal(guest.field.fingerprint(),field.fingerprint())
  assert.equal(at(HUSH+20),'slow','the ordinary quiet-line rule resumes on completion')
})
test('a silent line with no copy still reconnects after one missed interval',async t=>{
  const {at}=await visit(t)
  assert.equal(at(HUSH+1),'slow')
})
test('a reader that never finishes cannot hide a real loss beyond a second interval',async t=>{
  const {crossing,at}=await visit(t)
  await crossing()
  assert.equal(at(HUSH+5),'in')
  assert.equal(at(2*HUSH+1),'slow')
})
