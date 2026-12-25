import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
const open=()=>arena({seed:5,minds:[false,true],pours:true,force:true,might:true,grabs:true,wakes:true,whole:true,drops:true,covers:true,things:true,dives:true,city:near(worlds[0].key,worlds[0].seed).grid,climb:{home:0,worlds}})
test('with every power switched on, a body still knows what its hands are doing',()=>{
  const a=open(),s=a.s,seen=new Set;let reel=0
  for(let i=0;i<120*14;i++){const d=s.f[1].x.map((v,k)=>v-s.f[0].x[k]),l=Math.hypot(...d),hit=l<5&&i%50===0;a.step([{...still,move:l>2.5?d.map(v=>v/l):[0,0,0],dare:s.climb.mood!=='fight'&&i%40===0,jobs:hit?['quick']:[],on:[]},null])
    for(const f of s.f){assert.equal(typeof f.fist,'object',`step ${i}: ${f.fist}`);assert.ok(Number.isFinite(f.packed??0));if(f.fist.phase)seen.add(f.fist.phase);if(f.fist.reel>0)reel++}}
  assert.ok(seen.has('ready')&&seen.has('live'),[...seen].join());assert.ok(reel>5,`${reel} steps of somebody reeling`)
})
