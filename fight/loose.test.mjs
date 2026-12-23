import test from 'node:test'
import assert from 'node:assert/strict'
import * as figure from './figure.mjs'
import {makePose} from './pose.mjs'
import {arena,wear} from './arena.mjs'

// One law says which lost plates are still whole and where they are. The box body and the skin body both ask it.
const full=wear(),{hypot}=Math
const cells=p=>{const o=[];for(let y=0;y<13;y++)for(let z=0;z<4;z++)for(let x=0;x<7;x++)if(full.get(x,y,z)&&figure.plateOf(x,y,z)===p)o.push([x,y,z]);return o}
const lose=(name,at,spread=0)=>{const p=figure.plates.indexOf(name),f={i:0,x:[0,70,0],v:[0,0,0],armour:wear(),chips:[]};cells(p).forEach(([x,y,z],k)=>{f.chips.push({x:[at[0]+(k%2?spread:-spread),at[1],at[2]],v:[0,0,0],id:f.armour.get(x,y,z),cell:{x,y,z},age:.01});f.armour.set(x,y,z,0)});return {p,f}}

test('a plate that leaves together is one piece, and the piece knows whose it is',()=>{
  const {p,f}=lose('chestA',[3,66,2]),law=figure.makeLoose(full);law.step(f)
  assert.equal(law.list.length,1);const l=law.list[0];assert.equal(l.plate,p);assert.equal(l.of,f);assert.ok(hypot(l.x[0]-3,l.x[1]-66,l.x[2]-2)<1e-9);assert.ok(Math.abs(hypot(...l.q)-1)<1e-9);assert.ok(f.chips.every(c=>law.holds(c)))
})
test('one that has flown apart is a plate no more, and its blocks are left to be drawn one by one',()=>{
  const {f}=lose('chestA',[3,66,2],2),law=figure.makeLoose(full);law.step(f);assert.equal(law.list.length,0);assert.ok(f.chips.every(c=>!law.holds(c)))
})
test('through two whole fights the box body has the very same pieces as the law on its own',()=>{
  let most=0
  for(const seed of [5,31]){const a=arena({seed,minds:[true,true]}),law=[0,1].map(()=>figure.makeLoose(full)),fig=[0,1].map(i=>figure.makeFigure(i?'oro':'aster',full)),pose=[0,1].map(i=>makePose(i?'oro':'aster'))
    for(let k=0;k<3600;k++){a.step();if(k%2)continue;a.s.f.forEach((f,i)=>{law[i].step(f);pose[i].step(f,{dt:1/60});fig[i].build(pose[i],f,{dt:1/60});const bare=l=>l.map(({plate,x,q,still,cells})=>({plate,x,q,still,cells:cells.length}));assert.deepEqual(bare(fig[i].loose),bare(law[i].list));most=Math.max(most,law[i].list.length);for(const c of f.chips)assert.equal(fig[i].holds(c),law[i].holds(c))})}}
  assert.ok(most>=2,`only ${most} at once`)
})
