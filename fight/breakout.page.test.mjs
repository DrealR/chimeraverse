// Somebody keeps hitting you: the row under your picture says how to get out, and the button does it. Two controllers, the real page.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,buttonsOf} from './padmap.mjs'
const fitted=['./twohands.mjs','./numbers.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{}
const OUT=buttonsOf('out')
test('while the blows come the row says Break out, not after the first one and not when there is no light for it, and the button breaks you out',{skip:!fitted&&'it needs the page around it'},()=>visit('?open',p=>{
  p.tap(0);p.tap(1);const {g}=p,s=()=>g.arena.s,me=g.me,you=1-me,f=()=>s().f[me],says=()=>g.padroom.player(1).hints.some(h=>h.word==='Break out')
  const stand=()=>{for(const q of s().f){q.v=[0,0,0];q.p=[0,0,0];q.down=0;q.charge=4e7}const x=s().f[me].x;s().f[you].x=[x[0]+2.6,x[1],x[2]]};for(let i=0;i<240&&f().onFoot!==true;i++)p.hold(1)
  // The other one hits for a second or two. When did the row speak, and what was true then?
  const beaten=(each=()=>{})=>{const seen=[];stand();p.hold(4);for(let i=0;i<150;i++){p.hold(1,[],i%14<4?[AT.square]:[]);each();seen.push({says:says(),taken:f().fist.taken,reel:f().fist.reel,lies:f().down>0});if(seen.at(-1).says&&each.stop)break}return seen}
  const a=beaten(),hit=a.filter(q=>q.taken>=2&&q.reel>0);assert.ok(hit.length>10,`the blows land: ${Math.max(...a.map(q=>q.taken))} in a row`);assert.ok(hit.filter(q=>q.says).length>hit.length*.6,`the row spoke in ${hit.filter(q=>q.says).length} of ${hit.length} pictures`)
  assert.ok(!a.slice(0,a.findIndex(q=>q.taken>=2)).some(q=>q.says),'one blow is no beating');p.hold(120);assert.equal(says(),false,'and it is gone when it is over')
  const none=beaten(()=>{f().charge=0;f().fist.free=s().time+5});assert.ok(none.some(q=>q.taken>=2&&q.reel>0));// Knocked down is another line, an older one: you may always get up.
  const false_=none.filter((q,i)=>q.says&&!q.lies&&!none[i-1]?.lies);assert.deepEqual(false_.slice(0,3),[],'no light and no free one: on your feet it promises nothing');f().fist.free=0;p.hold(120)
  const stop=()=>{};stop.stop=true;beaten(stop);assert.equal(says(),true);// Out of it: the blows no longer count, it was paid for in light, and for a moment nothing lands. (The law's own word for it is gone again before a picture is over.)
  const paid=f().charge,story=[];let out=false;for(let i=0;i<12&&!out;i++){p.hold(1,OUT);const q=f().fist;story.push([g.padroom.player(1).asked.join('+'),+q.reel.toFixed(2),q.taken,+(q.proof-s().time).toFixed(2),Math.round(f().charge/1e5)].join(' '));out=q.taken===0&&q.proof>s().time&&f().charge<paid-.9e7}
  assert.ok(out,'the button breaks you out: '+story.join(' | '))
}))
