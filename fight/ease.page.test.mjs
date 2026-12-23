// On the real page: the rival who beat you is the same rival in the next world.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {mild} from './ease.mjs'
const page=openPage();await import('./play.mjs');const C=globalThis.chimera,whole=C.cities[0].s.f.map(f=>f.armour.cells.slice())
const frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)}
test('it eases after it beats you, and it remembers when you fly to another world',()=>{
  C.open();frames(30);page.down('KeyW');frames(2);page.up('KeyW');const s=C.cities[0].s;for(let i=0;i<20&&s.phase!=='fight';i++)frames(60)
  page.down('KeyW');frames(2);page.up('KeyW');assert.equal(s.minds[0],false,'control: the fighter is yours');s.easy=0
  const whole=s.f[0].armour.cells.slice();s.f[0].armour.cells.fill(0);frames(2);s.f[0].armour.cells.set(whole);assert.equal(s.winner,1,'control: you lost');assert.equal(s.easy,1)
  page.down('KeyO');page.up('KeyO');for(let i=0;i<80&&C.here===0;i++)frames(60);assert.notEqual(C.here,0,'control: you flew');assert.equal(C.cities[C.here].s.easy,1)
})
test('a friend who joins from the chat in the body that beat you has quick hands, and the rival eases again when they go',()=>{
  for(let i=0;i<60*120&&C.trip;i++)frames(1);const s=C.cities[C.here].s,f=s.f[1];for(let i=0;i<20&&s.phase!=='fight';i++)frames(60);assert.equal(s.phase,'fight')
  // Both of them whole, a street apart in the open sky and doing nothing: how the fight stands when a friend comes in is chance, and is not what is asked here. The beam is timed by the fight's own clock, which runs slow for a moment after a hard blow.
  const fresh=()=>s.f.forEach((g,i)=>{g.armour.cells.set(whole[i]);g.x=[i*60,170,0];g.v=[0,0,0];g.p=[0,0,0];g.act=g.draw=null;g.down=g.wait=g.pause=0;g.guard=-1})
  const fly=()=>{page.down('KeyW');frames(2);page.up('KeyW')},say=q=>assert.ok(C.desk.hear('pip',JSON.stringify({seat:'guest-1',tick:C.desk.tick,...q})).ok)
  const tells=()=>{fresh();fly();f.act=f.draw=null;f.wait=f.down=0;f.charge=4e7;say({stroke:'up'});frames(2);const blade=f.act.ready;f.act=null;f.wait=0;say({power:'beam'});let n=0;while(!f.draw&&n++<9)frames(1);assert.ok(f.draw,'control: it gathers');n=0;const from=s.time;while(f.draw&&n<90){if(n%9===0)say({});frames(1);n++}s.beams.length=0;return {blade,n:(s.time-from)*60}}
  fly();assert.equal(s.minds[0],false,'control: you fly');s.easy=1;assert.equal(mild(s,1),true,'control: it is easing on you')
  assert.ok(C.way.hear('pip','!join').woke);frames(2);s.easy=0;const full=tells();s.easy=1;const eased=tells();assert.ok(Math.abs(eased.blade-full.blade)<1e-9,`a blade in ${eased.blade} s against ${full.blade}`);assert.ok(Math.abs(eased.n-full.n)<=2,`a beam in ${eased.n} sixtieths of a second against ${full.n}`)
  assert.equal(s.minds[1],C.foe,'control: the rival is still in there, waiting');fly();assert.ok(C.way.hear('pip','!leave'));frames(2);assert.equal(mild(s,1),true)
})
