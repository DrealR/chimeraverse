// Two windows fly to another town together. In a laid-out game, by itself:   node fight/one-world/town.page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {stage} from './window.rig.mjs'
test('to another town together: one wish is not enough, and there it is still one world',async t=>{
  const {go,views,until,say,wrong,compared,enter}=stage(t),b=await enter('first',22),c=await enter('second',33);await b.ask('share');assert.ok(await until(([y])=>y.on));await go(1);await c.ask('join');assert.ok(await until(([,z])=>z.on&&z.me===1));await go(2)
  const tap=async(w,code)=>{await w.ask('key',{code,on:true});await go(.1);await w.ask('key',{code,on:false})}
  for(const w of [b,c])await w.ask('hands',{on:false});await tap(b,'KeyO');await go(1);let [y,z]=await views();assert.equal(y.trip,'');assert.match(y.caption,/other one presses/);assert.match(z.caption,/wants to fly out/);say(y.caption,'|',z.caption)
  await tap(c,'KeyO');await go(3);[y,z]=await views();assert.equal(y.trip,z.trip);assert.notEqual(y.trip,'');for(const w of [b,c])await w.ask('hands',{on:true});await go(20)
  let l=await views();say('on the way',l.map(v=>[v.here,v.trip,v.tick,v.sum]));assert.deepEqual(wrong,[]);await until(l=>l.every(v=>!v.trip),30);await go(5);l=await views();say('there',l.map(v=>[v.here,v.trip,v.view.n,v.view.mended,v.view.undone]));assert.deepEqual(wrong,[]);assert.equal(new Set(l.map(v=>v.here)).size,1);assert.equal(new Set(l.map(v=>v.trip)).size,1)
  assert.deepEqual(l.flatMap(v=>v.errors),[]);say('compared',compared())
})
