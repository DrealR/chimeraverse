import test from 'node:test'
import assert from 'node:assert/strict'
import {boltsOf,shownAt,makeVergeShow,LIFE,CLEAR,RED,BRIGHT} from './verge.look.mjs'
const e={type:'verge-bolt',by:0,seed:123456,close:160,at:[0,3,0]}
test('the same seed draws the same bolt, another seed another one',()=>{assert.deepEqual(boltsOf(e,0,{ground:-2}),boltsOf(e,0,{ground:-2}));assert.notDeepEqual(boltsOf(e,0),boltsOf({...e,seed:123457},0));assert.notDeepEqual(boltsOf(e,0),boltsOf(e,1))})
test('a bolt is one jagged line with branches: every piece begins where another ended or where the bolt began',()=>{for(let s=1;s<200;s++){const l=boltsOf({...e,seed:s*7919},0,{ground:-2}),ends=new Set(l.map(q=>q.b.join()));let starts=0;for(const q of l){assert.ok([...q.a,...q.b,q.w0,q.w1].every(Number.isFinite));if(!ends.has(q.a.join()))starts++}assert.equal(starts,4,'two from the body, two on the ground');assert.ok(l.length<=200,l.length)}})
test('on the ground it stays on the ground, and in the air there is none',()=>{const g=boltsOf(e,0,{ground:-2}),air=boltsOf(e,0,{ground:null});assert.ok(g.length>air.length);assert.deepEqual(g.slice(0,air.length),air);for(const q of g.slice(air.length))for(const p of [q.a,q.b])assert.ok(p[1]>=-1.951&&p[1]<=-1.7)})
test('two meet in the middle and never touch a body',()=>{for(let s=1;s<200;s++){const at=[0,3,0],a=[-6,3.4,1],b=[6,2.6,-1],l=boltsOf({type:'verge-meet',seed:s*104729,close:170,at,by:0,to:1},0,{a,b});assert.ok(l.some(q=>Math.hypot(...q.b)<1e-9));for(const q of l)for(const p of [q.a,q.b])for(const x of [a,b])assert.ok(Math.hypot(p[0]+at[0]-x[0],p[1]+at[1]-x[1],p[2]+at[2]-x[2])>=CLEAR-1e-6)}})
test('it goes in three jumps and is gone in a fifth of a second',()=>{const seen=new Set;for(let t=0;t<LIFE*.6;t+=.002)seen.add(shownAt(t).to);assert.equal(seen.size,3);assert.equal(shownAt(LIFE),null);assert.equal(shownAt(-.01),null)})
test('the show: nothing asked of the picture when there is nothing, red first and gold when nearly there, one shape when calm',()=>{
  const view={},pen={lamp(){}},s={f:[{x:[0,3,0]},{x:[9,3,0]}]},at=i=>s.f[i].x
  for(const calm of [false,true]){const v=makeVergeShow({calm});v.draw(view,pen,{time:1,at});assert.equal(view.verge,null);v.hear([e,{type:'hit',by:0}],s,{ground:()=>1});assert.equal(v.live.length,1);v.draw(view,pen,{time:1.05,at});assert.equal(typeof view.verge,'function');assert.equal(v.lists[0].edge,RED);assert.equal(v.live[0].shapes[1]===null,calm);v.draw(view,pen,{time:3,at});assert.equal(view.verge,null);assert.equal(v.live.length,0)
    v.hear([{...e,close:220}],s);v.draw(view,pen,{time:3.05,at});assert.equal(v.lists[0].edge,BRIGHT)}
})
