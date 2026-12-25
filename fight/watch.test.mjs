// Watch Deji fight: the address opens the fight itself, nobody sits at the controls, the same numbers give the same fight, and any button gives you the body.
import test from 'node:test';import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs';import {arena} from './arena.mjs';import {worlds} from './voyage.mjs';import {near} from './skyline.mjs';import {head} from './heads.mjs'
const ALL={pours:true,whole:true,might:true,grabs:true,dives:true,force:true,drops:true,covers:true,things:true,seas:true,wakes:true},w=worlds[0]
const duel=n=>{const minds=[head('deji',{seed:n*100,fast:true}),head('mei',{seed:n*100+1,fast:true})];return arena({seed:w.seed+n,tempo:true,climb:{home:0,worlds,start:5},...ALL,minds,city:near(w.key,w.seed).grid,fighters:['deji','mei'].map((name,i)=>({name,side:i?'Two':'One',mind:minds[i]})),owns:['deji','mei']})}
const told=A=>JSON.stringify(A.s.f.map(f=>[f.x,f.v,f.charge]))
test('the same numbers at the start are the same fight, blow for blow; another number is another fight',()=>{
  const run=n=>{const A=duel(n),row=[];for(let k=0;k<1200;k++){A.step([null,null]);for(const e of A.s.events)if(/^(hit|soak|spring|sunder|clash)$/.test(e.type))row.push(e.type+e.tick+e.by)}return {row,end:told(A)}}
  const a=run(3),b=run(3),c=run(4);assert.deepEqual(a,b);assert.notEqual(a.end,c.end);assert.ok(a.row.length>=5,`${a.row.length} blows in ten seconds`)})
test('the link opens in the middle of it, and the first button gives the body',async()=>{
  const page=openPage({search:'?watch=deji&seed=3&open'});const doc=page.doc;doc.createTextNode??=data=>({data,get textContent(){return this.data}});Object.defineProperty(doc,'head',{get:()=>new Error().stack.includes('/folk.mjs')?{append(){}}:undefined}) // the paper page has no head: like more.page.test.mjs
  await import('./play.mjs?watching');for(let k=0;k<240;k++)page.turn()
  const s=globalThis.chimera.arena.s,on=page.doc.body.classList;assert.deepEqual(s.f.map(f=>f.kind??f.name).map(n=>String(n).toLowerCase()),['deji','mei']);assert.deepEqual(s.minds.map(m=>typeof m),['function','function']);assert.ok(on.contains('watched')&&!on.contains('outside'),String(on))
  assert.equal(s.heads.seed,3);assert.equal(s.phase,'fight');assert.ok(s.time>1,'time '+s.time);assert.ok(Math.hypot(...s.f[0].x.map((v,i)=>v-s.f[1].x[i]))<40,'they are at each other')
  globalThis.HTMLElement.prototype.querySelector??=()=>null;page.down('KeyW');page.turn();page.turn();assert.equal(s.minds[0],false);assert.equal(typeof s.minds[1],'function');assert.ok(!on.contains('watched'));page.close()
})
