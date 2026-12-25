// The free practice on the real page, with a pretend controller.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT} from './padmap.mjs'
const fitted=['./twohands.mjs','./padplay.page.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{}
const {square,options}=AT
test('the check opens on free practice: a press says what it was, three blows are a combo, the partner gets up, and the end is kept',{skip:!fitted&&'it needs the page around it'},()=>visit('?open&pad=check',p=>{
  const {g}=p,c=()=>g.padroom.check,s=()=>g.arena.s,me=()=>s().f[g.me],o=()=>s().f[1-g.me],tap=(b,n=5,rest=6)=>{p.hold(n,[b]);p.hold(rest)}
  assert.equal(c().part,'wait','nothing before the first press');tap(AT.cross);assert.equal(c().part,'free','and then no list');p.hold(30)
  assert.ok(s().climb.atoms[g.me]>=8,'every power is here: '+s().climb.atoms[g.me]);assert.match(c().shown,/combos to find/);assert.match(c().shown,/One, two, three/)
  // One press: its name and its line.
  p.hold(90);tap(square,3,1);assert.equal(c().play.shown.name,'Quick attack');assert.match(c().shown,/Quick attack/)
  // Three that land. Close to each other, and as quick as a person taps.
  p.hold(240);me().charge=o().charge=4e7;for(let i=0;i<14&&!c().play.found.some(q=>q.id==='three');i++){if(Math.hypot(...me().x.map((v,k)=>v-o().x[k]))>9){o().x=[me().x[0]+3,me().x[1],me().x[2]];o().v=[0,0,0];o().p=[0,0,0]}tap(square,4,16)}
  assert.ok(c().play.found.some(q=>q.id==='three'),JSON.stringify([c().play.kept,c().play.chain]));assert.match(c().shown,/Found 1 of|Found [2-9] of/);assert.ok(c().play.next.id!=='three')
  // Left alone, the partner is whole again and on their feet.
  o().down=3;o().armour.cells[0]=-1;p.hold(420);assert.ok(o().down<=0,'up again');assert.equal(s().minds[1-g.me],false,'and holds still')
  // Under Options: the list of moves, and the end.
  const row=id=>c().rows.find(r=>r[0]===id);tap(options);assert.equal(g.padroom.page,'menu');assert.ok(row('steps')&&row('end'));tap(options);assert.equal(g.padroom.page,null);p.hold(10)
  let kept=null;globalThis.chimeraKeep=k=>{kept=k};try{row('end')[3]()}finally{delete globalThis.chimeraKeep}
  assert.equal(c().part,'kept');assert.ok(kept.found.includes('three')&&kept.moves.quick>=3&&kept.hits>=1,JSON.stringify(kept));assert.equal(c().shown,'','its picture is gone');p.hold(10)
},{pages:true}))
test('from the free practice to the list of moves, which works as it did',{skip:!fitted&&'it needs the page around it'},()=>visit('?open&pad=check',p=>{
  const {g}=p,c=()=>g.padroom.check;p.hold(5,[AT.cross]);p.hold(10);assert.equal(c().part,'free');c().rows.find(r=>r[0]==='steps')[3]();p.hold(4);assert.equal(c().part,'parts')
  p.hold(70,[options]);p.hold(6);assert.equal(c().part,'moves');assert.equal(c().run.step.id,'fly');p.hold(60,['stick']);p.hold(10);assert.equal(c().run.marks[0].mark,'did');c().rows.find(r=>r[0]==='free')[3]();p.hold(4);assert.equal(c().part,'free')
},{pages:true}))
