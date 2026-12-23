import test from 'node:test'
import assert from 'node:assert/strict'
import {ready} from './ready.mjs'
// Pieces that each take `ms` on a clock made here.
function job(costs,{says='piece',value='whole'}={}){const c={t:0,frames:0};return {c,now:()=>c.t,turn:async()=>{c.frames++;c.t+=100},made:(function*(){for(const [i,ms] of costs.entries()){c.t+=ms;yield Array.isArray(says)?says[i]:says}return value})()}}
test('small pieces share a frame and a long one ends it',async()=>{
  const a=job([1,1,1,1]);assert.equal(await ready(a.made,a.turn,a),'whole');assert.equal(a.c.frames,0,'four short pieces fit in one')
  const b=job([1,30,1,30,1]);assert.equal(await ready(b.made,b.turn,b),'whole');assert.equal(b.c.frames,2)
})
test('a piece that says it is waiting always gives the frame back',async()=>{
  const a=job([0,0,0,0],{says:['compile','pending','pending','uniforms']});await ready(a.made,a.turn,a);assert.equal(a.c.frames,2)
})
test('what goes wrong in a piece comes out',async()=>{
  const bad=(function*(){yield 'a';throw Error('sky: no')})();await assert.rejects(ready(bad,async()=>{},{now:()=>0}),/sky: no/)
})
