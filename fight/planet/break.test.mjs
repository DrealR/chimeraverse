// The light that does not end, inside real fights on a laid-out game.   node fight/planet/break.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {game,has,all,place,blocks,still,near,len,sub,unit,N,worlds,FULL} from './rig.mjs'
import {HUSH,LASTS,LEAST,EMPTY} from './last.law.mjs'
import {WHITE,APART,BACK,gone,crack} from './crack.mjs'

test('hold on, and everything of yours is in it. Let go before that, and it is the big beam you know',()=>{
  const g=game();place(g,[0,120,0],[60,120,60]);const t=all(g,[0,-1,0],{after:.1});assert.ok(t>2.5&&t<6,'it takes '+t);assert.equal(has(g,'all-in').length,1);assert.equal(has(g,'hush').length,1);assert.ok(has(g,'all-in')[0].strength>.8)
  const b=game();place(b,[0,120,0],[60,120,60]);b.s.f[0].charge=FULL;for(let i=0;i<120*6;i++){const full=b.s.f[0].load>=.999;b.done||=full;b.step([{move:N,gather:!b.done,pouring:!b.done,power:i===0?'beam':null,along:[0,0,1]},still])}assert.equal(has(b,'all-in').length,0);assert.ok(has(b,'let-go').length===1&&has(b,'endless').length===0)
  const c=game();place(c,[0,120,0],[60,120,60]);assert.equal(all(c,[0,-1,0],{charge:LEAST*.7,hold:7}),null,'too little light never becomes it');assert.equal(has(c,'endless').length,0)
})
test('straight down it goes through the planet, out of the far side, and on',()=>{
  const g=game();place(g,[0,120,0],[70,120,60]);const n=blocks(g.s);all(g,[0,-1,0],{after:6});const h=has(g,'through',e=>e.what==='world');assert.equal(h.length,1);assert.ok(h[0].out[1]<-11900,'the far side '+h[0].out[1]);assert.ok(h[0].left>FULL*.7,'most of it goes on');assert.equal(has(g,'world-cracks').length,1);assert.ok(g.broken[0]&&g.broken[0].age>1);assert.ok(g.s.f[0].charge<EMPTY.enough);assert.equal(blocks(g.s),n,'no block is lost')
})
test('afterwards you have nothing: you fall, softly, and nobody dies of it',()=>{
  const g=game();place(g,[8,150,8],[90,150,90]);all(g,[0,1,0],{after:HUSH+LASTS+.1});const s=g.s,e=has(g,'drained');assert.equal(e.length,1);assert.ok(e[0].falls);assert.equal(s.f[0].last?.phase,'empty');let fast=0,low=1e9,lastV=0;for(let i=0;i<120*9&&s.f[0].last;i++){g.step([{move:[0,1,0],boost:true,guard:true,jobs:{jump:true,rise:true}},still]);assert.ok(!(s.f[0].guard>=0),'no guard');const v=-s.f[0].v[1];fast=Math.max(fast,v);if(s.f[0].x[1]>low+3&&s.f[0].x[1]>2)assert.fail('went up');low=Math.min(low,s.f[0].x[1]);if(s.f[0].x[1]>2)lastV=v}
  assert.ok(fast>12,'it is a fall '+fast);assert.ok(low<120,'down '+low);assert.ok(lastV<20,'soft at the end '+lastV);assert.equal(g.broken[0],null,'up is not through');assert.ok(has(g,'light-back').length===1)
})
test('hit while it fills, and all of it is lost',()=>{
  const g=game();place(g,[0,120,0],[40,120,0]);const s=g.s;s.f[0].charge=FULL;for(let i=0;i<120*8&&!has(g,'all-in-lost').length;i++){if(s.f[0].last?.phase==='all'&&s.f[0].last.age>.4)s.f[0].down=.8;g.step([{move:N,gather:true,pouring:true,power:i===0?'beam':null,along:[0,-1,0]},still])}
  assert.equal(has(g,'all-in-lost').length,1);assert.equal(has(g,'endless').length,0);assert.ok(s.f[0].charge<1);assert.ok(s.lasts.lost>=LEAST*.9);assert.equal(g.broken[0],null)
})
test('somebody on the line is hit once and thrown, and the light goes on. Beside the line nothing happens',()=>{
  for(const [off,hits] of [[0,1],[14,0]]){const g=game();place(g,[0,150,0],[off,150,60]);all(g,[0,0,1],{after:2,other:()=>still});const h=has(g,'through',e=>e.what==='body');assert.equal(h.length,hits,off+' m off');if(hits){assert.ok(h[0].left>h[0].took*5);assert.ok(has(g,'burn').at(-1).chips>4,'it bites');assert.ok(len(g.s.f[1].v)>20||g.s.f[1].x[2]>80)}else assert.ok(g.s.endless.length,'still on its way')}
})
test('the town opens where it passes, and every block is still there',()=>{
  const g=game();const s=g.s,Y=14;let x0=null;for(let x=20;x<124&&x0===null;x++){let n=0;for(let z=0;z<144;z++)if(s.grid.get(x,7,z))n++;if(n>14)x0=x}assert.ok(x0!==null);const x=(x0+.5-72)*2;place(g,[x,15,-160],[x+90,120,0]);const n=blocks(s),was=s.grid.cells.reduce((n,c)=>n+(c>0),0);all(g,[0,0,1],{after:1.5});const now=s.grid.cells.reduce((n,c)=>n+(c>0),0);assert.ok(was-now>60,'opened '+(was-now));assert.equal(blocks(s),n);assert.ok(has(g,'through',e=>e.what==='house').length>0);assert.ok(s.endless.length&&s.endless[0].far>250,'it did not stop in a wall')
})
