import test from 'node:test';import assert from 'node:assert/strict'
import {games} from '../games.mjs';import {flungBy,FLUNG} from './law.mjs';import {energyOf} from '../../clash.mjs'
// STREET: metres. Lower than this it is the road that throws you back, and it should: nobody falls through the world.
const len=v=>Math.hypot(...v),STREET=4.6,match=(walls,seed=7)=>games({seed,many:30,show:true,own:{name:'You'},routing:1,contest:2,mediumRevision:1,walls})
test('1 whoever steers keeps to the streets: only the knocked down and the pushed ask the wall',()=>{
  const f=(o)=>({v:[90,0,0],down:0,out:false,seam:null,...o})
  assert.equal(flungBy(f({})),false);assert.equal(flungBy(f({down:.5})),true);assert.equal(flungBy(f({down:.5,out:true})),false)
  assert.equal(flungBy(f({down:.5,v:[FLUNG.from-1,0,0]})),false);assert.equal(flungBy(f({down:.5,v:[8,0,0]}),true),true);assert.equal(flungBy(f({seam:{},v:[13,0,0]})),true)
})
test('2 in real matches nearly every flying body goes through stone and glass, and steel asks for more',()=>{
  let through=0,back=0,steel=0
  for(const seed of [7,11]){const g=match(1,seed),was=new Map();for(let k=0;k<120*35&&!g.result;k++){const v=g.s.f.map(f=>[len(f.v),f.down>0&&!f.out&&!f.heldBy?.length,f.through??0]);g.step()
    for(const f of g.s.f){const [sp,fl,t]=v[f.i];if(!fl||sp<40)continue;if((f.through??0)>t)through++;else if(f.rub===g.s.tick&&len(f.v)<sp*.75&&f.x[1]>STREET&&f.knock?.ground!==g.s.tick)back++}}}
  assert.ok(through>=20,`only ${through} went through`);assert.ok(through>=3*back,`${through} through, ${back} stopped or thrown back`)
})
test('3 nothing comes from nowhere: a body is never faster behind the wall than before it',()=>{
  const g=match(1,11);let n=0;for(let k=0;k<120*30&&!g.result;k++){const was=g.s.f.map(f=>[f.through??0,energyOf(f),f.down>0,f.hurtAt??0]);const e0=g.s.f.map(f=>len(f.v));g.step()
    for(const f of g.s.f){if((f.through??0)>was[f.i][0]&&was[f.i][2]){n++;assert.ok(len(f.v)<=e0[f.i]+14,`faster: ${e0[f.i]} to ${len(f.v)}`)}}}
  assert.ok(n>5)
})
test('4 the same presses give the same match, and the old rule is still there untouched',()=>{
  const sum=g=>g.s.f.reduce((a,f)=>a+f.x[0]*3+f.x[1]*5+f.x[2]*7,0),a=match(1),b=match(1),o=match(0),p=games({seed:7,many:30,show:true,own:{name:'You'},routing:1,contest:2,mediumRevision:1})
  for(let k=0;k<120*14;k++){a.step();b.step();o.step();p.step()}
  assert.equal(sum(a),sum(b));assert.equal(sum(o),sum(p));assert.equal(a.walls,1);assert.equal(o.walls,0);assert.equal(o.s.f.some(f=>f.through>0),false)
})
