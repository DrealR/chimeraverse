// node --test onetime.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeOneClock} from './onetime.mjs'
const run=(c,seconds,dt=1/60)=>{const seen=[];for(let t=0;t<seconds;t+=dt)seen.push(c.tick(dt));return seen}
test('nobody asks, and it goes at full speed, exactly',()=>{const c=makeOneClock();assert.deepEqual([...new Set(run(c,1))],[1])})
test('the slowest who asks is obeyed, and full speed is no wish at all',()=>{
  const c=makeOneClock();c.speed(.45,'practice');assert.equal(c.goal,.45);c.speed(0,'stop');assert.equal(c.goal,0);c.speed(.8,'other');assert.equal(c.goal,0)
  c.speed(1,'stop');assert.equal(c.goal,.45);c.speed(1,'practice');assert.equal(c.goal,.8);c.speed(1,'other');assert.equal(c.goal,1);assert.deepEqual(c.asks,[])
})
test('it glides, one way only, and arrives at the very number',()=>{
  const c=makeOneClock();c.speed(.45,'practice');const s=run(c,2);s.reduce((a,b)=>{assert.ok(b<=a);return b},1);assert.ok(s[0]>.9,'no jump');assert.equal(s.at(-1),.45)
  c.speed(0,'stop');assert.equal(run(c,2).at(-1),0,'a stop is a stop, not nearly one');c.speed(1,'stop');c.speed(1,'practice');assert.equal(run(c,2).at(-1),1)
})
test('a moment can begin from a stand, and it is soon at full speed',()=>{const c=makeOneClock();c.from(0);assert.equal(c.pace,0);assert.ok(run(c,.4).at(-1)>.85);assert.equal(run(c,1).at(-1),1)})
test('what is no number between a stop and full speed does no harm',()=>{const c=makeOneClock();for(const k of [NaN,undefined,Infinity,'x'])c.speed(k,'odd');assert.equal(c.goal,1);c.speed(-3,'odd');assert.equal(c.goal,0);c.speed(7,'odd');assert.equal(c.goal,1)})
test('the same time in other slices ends at the same speed',()=>{const a=makeOneClock(),b=makeOneClock();a.speed(.2,'x');b.speed(.2,'x');run(a,.25,1/240);run(b,.25,1/60);assert.ok(Math.abs(a.pace-b.pace)<.02)})
test('a stop is there in a fifth of a second',()=>{const c=makeOneClock();c.speed(0,'stop');assert.equal(run(c,.2).at(-1),0)})
