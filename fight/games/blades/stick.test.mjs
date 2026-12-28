import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {rising,fallen,thread,asks} from '../signs.mjs'
// Whatever is drawn near a body that is not a blade must not look like one: no straight light longer than half a metre through or over it.
const lines=draw=>{const out=[];draw({line:(a,b)=>out.push(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])),curve:(where,n)=>{let a=where(0);for(let i=1;i<=n;i++){const b=where(i/n);out.push(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));a=b}}});return out}
test('somebody learns something: light climbs round the body, and no pole goes through it',()=>{
 for(const u of [.05,.3,.6,.95]){const l=lines(k=>rising(k,[0,1,0],u,1,[1,1,1]));assert.ok(l.length>=12,'nothing is shown');assert.ok(Math.max(...l)<.5,'a stick of '+Math.max(...l).toFixed(1)+' m')}
})
test('somebody falls: the tall light is for those far away',()=>{
 assert.ok(Math.max(...lines(k=>fallen(k,[0,1,0],.1,12,[1,1,1])))<4,'a stick stands on the body')
 assert.ok(Math.max(...lines(k=>fallen(k,[0,1,0],.1,200,[1,1,1])))>30,'nobody far away sees who fell')
})
test('two who stand together: sparks between them, never a line out of a body',()=>{
 for(const l of [5,12,60,400]){const at=[],way=u=>[u*l,0,0];thread({line:(a,b)=>at.push([a[0],b[0]])},way,l,.05,[1,1,1],.75,2.3)
  assert.ok(at.length<=14);if(l>8)assert.ok(at.length>0);for(const [a,b] of at){assert.ok(Math.abs(b-a)<=.41,'a rod of '+(b-a));assert.ok(a>=2.99&&b<=l-2.99,'it touches a body')}}
})
test('a hand held out is no rod either',()=>{let some=0
 for(const run of [.05,.3,.7,1])for(const l of [5,20,150]){const at=[];asks({line:(a,b)=>at.push([a[0],b[0]])},[0,0,0],[l,0,0],run,[1,1,1],1);some+=at.length
  for(const [a,b] of at){assert.ok(b-a<=.36);assert.ok(a>=3,'it comes out of the body')}}
 assert.ok(some>12,'nobody sees who asks')
})
test('the page uses all of them',()=>{const t=fs.readFileSync(new URL('../signs.mjs',import.meta.url),'utf8');assert.equal(t.split('rising(').length,3);assert.equal(t.split('fallen(').length,3);assert.equal(t.split('thread(').length,3);assert.equal(t.split('asks(').length,4)})
