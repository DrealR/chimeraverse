import test from 'node:test'
import assert from 'node:assert/strict'
import {glow,capOf,wearies,turns,roarOf,HOT,CLOSE,FAST} from './down-laws.mjs'
test('the air in front stays dark until they are fast, then lights up, and never runs away',()=>{
  assert.equal(glow(0),0);assert.equal(glow(HOT),0);let last=0;for(let v=HOT;v<1400;v+=10){const g=glow(v);assert.ok(g>=last&&g<=1);last=g}
  assert.ok(glow(70)<.12,`${glow(70)}`);assert.ok(glow(130)>.25&&glow(130)<.7,`${glow(130)}`);assert.ok(glow(240)>.85);assert.equal(glow(NaN),0);assert.equal(glow(120,true),glow(120)*.35)
})
test('the cap sits in front, two bodies make a wider one, and faster is closer',()=>{
  const a=capOf(150,400),b=capOf(150,800),c=capOf(500,800);assert.ok(b.wide>a.wide&&b.wide<a.wide*1.6);assert.ok(c.ahead<b.ahead&&c.ahead>.8);assert.ok(c.long>b.long&&c.long<=16)
})
test('a hand tires from the one who struggles and not from the wind',()=>{
  assert.ok(wearies({fell:200,struggles:true})>.4&&wearies({fell:200,struggles:true})<1);assert.equal(wearies({fell:10,struggles:true}),1);assert.ok(wearies({fell:200,struggles:false})<.3);assert.equal(wearies({fell:10,struggles:false}),1) // near a stop everything is as it was
})
test('a turn takes a hand closed at the moment the other one slips, while they fall',()=>{
  assert.equal(turns({since:.1,fell:FAST+1,out:false}),true);assert.equal(turns({since:CLOSE+.01,fell:200,out:false}),false);assert.equal(turns({since:.1,fell:5,out:false}),false);assert.equal(turns({since:.1,fell:200,out:true}),false);assert.equal(turns({since:NaN,fell:200,out:false}),false)
})
test('what a hand feels on the way down grows with the speed and stops with it',()=>{
  assert.equal(roarOf(0),null);const a=roarOf(90),b=roarOf(300);assert.ok(b.strong>a.strong&&b.weak>a.weak&&b.strong<=.6&&b.weak<=.6)
})
