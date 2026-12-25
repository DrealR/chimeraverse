// Nearly straight is straight, and nothing jumps on the way to a real slant.
import test from 'node:test'
import assert from 'node:assert/strict'
import {onward,NEAR,TRUE} from './pad.mjs'
const at=(deg,l=1)=>[Math.sin(deg*Math.PI/180)*l,Math.cos(deg*Math.PI/180)*l],angle=([x,y])=>Math.atan2(x,y)*180/Math.PI
test('a thumb a little off straight goes straight, just as far as it is pushed',()=>{for(const l of [.3,.8,1])for(const d of [-NEAR,-12,-8,0,5,11,NEAR]){const g=onward(...at(d,l));assert.ok(Math.abs(angle(g))<1e-9,`${d}`);assert.ok(Math.abs(Math.hypot(...g)-l)<1e-12)}})
test('a slant you mean stays a slant, even all the way round',()=>{for(const d of [TRUE,45,90,135,180,-60,-120])assert.deepEqual(onward(...at(d,.9)),at(d,.9));assert.deepEqual(onward(0,0),[0,0])})
test('in between it grows without a step, the same to both sides',()=>{let last=0;for(let d=0;d<=60;d+=.25){const g=angle(onward(...at(d)));assert.ok(g>=last-1e-9&&g-last<.5,`${d}: ${last} to ${g}`);assert.ok(g<=d+1e-9);assert.ok(Math.abs(g+angle(onward(...at(-d))))<1e-9);last=g}})
