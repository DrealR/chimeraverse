import test from 'node:test'
import assert from 'node:assert/strict'
import {makeQuiet,SLOW} from './quiet.mjs'
import {HELD} from './sheet.mjs'
const blow=[{type:'burn',to:1},{type:'seam-burst'},{type:'land'}]
test('a blow is kept back for one beat, then all of it comes, once and in order, and nothing else waits',()=>{
  for(const hz of [30,60,120]){const q=makeQuiet();assert.deepEqual(q.hear([{type:'hit'}]),[{type:'hit'}]);assert.equal(q.time,1);assert.deepEqual(q.hear(blow),[{type:'land'}]);assert.equal(q.time,SLOW);assert.deepEqual(q.hear([{type:'win'},{type:'splash'}]),[{type:'splash'}])
    let t=0,out=[];while(!out.length&&t<2){t+=1/hz;out=q.step(1/hz)}assert.ok(Math.abs(t-HELD)<=1.01/hz,`${t}`);assert.deepEqual(out.map(e=>e.type),['burn','seam-burst','win']);assert.equal(q.time,1);assert.deepEqual(q.step(1),[]);assert.deepEqual(q.hear([{type:'burn'}]),[{type:'burn'}],'a burn with no meeting never waits')}
})
test('two that end together are one beat, a new round forgets it, and time that is not a number does nothing',()=>{
  const q=makeQuiet();q.hear(blow);q.step(HELD/2);q.hear(blow);assert.deepEqual(q.step(HELD*.6),[]);assert.equal(q.step(HELD).length,4)
  q.hear(blow);q.clear();assert.equal(q.time,1);assert.deepEqual(q.step(1),[]);for(const bad of [NaN,-1,0,undefined])assert.deepEqual(q.step(bad),[])
  const over={};assert.equal(q.after(over),0);q.step(.25);assert.ok(Math.abs(q.after(over)-.25)<1e-9);assert.equal(q.after(null),0)
})
