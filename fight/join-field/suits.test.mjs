import '../first.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grow,slots,SLOTS} from '../flesh/body.mjs'

test('a screen without a native base64 reader can fit every metal suit without a list of single letters',async t=>{
  const {cast}=await import('../games/harbor/casting.mjs')
  const {names}=await import('../games/harbor/outfit.mjs')
  const {kits}=await import('../games/harbor/kits.mjs')
  const {unpack}=await import('../games/harbor/foundry.mjs')
  const native=Object.getOwnPropertyDescriptor(Uint8Array,'fromBase64')
  if(native){
    Object.defineProperty(Uint8Array,'fromBase64',{value:undefined,configurable:true})
    t.after(()=>Object.defineProperty(Uint8Array,'fromBase64',native))
  }
  const from=Uint8Array.from
  let letters=0
  t.mock.method(Uint8Array,'from',function(source,...options){
    if(typeof source==='string'&&source.length>4096)letters+=source.length
    return from.call(this,source,...options)
  })
  const castHere=await cast()
  for(const key of ['kestrel','vesper',...names])assert.ok(castHere[key]?.verts?.length,key)
  for(const k of Object.values(kits)){
    const q=await unpack(k)
    assert.equal(q.vertices.length,k.n*16)
    assert.equal(q.indices.length,k.triangles*3)
  }
  assert.equal(letters,0,'avoid a long intermediate list on the drawing thread')
})

test('every byte in the local bodies, poses and suits is the ordinary one',async()=>{
  const {bytes}=await import('./bytes.mjs')
  const {hulls}=await import('../games/harbor/hulls.mjs')
  const {poses}=await import('../games/harbor/poses.mjs')
  const {names}=await import('../games/harbor/outfit.mjs')
  const {kits}=await import('../games/harbor/kits.mjs')
  const {cloth}=await import('./cloth.mjs')
  const sources=[...Object.values(hulls),...Object.values(poses),cloth]
  for(const name of names)sources.push((await import(`../games/harbor/${name}.mjs`)).default)
  for(const k of Object.values(kits))sources.push((await k.load()).default)
  let count=0,before=0,after=0
  for(const source of sources){
    const a=performance.now(),usual=Uint8Array.from(atob(source),c=>c.charCodeAt(0))
    const b=performance.now(),got=bytes(source)
    before+=b-a
    after+=performance.now()-b
    assert.deepEqual(got,usual)
    assert.equal(got.byteOffset,0)
    assert.equal(got.buffer.byteLength,got.length)
    count+=got.length
  }
  console.log(sources.length,'local packs,',count,'bytes identical. Previous reader',before.toFixed(3),'ms, current',after.toFixed(3),'ms')
})

test('the two suits ready at the entrance match every vertex, face, joint and thread of the ordinary field',async()=>{
  const {dress}=await import('./suits.mjs')
  const fresh=await import('../flesh/threads.mjs?fresh')
  const here=await import('../flesh/threads.mjs')
  const t=performance.now(),list=await dress()
  const elapsed=performance.now()-t
  assert.deepEqual(list.map(x=>x.body.kind),['aster','oro'])
  let points=0,faces=0,knots=0
  const start=performance.now()
  for(const {body:b,threads:q} of list){
    const k=b.kind
    assert.equal(b.level,2)
    assert.equal(grow(k,2),b,'the card and the armour read the very same local mesh')
    assert.equal(here.comb(k),q)
    const expected=grow(k,2,{fresh:true})
    assert.deepEqual(Object.keys(b),Object.keys(expected))
    for(const [key,v] of Object.entries(expected)){
      if(!ArrayBuffer.isView(v))assert.deepEqual(b[key],v)
      else{
        assert.equal(b[key].constructor,v.constructor)
        assert.equal(b[key].length,v.length)
        assert.equal(v.findIndex((x,i)=>!Object.is(x,b[key][i])),-1,k+' '+key)
      }
    }
    assert.equal(q.length,3*(slots(k)-SLOTS.threads))
    assert.deepEqual(q,fresh.comb(k))
    points+=b.count;faces+=b.index.length/3;knots+=q.length/3
  }
  console.log(points,'points,',faces,'faces,',knots,'knots. Local suits',Math.round(elapsed),
    'ms, growing and checking',Math.round(performance.now()-start),'ms')
})
