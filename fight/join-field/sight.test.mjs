import '../first.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {openField} from './play.mjs'

// One of three simultaneous visitors reached the keeper 48 ms after
// asking. The reply took 31 ms. It came up for drawing 6 ms later.
function travel(t) {
  let ms=0
  const boxes=[[],[]],read=[]
  const end=(id,owner=false)=>openField({id,owner,now:()=>ms,way:{
    on:f=>read[+!owner]=f,send:m=>boxes[+owner].push(m),close(){}}})
  const send=i=>{while(boxes[i].length)read[i](boxes[i].shift())}
  const a=end('keeper1',true),b=end('person2')
  t.after(()=>{b.close();a.close()})
  send(0);send(1);send(0);a.flush();send(1)
  a.tick();a.flush();send(1);b.tick()
  assert.ok(b.ready)
  ms+=400
  return {a,b,send,wait:x=>ms+=x,boxes}
}
test('a slow visitor with a fresh reply can spend the remaining 163 ms drawing instead of making another round trip',t=>{
  const {a,b,send,wait,boxes}=travel(t)
  const n=a.field.n
  b.frame(true)
  wait(48);send(0)
  wait(31);send(1)
  wait(6)
  assert.ok(b.framed)
  assert.ok(b.currentFrame(),'this reply still has time on the original count')
  assert.equal(boxes[0].filter(m=>m.recheck!==undefined).length,0)
  assert.ok(b.showing(true))
  send(0)
  wait(105)
  a.tick()
  assert.equal(a.field.n,n)
  assert.equal(a.field.fingerprint(),b.field.fingerprint())
  wait(57)
  assert.ok(a.framing)
  wait(1)
  assert.ok(!a.framing)
})
test('a busy first drawing cannot borrow a third hundred milliseconds after the keeper has moved on',t=>{
  const {a,b,send,wait}=travel(t)
  b.frame(true);send(0);send(1)
  wait(201)
  a.tick();a.flush();send(1);b.tick()
  assert.ok(!b.currentFrame())
  send(0);send(1)
  assert.ok(!a.framing)
  assert.ok(b.currentFrame())
  assert.equal(a.field.n,b.field.n)
})
