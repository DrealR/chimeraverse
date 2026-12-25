// The real page with the gears on, played by keys.   node --test gears.page.test.mjs
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
const page=openPage({search:'?open'});await import('./play.mjs')
const C=globalThis.chimera,s=()=>C.arena.s,me=()=>s().f[0],G=()=>s().climb.gear[0],{hypot}=Math
const said=[],frames=(n,f)=>{for(let i=0;i<n;i++){f?.(i);C.one(1/60);for(const e of s().events)if(e.by===0)said.push(e.type)}},row=()=>C.gears.option
// Open water without the town, so that there is room to run.
const out=()=>{s().grid.cells.fill(0);const f=me();f.x=[0,2.4,0];f.p=f.p.map((v,k)=>k===1?0:v)}
C.ears.start()
const home=[...me().x]
test('hold the run key: sprint, then streak, all by themselves, and the page draws it',()=>{
  assert.equal(row().name,'Automatic gears');assert.equal(row().on(),true);frames(6);page.down('KeyW');page.down('ShiftLeft');frames(12);out();let best=0;frames(420,()=>{best=Math.max(best,G().gear)})
  assert.equal(best,3);assert.ok(said.includes('opened')&&said.includes('gear'))
})
test('hands off and you come to rest',()=>{page.up('KeyW');page.up('ShiftLeft');frames(240);const v=hypot(me().v[0],me().v[2]);assert.ok(v<1,`still ${v}`);assert.equal(G().gear,0)})
test('switched to by hand, you stay in the gear you have until you tap for the next one, and it is remembered',()=>{
  row().flip();assert.equal(row().on(),false);me().x=[...home];me().p=[0,0,0];frames(6);page.down('KeyW');page.down('ShiftLeft');frames(12);out();for(let i=0;i<400&&!G().open;i++)frames(1);assert.equal(G().gear,1);assert.equal(G().open,true)
  page.up('ShiftLeft');frames(4);page.down('ShiftLeft');frames(20);assert.equal(G().gear,2);page.up('KeyW');page.up('ShiftLeft');frames(120);row().flip();assert.equal(row().on(),true)
})
