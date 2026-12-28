import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

// Tick the door on either side of eight seconds. The real numbered
// reader reports a recently accepted piece or a pending unpack.
// An offer, a heartbeat or a repeated count does not qualify.
function doors(t){
  let time=0,reading=false,shut=0,waiting,atHome,away
  const notices=[],post=[],host=[]
  const now=()=>time
  const a=openField({id:'keeper1',now,owner:true,way:{
    on:f=>atHome=f,send:m=>{host.push(m);if(m.k==='copy')waiting=m;else away?.(m)},close(){}}})
  const b=openField({id:'visitor2',now,admitted:'keeper1',way:{
    on:f=>away=f,receiving:()=>reading,send:m=>{post.push(m);atHome(m)},close(){shut++}},
    say:(...m)=>notices.push(m[0])})
  t.after(()=>{a.close();b.close()})
  a.flush()
  assert.ok(waiting)
  return {a,b,notices,post,host,finish(){reading=false;away(waiting)},
    step(n,active=true){time=n;reading=active;b.tick()},
    closed:()=>shut}
}
test('at eight seconds a copy already crossing can finish and the visitor can see the delay',t=>{
  const {a,b,step,finish,closed,post,notices}=doors(t)
  step(4900)
  assert.ok(!notices.includes('reading'),'the ordinary crossing is quiet')
  for(const ms of [5500,7975,8080,8340,8770])step(ms)
  assert.equal(closed(),0,'do not lose the copy on its way into the room')
  assert.equal(notices.filter(k=>k==='reading').length,1)
  assert.equal(post.filter(m=>m.k==='ask').length,1)
  assert.ok(!b.ready&&!b.take(1))
  finish()
  step(8800,false)
  assert.equal(b.ready,true)
  assert.equal(notices.at(-1),'in')
  assert.equal(b.field.fingerprint(),a.field.fingerprint())
})
test('the extra chance ends if the copy stops, and even a stuck reader has a hard end',t=>{
  for(const moving of [true,false]){
    const {step,closed,finish,b,notices}=doors(t)
    step(7900)
    step(8100)
    assert.equal(closed(),0)
    step(moving?12001:8200,moving)
    assert.equal(closed(),1)
    assert.ok(notices.includes('nobody'))
    finish()
    assert.equal(b.field,null)
    assert.ok(!b.ready&&!b.take(2))
  }
})
test('a guest can leave during a slow crossing and a late copy cannot take them back',t=>{
  const {b,step,closed,finish}=doors(t)
  step(8400)
  assert.equal(closed(),0)
  b.close()
  finish()
  assert.equal(closed(),1)
  assert.equal(b.field,null)
  assert.ok(!b.take(2))
})
