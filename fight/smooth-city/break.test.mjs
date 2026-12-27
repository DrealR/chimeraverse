// A hole must reach the card now. Its finish can take several pictures, yet no
// half-written surface may cover the window or show a crack in the old wall.
import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'

const at=(x,y,z)=>x+144*(z+144*y), i=at(70,10,70)
const city=indices=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  for(const j of indices)g.cells[j]=17
  return g
}
async function fixture(at=[i],options={}){
  const bytes=[],indices=[],masks=[],draws=[],alloc=[]
  let bound=null,wall=false
  const r=street({grid:city(at),keeps:true,...options,watch(name,a){
    if(name==='bindVertexArray')bound=a[0]
    if(name==='useProgram')wall=!!a[0]?.shaders?.some(s=>s.text.includes('uGone'))
    if(name==='drawElements'&&wall)draws.push({bound,n:a[1]})
    if(name==='bufferData'&&a[1]?.byteLength)bytes.push(a[1].byteLength)
    if(name==='bufferSubData'){
      const v=a[2],n=(a[4]??v.length)*v.BYTES_PER_ELEMENT
      bytes.push(n)
      if(v instanceof Uint16Array)indices.push([a[1],n])
    }
    if(name==='texImage3D'||name==='texStorage3D')alloc.push(name)
    if(name==='texSubImage3D')masks.push({at:a.slice(2,5),size:a.slice(5,8),bytes:a[5]*a[6]*a[7]*4,data:a[10]})
    options.watch?.(name,a)
  }})
  const clear=()=>{for(const a of [bytes,masks,draws,indices,alloc])a.length=0}
  assert.ok(await r.open())
  r.picture()
  const set=(keys,v)=>{for(const j of keys)r.g.cells[j]=v;r.join.hear(r.g,new Set(keys))}
  const picture=()=>{clear();assert.deepEqual(r.picture(),{main:true,far:true})}
  const reply=(msg,patch={})=>r.answer({key:msg.key,n:msg.n,walls:[],layers:[],cuts:[],done:true,...patch})
  clear()
  return {...r,clear,bytes,masks,draws,indices,alloc,picture,set,reply}
}
test('one broken stone sends four bytes on the first picture, even at the end of the last street',async()=>{
  const last=at(143,79,143),r=await fixture([i,last])
  const act=r.join.stats.sent
  r.set([i,last],0)
  assert.deepEqual(r.alloc,[],'the first beam must not allocate a whole town on the card')
  r.picture()
  assert.deepEqual(r.masks.map(m=>m.at),[[70,10,70],[143,79,143]])
  assert.deepEqual(r.masks.map(m=>m.bytes),[4,4])
  assert.ok(r.masks.every(m=>m.data[0]===255))
  assert.equal(r.join.stats.sent-act,8)
  assert.equal(r.join.stats.maskBytes,8)
  assert.deepEqual(r.sent[0].at,[i],'nearest part first')
  r.join.end()
})
test('a heavy answer goes up in small pieces and becomes visible in one picture',async()=>{
  const r=await fixture()
  r.set([i],0);r.picture()
  const size=()=>r.bytes.reduce((n,v)=>n+v,0),total=r.join.stats.sent
  const layers=[corner(40,51000),corner(39,48000),corner(41,54000)]
  const cuts=[{k:40,at:0,index:new Uint16Array(3)}]
  const cost=layers.reduce((n,m)=>n+m.data.byteLength+m.index.byteLength,6)
  r.reply(r.sent.shift(),{layers,cuts})
  let n=0,sum=0
  do{
    r.picture();n++
    assert.ok(n<100,'it must finish')
    assert.ok(size()<=512*1024,'one picture sent '+size())
    sum+=size()
    const pieces=r.draws.filter(q=>q.n>3000)
    if(r.join.busy(r.g)){
      assert.equal(r.masks.length,0,'the instant hole stays open')
      assert.equal(pieces.length,0,'the spare surface cannot be seen')
    }else{
      assert.equal(pieces.length,3)
      assert.equal(r.masks[0].data[0],0)
    }
  }while(r.join.busy(r.g))
  assert.ok(n>=10)
  assert.equal(sum,cost)
  assert.equal(r.join.stats.sent-total,cost+4)
  r.join.end()
})
test('a costly upload yields even when few bytes have gone to the card',async()=>{
  let t=0
  const r=await fixture([i],{tick:()=>t,watch(k){if(k==='bufferData')t+=.8}})
  r.set([i],0);r.picture()
  r.reply(r.sent.shift(),{layers:Array.from({length:20},(_,k)=>corner(30+k,120))})
  const first=t
  for(let n=0;r.join.busy(r.g);n++){
    const before=t
    r.picture()
    assert.ok(t-before<8,'the picture waited '+(t-before)+' ms')
    assert.ok(n<40)
  }
  assert.ok(t-first>=31)
  r.join.end()
})
test('a stone home before an old answer and another hit leave exactly the latest request',async()=>{
  const r=await fixture()
  r.set([i],0);r.picture()
  r.set([i],17);r.picture()
  assert.equal(r.sent.length,2)
  r.set([i],0);r.picture()
  assert.equal(r.sent.length,2)
  r.reply(r.sent.shift());r.picture()
  assert.equal(r.sent.length,2)
  assert.deepEqual(r.sent[1].to,[0])
  r.reply(r.sent.shift());r.picture()
  assert.ok(r.join.busy(r.g))
  r.reply(r.sent.shift());r.picture()
  assert.equal(r.join.busy(r.g),false)
  assert.equal(r.join.stats.lumps,0)
  assert.equal(r.masks.at(-1)?.data[0],0)
  r.join.end()
})
test('a beam crossing streets has a bounded first job and eventually sends every stone exactly once',async()=>{
  const all=[]
  for(let y=6;y<21;y++)for(let z=64;z<76;z++)for(let x=64;x<82;x++)all.push(at(x,y,z))
  const r=await fixture(all),told=new Set()
  r.set(all,0)
  for(let n=0;r.join.busy(r.g);n++){
    assert.ok(n<120)
    r.picture()
    if(!n)assert.ok(r.masks.reduce((s,m)=>s+m.bytes,0)<=all.length*4)
    for(const msg of r.sent.splice(0)){
      assert.ok(msg.at.length<=256,'asked for '+msg.at.length+' at once')
      for(const j of msg.at){assert.ok(!told.has(j));told.add(j)}
      r.reply(msg)
    }
  }
  assert.deepEqual(told,new Set(all))
  r.join.end()
})

test('every returning stone shows its own smooth face before the worker catches up',async()=>{
  const wall=corner(40,9)
  wall.homes=Uint32Array.of(i,0,i+1,3,i+2,6)
  const r=await fixture([i,i+1,i+2],{walls:[wall]})
  const lost=[i,i+1,i+2]
  r.set(lost,0);r.picture()
  r.reply(r.sent.shift(),{cuts:[{k:40,at:0,index:new Uint16Array(9)}]});r.picture()
  for(let k=0;k<3;k++){
    r.set([lost[k]],17)
    r.picture()
    assert.equal(r.join.stats.lumps,0,'a returning window is a window')
    assert.equal(r.join.stats.homeFaces,k+1)
    assert.ok(r.draws.some(d=>d.n===(k+1)*3))
  }
  r.set([i+1],0);r.picture()
  assert.equal(r.join.stats.homeFaces,2,'another hit opens it again at once')
  r.set([i+1],17)
  for(let n=0;r.join.busy(r.g);n++){
    assert.ok(n<20)
    for(const m of r.sent.splice(0))r.reply(m,{cuts:m.at.map(j=>({k:40,at:(j-i)*3,index:wall.index.slice((j-i)*3,(j-i)*3+3)}))})
    r.picture()
  }
  assert.equal(r.join.stats.homeFaces,0)
  assert.equal(r.join.stats.lumps,0)
  r.join.end()
})
