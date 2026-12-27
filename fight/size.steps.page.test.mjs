// The list of moves in ?pad=check asks for the fourth three as well: it turns to them by itself, sees each one come and turns back.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {AT,buttonsOf} from './padmap.mjs'
import {visit} from './twohands.mjs'
const {l2,square,triangle,cross,options,right}=AT
test('one move after the other: smaller, bigger and back to yourself are asked for with their own buttons',()=>visit('?open&pad=check',p=>{
  const {g}=p,c=()=>g.padroom.check,mark=id=>c().run.marks.find(m=>m.id===id).mark,size=()=>g.arena.s.f[g.me].bulk.at,first=()=>assert.deepEqual(buttonsOf('hurl'),[l2,square]);p.hold(5,[cross]);p.hold(10)
  assert.equal(c().part,'free');for(let i=0;i<3;i++){p.hold(4,[l2,right]);p.hold(4)}p.hold(20);p.hold(6,[l2]);p.hold(30,[l2,square]);p.hold(4);assert.ok(size()<.85,'in the free practice: '+size());assert.match(c().shown,/Smaller/);assert.match(c().shown,/packed tight/);p.hold(4,[l2,right]);p.hold(4);first()
  c().rows.find(r=>r[0]==='steps')[3]();p.hold(4);p.hold(70,[options]);p.hold(6);assert.equal(c().part,'moves');for(let i=0;i<60&&c().run.step?.id!=='small';i++){c().run.skip()}assert.equal(c().run.step?.id,'small');p.hold(30)
  assert.deepEqual(['small','big','myself'].map(buttonsOf),[[l2,square],[l2,triangle],[l2,cross]]);assert.equal(c().run.words,'Hold L2, then hold □ too');p.hold(60,[l2,square]);assert.equal(mark('small'),'did');assert.ok(size()<.8);p.hold(90)
  assert.equal(c().run.step.id,'big');assert.equal(c().run.words,'Hold L2, then hold △ too');p.hold(170,[l2,triangle]);assert.equal(mark('big'),'did');assert.ok(size()>1.25);p.hold(90)
  assert.equal(c().run.step.id,'myself');assert.equal(c().run.words,'Hold L2 and press ✕');p.hold(6,[l2,cross]);p.hold(130);assert.equal(mark('myself'),'did');assert.ok(Math.abs(size()-1)<.06);p.hold(60);first()
},{pages:true}))
