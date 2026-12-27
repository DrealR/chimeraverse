import assert from 'node:assert/strict'
import test from 'node:test'
import {fakeGL} from '../fakepage.mjs'
import {makeTown} from '../town.mjs'
import {look} from '../view.mjs'
import {worlds} from '../voyage.mjs'
import {makeTailor} from '../../city/join/thread.mjs'
import {HOLE,punch} from '../../city/skin/scene.mjs'
import {front,wear} from './open.mjs'

// Keep exactly what the real card was given, down to offsets in an index
// buffer and the separate binding on each face. Never infer a result from
// the worker saying it has finished.
function evidence(){
  const {gl}=fakeGL(),bytes=new Map(),attributes=new Map(),elements=new Map()
  let vao=null,vertex=null,list=null
  const writes=(type)=>type===gl.ARRAY_BUFFER?vertex:elements.get(vao)
  const read=(a,offset=0,count)=>new Uint8Array(a.buffer,a.byteOffset+offset*a.BYTES_PER_ELEMENT,
    (count??a.length-offset)*a.BYTES_PER_ELEMENT)
  const card=new Proxy(gl,{get(target,key){
    const f=target[key]
    if(typeof f!=='function')return f
    return (...a)=>{
      if(key==='bindVertexArray')vao=a[0]
      else if(key==='bindBuffer'){
        if(a[0]===gl.ARRAY_BUFFER)vertex=a[1]
        else if(a[0]===gl.ELEMENT_ARRAY_BUFFER)elements.set(vao,a[1])
      }else if(key==='vertexAttribPointer'&&a[0]===0)attributes.set(vao,vertex)
      else if(key==='bufferData')bytes.set(writes(a[0]),typeof a[1]==='number'?new Uint8Array(a[1]):read(a[1]).slice())
      else if(key==='bufferSubData')bytes.get(writes(a[0])).set(read(a[2],a[3],a[4]),a[1])
      else if(key==='deleteBuffer')bytes.delete(a[0])
      else if(key==='drawElements'&&list){
        const count=a[1]*(a[2]===gl.UNSIGNED_SHORT?2:4)
        const points=bytes.get(attributes.get(vao)),faces=bytes.get(elements.get(vao))
        assert.ok(points&&faces&&a[3]+count<=faces.length)
        list.push(points.slice(),faces.slice(a[3],a[3]+count))
      }
      return f(...a)
    }
  }})
  return {card,get size(){return bytes.size},record(f){list=[];f();const out=list;list=null;return out}}
}
async function visit(i){
  const w=worlds[i],town=makeTown(w),grid=town.grid,was=grid.cells.slice()
  const trace=evidence(),v={gl:trace.card,look,cube(){},begin(){},mark(){},work(){}}
  const previous=globalThis.Worker,out=[],inside=new Set(),outside=new Set()
  let worker
  globalThis.Worker=class{
    postMessage(m,t){out.push(structuredClone(m,{transfer:t}))}
    terminate(){}
    send=makeTailor((m,transfer)=>{
      if(!m.n)for(const p of [...m.walls,...m.layers])if(p.homes){
        let last=-1
        for(let j=0;j<p.homes.length;j+=2){
          const u=p.homes[j]
          assert.ok(u>last&&p.homes[j+1]<p.index.length,'the return list follows address order')
          last=u
          const side=p.inside?inside:outside
          side.add(u)
        }
      }
      this.onmessage({data:structuredClone(m,{transfer})})
    })
    constructor(){worker=this}
  }
  front(town)
  const j=wear(v,{keeps:true,grids:worlds.slice(0,3).map((_,k)=>k===i?grid:{cells:new Uint8Array()})})
  const eye=[0,45,0],off=eye.map(n=>-n)
  const frame={grid,world:i,eye,off,from:off,VP:[.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1],
    a:1,b:1,bag:{uT:0,uLamp:new Float32Array(32),uLampC:new Float32Array(24),uSee:new Float32Array(8),uSeeC:new Float32Array(6)},
    mat:{},tint:new Array(12).fill(1),apart:false,day(){}}
  function turn(deliver=true){
    if(deliver&&out.length)worker.send(out.shift())
    v.begin()
    assert.ok(j.prepare(frame))
  }
  function settle(){
    for(let n=0;n<700;n++){
      turn()
      if(!j.busy(grid)&&!out.length)return
    }
    assert.fail('the last corner never arrived')
  }
  const picture=()=>trace.record(()=>{j.draw('mirror',frame);j.draw('main',frame)})
  try{
    assert.ok(await j.ready(grid,i))
    settle()
    const before=picture()
    assert.ok(before.length>100)
    const hit=punch(grid,HOLE[w.key][0][0],9)
    assert.ok(hit.length>12)
    v.mark(grid,new Set(hit))
    turn(false)
    assert.equal(j.stats.missing,hit.length)
    assert.ok(j.stats.maskBytes>0)
    settle()
    assert.notDeepEqual(picture().map(a=>a.length),before.map(a=>a.length))
    let inner=0,both=0,covered=0
    for(const u of hit){
      const old=j.stats.homeFaces
      grid.cells[u]=was[u]
      v.mark(grid,new Set([u]))
      turn(false)
      if(inside.has(u)&&outside.has(u))both++
      if(inside.has(u)&&!outside.has(u))inner++
      const n=Number(inside.has(u))+Number(outside.has(u))
      if(n){covered++;assert.equal(j.stats.homeFaces,old+n)}
    }
    assert.ok(covered&&both)
    assert.equal(j.stats.missing,0)
    settle()
    assert.deepEqual(grid.cells,was)
    assert.equal(j.stats.homeFaces,0)
    const after=picture()
    assert.equal(after.length,before.length)
    let total=0
    for(let k=0;k<after.length;k++){
      assert.ok(Buffer.from(before[k]).equals(Buffer.from(after[k])),'a difference in drawing '+k)
      total+=before[k].length
    }
    console.log(w.key,JSON.stringify({hit:hit.length,covered,inner,both,total,draws:after.length/2}))
  }finally{
    j.end()
    globalThis.Worker=previous
  }
  assert.equal(trace.size,0,'the card has all its buffers back')
}
test('Mend closes every drawn seam in Spark including the reflection',()=>visit(0))
test('Mend closes every drawn seam in Lantern including the reflection',()=>visit(1))
test('Mend closes every drawn seam in Bell including the reflection',()=>visit(2))
