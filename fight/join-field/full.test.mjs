import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PRESSES} from '../one-world/words.mjs'
import {openField} from './play.mjs'

test('a full queue still makes room for the release, and a duplicate of the old reach cannot sneak in ahead of it',t=>{
  const people=new Map(),notes=[]
  const visit=(id,owner=false)=>openField({id,owner,now:()=>10,
    way:{on:h=>people.set(id,h),send:m=>notes.push(m),close:()=>people.delete(id)}})
  const post=()=>{for(let m; (m=notes.shift());)for(const [i,h]of people)if(i!==m.id)h(structuredClone(m))}
  const a=visit('keeper1',true),b=visit('person2')
  t.after(()=>{b.close();a.close()})
  const beat=()=>{a.tick();a.flush();post();b.tick();b.flush();post()}
  post();a.flush();post();beat();beat()
  assert.ok(b.take(8))
  b.tick();b.flush()
  const early=notes.find(m=>m.k==='press')
  post();beat()
  assert.equal(b.seat,8)
  for(let j=0;j<PRESSES;j++){
    b.tick({guard:true,move:[j+1,0,0]});b.flush();post()
  }
  assert.equal(b.peer.view().open,PRESSES)
  assert.ok(b.release())
  b.tick();b.flush();post()
  people.get(a.id)(early)
  beat()
  assert.equal(a.field.reserved(b.id),-1)
  assert.equal(b.choice,null)
  assert.equal(b.peer.view().open,0)
  beat()
  assert.equal(b.seat,-1)
  assert.equal(b.field.fingerprint(),a.field.fingerprint())
})
