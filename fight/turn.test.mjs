import test from 'node:test'
import assert from 'node:assert/strict'
import {makeTurns,LOOK} from './turn.mjs'
const p=(n,asked=[],o={})=>({n,asked,held:asked.length>0,list:3,now:0,...o}),dt=1/60
const over=(t,...people)=>{for(let k=0;k<LOOK*60+2;k++)t.step(dt,{fight:false,people:people.length?people:[p(1),p(2)]})}
test('nothing happens during a round, or in the breath after the last blow',()=>{
  const t=makeTurns();assert.deepEqual(t.step(dt,{fight:true,people:[p(1,['jump']),p(2,['after'])]}),[]);assert.deepEqual(t.step(dt,{fight:false,people:[p(1,['jump']),p(2,['after'])]}),[]);assert.ok(t.counts(1)&&t.counts(2)&&!t.rush)
})
test('one press and the next round comes at once, for both, and that press is no jump',()=>{
  const t=makeTurns();over(t);assert.deepEqual(t.step(dt,{fight:false,people:[p(1),p(2,['jump'])]}),[{n:2,what:'next'}]);assert.ok(t.rush);assert.equal(t.counts(2),false);assert.ok(t.counts(1))
  assert.deepEqual(t.step(dt,{fight:false,people:[p(1,['jump']),p(2,[],{held:true})]}),[],'once is enough');t.step(dt,{fight:true,people:[p(1),p(2,[],{held:true})]});assert.equal(t.rush,false);assert.equal(t.counts(2),false,'still down');t.step(dt,{fight:true,people:[p(1),p(2)]});assert.ok(t.counts(2))
})
test('one goes back to choosing, alone, and the bell waits for them',()=>{
  const t=makeTurns();over(t);assert.equal(t.step(dt,{fight:false,people:[p(1),p(2,['after'])]})[0].what,'choose');assert.ok(t.choosing(2)&&!t.choosing(1));assert.ok(t.counts(1)&&!t.counts(2));assert.equal(t.holds(false),false,'the city mends on');assert.equal(t.holds(true),true)
  assert.equal(t.step(dt,{fight:true,people:[p(1,['jump','quick']),p(2)]}).length,0,'the other cannot start without them');assert.equal(t.holds(true),true)
  assert.equal(t.step(dt,{fight:true,people:[p(1),p(2,['before'])]})[0].at,2,'round the list');assert.deepEqual(t.step(dt,{fight:true,people:[p(1),p(2,['jump'])]}),[{n:2,what:'take',at:2}]);assert.equal(t.holds(true),false);assert.equal(t.counts(2),false);t.step(dt,{fight:true,people:[p(1),p(2)]});assert.ok(t.counts(2))
})
test('left and right on the D-pad are somebody else between rounds and while choosing, and nothing during a round',()=>{
  const t=makeTurns();for(const id of ['join','tag'])assert.deepEqual(t.step(dt,{fight:true,people:[p(1),p(2,[id])]}),[]);assert.ok(t.counts(2));t.step(dt,{fight:false,people:[p(1),p(2,['join'])]});assert.equal(t.choosing(2),false,'nor in the breath after the last blow')
  over(t);assert.deepEqual(t.step(dt,{fight:false,people:[p(1),p(2,['join'])]}),[{n:2,what:'choose',at:0}]);assert.equal(t.choosing(1),false);assert.equal(t.step(dt,{fight:false,people:[p(1),p(2,['join'])]})[0].at,1);assert.equal(t.step(dt,{fight:true,people:[p(1),p(2,['tag'])]})[0].at,0)
  t.step(dt,{fight:true,people:[p(1),p(2,['jump'])]});t.step(dt,{fight:true,people:[p(1),p(2)]});assert.deepEqual(t.step(dt,{fight:true,people:[p(1),p(2,['tag'])]}),[]);assert.ok(t.counts(2))
})
test('whoever leaves the screen holds nobody up',()=>{const t=makeTurns();over(t);t.step(dt,{fight:false,people:[p(1),p(2,['after'])]});t.step(dt,{fight:true,people:[p(1)]});assert.equal(t.holds(true),false);assert.equal(t.choosing(2),false)})
test('nobody can stand on the one the other has',()=>{const t=makeTurns();over(t);const o={list:4,now:0,skip:1};t.step(dt,{fight:false,people:[p(1,['after'],o),p(2)]});assert.equal(t.step(dt,{fight:false,people:[p(1,['after'],o),p(2)]})[0].at,2);assert.equal(t.step(dt,{fight:false,people:[p(1,['before'],o),p(2)]})[0].at,0)})
