import test from 'node:test'
import assert from 'node:assert/strict'
import {makeWire,press,open,PIECE,TEXT} from './wire.mjs'
const nap=ms=>new Promise(r=>setTimeout(r,ms)),raw=async bytes=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
const framed=async(text,more=new Uint8Array(0))=>{const t=new TextEncoder().encode(text),a=new Uint8Array(4+t.length+more.length);new DataView(a.buffer).setUint32(0,t.length);a.set(t,4);a.set(more,4+t.length);return raw(a)}
const piece=(id,i,n,body)=>{const p=new Uint8Array(9+body.length),d=new DataView(p.buffer);p[0]=id;d.setUint32(1,i);d.setUint32(5,n);p.set(body,9);return p}
test('everything a copy can hold comes back exactly, and holes stay full',async()=>{
  const m={k:'copy',l:[1,undefined,NaN,-0,1/0,-1/0,null,'a',.1+.2,true],a:new Uint8Array([1,2,3]),f:new Float64Array([1.5,-0,NaN]),i:new Int32Array([-7]),n:[{v:[undefined]}],empty:new Uint8Array(0)},b=await open(await press(m))
  assert.deepEqual(b,m);assert.ok(Object.is(b.l[3],-0));assert.ok(1 in b.l);assert.equal(Object.keys(b.l).length,10);assert.ok(b.f instanceof Float64Array)
})
test('small ones go as one text at once, a big one goes in pieces with room between them',async()=>{
  const got=[],puts=[];let room=1;const w=makeWire({put:p=>{puts.push(p);room--},room:()=>room>0,later:f=>setTimeout(()=>{room=1;f()},0),hear(){}}),v=makeWire({put(){},hear:m=>got.push(m)})
  let x=1;const cells=Uint8Array.from({length:9*PIECE},()=>(x=x*48271%2147483647)&255);w.send({k:'press',q:1});assert.equal(typeof puts[0],'string');w.send({k:'copy',cells});while(puts.length<4)await nap(1);w.send({k:'press',q:2});assert.ok(puts.length<9&&w.waits()>0,'the copy is still on its way');assert.ok(puts.at(-1).includes('"q":2'),'a press does not wait behind it')
  while(w.waits())await nap(5);for(const p of puts)v.take(p);for(let i=0;i<100&&got.length<3;i++)await nap(5);assert.deepEqual(got.map(m=>m.q??m.k),[1,2,'copy']);assert.deepEqual(got[2].cells,cells)
})
test('hostile pieces: too many, too long, out of turn, torn, a bomb, too deep, signs of their own',async()=>{
  const got=[],bad=[],v=makeWire({put(){},hear:m=>got.push(m),fail:e=>bad.push(e.message)})
  for(const p of [null,7,{},[],new Uint8Array(3),piece(1,0,4e9,new Uint8Array(PIECE)),piece(1,5,3,new Uint8Array(9)),piece(1,1,3,new Uint8Array(PIECE)),piece(1,0,3,new Uint8Array(9))])v.take(p);assert.equal(bad.length,0)
  const texts=['{"a":','x'.repeat(TEXT+1),'{"$":"q"}','{"$":7}','{"a":{"$":"a","k":"Uint8Array","at":0,"n":5}}','{"__proto__":{"x":1}}','['.repeat(60)+']'.repeat(60)];for(const t of texts)v.take(t);assert.equal(bad.length,texts.length);assert.deepEqual(got,[]);assert.equal({}.x,undefined)
  await assert.rejects(open(new Uint8Array([1,2,3,4,5])));await assert.rejects(open(await framed('{"a":{"$":"a","k":"Float64Array","at":0,"n":9}}',new Uint8Array(16))),/outside/);await assert.rejects(open(await framed('{"a":{"$":"a","k":"constructor","at":0,"n":0}}')),/unknown list/)
  await assert.rejects(open(await raw(new Uint8Array(1.3e8))),/too much/);const short=new Uint8Array(4);new DataView(short.buffer).setUint32(0,99);await assert.rejects(open(await raw(short)),/Cut off/)
  assert.throws(()=>makeWire({put(){},hear(){}}).send({k:'press',$:'u'}),/sign of our own/)
  v.take(piece(9,0,1,await press({k:'copy',x:1})));for(let i=0;i<50&&!got.length;i++)await nap(5);assert.deepEqual(got,[{k:'copy',x:1}],'after all that it still works')
})
