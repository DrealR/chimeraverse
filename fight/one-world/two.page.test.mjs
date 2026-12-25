// Two windows with the real page in them, one world. In a laid-out game, by itself:   node fight/one-world/two.page.test.mjs [seconds of fight]
import test from 'node:test'
import assert from 'node:assert/strict'
import {stage} from './window.rig.mjs'
const LONG=Number(process.argv[2])||20
test('share, join, one fight, and lost, late and doubled messages',async t=>{
  const {go,views,until,say,wrong,truth,compared,enter}=stage(t),a=await enter('first',11),b=await enter('second',22);say('two windows')
  assert.equal(a.begun.opened+b.begun.opened,0,'no channel until somebody asks');await go(2);let [x,y]=await views();assert.equal(x.opened+y.opened,0);assert.notEqual(x.sum,y.sum,'two worlds');const home=y
  await b.ask('join');assert.ok(await until(([,y])=>/Nobody shares/.test(y.said),8));[x,y]=await views();assert.equal(x.opened,0);assert.equal(y.state,'out')
  await a.ask('share');assert.ok(await until(([x])=>x.on));await go(1);await b.ask('join');assert.ok(await until(([,y])=>y.on&&y.me===1&&y.view.line.length===2),'in, and in the other body');say('in');truth.clear();await go(LONG)
  ;[x,y]=await views();assert.deepEqual(wrong,[]);assert.ok(compared()>LONG);assert.deepEqual(x.minds,['hands','hands']);assert.deepEqual(y.minds,['hands','hands']);assert.equal(y.writes,home.writes,'a guest writes nothing on the shelf')
  await a.ask('bad',{list:[{k:'steps',how:'lost'},{k:'steps',how:'late'},{k:'steps',how:'twice'},{k:'steps',how:'lost'}]});await b.ask('bad',{list:[{k:'press',how:'lost'},{k:'press',how:'twice'},{k:'press',how:'late'}]});await go(8);assert.deepEqual(wrong,[])
  const l=await views();assert.deepEqual(l.flatMap(v=>v.errors),[]);assert.deepEqual(l.map(v=>v.view.mended),[0,0]);say('compared',compared(),'numbers of the whole world, at',truth.size,'steps, all the same')
})
