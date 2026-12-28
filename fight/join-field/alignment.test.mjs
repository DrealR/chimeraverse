import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField,birth} from './play.mjs'

function visit(t){
  let ms=0
  const notes=[],listen=new Map(),views=[]
  function make(id,owner=false){
    const p=openField({id,owner,now:()=>ms,way:{send:m=>notes.push(m),
      on:f=>listen.set(id,f),close:()=>listen.delete(id)}})
    views.push(p)
    return p
  }
  function post(){
    for(let q;(q=notes.shift());)
      for(const [name,receive] of listen)if(name!==q.id&&(!q.to||name===q.to))receive(q)
  }
  const a=make('keeper1',true)
  const join=id=>{
    ms+=150
    const p=make(id)
    post();a.flush();post()
    assert.ok(p.ready)
    a.tick();a.flush();post()
    for(const v of views.slice(1))v.tick()
    return p
  }
  const b=join('visitor1')
  t.after(()=>{for(const v of views.reverse())v.close()})
  return {a,b,post,join,wait:n=>{ms+=n},give:m=>listen.get(b.id)(m)}
}

test('a slow lens announces itself before a delayed drawing acknowledgement can miss the step',t=>{
  const {a,b,wait,post}=visit(t)
  const step=a.field.n
  b.frame(true)
  post()
  wait(115)
  a.tick()
  assert.equal(a.field.n,step,'hold while a slow lens opens the first reply')
  assert.ok(b.showing(true))
  post()
  wait(55)
  a.tick()
  assert.equal(a.field.n,step)
  assert.equal(b.field.fingerprint(),a.field.fingerprint())
  b.seen()
  post()
  assert.ok(!a.framing)
  a.tick()
  assert.equal(a.field.n,step+1)
})

test('another quick lens cannot cut short a slow drawing or move its time limit',t=>{
  const {a,b,wait,post,join}=visit(t)
  const c=join('visitor2')
  b.frame(true);c.frame();post()
  assert.ok(b.showing(true))
  post()
  wait(15)
  assert.ok(c.showing())
  post()
  c.seen();post()
  wait(140)
  assert.ok(a.framing,'the second visitor is done but the first is still drawing')
  wait(45)
  assert.ok(!a.framing,'200 ms from the first request, even if a lens is lost')
})

test('a public call for another visitor cannot acknowledge my first drawing',t=>{
  const {a,b,post,give}=visit(t)
  b.frame()
  const {r,n,base:b0,w,line}=a.peer.view()
  give({k:'here',id:a.id,w,r,n,b:b0,line,birth:birth()})
  assert.ok(!b.framed,'wait for my addressed reply')
  assert.ok(!b.showing())
  post()
  assert.ok(b.framed)
  assert.ok(b.showing())
})

test('a guest delayed for 211 ms before drawing can check the step once with the unused half of the same allowance',t=>{
  const {a,b,wait,post}=visit(t)
  const first=a.field.n
  b.frame()
  post()
  assert.ok(b.framed)
  assert.ok(a.framing)
  wait(100)
  assert.ok(!a.framing)
  for(let k=0;k<4;k++)a.tick()
  a.flush()
  wait(111)
  assert.equal(a.field.n,first+4)
  assert.equal(b.field.n,first)
  assert.equal(b.currentFrame(),false,'do not start a picture on an expired answer')
  assert.equal(b.framed,false)
  post()
  assert.ok(a.framing,'only the unused time can be spent on the new count')
  assert.ok(!b.framed,'still waiting for the four orders')
  b.tick()
  assert.ok(b.framed&&b.currentFrame())
  assert.ok(b.showing(true))
  post()
  assert.equal(a.field.fingerprint(),b.field.fingerprint())
  wait(99)
  assert.ok(a.framing)
  wait(1)
  assert.ok(!a.framing,'total time is still 200 ms')
  assert.ok(b.currentFrame())
  b.frame();post()
  assert.ok(!a.framing,'no third wait')
})

test('an early recheck shares the original limit and cannot hold a keeper who took a fighter',t=>{
  const {a,b,wait,post,join}=visit(t)
  b.frame()
  post()
  assert.ok(b.currentFrame())
  wait(85)
  assert.ok(!b.currentFrame())
  post()
  assert.ok(a.framing&&b.framed&&b.currentFrame())
  wait(115)
  assert.ok(!a.framing)
  const c=join('visitor2')
  c.frame()
  post()
  wait(110)
  assert.ok(a.take(7))
  assert.ok(!c.currentFrame())
  post()
  assert.ok(!a.framing,'a fighter has the next step')
  assert.ok(c.framed,'still send the step back')
  a.tick()
  assert.equal(a.seat,7)
})

test('a keeper already stepping into a fighter can still answer a late lens without pausing that first hand',t=>{
  const {a,b,wait,post}=visit(t)
  assert.ok(a.take(9))
  b.frame()
  post()
  assert.ok(b.framed)
  assert.ok(!a.framing)
  wait(150)
  a.tick();a.flush();post()
  assert.equal(a.seat,9)
  b.tick()
  assert.equal(b.currentFrame(),false)
  post()
  assert.ok(!a.framing,'the first press still goes through')
  assert.ok(b.framed,'the visitor has a fresh answer')
  assert.ok(b.currentFrame())
  assert.equal(b.field.fingerprint(),a.field.fingerprint())
})
