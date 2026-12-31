// feat-line@1: where the line stands on the glass. Numbers in, a corner out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {place,face,hits} from './place.mjs'

const W=1280,H=720,box={w:150,h:46}
const base={w:W,h:H,at:[640,400],box,faces:[],blocks:[]}
const rect=p=>({left:p.left,top:p.top,right:p.left+box.w,bottom:p.top+box.h})
const inside=(p)=>p.left>=0&&p.top>=0&&p.left+box.w<=W&&p.top+box.h<=H

test('with nothing in the way the line stands to the right of the body, beside it and level with it',()=>{
  const p=place(base)
  assert.ok(p)
  assert.equal(p.side,'right')
  assert.ok(p.left>640&&p.left<640+60,String(p.left))
  assert.ok(Math.abs(p.top+box.h/2-400)<box.h)
})

test('it never covers a face, its own body or another',()=>{
  const faces=[{x:640,y:380,r:30},{x:700,y:390,r:40}]
  const p=place({...base,faces})
  assert.ok(p)
  for(const f of faces)assert.equal(hits(rect(p),f),false,JSON.stringify(f))
  // a face right where the first choice stands moves it to the other side
  const c=place({...base,faces:[{x:640,y:380,r:30},{x:735,y:400,r:50}]})
  assert.ok(c);assert.equal(c.side,'left')
})

test('it keeps clear of the names and the buttons',()=>{
  const blocks=[{left:650,top:360,right:820,bottom:420}]
  const p=place({...base,blocks})
  assert.ok(p)
  assert.equal(hits(rect(p),null,blocks[0]),false)
})

test('it stays on the glass; nothing fits, no line',()=>{
  const edge=place({...base,at:[1270,400]})
  assert.ok(edge&&inside(edge)&&edge.side==='left')
  const left=place({...base,at:[10,400]})
  assert.ok(left&&inside(left)&&left.side==='right')
  // a body off the picture has no place for a line
  for(const at of [[-5,400],[W+5,400],[640,-5],[640,H+5],[NaN,3],null,undefined,'x'])assert.equal(place({...base,at}),null,String(at))
  // the whole glass full of buttons
  assert.equal(place({...base,blocks:[{left:0,top:0,right:W,bottom:H}]}),null)
  // a screen too small for the line
  assert.equal(place({...base,w:100,h:30}),null)
})

test('the choice is the same for the same picture',()=>{
  const a=place(base),b=place({...base})
  assert.deepEqual(a,b)
  // keeping the side it had: when still free it does not jump to another corner
  const faces=[{x:735,y:400,r:12}]
  assert.equal(place({...base,faces,keep:'left'}).side,'left')
  assert.equal(place({...base,faces:[{x:640-20-box.w/2,y:400,r:80}],keep:'left'}).side,'right','not kept when it no longer fits')
})

test('nonsense in gives no line, never a throw',()=>{
  for(const bad of [null,undefined,{},{w:0,h:0},{...base,box:null},{...base,faces:'x'},{...base,blocks:[null,{left:NaN}]}]){
    assert.doesNotThrow(()=>place(bad))
  }
  assert.equal(place({...base,faces:[null,{x:NaN,y:1,r:3}],blocks:[null,{left:NaN}]})?.side,'right')
})

test('the face circle is the one the names already use',()=>{
  // body centre 400,400; head point 400,340 ; circle r=clamp(60*.32,5,68)=19.2 at 64 % of the way up
  const f=face([400,400],[400,340])
  assert.ok(Math.abs(f.r-19.2)<1e-9);assert.ok(Math.abs(f.x-400)<1e-9&&Math.abs(f.y-(400-60*.64))<1e-9)
  assert.equal(face([1,1],[1,1]).r,5)
  assert.equal(face([0,0],[0,5000]).r,68)
  assert.equal(face(null,[1,1]),null)
})

test('hits: a rectangle and a circle or another rectangle',()=>{
  const r={left:0,top:0,right:10,bottom:10}
  assert.equal(hits(r,{x:5,y:5,r:1}),true)
  assert.equal(hits(r,{x:20,y:5,r:5}),false)
  assert.equal(hits(r,{x:14,y:5,r:5}),true)
  assert.equal(hits(r,null,{left:9,top:9,right:30,bottom:30}),true)
  assert.equal(hits(r,null,{left:20,top:0,right:30,bottom:30}),false)
})
