import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {makeWire,open,press} from '../one-world/wire.mjs'
import {printer,packet} from './packet.mjs'

const order=n=>({n,line:[['keeper1',0]],hands:[{move:[1,0,0]}],words:[]})
const message=(n,copy)=>({k:'copy',id:'keeper1',to:'visitor1',r:1,w:'wkeeper1',b:0,n,line:[['keeper1',0]],...copy})
const dummy=()=>({n:0,receipt:()=>22,copy:()=>({world:{seed:5,n:0},sum:11})})

test('a printing helper gets one start and the sealed presses. Only the finished bytes reach the wire',async()=>{
  const worker={calls:[],postMessage(q){this.calls.push(q)},terminate(){this.stopped=true}}
  const g=dummy(),p=printer(g,class {constructor(){return worker}})
  assert.deepEqual(worker.calls,[{start:g.copy()}])
  for(let i=0;i<3;i++)p.step(order(++g.n))
  p.flush()
  assert.deepEqual(worker.calls[1].steps,[order(1),order(2),order(3)])
  const m=message(g.n,p.copy())
  const got=new Promise((resolve,reject)=>{
    const receive=makeWire({put(){},hear:resolve,fail:reject})
    const send=makeWire({pack:packet,put:b=>receive.take(b),hear(){},fail:reject})
    send.send(m)
  })
  const {job,at,check,header}=worker.calls[2]
  assert.equal(at,g.n)
  assert.equal(check,g.receipt())
  assert.equal(header.to,'visitor1')
  assert.ok(!header.world)
  const complete={...header,world:{seed:5,n:3,pressed:3},sum:24}
  worker.onmessage({data:{job,bytes:await press(complete)}})
  assert.deepEqual(await got,complete)
  assert.equal(p.published,1)
  p.close()
  assert.equal(worker.stopped,true)
})

test('losing the helper never sends an unchecked arrival. The keeper can take the next copy itself',async()=>{
  const g=dummy()
  assert.equal(printer(g,null),null)
  assert.equal(printer(g,class {constructor(){throw Error('offline')}}),null)
  const worker={postMessage(){},terminate(){}}
  const p=printer(g,class {constructor(){return worker}})
  const bad=packet(message(g.n,p.copy()))
  worker.onmessage({data:{why:'Unequal step'}})
  await assert.rejects(bad,/Unequal step/)
  assert.equal(p.copy(),null)
  p.step(order(1));p.flush()
  const normal=message(0,g.copy())
  assert.deepEqual(await open(await packet(normal)),normal)
  p.close()
})

test('an arrival made in the background agrees on the presses, the full field and the next blow',async t=>{
  const {Helper}=await import('./helper.rig.mjs')
  const {newField,readField}=await import('./field.mjs')
  const a=newField({seed:6})
  for(let i=0;i<605;i++)a.live(order(a.n+1))
  const p=printer(a,Helper)
  assert.ok(p)
  t.after(()=>p.close())
  for(let i=0;i<60;i++){
    const u=order(a.n+1)
    if(!i)u.hands[0].seat=24
    a.live(u,'keeper1');p.step(u)
    if(i%6===5)p.flush()
  }
  const request=packet(message(a.n,p.copy()))
  const n=a.n,sum=a.fingerprint()
  const next=order(a.n+1)
  a.live(next,'keeper1');p.step(next);p.flush()
  const m=await open(await request)
  assert.equal(m.to,'visitor1')
  assert.equal(m.n,n)
  assert.equal(m.sum,sum)
  assert.ok(m.world.rows)
  const b=readField(m.world,m.sum)
  assert.equal(b.seat('keeper1'),24)
  b.live(next)
  assert.equal(a.fingerprint(),b.fingerprint())
  assert.equal(p.published,1)
})

test('printing the beginning sends only six presses, with no city or private name',async t=>{
  const {Helper}=await import('./helper.rig.mjs')
  const {newField,readField}=await import('./field.mjs')
  const a=newField({seed:11,shadow:true})
  const p=printer(a,Helper)
  assert.ok(p)
  t.after(()=>p.close())
  for(let i=0;i<6;i++){
    const s=order(a.n+1)
    if(!i)s.hands[0].seat=7
    a.live(s,'keeper1');p.step(s)
  }
  const letter=await open(await packet(message(a.n,p.copy())))
  assert.equal(letter.world.rows,undefined)
  assert.equal(letter.world.presses.length,6)
  assert.equal(letter.sum,a.fingerprint())
  assert.equal(readField(letter.world,letter.sum).seat('keeper1'),7)
})
