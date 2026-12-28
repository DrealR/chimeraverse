import test from 'node:test'
import assert from 'node:assert/strict'
import {fromBelow} from './shine.mjs'
import {airAlong} from './light.mjs'
import {worlds} from './voyage.mjs'
const w=worlds[0],sea=w.sea.map(v=>v*1.2),bright=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722
const at=(h,sm)=>{const sl=[Math.sqrt(1-sm*sm),sm,0],ask=d=>airAlong(w,h,d,sl);return {below:fromBelow(sea,h,w.air*.2,ask),up:ask([0,1,0]),ask}}
test('high above the clouds the planet lights you, though the sky over you is black',()=>{const q=at(831,.167);assert.ok(bright(q.up)<.01);assert.ok(bright(q.below)>bright(sea)*3,`${bright(q.below)}`)})
test('down in the street nothing changes',()=>{assert.equal(at(2,.2).below,sea);const q=at(20,.2);assert.ok(bright(q.below)<bright(sea)*1.1)})
test('it grows with height, without a step',()=>{let was=bright(at(2,.17).below);for(let h=4;h<1500;h+=4){const n=bright(at(h,.17).below);assert.ok(Math.abs(n-was)<.02,`${h}`);was=n}})
test('never more than the brightest thing one sees below, and night stays night',()=>{const q=at(831,.167),top=Math.max(...[[0,-1,0],[.8,-.6,0],[-.8,-.6,0]].map(d=>bright(q.ask(d))));assert.ok(bright(q.below)<=bright(sea)+top);assert.ok(bright(at(831,-.6).below)<bright(sea)*1.05)})
