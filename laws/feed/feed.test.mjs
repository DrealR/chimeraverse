import test from 'node:test'
import A from 'node:assert/strict'
import {feed,fresh,face,KINDS} from './feed.mjs'
const say=(n,kind,from='p')=>Array.from({length:n},(_,i)=>({who:from+i,kind})),run=(bites,times=1,s=fresh())=>{for(let i=0;i<times;i++)s=feed(s,bites,10);return s}
test('shouting is one voice: a hundred lines from one person feed as much as one',()=>A.deepEqual(run(Array(100).fill({who:'a',kind:'warm'})),run([{who:'a',kind:'warm'}])))
test('attention never makes it stronger, only different',()=>{for(const k of KINDS)A.equal(run(say(5000,k),50).strength,1)})
test('kind words open it, cruel words close it, and nothing it grew is ever lost',()=>{
  const good=run(say(20,'warm'),12),hurt=run(say(20,'harsh'),12,good);A.ok(good.grown.warm>.5&&good.guard===0);A.ok(hurt.guard>.5);A.ok(hurt.grown.warm>=good.grown.warm);A.notEqual(face(good),face(hurt))
})
test('left alone it calms down, and warmth calms it sooner',()=>{const hurt=run(say(20,'harsh'),12),alone=run([],12,hurt),held=run(say(20,'warm'),12,hurt);A.ok(alone.guard<hurt.guard/2);A.ok(held.guard<alone.guard)})
test('a few warm voices are seen inside a cruel crowd',()=>{const s=run([...say(90,'harsh'),...say(10,'warm','q')],30);A.ok(s.grown.warm>.1);A.ok(s.guard<1)})
test('it keeps no names, and the order people spoke in does not matter',()=>{const b=[...say(5,'warm','secret-'),...say(3,'curious','other-')];const s=run(b,3);A.ok(!/secret|other/.test(JSON.stringify(s)));A.deepEqual(s,run([...b].reverse(),3))})
test('odd food is noise, never a crash',()=>{const s=run([{who:1,kind:'??'},null,{},{who:'x'},'hi'],3);A.equal(s.guard,0);A.ok(KINDS.every(k=>k==='noise'||!s.grown[k]));for(const t of [NaN,-1,Infinity])A.throws(()=>feed(fresh(),[],t),/seconds/)})
test('it starts where it left off, whatever the step',()=>{const b=say(9,'curious');let a=fresh(),c=fresh();for(let i=0;i<60;i++)a=feed(a,b,1);for(let i=0;i<6;i++)c=feed(c,b,10);A.ok(Math.abs(a.grown.curious-c.grown.curious)<1e-3)})
