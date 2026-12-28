import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldDoor,invitation} from './invite.mjs'
import {birth,openField} from './play.mjs'
import {newField} from './field.mjs'
import {openRoom} from './room.mjs'
import {localSockets} from './sockets.rig.mjs'

async function until(f,why){
  for(let i=0;i<300&&!f();i++)await new Promise(done=>setTimeout(done,5))
  assert.ok(f(),why)
}

test('a slow local reader needs no second copy after the last piece crosses',async t=>{
  let time=0,reading=false,release
  const now=()=>time,Socket=localSockets(t),room=await openRoom()
  const info={...invitation(room.link),birth:birth(),now,Socket}
  const house=fieldDoor({...info,who:'keeper1'})
  const wait=new Promise(done=>{release=done}),Unpack=globalThis.DecompressionStream
  let door,guest
  t.after(async()=>{
    release();globalThis.DecompressionStream=Unpack
    guest?.close();door?.close();house.close();await room.close()
  })
  await until(()=>house.state()==='in','keeper admitted')
  door=fieldDoor({...info,who:'guest01'})
  await until(()=>door.state()==='in','friend admitted')
  const way=door.way(),send=way.send,letters=[]
  way.send=m=>{letters.push(m);send(m)}
  guest=openField({id:'guest01',admitted:'keeper1',now,way})
  globalThis.DecompressionStream=class {
    constructor(format){
      const stream=new Unpack(format)
      this.writable=stream.writable
      this.readable=stream.readable.pipeThrough(new TransformStream({
        async transform(chunk,out){reading=true;await wait;out.enqueue(chunk)}
      }))
    }
  }
  const field=newField()
  house.way().send({k:'copy',w:'wkeeper1',id:'keeper1',to:'guest01',r:1,b:0,n:0,
    line:[['keeper1',0]],...field.copy({packed:true})})
  await until(()=>reading,'the last piece reached the local reader')
  time=2450
  guest.tick()
  assert.equal(letters.filter(m=>m.k==='ask').length,1,'one visitor and one copy')
  release()
  await until(()=>guest.ready,'original copy read')
  assert.equal(guest.field.fingerprint(),field.fingerprint())
  assert.equal(way.receiving(),false,'an open copy does not block recovery')
})

test('a visitor lets a moving copy cross the two-second mark, then asks again if it stops',async t=>{
  let time=0
  const now=()=>time,Socket=localSockets(t),room=await openRoom()
  const info={...invitation(room.link),birth:birth(),now}
  const bag=[]
  let waiting=true,held=false
  class Slow extends Socket {
    set onmessage(f){
      this.read=f
      this.receive=e=>{
        if(e.data.byteLength>16000)held=true
        if(held&&waiting)bag.push(()=>f(e))
        else return f(e)
      }
    }
    get onmessage(){return this.read&&this.receive}
  }
  const house=fieldDoor({...info,who:'keeper1',Socket})
  let door,guest
  t.after(async()=>{guest?.close();door?.close();house.close();await room.close()})
  await until(()=>house.state()==='in','keeper')
  const send=house.way()
  const field=newField()
  const sent=[]
  door=fieldDoor({...info,who:'guest01',Socket:Slow})
  await until(()=>door.state()==='in','guest')
  const way=door.way(),post=way.send
  way.send=m=>{sent.push(m);post(m)}
  guest=openField({id:'guest01',admitted:'keeper1',now,way})
  const asked=()=>sent.filter(m=>m.k==='ask').length
  assert.equal(asked(),1)
  send.send({k:'copy',w:'wkeeper1',id:'keeper1',to:'guest01',r:1,b:0,n:0,
    line:[['keeper1',0]],...field.copy({packed:true})})
  await until(()=>bag.length>=3,'keeper sent a long copy')
  time=1900
  await bag.shift()()
  time=2100
  guest.tick()
  assert.equal(asked(),1,'do not request the same arrival during a crossing')
  time=2400
  await bag.shift()()
  time=2750
  guest.tick()
  assert.equal(asked(),1,'each piece keeps the arrival alive')
  time=3100
  guest.tick()
  assert.equal(asked(),2,'a stalled copy needs a fresh request')
  assert.equal(guest.ready,false)
  for(const release of bag.splice(0))release()
  waiting=false
  await until(()=>guest.ready,'the late copy can still finish')
  assert.equal(guest.field.fingerprint(),field.fingerprint())
})

test('a local copy can work eight pieces ahead but even the fastest piece waits its turn to be read',async()=>{
  const {ordered}=await import('./pieces.mjs')
  const order=ordered(),started=[],read=[],done=[]
  const pending=Array.from({length:20},(_,i)=>order(()=>{
    started.push(i)
    return new Promise(f=>{done[i]=f})
  },q=>{read.push(q);return q}))
  await new Promise(f=>setImmediate(f))
  assert.equal(started.length,8)
  assert.deepEqual(read,[])
  for(let n=0;n<20;n+=8){
    for(let j=Math.min(n+7,19);j>n;j--)done[j](j)
    await new Promise(f=>setImmediate(f))
    assert.equal(read.length,n)
    assert.equal(started.length,Math.min(n+8,20))
    done[n](n)
    await new Promise(f=>setImmediate(f))
    assert.equal(read.length,Math.min(n+8,20))
  }
  assert.deepEqual(await Promise.all(pending),started)
  assert.deepEqual(read,Array.from({length:20},(_,i)=>i))
})

test('a failed job or a refused piece stops the reading there even with quicker answers behind it',async()=>{
  const {ordered}=await import('./pieces.mjs')
  for(const refused of ['job','reading']){
    const order=ordered(),read=[]
    let release
    const wait=new Promise(f=>{release=f})
    const pending=Array.from({length:30},(_,i)=>order(async()=>{
      if(i===0)await wait
      if(i===3&&refused==='job')throw Error('lost')
      return i
    },q=>{
      if(q===3&&refused==='reading')throw Error('lost')
      read.push(q)
      return q
    }))
    const results=Promise.allSettled(pending)
    await new Promise(f=>setImmediate(f))
    assert.deepEqual(read,[])
    release()
    const got=await results
    assert.deepEqual(read,[0,1,2])
    assert.ok(got.slice(3).every(q=>q.status==='rejected'&&q.reason.message==='lost'))
  }
})

test('the local door can schedule work in both directions and still speak to the ordinary door',async()=>{
  const {makeSeal,newKey,NONCE,TEXT,PIECE}=await import('../one-world/door.mjs')
  const {ordered}=await import('./pieces.mjs')
  const key=newKey(),random=()=>crypto.getRandomValues(new Uint8Array(NONCE)),from=random(),to=random()
  let queues=0,jobs=0
  function count(){
    queues++
    const order=ordered()
    return (...args)=>{jobs++;return order(...args)}
  }
  const local=await makeSeal(key,from,to,'page',count)
  const ordinary=await makeSeal(key,from,to,'host')
  assert.equal(queues,2)
  const letters=Array.from({length:62},(_,i)=>({kind:i%5?PIECE:TEXT,body:new Uint8Array(i%5?16000:60).fill(i)}))
  async function send(a,b){
    const got=[]
    await Promise.all(letters.map(async m=>{
      const piece=await a.seal(m.kind,m.body)
      got.push(await b.open(piece))
    }))
    assert.deepEqual(got,letters)
  }
  await Promise.all([send(local,ordinary),send(ordinary,local)])
  assert.equal(jobs,letters.length*2)
})
