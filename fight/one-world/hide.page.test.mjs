// The one who keeps the count goes to another window for a while. In a laid-out game, by itself:   node fight/one-world/hide.page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {stage} from './window.rig.mjs'
test('hidden for two seconds, and for eight: the other one goes on, and back it is one world without a new copy or with one',async t=>{
  const {go,views,until,say,wrong,compared,enter,set}=stage(t),b=await enter('first',22),c=await enter('second',33);await b.ask('share');await until(([y])=>y.on);await go(1);await c.ask('join');assert.ok(await until(([,z])=>z.on&&z.me===1));await go(3)
  for(const [seconds,one,other] of [[2,b,c],[8,c,b]]){
    await one.ask('hide',{on:true});set(other);await go(seconds);const [o]=await views();assert.equal(o.state,'keeper');await one.ask('hide',{on:false});set(b,c);await go(6);const l=await views();say(seconds+' s hidden',l.map(v=>[v.state,v.view?.n,'new copies',v.view?.mended]));assert.deepEqual(wrong,[]);assert.ok(Math.abs(l[0].view.n-l[1].view.n)<40);assert.deepEqual(l.map(v=>v.on),[true,true]);if(seconds<5)assert.deepEqual(l.map(v=>v.view.mended),[0,0]);assert.deepEqual(l.flatMap(v=>v.errors),[])
  }
  say('compared',compared())
})
