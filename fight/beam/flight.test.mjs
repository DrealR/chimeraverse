// Light and wells. The law alone first, then a real fight, then the pen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {passes,into,feeds,wayOf,bendOf,turned,HEAVIEST} from './flight.law.mjs'
import {goes} from './aim.law.mjs'
import {bow} from './bow.page.mjs'
import {PRICE,weightOf} from '../well.law.mjs'
await import('../first.mjs').catch(()=>{})
const {arena}=await import('../arena.mjs')
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),unit=a=>a.map(v=>v/len(a)),deg=v=>v*180/Math.PI
const well=(at,m=1)=>({by:1,at,born:-9,life:99,m,J:PRICE*m}),ray=(x,d)=>({from:[...x],dir:unit(d),head:0,free:true,k:0})
const fly=(b,wells,n=560,ds=10/7)=>{for(let i=0;i<n;i++){const p=passes(b,ds,wells,1);if(into(p,wells,1))return p}return null}

test('with no well it flies exactly as before, to the last bit',()=>{const a=ray([3,50,-9],[.3,.1,1]),b=ray([3,50,-9],[.3,.1,1]);a.k=b.k=1/12000;for(let i=0;i<300;i++)assert.deepEqual(passes(a,1.4,[],1),goes(b,1.4,b.k));assert.deepEqual(a,b)
  const c={from:[0,9,0],dir:[0,0,1],head:0};assert.deepEqual(passes(c,2,[],1),[0,9,2]);assert.equal(c.head,2)})
test('it turns by 4Gm/(C²b), like the light of a star behind the sun',()=>{for(const m of [1,3])for(const b of [6,12,25]){const q=ray([b,50,-400],[0,0,1]);fly(q,[well([0,50,0],m)]);const got=turned([0,0,1],q.dir),want=bendOf(m,b);console.log(`  m ${m}, ${b} m beside it: ${deg(got).toFixed(1)} degrees, the formula says ${deg(want).toFixed(1)}`);if(want<.15)assert.ok(Math.abs(got/want-1)<.12,`${got} ${want}`);else assert.ok(got>=want,'the formula is for light far out. Close by it turns more, never less');assert.ok(q.dir[0]<0,'toward the well')}})
test('`from + dir·head` is where it is, all the way, and head is the way it flew',()=>{const q=ray([5,50,-60],[0,0,1]),w=[well([0,50,0],2)];let was=[5,50,-60],way=0;for(let i=0;i<90;i++){const p=passes(q,1.4,w,1);assert.ok(len(sub(p,q.from.map((v,k)=>v+q.dir[k]*q.head)))<1e-6);way+=len(sub(p,was));was=p}assert.ok(Math.abs(way/q.head-1)<.01,`${way} ${q.head}`);assert.ok(Math.abs(len(q.dir)-1)<1e-9)})
test('whoever aims at the middle of it feeds it, and every joule weighs',()=>{const w=well([0,50,0]),q=ray([0,50,-200],[0,0,1]);assert.ok(fly(q,[w]));const J=w.J;feeds(w,2.2e7);assert.equal(w.J,J+2.2e7);assert.ok(Math.abs(w.m-weightOf(w.J))<1e-9);feeds(w,1e12);assert.equal(w.m,HEAVIEST)})
test('one step or many small ones: nearly the same bow',()=>{const end=ds=>{const q=ray([4,50,-100],[0,0,1]);fly(q,[well([0,50,0],2)],Math.round(200/ds),ds);return q.dir};assert.ok(deg(turned(end(.2),end(10/7)))<.35,String(deg(turned(end(.2),end(10/7)))))})

// ---- in the fight
const open_={seed:7,minds:[null,null],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,pours:true},calm={move:[0,0,0]}
const ring=(at=[[0,160,-70],[0,160,70]])=>{const a=arena(open_);for(const i of [0,1]){const f=a.s.f[i];f.x=[...at[i]];f.p=[0,0,0];f.v=[0,0,0];f.charge=4e7}return a}
const shoot=(a,dir,n=80)=>{const said=[];let turn=0;for(let i=0;i<n;i++){a.step([{...calm,along:dir,...(i===0?{power:'beam'}:null)},calm]);said.push(...a.s.events);for(const b of a.s.beams)if(b.by===0)turn=Math.max(turn,turned(dir,b.dir))}return {said,turn}}
test('a shot that hits somebody goes round them when a well hangs beside its way',()=>{
  const plain=ring(),one=shoot(plain,[0,0,1]);assert.ok(one.said.some(e=>e.type==='burn'),'without a well it hits')
  const bent=ring(),w={...well([9,160,0],2),born:bent.s.time-1};bent.s.wells.push(w);const two=shoot(bent,[0,0,1]);console.log('  turned by',deg(two.turn).toFixed(1),'degrees');assert.ok(two.turn>.1);assert.ok(!two.said.some(e=>e.type==='burn'),'with one it does not')
})
test('a shot into the well makes it heavier by just what was paid, says so once, and leaves no light lying about',()=>{
  const a=ring(),w={...well([40,160,0]),born:a.s.time-1};a.s.wells.push(w);const d=unit(sub(w.at,a.s.f[0].x)),{said}=shoot(a,d,60),fed=said.filter(e=>e.type==='well-fed');assert.equal(fed.length,1,said.map(e=>e.type).join());assert.ok(fed[0].energy>1e6);assert.ok(Math.abs(w.J-PRICE-fed[0].energy)<1);assert.ok(w.m>1);assert.equal((a.s.lies??[]).length,0);assert.equal(a.s.beams.filter(b=>!b.done).length,0)
})
test('the same hands give the same fight, bit for bit',()=>{const run=()=>{const a=ring();a.s.wells.push({...well([12,160,0],2),born:-1});const {said}=shoot(a,unit([.05,0,1]),90);return JSON.stringify([a.s.f.map(f=>[f.x,f.p,f.charge]),said.map(e=>[e.type,e.at,e.energy]),a.s.wells])};assert.equal(run(),run())})

// ---- the pen
const pen_=()=>{const got={glow:[],lamp:[],light:[]};return {got,glow:(...v)=>got.glow.push(v),lamp:(...v)=>got.lamp.push(v),light:q=>{got.light.push(q);return true}}}
test('where nothing bends it is the very same pen',()=>{const p=pen_(),o={from:[0,50,0],dir:[0,0,1],far:300,time:1};assert.equal(bow(p,{...o,wells:[]}),p);assert.equal(bow(p,{...o,wells:[well([0,50,-900])]}),p);assert.equal(bow(p,{...o,wells:undefined}),p)})
test('a bow starts in the hand, goes on without a gap, ends where the light ends, and is at most four lights',()=>{
  for(const m of [1,2,4])for(const x of [3,6,14]){const p=pen_(),w=[well([x,50,90],m)],o={from:[0,50,0],dir:[0,0,1],far:260,wells:w,time:1},q=bow(p,o),way=wayOf({x:o.from,d:o.dir,far:260,wells:w,time:1});assert.notEqual(q,p);q.light({from:o.from,dir:o.dir,a:0,b:260,w:.7,head:true,k:1,open:.3});const L=p.got.light,at=(l,s)=>l.from.map((v,k)=>v+l.dir[k]*s);assert.ok(L.length>=1&&L.length<=4,String(L.length))
    assert.ok(len(sub(at(L[0],L[0].a),o.from))<1e-6);for(let i=1;i<L.length;i++){assert.ok(len(sub(at(L[i-1],L[i-1].b),at(L[i],L[i].a)))<.6,`gap ${m} ${x} ${i}: ${len(sub(at(L[i-1],L[i-1].b),at(L[i],L[i].a)))}`);assert.ok(deg(turned(L[i-1].dir,L[i].dir))<32,`corner ${deg(turned(L[i-1].dir,L[i].dir))}`)}
    assert.equal(L.filter(l=>l.head).length,1);assert.ok(L.at(-1).head);q.lamp([0,50,way.long],9,[1,1,1]);const end=way.at(way.long).p;assert.ok(len(sub(p.got.lamp[0][0],end))<1e-6);const one=[0,50,10];q.glow(one,one,1,0,1,1,1);assert.equal(p.got.glow[0][0],p.got.glow[0][1])}
})
