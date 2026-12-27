// Takeoff is one move: up from the ground once, and never back to it on the way.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
const u=(o={})=>({...still,move:[0,0,0],jobs:{},on:[],...o}),up=u({move:[0,1,0]}),pad=(t,held)=>u({jobs:{jump:t<held,rise:t>=.18&&t<held}}),key=(t,held)=>t<held?up:u()
// Heights over the street and speeds upward, step by step, and the step in which the body leaves it. before: runs up to it first.
function run(hand,{answers=true,secs=1.8,n=12,prep=()=>{}}={}){
  const a=arena({seed:worlds[0].seed,minds:[false,false],whole:true,drops:true,covers:true,things:true,dives:true,seas:true,wakes:true,strong:true,city:near(worlds[0].key,worlds[0].seed).grid,climb:{home:0,worlds,answers}}),f=a.s.f[0]
  for(let k=0;k<72;k++)a.step([u(),u()]);a.s.climb.wings[0]=true;a.s.climb.atoms[0]=n;prep(a);const y=f.x[1],h=[],v=[],load=[];let left=null,air=null
  for(let k=0;k<Math.round(secs*120);k++){a.step([hand(k/120),u()]);h.push(f.x[1]-y);v.push(f.v[1]);load.push(a.s.climb.load?.[0]??0);if(left===null&&f.v[1]>5)left=k;if(air===null&&a.s.climb.mode[0]==='air')air=k}
  return {h,v,load,left,air,a}
}
test('held on the street the feet stay down until it goes, and then it only goes up',()=>{
  for(const hand of [pad,key])for(const held of [.2,.3,.45,.6,.75,2]){const w=run(t=>hand(t,held)),k=w.air
    assert.ok(k!==null,'it flies');assert.ok(Math.max(...w.h.slice(0,k))<.15,`${held}: ${Math.max(...w.h.slice(0,k))} m before it went`);assert.ok(k/120<=Math.min(held,.81)+.02,`${k/120}`)
    for(let i=k+1;i<k+60;i++)assert.ok(w.h[i]>=w.h[i-1]-1e-6,`${held}: down again ${i-k} steps after`);assert.ok(w.h[k+30]>6)}
})
test('the legs are bent from the first step on, and more the longer it is held',()=>{const w=run(t=>pad(t,.6));assert.ok(w.load[1]>0&&w.load[30]>w.load[10]&&w.load[10]>w.load[2])})
test('a short tap goes when the thumb lets go, and it is the same hop',()=>{
  for(const hand of [pad,key])for(const held of [.02,.06,.12,.15]){const p=run(t=>hand(t,held),{secs:2.4}),q=run(t=>hand(t,held),{secs:2.4,answers:false})
    assert.ok((p.left-Math.ceil(held*120))<=1&&p.left<=20,`${held}: left after ${p.left} steps`);assert.equal(p.air,null,'a hop is no flight');assert.ok(Math.abs(Math.max(...p.h)-Math.max(...q.h))<.02*Math.max(...q.h),`${Math.max(...p.h)} and ${Math.max(...q.h)}`)}
})
test('a tap and another tap: from the hop straight into the air, and the ground is not touched between',()=>{
  for(const gap of [.2,.35,.6,1,1.5]){const w=run(t=>u({jobs:{jump:t<.08||t>gap&&t<gap+.08}}),{secs:gap+.8});assert.ok(w.air!==null,`${gap}`);assert.ok(Math.min(...w.h.slice(w.left+6))>.3,`${gap}: ${Math.min(...w.h.slice(w.left+6))}`)}
})
test('nobody on the run waits: leaning, on the run or with a boost it goes in the step it is pressed, and leaning a moment later it goes then',()=>{
  const lean=t=>({...pad(t,.1),move:[0,0,.9]}),late=t=>({...pad(t,.5),move:t>.05?[0,0,.9]:[0,0,0]})
  const p=run(lean);assert.ok(p.left<=1,`${p.left}`);const q=run(late);assert.ok(q.left<=8,`${q.left}`)
  const fast=run(t=>({...pad(Math.max(0,t-.5),t<.5?0:.1),move:[0,0,1],boost:t>.3}),{secs:1.4});assert.ok(fast.left<=62,`${fast.left}`)
})
test('in a fight with somebody close by it goes at once',()=>{const w=run(t=>pad(t,.1),{prep:a=>{a.s.climb.mood='fight';a.s.f[0].target=1;const o=a.s.f[1],f=a.s.f[0];o.x=[f.x[0]+8,f.x[1],f.x[2]]}});assert.ok(w.left<=1,`${w.left}`)})
