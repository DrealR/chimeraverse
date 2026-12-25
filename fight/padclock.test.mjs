import test from 'node:test'
import assert from 'node:assert/strict'
import {makeClock,GEARS,START} from './padclock.mjs'
import {gear} from './pad-rattle/laws.mjs'
import {cases} from './pad-rattle/cases.mjs'
const go=(c,s,dt=1/60)=>{const seen=[];for(let t=0;t<s;t+=dt)seen.push(c.tick(dt));return seen}
test('the checked rule and the one written by hand agree on every pair of bytes',()=>{for(let a=0;a<256;a++)for(let b=0;b<256;b++)assert.equal(gear(a,b),cases.gear(a,b),a+' '+b)})
test('nothing is slowed until practice begins, and it begins at 45 of a hundred, smoothly',()=>{
  const c=makeClock();assert.ok(go(c,1).every(p=>p===1));c.slower();assert.equal(c.goal,1,'outside practice the arrows do nothing');c.run(true);assert.equal(c.goal,.45);assert.equal(GEARS[START],.45)
  const seen=go(c,2);assert.equal(seen.at(-1),.45);for(let i=1;i<seen.length;i++)assert.ok(seen[i]<=seen[i-1]&&seen[i-1]-seen[i]<.07,'no jump')
})
test('faster and slower go one speed at a time and stop at both ends, and leaving is full speed again',()=>{
  const c=makeClock();c.run(true);for(let i=0;i<9;i++)c.faster();assert.equal(c.goal,1);c.slower();assert.equal(c.goal,.8);for(let i=0;i<9;i++)c.slower();assert.equal(c.goal,.25);go(c,2);c.run(false);const back=go(c,2);assert.ok(back[0]<.4);assert.equal(back.at(-1),1);c.run(true);assert.equal(c.goal,.25,'the speed you chose is kept')
})
test('a fast screen and a slow one reach the same speed in the same time',()=>{const a=makeClock(),b=makeClock();a.run(true);b.run(true);assert.ok(Math.abs(go(a,.3,1/240).at(-1)-go(b,.3,1/30).at(-1))<.02)})
test('even the slowest lets the law step every second picture, so a press never waits longer',()=>assert.ok(GEARS[0]/60*2>=1/120))
