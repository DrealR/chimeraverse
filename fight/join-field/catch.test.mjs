import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

// Hold only the big parcel. Short letters can outrun it while it is
// being packed or opened. Give the two lenses independent turns.
function meeting(t,direct=false) {
  let ms=0,held=null
  const mail=[],read=new Map()
  const side=(id,owner)=>openField({id,owner,admitted:direct&&!owner?'keeper1':null,
    now:()=>ms,way:{on:f=>read.set(id,f),close:()=>read.delete(id),
      send(m){if(m.k==='copy')held=structuredClone(m);else mail.push(structuredClone(m))}}})
  const deliver=()=>{
    for(let m;(m=mail.shift());)read.get(m.id===a.id?b.id:a.id)(m)
  }
  const a=side('keeper1',true),b=side('friend2',false)
  t.after(()=>{b.close();a.close()})
  deliver();a.flush();deliver()
  const unpack=()=>{assert.ok(held);read.get(b.id)(held);held=null}
  const pass=(dt=8)=>{ms+=dt}
  const count=(n=1)=>{
    for(let j=0;j<n;j++){
      pass();a.tick()
      if(j%4===3||j===n-1){a.flush();deliver()}
    }
  }
  return {a,b,pass,count,unpack,deliver}
}

for(const direct of [false,true])test((direct?'a numbered':'a neighbouring')+
  ' door keeps the early steps and hands over only after the first rush has passed',t=>{
  const {a,b,count,deliver,unpack}=meeting(t,direct)
  count(202)
  unpack()
  assert.equal(b.peer.high(),202,'every step arrived ahead of the copy')
  b.tick()
  assert.ok(b.peer.seats().length)
  assert.ok(b.peer.behind()>180)
  assert.equal(b.ready,false,'the keeper has advanced beyond this picture')
  assert.equal(b.take(12),false,'do not make a choice against a stale field')
  for(let i=0;!b.ready&&i<42;i++){count();b.tick();b.flush();deliver()}
  assert.ok(b.ready)
  assert.ok(b.peer.behind()<=8)
  assert.ok(b.take(12))
  for(let i=0;i<6;i++){b.tick();b.flush();deliver();count()}
  b.tick()
  assert.equal(a.field.seat(b.id),12)
  assert.equal(b.seat,12)
  assert.equal(a.field.fingerprint(),b.field.fingerprint())
  count(75)
  assert.ok(b.ready,'a later queue leaves the lens open')
  assert.ok(b.release())
})

test('a visitor who finished warming late still gets a personal count without stopping the keeper',t=>{
  const {a,b,pass,count,unpack,deliver}=meeting(t)
  unpack();count();b.tick()
  pass(8400)
  count();b.tick()
  b.frame();deliver()
  assert.ok(b.framed,'a slow window still gets an addressed reply')
  assert.ok(!a.framing,'the allowance for a hold has passed')
  assert.ok(b.currentFrame())
  assert.equal(a.field.n,b.field.n)
  count()
  assert.equal(a.field.n,b.field.n+1)
})
