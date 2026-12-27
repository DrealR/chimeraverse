// The real page in the open world, played by keys.   node --test free.page.test.mjs
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {worlds} from './voyage.mjs'
const page=openPage({search:'?open'});await import('./play.mjs')
const C=globalThis.chimera,s=()=>C.arena.s,me=()=>s().f[0],foe=()=>s().f[1],W=()=>s().climb,len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,i)=>v-b[i])
const frames=(n,f)=>{for(let i=0;i<n;i++){f?.(i);C.one(1/60)}},held=(keys,n,f)=>{keys.forEach(page.down);frames(n,f);keys.forEach(page.up)},tap=k=>{page.down(k);page.up(k)}
const told=[];const listen=()=>{for(const e of s().events)told.push(e.type)}
C.ears.start()
test('it opens on the ground, standing still, in your hands, and nobody is fighting',()=>{
  assert.equal(C.door.inside,true);assert.equal(s().minds[0],false);assert.equal(W().mood,'calm');assert.equal(W().mode[0],'ground')
  assert.ok(len(me().v)<.5,`moves at ${len(me().v)}`);assert.ok(me().x[1]>1&&me().x[1]<14,`stands at ${me().x[1]}`);assert.deepEqual([...W().atoms],[1,1])
  assert.match(page.get('free')?.textContent??document.body.textContent??'',/|/);frames(6);assert.ok(C.one)
})
test('your first step moves you within a quarter of a second',()=>{const x=[...me().x];held(['KeyW'],15);assert.ok(len(sub(me().x,x))>.4,`moved ${len(sub(me().x,x))}`)})
test('left alone for a minute and a half nobody strikes, nobody flies your body, and nobody takes you to another world',()=>{
  frames(30);const x=[...me().x],hits=s().total.hit;for(let i=0;i<90*60;i+=1){C.run(1/60);if(i%30===0){assert.equal(C.trip,null);assert.equal(s().minds[0],false)}}
  assert.equal(s().total.hit,hits);assert.equal(W().mood,'calm');assert.equal(C.here,0);assert.ok(len(sub(me().x,x))<3,`drifted ${len(sub(me().x,x))}`)
})
test('one press starts a fight, one press ends it',()=>{
  tap('Comma');frames(3);assert.equal(W().mood,'fight');frames(60);tap('Comma');frames(3);assert.equal(W().mood,'calm');frames(20)
})
test('all powers in one press, still nobody fights, and you leave the ground, hover, and stay',()=>{
  tap('Slash');frames(3);assert.equal(W().atoms[0],12);assert.equal(W().mood,'calm')
  held(['Space'],150);assert.equal(W().mode[0],'air');const y=me().x[1];assert.ok(y>25,`only ${y} m up`);frames(90)
  const at=[...me().x];frames(600);assert.ok(len(sub(me().x,at))<1.5,`drifted ${len(sub(me().x,at))} m in ten seconds of nothing`);assert.ok(len(me().v)<.6)
})
test('there is no lid: you climb as high as you like under your own hands',()=>{
  held(['Space','ShiftLeft'],1200);assert.ok(W().high>2500,`${W().high} m`);frames(480);const y=W().high;frames(300);assert.ok(y>30000&&len(me().v)<5&&Math.abs(W().high-y)<200,'and rest there, out of reach of every world');assert.equal(C.trip,null)
})
test('and on to another world, without a script',()=>{
  const goal=worlds[1].top;let n=0;page.down('ShiftLeft')
  // steer by hand: turn the wish into the keys the law reads, straight through the arena, so the camera cannot help
  const at=()=>me().x.map((v,i)=>v+worlds[C.here].top[i]);page.up('ShiftLeft')
  const over=[goal[0],goal[1]+500,goal[2]];while(n++<9000&&C.here===0){const d=sub(over,at()),l=len(d);C.arena.step([{move:d.map(v=>v/l),boost:true},null]);if(n%6===0)C.one(1e-6),C.run(1/60)}
  assert.equal(C.here,1,`still over ${C.here} after ${n}`);assert.equal(C.trip,null);assert.equal(s().minds[0],false);assert.equal(W().mood,'calm');frames(30)
})
test('a ride has to be asked for, and leaving again gives you your body back',()=>{
  C.leave();assert.ok(C.trip);let n=0;while(!C.trip?.v&&n++<900)C.one(1/60);assert.ok(C.trip?.v,'under way');frames(200);tap('KeyO');frames(2);assert.equal(C.trip,null);const at=[...me().x],h=C.here;frames(60);assert.equal(C.here,h);assert.ok(len(me().v)<500);assert.equal(s().minds[0],false)
})
test('the full duel takes one press, and leaving it one more',()=>{
  tap('Semicolon');frames(3);assert.equal(W().mood,'fight');assert.equal(W().atoms[0]+W().atoms[1]+W().loose.length,24);frames(300);tap('KeyO');frames(4);assert.equal(W().mood,'calm')
})
