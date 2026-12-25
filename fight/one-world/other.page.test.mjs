// Somebody whose town is built in another way is another game, even if every rule is the same. In a laid-out game:   node fight/one-world/other.page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {stage} from './window.rig.mjs'
import {openHost} from './host.mjs'
test('another town, an older build: both stay in their own world, and both read why',async t=>{
  const h=await openHost({port:0});t.after(()=>h.close());const {until,views,enter,say}=stage(t),a=await enter('here',71,2,{build:'2001-02-03-04-45-59z'}),b=await enter('built',72,2,{build:'2001-02-03-04-45-59z',town:1}),c=await enter('older',73,2,{build:'2001-02-03-03-35-36z'})
  await a.ask('link',{text:h.link});assert.ok(await until(([x])=>x.sheet==='first'))
  await b.ask('link',{text:h.link});assert.ok(await until(([,y])=>/changed/.test(y.told)));let [x,y,z]=await views();assert.match(x.told,/changed/);assert.equal(y.on,false);assert.equal(y.sheet,'start');const [p,q]=[x,y].map(v=>v.birth.split(/[.~]/));assert.deepEqual([...p.slice(0,3),p[4]],[...q.slice(0,3),q[4]],'the very same rules');assert.notEqual(p[3],q[3],'another town');say(y.told)
  await c.ask('link',{text:h.link});assert.ok(await until(([,,z])=>/Their game is newer/.test(z.told)));[x,y,z]=await views();assert.match(x.told,/Your game is newer/);assert.equal(z.on,false);assert.ok(x.on);assert.deepEqual([x,y,z].flatMap(v=>v.errors),[]);say(z.told)
})
