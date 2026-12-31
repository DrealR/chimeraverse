// Whoever pushes off in the very first step keeps their body, their arms and what they hold. And a blow never leans anybody further than a full push does.
import test from 'node:test'
import assert from 'node:assert/strict'
import {behind,soon} from './behind.mjs'
import {RULES} from './first.mjs'
import {play} from './fixture.mjs'
const all=q=>[...q.u,...q.belt,...q.top,...q.hand.flat(),...q.foot.flat(),...q.grip]
for(const upto of [1,9])test(`off from the first step, everything stays a number (rules ${upto})`,()=>{RULES.upto=upto
  for(const kind of [0,1,2,3]){const o=play({way:()=>[58,0,0],kind,steps:240}),bad=o.filter(q=>!all(q).every(Number.isFinite));assert.equal(bad.length,0,`kind ${kind}: ${bad.length} of ${o.length} pictures without arms, hands or body, first at step ${bad[0]?.tick}`)}})
test('asked for a moment before the start, it gives the start',()=>{
  const f={i:0,x:[3,60,0],p:[0,0,0],v:[0,0,0],mass:400,face:[0,0,1],down:0,act:null,out:false,heldBy:[],trail:[],armour:[],chips:[]},s={tick:0,time:0,f:[f],events:[],dirty:new Set},live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){s.tick++;s.time+=1/120;f.v[0]+=1;f.x[0]+=f.v[0]/120}},g=behind(live)
  for(let k=0;k<4;k++)g.step();const p=g.s.f[0];assert.deepEqual([...soon(p,-7)],[...soon(p,-99)]);assert.equal(soon(p,-7)[0],3)})
test('right after a blow nobody leans further than a full push',()=>{RULES.upto=1
  for(const kind of [0,1,2,3]){const o=play({way:k=>k<40?[0,0,0]:k<170?[240,0,0]:[-70,60,0],pull:600,kind,blow:170,steps:240}),far=Math.max(...o.map(q=>Math.hypot(...q.u)));assert.ok(far<1.001,`kind ${kind}: ${far.toFixed(1)} times a full push`)}})
