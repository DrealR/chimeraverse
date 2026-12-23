import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP,still,powers} from './arena.mjs'
import {C} from './clash.mjs'
import {speak} from './speak.mjs'
const go=(a,n,inputs)=>{for(let i=0;i<n;i++)a.step(inputs?.(a.s,i))}
const line=[[0,0,0],[1,0,.12]]
const speedOf=f=>Math.hypot(...f.v)
const place=(a,i,x)=>{const f=a.s.f[i];f.x=[...x];f.p=[0,0,0];f.v=[0,0,0]}

test('the same moves give the same fight, to the last block',()=>{
  const run=()=>{const a=arena({seed:5,minds:[true,true]});go(a,1500);return a.print()}
  assert.equal(run(),run())
})
test('a long fight loses no block, stays below light and stays in the world',()=>{
  const a=arena({seed:11,minds:[true,true]}),n=a.blocks(),m=a.s.f.map(a.shell);let top=0,broke=0,hits=0
  go(a,7200,()=>{for(const f of a.s.f){top=Math.max(top,speedOf(f));assert.ok(f.x.every(Number.isFinite));assert.ok(f.x[1]>0&&Math.hypot(f.x[0],f.x[2])<260)}
    if(a.s.tick%600===0){assert.equal(a.blocks(),n);assert.deepEqual(a.s.f.map(a.shell),m)}broke=Math.max(broke,a.s.loose.n);return undefined})
  hits=a.s.total.hit
  assert.equal(a.blocks(),n);assert.ok(top<C);assert.ok(top>250,'fast: '+top);assert.ok(broke>100,'the city breaks: '+broke);assert.ok(hits>=8,'they fight: '+hits)
})
test('a clean blow sends them flying, a last-moment guard sends you back',()=>{
  const meet=guard=>{const a=arena({seed:2,minds:[false,false]});place(a,0,[0,90,-20]);place(a,1,[0,90,20]);let out=null
    for(let i=0;i<240&&!out;i++){const d=Math.hypot(...a.s.f[0].x.map((x,k)=>x-a.s.f[1].x[k]));a.step([{...still,stroke:i===0?line:null},{...still,guard:guard&&d<14}]);out=a.s.events.find(e=>['hit','spring','soak'].includes(e.type))}
    return {out,a}}
  const clean=meet(false);assert.equal(clean.out.type,'hit');assert.ok(clean.a.s.f[1].v[2]>90)
  const back=meet(true);assert.equal(back.out.type,'spring');assert.ok(back.a.s.f[0].v[2]<-20,'thrown back '+back.a.s.f[0].v[2])
})
test('a fighter knocked at speed goes through a tower, and pays for it in speed',()=>{
  const a=arena({seed:2,minds:[false,false],city:'wall'}),n=a.blocks();place(a,1,[0,20,-30]);a.throw(1,[0,0,380]);const v0=speedOf(a.s.f[1]);go(a,60,()=>[still,still])
  assert.ok(a.s.f[1].x[2]>12,'came out at '+a.s.f[1].x[2]);assert.ok(speedOf(a.s.f[1])<v0*.9);assert.ok(a.s.total.block>8);go(a,600,()=>[still,still]);assert.equal(a.blocks(),n)
})
test('cut a tower at its foot and the rest comes down',()=>{
  const a=arena({seed:2,minds:[false,false],city:'wall'}),n=a.blocks();place(a,0,[0,120,-100]);place(a,1,[30,120,-100]);const high=a.tallest();a.fell(2);go(a,1400,()=>[still,still])
  assert.ok(a.tallest()<high*.7,`${a.tallest()} of ${high}`);assert.equal(a.blocks(),n);assert.equal(a.s.falling.length,0);assert.equal(a.s.slabs.length,0)
})
test('a cut tower goes over sideways as one piece, toward the side that was cut',()=>{
  const a=arena({seed:2,minds:[false,false],city:'wall'}),n=a.blocks();place(a,0,[0,120,-100]);place(a,1,[30,120,-100])
  for(let y=2;y<6;y++)for(let x=62;x<=81;x++)for(let z=69;z<73;z++)a.pull(x,y,z)
  let lean=0,way=null;go(a,900,()=>{assert.ok(a.s.slabs.every(q=>Number.isFinite(q.angle)));for(const q of a.s.slabs)if(q.angle>lean){lean=q.angle;way=q.way}return [still,still]})
  assert.ok(lean>.6,'leaned '+lean);assert.ok(way[2]<-.7,'toward the cut '+way);assert.equal(a.blocks(),n)
})
test('no loose block ever jumps',()=>{
  const a=arena({seed:2,minds:[false,false],city:'wall'}),L=a.s.loose;place(a,0,[0,120,-100]);place(a,1,[30,120,-100]);a.fell(2);let worst=0
  for(let i=0;i<500;i++){const was=new Map();for(let n=0;n<L.n;n++)was.set(L.home[n],[L.x[n*3],L.x[n*3+1],L.x[n*3+2]]);a.step([still,still]);for(let n=0;n<L.n;n++){const b=was.get(L.home[n]);if(b)worst=Math.max(worst,Math.hypot(b[0]-L.x[n*3],b[1]-L.x[n*3+1],b[2]-L.x[n*3+2]))}}
  assert.ok(worst<1.6,'moved '+worst+' m in one step')
})
test('the machine cannot answer faster than a person',()=>{
  const a=arena({seed:3,minds:[false,true]});place(a,0,[0,90,-15]);place(a,1,[0,90,15]);go(a,3,()=>[still])
  let when=null;for(let i=0;i<60&&when===null;i++){a.step([{...still,stroke:i===0?line:null}]);if(a.s.f[1].guard>=0)when=i}
  assert.ok(when===null||when>=Math.round(.18/STEP),'guarded after '+when)
})
test('every power costs stored energy and does nothing without it',()=>{
  for(const p of powers){const a=arena({seed:4,minds:[false,false]});a.s.f[0].charge=0;a.step([{...still,power:p},still]);assert.ok(!a.s.events.some(e=>e.type===p),p)
    a.s.f[0].charge=4e7;a.step([{...still,power:p},still]);assert.ok(a.s.events.some(e=>e.type===p),p);assert.ok(a.s.f[0].charge<4e7);go(a,500,()=>[still,still])}
})
test('when a round ends the city rebuilds itself and the fight goes on',()=>{
  const a=arena({seed:9,minds:[true,true]}),n=a.blocks(),home=a.city();let rounds=0
  for(let i=0;i<30000&&rounds<1;i++){a.step();if(a.s.events.some(e=>e.type==='ready'))rounds++}
  assert.equal(rounds,1);assert.equal(a.blocks(),n);assert.equal(a.city(),home);go(a,120);assert.equal(a.s.phase,'fight')
})
test('nonsense from a player is ignored',()=>{
  const a=arena({seed:1,minds:[false,false]});for(const bad of [null,{},{move:[NaN,1,0]},{move:'up'},{stroke:'x'},{stroke:[[1]]},{power:'__proto__'},7])a.step([bad,still])
  assert.ok(a.s.f[0].x.every(Number.isFinite))
})
test('chat, in plain words, drives the same fight',()=>{
  assert.equal(speak('beam').power,'beam');assert.equal(speak('fire the BEAM!').power,'beam');assert.equal(speak('drop a gravity well').power,'well')
  assert.ok(speak('strike up fast').stroke.at(-1)[1]>0);assert.ok(speak('hit him').stroke);assert.ok(speak('guard').guard>0);assert.ok(speak('fly up').move[1]>0)
  assert.equal(speak('what a nice day'),null);assert.equal(speak('<script>'),null);assert.equal(speak('x'.repeat(900)),null);assert.equal(speak(7),null)
})
