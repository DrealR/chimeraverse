import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {open,press} from '../one-world/wire.mjs'
import {packet} from './packet.mjs'
import {newField,readField} from './field.mjs'

const line=[['keeper1',0],['friend2',1]]
const order=n=>({n,line,words:[],hands:[{},{move:[.2,0,.3],...(n===73?{seat:15}:null)}]})
const envelope=f=>({k:'copy',id:'keeper1',w:'wkeeper1',r:1,b:0,to:'friend2',line,n:f.n,...f.copy()})
test('a busy arrival carries repeated motion as numbers, keeps every bit and uses fewer pieces',async()=>{
  const field=newField({seed:7})
  while(field.n<708)field.live(order(field.n+1))
  const m=envelope(field),before=await press(m),bytes=await packet(m),letter=await open(bytes)
  console.log('From',m.world.rows.length,'rows and',before.byteLength,'bytes to',
    letter.world.rows.length,'rows and',bytes.byteLength,'bytes')
  assert.ok(letter.world.motion,'pack the repeated coordinates only on the numbered wire')
  assert.ok(letter.world.rows.length<m.world.rows.length)
  assert.ok(bytes.byteLength<before.byteLength)
  assert.equal(m.world.motion,undefined,'the keeper still has the ordinary copy')
  const b=readField(letter.world,letter.sum)
  assert.equal(b.fingerprint(),field.fingerprint())
  const c=readField(m.world,m.sum)
  for(let i=0;i<72;i++){
    const s=order(field.n+1)
    for(const w of [field,b,c])w.live(s)
    if(i%24===23){
      assert.equal(b.fingerprint(),field.fingerprint())
      assert.equal(b.fingerprint(),c.fingerprint())
    }
  }
})

test('a missing or malformed motion column cannot silently substitute another field',async()=>{
  const f=newField()
  while(f.n<605)f.live(order(f.n+1))
  const {world:w,sum}=await open(await packet(envelope(f)))
  assert.ok(w.motion)
  const {form,values}=w.motion
  assert.ok(form instanceof Uint8Array&&values instanceof Float64Array)
  for(const motion of [null,{}, {form,values:values.slice(1)}, {form,values:new Float64Array(values.length+1)},
    {form:new Uint8Array(60001),values}, {form:form.slice(0,-1),values}, {form,values:Array.from(values)}])
    assert.throws(()=>readField({...w,motion},sum))
  const bad=form.slice()
  bad[0]=255
  assert.throws(()=>readField({...w,motion:{form:bad,values}},sum))
  const dirty=values.slice()
  dirty[0]+=1
  assert.throws(()=>readField({...w,motion:{form,values:dirty}},sum))
  assert.equal(f.fingerprint(),sum)
  assert.equal(readField(w,sum).fingerprint(),sum)
})
