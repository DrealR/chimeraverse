import test from 'node:test'
import assert from 'node:assert/strict'
import {drag,grip,rest,way} from './drag.mjs'
const run=(v,g)=>{let t=0,x=0;while(v>.01&&t<20){v=Math.max(0,v-rest(v,g,Math.max(240,v*2.4))/120);x+=v/120;t+=1/120}return {t,x}}
test('in the open a cruise runs out over some body lengths, and it does end',()=>{const {t,x}=run(48,0);assert.ok(t>.7&&t<1.6,`${t} s`);assert.ok(x>14&&x<28,`${x} m`)})
test('beside the one you fight you stop as quickly as ever',()=>{assert.ok(run(48,1).t<.22);assert.equal(grip(true,5),1);assert.equal(grip(true,80),0);assert.equal(grip(false,5),0)})
test('no speed brakes harder than it did, and faster is always held harder',()=>{let last=0;for(let v=0;v<1200;v+=3){const q=Math.max(240,v*2.4),r=rest(v,0,q);assert.ok(r<=q&&r>=last,`${v}`);last=r;assert.ok(drag(v)>0)}})
test('from fast to rest without a jolt: the brake never changes by more than a tenth between two steps',()=>{let v=300,was=null;while(v>1){const r=rest(v,0,Math.max(240,v*2.4));if(was)assert.ok(Math.abs(r-was)/was<.1,`${v}`);was=r;v-=r/120}})
test('you still move at once',()=>{assert.ok(way(0,240)*.1>12);assert.equal(way(1,240),240)})
