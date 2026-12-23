import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FULL,felt,whole,strike,hear} from './crack.mjs'
const at=(j,d,t)=>hear(strike(whole(),{joules:j,metres:d,t:0}),t)
test('a small hit leaves the song alone',()=>{const h=at(FULL*.03,20,.05);assert.equal(h.cents,0);assert.equal(h.gap,false);assert.ok(h.gain>.9)})
test('a bigger hit breaks more, and a far one breaks less',()=>{let was=0;for(const k of [.2,.5,1,2,4]){const c=-at(FULL*k,10,.7).cents;assert.ok(c>=was);was=c}assert.ok(was>100);assert.ok(felt(FULL,10)>felt(FULL,200))})
test('the biggest leave a moment of nothing',()=>{assert.equal(at(FULL*4,5,.1).gap,true);assert.equal(at(FULL*4,5,.1).gain,0);assert.equal(at(FULL*.4,5,.1).gap,false)})
test('it is never louder than the song',()=>{for(const k of [0,.3,1,9])for(let t=0;t<6;t+=.05){const h=at(FULL*k,3,t);assert.ok(h.gain>=0&&h.gain<=1&&h.cut<=18000&&h.cut>=300)}})
test('the song heals by itself and never loses its place',()=>{const h=at(FULL*4,5,6);assert.ok(h.gain>.99&&Math.abs(h.cents)<3&&h.cut>17000);assert.equal(h.skip,0)})
test('many hits at once are one break, not a wall',()=>{let s=whole();for(let i=0;i<50;i++)s=strike(s,{joules:FULL*4,metres:3,t:i*.01});assert.ok(s.crack<=1);const h=hear(s,1.4);assert.equal(h.gap,false)})
test('a strange number breaks nothing',()=>{for(const j of [NaN,-5,Infinity])assert.equal(strike(whole(),{joules:j,metres:3,t:0}).crack,0)})
