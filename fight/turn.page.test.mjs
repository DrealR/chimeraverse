// Two controllers, more than two people: what one press does after a knockout, and what is left of the hands before. Needs the controller room’s own page of presses.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
// Every button is looked up on the controller room’s own page, never written here: `press('after')` is whatever two buttons mean "another fighter" today.
const map=await import('./padmap.mjs').catch(()=>null),press_=id=>{const m=map?.move?.(id);return m?[...(m.force?[map.move('force').button]:[]),...(m.with===null||m.with===undefined?[]:[m.with]),m.button]:[]}
const JUMP=press_('jump'),QUICK=press_('quick'),GUARD=press_('guard'),BEAM=press_('beam'),either=(...ids)=>ids.map(press_).find(b=>b.length&&b.every(Number.isInteger))??[],AFTER=either('after','join'),BEFORE=either('before','tag'),HELD=AFTER.slice(0,-1);let n=0
async function visit(run){
  const page=openPage({wide:1280,tall:720});let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('./play.mjs?turn='+n++);const g=globalThis.chimera
  const pad=(o,index)=>o&&({connected:true,mapping:'standard',id:'DualSense',index,axes:o.axes??[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:!!o.down?.includes(i),value:o.down?.includes(i)?1:0}))})
  const p={g,page,S:()=>g.arena.s,pads:(...l)=>{list=l.map(pad)},frames(k){for(let i=0;i<k;i++){g.pad();g.one(1/60)}},press(n,...down){p.pads(...[0,1].map(i=>i===n?{down}:{}));p.frames(3);p.pads({},{});p.frames(3)},
    out(i){const c=p.S().f[i].armour.cells,was=c.slice();c.fill(0);p.S().f[i].bitten=true;p.frames(2);was.forEach((v,k)=>{c[k]=v});assert.notEqual(p.S().phase,'fight','a knockout');p.frames(70)}}
  g.open();p.frames(3);g.two.set(true);p.press(0,...JUMP);p.press(1,...JUMP);p.frames(60)
  try{if(!g.padroom?.player)return 'no';assert.ok(g.two.on);return await run(p)}finally{page.close()}
}
const skip=!(await visit(()=>true).catch(()=>false)===true)&&'this build has no the controller room with a page for each player'
test('one press after a knockout and the next round is on at once',{skip},()=>visit(p=>{
  p.out(1);assert.notEqual(p.S().phase,'fight');const round=p.S().round;assert.match(p.g.two.signs[1],/Next round/);assert.match(p.g.two.signs[0],/Next round/);for(const s of p.g.two.signs)assert.match(s,/<span>[^ ].* Somebody else plays/,'with the button for it')
  p.pads({},{down:JUMP});let k=0;while(p.S().phase!=='fight'&&k<600){p.frames(1);k++}assert.ok(k<120,`${(k/60).toFixed(1)} s until the bell`);assert.equal(p.S().round,round+1)
  const y=p.S().f[1].x[1];p.frames(30);assert.ok(p.S().f[1].x[1]<y+2,'the press that rang the bell is no jump');assert.equal(p.g.two.signs[1],'')
}))
test('without a press it comes by itself, later',{skip},()=>visit(p=>{p.out(1);let k=0;while(p.S().phase!=='fight'&&k<1500){p.frames(1);k++}assert.equal(p.S().phase,'fight');assert.ok(k>120,`${k} pictures`)}))
test('one goes back to choosing, the other picture stays, and the bell waits',{skip},()=>visit(p=>{
  p.out(0);const mine=p.g.two.body;p.pads({},{down:HELD});p.frames(2);p.pads({},{down:AFTER});p.frames(3);p.pads({},{});p.frames(2)
  assert.ok(p.g.two.turns.choosing(2));assert.equal(p.g.two.turns.choosing(1),false);assert.match(p.g.two.signs[1],/Who (plays|are you)/);assert.match(p.g.two.signs[0],/waits for/);assert.equal(p.g.two.body,mine);assert.ok(p.g.two.on)
  p.press(0,...JUMP);p.frames(400);assert.equal(p.S().phase,'fight');const tick=p.S().tick;p.pads({},{down:[...QUICK,...GUARD],axes:[1,0,0,0]});p.frames(60);assert.equal(p.S().tick,tick,'not a step without them')
  p.pads({},{down:JUMP});p.frames(20);assert.ok(p.S().tick>tick,'here they are');assert.equal(p.S().f[1].act,null,'and nothing of what was pressed before');assert.equal(p.S().f[1].guard<0||!p.g.two.turns.counts(2),true);p.pads({},{});p.frames(4);assert.ok(p.g.two.turns.counts(2))
}))
test('the first player may go alone too',{skip},()=>visit(p=>{
  for(const b of [AFTER,BEFORE]){p.press(0,...b);assert.equal(p.g.two.turns.choosing(1),false,'not during a round')}
  p.out(1);p.pads({down:BEFORE.slice(0,-1)},{});p.frames(2);p.pads({down:BEFORE},{});p.frames(3);p.pads({},{});p.frames(2);assert.ok(p.g.two.turns.choosing(1));assert.equal(p.g.two.turns.choosing(2),false);p.press(0,...JUMP);assert.equal(p.g.two.turns.choosing(1),false);assert.equal(p.g.me,0)
}))
for(const lost of [0,1])test(`controller ${lost+1} drops out with everything pressed: the same half, the same body, and empty hands`,{skip},()=>visit(p=>{
  const both=o=>p.pads(...[0,1].map(i=>i===lost?o:{})),b=p.g.two.body,me=p.g.me;both({down:[...BEAM,...GUARD,...QUICK],axes:[1,0,0,0]});p.frames(30);both(null);p.frames(20);assert.ok(p.g.two.on);assert.equal(p.g.two.body,b);assert.equal(p.g.me,me)
  p.g.padroom.close?.();both({down:JUMP});p.frames(3);both({});p.frames(6);p.g.padroom.close?.();p.frames(3);assert.ok(p.g.two.on);assert.equal(p.g.two.body,b);assert.equal(p.g.me,me);const f=p.S().f[lost];p.frames(90)
  assert.equal(p.g.padroom.player(lost+1)?.lost,false);assert.equal(f.guard<0||f.guard===false,true,'the guard is down');assert.ok(!f.draw,'and no beam grows')
}))
const people=await import('./folk.mjs').then(f=>f.EVERY?.length>1?f:null,()=>null)
test('with the family in: one looks through everybody, and the fight opens again with who they took',{skip:skip||!people&&'the family is not in this build'},()=>visit(p=>{
  const went=[],kept=new Map();globalThis.location.assign=u=>went.push(u);globalThis.sessionStorage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)}
  p.out(0);const go=(...d)=>{p.pads({},{down:HELD});p.frames(2);p.pads({},{down:d});p.frames(3);p.pads({},{});p.frames(3)};go(...AFTER);assert.match(p.g.two.signs[1],/Who are you/);assert.match(p.g.two.signs[1],/Oro/)
  go(...AFTER);const him=people.shownAs(people.EVERY[0]==='aster'?people.EVERY[1]:people.EVERY[0]);assert.ok(p.g.two.signs[1].includes(him),p.g.two.signs[1]);assert.equal(went.length,0,'only looking')
  p.press(1,...JUMP);assert.equal(went.length,1);const q=new URL(went[0]).searchParams;assert.equal(q.get('you'),'aster');assert.equal(people.shownAs(q.get('rival')),him);assert.equal(JSON.parse([...kept.values()][0]).own,0)
}))
