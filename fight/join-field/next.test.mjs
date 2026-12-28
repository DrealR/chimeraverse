import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

function group(t){
  const mail=[],eyes=new Map()
  let time=0
  const visit=(id,owner=false)=>openField({id,owner,now:()=>time,way:{
    on:f=>eyes.set(id,f),send:m=>mail.push(m),close:()=>eyes.delete(id)}})
  const post=()=>{
    for(let m;(m=mail.shift());)for(const [id,read] of eyes)if(m.id!==id&&(!m.to||m.to===id))read(m)
  }
  const a=visit('keeper1',true),b=visit('visitor1'),c=visit('visitor2')
  t.after(()=>{b.close();c.close();a.close()})
  post();a.flush();post()
  time+=300
  const turn=()=>{a.tick();a.flush();post();b.tick();c.tick();post()}
  turn()
  b.frame(true);post()
  assert.ok(a.framing&&b.framed)
  const n=a.field.n
  time+=63
  c.frame(true);post()
  return {a,b,c,n,turn,post,wait:ms=>time+=ms}
}
test('a slow lens too late for one count gets the next real step, with no extension for the first person',t=>{
  const {a,b,c,n,turn,post,wait}=group(t)
  assert.equal(c.framed,false,'the first frame has only 137 ms left before its cap')
  wait(56)
  b.seen();post()
  assert.ok(!a.framing)
  turn()
  assert.equal(a.field.n,n+1)
  assert.equal(b.field.n,n+1)
  assert.equal(c.field.n,n+1)
  assert.ok(a.framing&&c.framed&&c.currentFrame())
  wait(135);turn()
  assert.equal(a.field.n,n+1)
  assert.equal(c.field.fingerprint(),a.field.fingerprint())
  c.seen();post();turn()
  assert.equal(a.field.n,n+2)
})
test('a lost lens cannot run the next person out of time or keep a button waiting',t=>{
  const {a,b,c,n,turn,wait,post}=group(t)
  wait(137)
  assert.ok(!a.framing,'first hold has its original ceiling')
  turn()
  assert.equal(a.field.n,n+1)
  assert.ok(c.framed)
  assert.ok(a.framing,'new lens, new count')
  b.seen();post()
  assert.ok(a.framing,'no release from a different lens')
  wait(200)
  assert.ok(!a.framing)
  assert.ok(a.take(16));turn()
  assert.equal(a.seat,16)
})
test('a fighter has priority over a second lens held back for a fresh count',t=>{
  const {a,c,turn}=group(t)
  assert.equal(c.framed,false)
  assert.ok(a.take(16))
  turn()
  assert.equal(a.seat,16)
  assert.ok(!a.framing)
  assert.ok(c.framed)
  assert.equal(a.field.fingerprint(),c.field.fingerprint())
})
