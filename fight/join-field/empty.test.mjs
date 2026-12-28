import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'
import {matchAt} from './field.mjs'
import {makeWhole} from '../one-world/whole.mjs'
import {told,writers} from '../kept.mjs'

test('a link waiting for its first watcher posts no empty flight to the street',t=>{
  let ms=0
  const mail=[],listen=new Map()
  const make=(id,owner=false)=>openField({id,owner,now:()=>ms,
    way:{send:m=>mail.push(m),on:f=>listen.set(id,f),close:()=>listen.delete(id)}})
  const a=make('keeper1',true)
  t.after(()=>a.close())
  for(let i=0;i<56;i++){ms+=9;a.tick();a.flush()}
  assert.equal(mail.filter(m=>m.k==='steps').length,0)
  const b=make('watch22')
  t.after(()=>b.close())
  function deliver(){
    for(let m;(m=mail.shift());)listen.get(m.id===a.id?b.id:a.id)(m)
  }
  deliver();a.flush();deliver()
  assert.equal(b.field.n,56)
  for(let i=0;i<40;i++){ms+=9;a.tick();a.flush();deliver();b.tick();b.flush();deliver()}
  assert.equal(b.field.n,96)
  assert.equal(b.field.fingerprint(),a.field.fingerprint())
})

test('unclaimed pilots keep the very same private memory as a solo watch',t=>{
  const plain=matchAt(3,1),book=makeWhole({told,hidden:writers})
  const read=m=>book.sum([m.a,m.step])
  let ms=0
  const a=openField({id:'keeper1',owner:true,seed:3,now:()=>ms,way:{on(){},send(){},close(){}}})
  t.after(()=>a.close())
  assert.equal(read(plain),read(a.match))
  for(let i=0;i<120;i++){
    ms+=8;plain.step();a.tick()
    if(i%24===23)assert.equal(read(plain),read(a.match),'step '+a.field.n)
  }
  assert.ok(a.take(5))
  a.tick()
  assert.equal(a.seat,5)
  assert.ok(a.release())
  a.tick()
  assert.equal(a.seat,-1)
  assert.ok(a.match.tape.length)
})
