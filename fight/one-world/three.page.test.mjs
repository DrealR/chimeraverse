// A third window watches, the first one closes, and the world goes on. In a laid-out game, by itself:   node fight/one-world/three.page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {stage} from './window.rig.mjs'
test('a third who watches, a keeper who leaves, the watcher plays, and home again',async t=>{
  const {go,views,until,say,wrong,truth,compared,enter,set}=stage(t),a=await enter('first',11),b=await enter('second',22),c=await enter('third',33);await a.ask('share');await until(([x])=>x.on);await go(1);await b.ask('join');assert.ok(await until(([,y])=>y.on&&y.view.line.length===2))
  await c.ask('join');assert.ok(await until(([,,z])=>z.on&&z.view.line.length===3));await go(6,{drawn:true});let [x,y,z]=await views();assert.match(z.said,/Both places are taken, you can watch/);assert.equal(z.free,true,'with a camera of its own');assert.deepEqual(wrong,[]);assert.ok(z.view.n>0);say('three')
  const n=x.view.n;await a.end();set(b,c);await go(10);[y,z]=await views();say('the first one is gone',y.state,z.state);assert.equal(y.state,'keeper');assert.ok(y.view.n>n+700,'it went on');assert.equal(z.view.boss,y.view.boss);assert.deepEqual(wrong,[]);assert.deepEqual(y.minds,['function','hands'])
  await c.ask('join');assert.ok(await until(([,z])=>z.me===0&&z.view.line.filter(q=>q[1]>=0).length===2));await go(8);const l=await views();assert.deepEqual(wrong,[]);assert.deepEqual(l.flatMap(v=>v.errors),[]);say('the watcher plays, compared',compared(),'at',truth.size)
  await c.ask('leave');z=await c.view();assert.equal(z.on,false);assert.equal(z.guest,false);assert.equal(z.me,0,'back in your own world, which waited')
})
