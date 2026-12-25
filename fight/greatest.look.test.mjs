import test from 'node:test'
import assert from 'node:assert/strict'
import {inkAt,makeInk,WHOLE,STILL} from './greatest.look.mjs'
const e={type:'ink',at:[0,3,0],dir:[1,0,0],by:0,to:1,seed:99}
test('all of it is over in less than 0.7 seconds, and the light changes three times at the most',()=>{
  assert.ok(WHOLE<.7&&STILL<.7);assert.equal(inkAt(WHOLE),null);assert.equal(inkAt(-.1),null)
  let n=0,was='colour';for(let t=0;t<1;t+=1/240){const w=inkAt(t),now=!w?'colour':w.ring>=0?'running back':w.turned?'black paper':'paper';if(now!==was&&!(was==='running back'&&now==='colour'))n++;was=now}assert.equal(n,3)})
test('colour runs outward only, past the corner of a wide picture',()=>{let was=-1;for(let t=0;t<WHOLE;t+=1/240){const w=inkAt(t);assert.ok(w.ring>=was);was=w.ring}assert.ok(was*.86>Math.hypot(1.78*1.9,1.9)*.95,String(was))})
test('calm: one drawing, never turned, no ring, and it comes and goes softly',()=>{let was=0;for(let t=0;t<STILL;t+=1/240){const w=inkAt(t,true);assert.equal(w.turned,0);assert.equal(w.ring,-1);assert.ok(Math.abs(w.ink-was)<.035);was=w.ink}assert.ok(was<.03)})
test('off, it asks nothing of the picture',()=>{const view={},v=makeInk({});for(let i=0;i<5;i++)v.draw(view,{time:i/60,at:()=>[0,0,0]});assert.equal(view.brush,null);v.hear([{type:'hit'}]);v.draw(view,{time:.1,at:()=>null});assert.equal(view.brush,null)
  v.hear([e]);v.draw(view,{time:.11,at:()=>[0,0,0]});assert.ok(view.brush);const held=view.brush;assert.ok(held.begin&&held.end);v.draw(view,{time:2,at:()=>null});assert.ok(view.brush!==held);v.draw(view,{time:2.1,at:()=>null});assert.equal(view.brush,null);assert.equal(v.on,null)})
test('one picture inside another: the hook goes to the one that finishes the frame',()=>{const old={},view={old},v=makeInk({});v.hear([e]);v.draw(view,{time:0,at:()=>[0,0,0]});assert.ok(old.brush);assert.equal(view.brush,undefined)})
