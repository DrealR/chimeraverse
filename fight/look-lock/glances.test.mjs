import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {makeGlances,TURNS} from './glances.mjs'
const dt=1/120,{hypot,PI}=Math,press=()=>({move:[0,0,0],stroke:[[0,0,0],[1,0,.1]],power:'beam',grab:true})
const world=(places,solid=()=>false)=>{const s={tick:0,time:0,flown:[],f:places.map((x,i)=>({i,side:i,x,v:[0,0,0],face:[0,0,-1],target:-1,out:false,within:-1}))},g=makeGlances({s,solid,machine:f=>f.i===0,friends:(a,b)=>a.side===b.side});return {s,g,go(want,n=1){let u;for(let i=0;i<n;i++){s.tick++;s.time+=dt;if(want!==null)s.f[0].target=want;u=s.f.map(press);g.hands(u,dt);want=null}return u[0]}}}

test('a machine means somebody new when its look gets there, not before, and as fast as a quick hand',()=>{
  const {s,go}=world([[0,40,0],[0,40,-50],[50,40,0]]);go(1);assert.equal(s.f[0].target,1,'right ahead: at once');let n=0;go(2);while(s.f[0].target!==2&&n<200){n++;go(null)}
  const least=PI/4/TURNS;assert.ok(n*dt>least*.9&&n*dt<least+.12,`${(n*dt*1e3).toFixed(0)} ms for a quarter turn`);go(null,60);assert.equal(s.f[0].target,2)
})
test('through a wall it means nobody: it still goes after them, and it keeps its light and its hands to itself',()=>{
  const wall=p=>p[2]<-20&&p[2]>-22,{s,go}=world([[0,40,0],[0,40,-50],[50,40,0]],wall),u=go(1,30);assert.equal(s.f[0].target,1,'whom it goes after');assert.equal(u.power,null);assert.equal(u.grab,null);assert.equal(u.stroke,null);const w=go(2,120);assert.equal(s.f[0].target,2);assert.equal(w.power,'beam','and whom it sees it may shoot at')
})
test('a body in somebody’s hands is left alone, and what they said last is remembered for a quarter of a second',()=>{
  const {s,g}=world([[0,40,0],[0,40,-50],[50,40,0]]),u=s.f.map(press);u[1].target=2;s.flown=[false,true,false];s.f[1].target=2;g.hands(u,dt);assert.equal(s.f[1].target,2);assert.equal(u[1].power,'beam');assert.equal(g.keeps(s.f[1]),true)
  s.tick+=20;assert.equal(g.keeps(s.f[1]),true);s.tick+=20;assert.equal(g.keeps(s.f[1]),false,'said nothing for long: the law looks for somebody again');s.tick-=40;s.f[2].out=true;assert.equal(g.keeps(s.f[1]),false)
})
const fitted=existsSync(new URL('../arena.mjs',import.meta.url)),only={skip:!fitted&&'needs the fitted game'}
const {arena,still}=fitted?await import('../arena.mjs'):{},{copy,back}=fitted?await import('../kept.mjs'):{}
const many=(more={},n=5,seed=9)=>arena({seed,tempo:true,pours:true,whole:true,might:true,grabs:true,dives:true,force:true,fighters:Array.from({length:n},(_,i)=>({name:'N'+i,mind:true})),...more})
test('in the real fight: the same seed is the same fight, going back takes the looks along, and without the word nothing is different',only,()=>{
  const run=(more,k=900)=>{const a=many(more);for(let i=0;i<k;i++)a.step([]);return a.print()};assert.equal(run({looks:true}),run({looks:true}));assert.equal(run({}),run({looks:false}))
  const a=many({looks:true});for(let i=0;i<700;i++)a.step([]);const c=copy([a]);for(let i=0;i<400;i++)a.step([]);const p=a.print(),l=JSON.stringify(a.s.looks);back(c);for(let i=0;i<400;i++)a.step([]);assert.equal(a.print(),p);assert.equal(JSON.stringify(a.s.looks),l)
})
test('in the real fight: machines still fight about as much as before',only,()=>{
  const blows=more=>{let n=0;for(const seed of [3,4,5]){const a=many(more,5,seed);for(let i=0;i<120*20;i++){a.step([]);for(const e of a.s.events)if(['hit','burn','block','clash','parry','soak'].includes(e.type))n++}}return n},was=blows({}),now=blows({looks:true});assert.ok(now>was*.6&&now<was*1.7,`${was} before, ${now} now`)
})
test('in the real fight: a grab goes for the one you looked at, not for whoever stands behind you',only,()=>{
  const go=more=>{const a=arena({seed:7,tempo:true,pours:true,whole:true,might:true,grabs:true,dives:true,force:true,fighters:Array.from({length:4},(_,i)=>({name:'N'+i,mind:false})),...more}),f=a.s.f,put=()=>{[[0,190,0],[0,190,-14],[0,190,8],[60,190,0]].forEach((x,i)=>{f[i].x=x;f[i].v=[0,0,0];f[i].p=[0,0,0]});f[0].charge=4e7}
    for(let i=0;i<500&&a.s.phase!=='fight';i++)a.step([]);for(let i=0;i<20;i++){put();a.step([{...still,target:1},still,still,still])}put();a.step([{...still,grab:true},still,still,still]);return f[0].act?.at??f[0].hold?.to??null}
  assert.equal(go({}),2,'as it was: the nearest, behind you');assert.equal(go({looks:true}),1)
})
