import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newField} from './field.mjs'
import {printer,packet} from './packet.mjs'
import {openField,birth} from './play.mjs'
import {deliveries} from './pieces.mjs'

// A first answer can take long enough for a healthy guest's repeat
// to return to the keeper before even the first piece has left.
function hold(t){
  let ms=0,receive,brush,stopped=0
  const jobs=[],sent=[],made=[],fail=[]
  const f=newField(),now=()=>ms
  class Busy{
    constructor(){brush=this}
    postMessage(q){if(q.job)jobs.push(q)}
    terminate(){stopped++}
  }
  const copies=printer(f,Busy,now)
  const way=deliveries({on:g=>receive=g,close(){},send(m){
    if(m.k==='copy'){
      sent.push(m)
      if(!m.world.rows&&!m.world.presses)made.push(packet(m).catch(e=>fail.push(e.message)))
    }
  }},'keeper1')
  const a=openField({id:'keeper1',now,field:f,owner:true,way,copies})
  t.after(()=>a.close())
  const ask=(when,...ids)=>{
    ms=when
    for(const id of ids)receive({k:'ask',id,birth:birth(),w:'wkeeper1'})
    a.flush()
  }
  return {a,jobs,sent,made,fail,ask,stopped:()=>stopped,
    done(index){brush.onmessage({data:{job:jobs[index].job,bytes:new Uint8Array(1)}})}}
}
test('a repeat during packing cannot queue a second field for the same guest, including a joint opening',async t=>{
  const {a,jobs,ask,done,sent,made}=hold(t)
  ask(100,'visitor1','visitor2')
  assert.equal(jobs.length,1)
  assert.equal(sent[0].to,'visitor1,visitor2')
  a.tick()
  ask(2200,'visitor2','visitor1')
  assert.equal(jobs.length,1,'one copy in flight per visitor')
  ask(2300,'visitor3')
  assert.equal(jobs.length,2)
  assert.equal(sent[1].to,'visitor3')
  done(0)
  ask(4350,'visitor1','visitor3')
  assert.equal(jobs.length,3)
  assert.equal(sent[2].to,'visitor1','a lost delivery can be requested again')
  done(1);done(2)
  await Promise.all(made)
  assert.equal(a.published,3)
})
test('a stuck maker cannot consume the entire chance to enter',async t=>{
  const {ask,stopped,sent,made,fail,a}=hold(t)
  ask(0,'visitor1')
  ask(2100,'visitor1')
  assert.equal(stopped(),0)
  ask(4280,'visitor1')
  assert.equal(stopped(),1)
  await Promise.all(made)
  assert.equal(fail.length,1)
  assert.equal(sent.length,2)
  assert.equal(sent[1].sum,a.field.fingerprint())
  assert.ok(sent[1].world.presses)
})
