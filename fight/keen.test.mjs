import test from 'node:test'
import assert from 'node:assert/strict'
import {keen,rest,plan,cover,answer,fade,FADE} from './keen.mjs'
test('hit without an answer it wakes up, ahead it gives you room',()=>{assert.ok(keen(0,8)>.9);assert.ok(keen(8,0)<.05);let last=-1;for(let t=0;t<12;t++){const k=keen(3,t);assert.ok(k>=last&&k>=0&&k<=1);last=k}})
test('an even fight stays an even fight',()=>{for(const n of [0,2,6,20])assert.ok(Math.abs(keen(n,n)-.42)<1e-9)})
test('after you lost it is gentle, whatever happens',()=>{for(let t=0;t<20;t++)assert.ok(keen(0,t,true)<=.2)})
test('keener is sooner, and it never machine-guns you',()=>{for(let k=0;k<1;k+=.1)for(const r of [0,.5,.999]){assert.ok(rest(k+.1,r)<rest(k,r));assert.ok(rest(k,r)>=.38);assert.ok(plan(k,r)>=0&&plan(k,r)<=3);assert.ok(cover(k)<=.4);assert.ok(answer(k)>=.1)}})
test('blows are forgotten',()=>{let n=10;for(let i=0;i<120*FADE;i++)n*=fade(1/120);assert.ok(n>3&&n<4,`${n}`)})
