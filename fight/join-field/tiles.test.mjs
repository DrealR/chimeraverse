import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {X,Y,Z} from '../city.mjs'
import {open,press} from '../one-world/wire.mjs'
import {bundle,unbundle} from './parcel.mjs'

const N=X*Y*Z
function example(){
  const rows=Array.from({length:144},(_,i)=>({d:'list',l:[1/3,i,-0]}))
  for(const w of ['#0/h0,8','#0/h0,16','#0/h0,20']){
    rows.push({w,d:'Uint8Array',a:new Uint8Array(N)})
  }
  const [a,b]=rows.slice(-3).map(q=>q.a)
  for(const i of [0,254,255,256,65536,999999,N-1])a[i]=1+i%255
  for(let i=37;i<N;i+=900)b[i]=37
  return {k:'copy',world:{rows}}
}
test('the unlit streets need no space on the wire and return with every cell in place',async()=>{
  const m=example(),p=bundle(m)
  const size=p.world.rows.reduce((n,q)=>n+(q.a?.length??0),0)
  console.log('City lists',3*N,'to',size,'bytes before pressing')
  assert.ok(size<N)
  assert.equal(m.world.rows.at(-1).a.length,N)
  assert.equal(p.world.motion.blocks.length,3)
  const w=(await open(await press(p))).world
  const local=unbundle(w)
  assert.deepEqual(local,m.world)
  assert.deepEqual(w,p.world,'the letter is still fit for another reader')
  assert.deepEqual(unbundle(w),m.world)
  const dense=example()
  for(const q of dense.world.rows)q.a?.fill(42)
  const b=bundle(dense).world
  assert.equal(b.rows.at(-1).a.length,N)
  assert.deepEqual(unbundle(b),dense.world)
})

test('a parcel can restore at most three city lists with ordered, unique, complete blocks',()=>{
  const p=bundle(example()).world
  const {blocks}=p.motion
  assert.ok(blocks)
  const [i,a]=blocks[0]
  const wrong=bad=>()=>unbundle({...p,motion:{...p.motion,blocks:bad}})
  const short=a.slice()
  short[0]=short[1]
  const late=a.slice()
  late[late.length-1]=N/256
  for(const bad of [null,{},[null],[...blocks,blocks[0]],[blocks[0],blocks[0]],[[i,a.slice(1)]],
    [[i,short]],[[i,late]],[[i,Array.from(a)]],[[99,a]],[[-1,a]],[[.75,a]]])
    assert.throws(wrong(bad))
  const rows=p.rows.slice()
  for(const q of [{a:new Uint8Array(1)},{d:'Uint16Array'},{w:undefined}]){
    rows[i]={...p.rows[i],...q}
    assert.throws(()=>unbundle({...p,rows}))
  }
})
