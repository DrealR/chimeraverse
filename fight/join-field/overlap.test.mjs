import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

function lenses(t){
  let ms=0
  const panes=new Map(),mail=[]
  const make=(id,owner=false)=>openField({id,owner,now:()=>ms,way:{
    on:f=>panes.set(id,f),close:()=>panes.delete(id),send:m=>mail.push(m)}})
  const post=()=>{
    for(let m;(m=mail.shift());)for(const [who,hear] of panes)if(who!==m.id&&(!m.to||m.to===who))hear(m)
  }
  const a=make('keeper1',true),b=make('visitor1'),c=make('visitor2')
  t.after(()=>{c.close();b.close();a.close()})
  post();a.flush();post()
  a.tick();a.flush();post()
  b.tick();c.tick();ms+=300
  return {a,b,c,post,wait:v=>ms+=v}
}
test('the next visitor can start drawing near the end of another welcome without lengthening the 200 ms ceiling',t=>{
  const {a,b,c,post,wait}=lenses(t)
  b.frame();post()
  const n=a.field.n
  wait(89)
  c.frame();post()
  b.seen();post()
  wait(28)
  a.tick()
  assert.equal(a.field.n,n,'the second friend has had only 28 ms')
  assert.equal(c.field.n,n)
  assert.ok(c.showing(true))
  post();wait(82)
  assert.ok(a.framing)
  wait(1)
  assert.ok(!a.framing,'a lost lens cannot hold the field longer than the original 200 ms')
  a.tick()
  assert.equal(a.field.n,n+1)
})
test('two late lenses can make one early recheck without cancelling the remaining time',t=>{
  const {a,b,c,post,wait}=lenses(t)
  b.frame();c.frame();post()
  wait(85)
  assert.equal(b.currentFrame(),false)
  assert.equal(c.currentFrame(),false)
  post();wait(44)
  assert.ok(a.framing)
  assert.ok(b.framed&&c.framed)
  c.seen();post();wait(70)
  assert.ok(a.framing)
  wait(1)
  assert.ok(!a.framing)
})
