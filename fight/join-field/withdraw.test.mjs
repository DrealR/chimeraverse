// Nothing moves between the visitor's presses here. A wish to give a
// body back can reach the keeper before even one intervening step.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

function field(t,count=2){
  const ids=['keeper1','friend1','friend2'],pages=[],inbox=[],seen=new Map()
  let clock=0
  const deliver=()=>{
    for(let m;(m=inbox.shift());)for(const [id,hear] of seen)
      if(m.id!==id&&(!m.to||m.to===id))hear(structuredClone(m))
  }
  const seal=()=>{
    const [a,...visitors]=pages
    clock+=9
    a.tick();a.flush();deliver()
    for(const v of visitors){v.tick();v.flush()}
    deliver()
  }
  for(let i=0;i<count;i++){
    const id=ids[i]
    clock+=150
    pages.push(openField({id,owner:!i,now:()=>clock,way:{
      send:m=>inbox.push(m),on:f=>seen.set(id,f),close:()=>seen.delete(id)}}))
    deliver();pages[0].flush();deliver()
    for(let j=0;j<4;j++)seal()
  }
  assert.ok(pages.every(p=>p.ready&&p.peer.seats().length))
  t.after(()=>pages.forEach(p=>p.close()))
  const press=(p,u)=>{clock+=7;p.tick(u);p.flush();deliver()}
  const same=()=>{for(const p of pages)assert.equal(p.field.fingerprint(),pages[0].field.fingerprint())}
  return {pages,seal,press,same}
}
test('a cancelled reach cannot consume a single step or turn an untouched fight into an exhibition',t=>{
  const {pages:[a,b],seal,press,same}=field(t)
  assert.ok(b.take(12));press(b)
  assert.ok(b.release());press(b)
  seal()
  assert.equal(a.field.seat(b.id),-1)
  assert.equal(a.match.tape.length,0)
  assert.equal(b.choice,null)
  same()
  seal()
  assert.equal(a.field.reserved(b.id),-1)
  assert.ok(b.take(12));press(b);seal()
  assert.equal(b.seat,12)
  same()
})
test('a lower hand withdrawn in time leaves the exact fighter free for a second person on this step',t=>{
  const {pages:[a,b,c],seal,press,same}=field(t,3)
  assert.ok(b.take(10));press(b)
  assert.ok(c.take(10));press(c)
  assert.ok(b.release());press(b)
  seal()
  assert.equal(c.seat,10)
  assert.equal(a.field.reserved(b.id),-1)
  same()
})
test('Let go already waiting at the keeper takes the next step even with three old blows ahead of it',t=>{
  const {pages:[a,b],seal,press,same}=field(t)
  assert.ok(b.take(8));press(b);seal()
  assert.equal(b.seat,8)
  for(const act of ['quick','heavy','quick'])press(b,{act})
  b.release();press(b)
  seal()
  assert.equal(a.field.reserved(b.id),-1)
  assert.equal(b.choice,null)
  for(let i=0;i<8;i++)seal()
  assert.equal(b.seat,-1)
  same()
})
