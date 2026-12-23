import test from 'node:test'
import assert from 'node:assert/strict'
import {cast,tints,seats,named,wants} from './train.mjs'
import {look} from './view.mjs'
import {paints} from './city.mjs'
import {arena} from './arena.mjs'
const names=cast.map(c=>c.name)
test('five bodies, two sides, and no two of them share a colour, a note or a place in the paint',()=>{
  assert.equal(cast.length,5);assert.deepEqual([...new Set(cast.map(c=>c.side))],['Sisters','Wizard']);assert.equal(new Set(names).size,5);assert.equal(new Set(cast.map(c=>c.note)).size,5)
  const ids=cast.flatMap(c=>c.paint);assert.equal(new Set(ids).size,20);for(const id of ids){assert.ok(look[id]?.length===8&&look[id].every(Number.isFinite),'no look for '+id);assert.ok(!Object.values(paints).includes(id),'the city uses '+id)}
  assert.equal(tints.length,4);for(const c of cast)assert.ok(c.slot>=0&&c.slot<4)
})
test('what they wear is real, small enough, and thinner when the armour is',()=>{
  for(const c of cast){const count=(share,x={})=>{let n=0;c.dress((o,s,id,heat=0)=>{assert.ok(o.every(Number.isFinite)&&s>.02&&s<.6,`${c.name} ${o} ${s}`);assert.ok(o.every(v=>Math.abs(v)<8));assert.ok(id>=0&&id<4&&Number.isInteger(id));assert.ok(heat>=0&&heat<=255);n++},{share,open:0,time:3,turned:5,cloak:[0,0,0],glowing:0,alarm:0,...x});return n}
    const whole=count(1),half=count(.55);assert.ok(whole>20&&whole<170,`${c.name} ${whole}`);assert.ok(half<whole,`${c.name} ${half} ${whole}`)
    for(const x of [{open:1,cloak:[.8,.4,2]},{open:-1,cloak:[-2,-2,-2],glowing:1,alarm:1}])count(1,x)}
})
test('the arena takes all five, on two sides',()=>{
  const a=arena({seed:3,whole:true,fighters:seats()});assert.equal(a.s.f.length,5);assert.deepEqual(a.s.sides,['Sisters','Wizard']);assert.deepEqual(a.s.f.map(f=>f.name),names)
})
test('it knows whom you mean',()=>{
  assert.equal(named('give Mei my energy',names,0),2);assert.equal(named('tag, ra!',names,0),3);assert.equal(named('ASTER',names,0),-1);assert.equal(named('meiosis',names),-1);assert.equal(named(null,names),-1);assert.equal(named('x'.repeat(500),names),-1)
  assert.equal(wants('be Mei',names,0),2);assert.equal(wants('Let me play as Ra!',names,0),3);assert.equal(wants('switch with Mei',names,0),-1);assert.equal(wants('be careful',names,0),-1);assert.equal(wants({},names),-1);assert.equal(wants('be __proto__',names),-1)
})
