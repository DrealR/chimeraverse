import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFlyOut,together,QUIET,TOGETHER} from './flyout.mjs'
const open=()=>{const c={t:100};return {c,F:makeFlyOut({clock:()=>c.t})}}
test('alone: one press goes',()=>{const {F}=open();assert.equal(F.press(0,[0]),'go')})
test('hammered for ten seconds is one press',()=>{const {c,F}=open();let go=0;for(let i=0;i<300;i++){if(F.press(0,[0])==='go')go++;c.t+=1/30}assert.equal(go,1);c.t+=QUIET;assert.equal(F.press(0,[0]),'go','left alone, it counts again')})
test('two people: one alone takes nobody along, however often',()=>{const {c,F}=open();for(let i=0;i<40;i++){assert.notEqual(F.press(0,[0,1]),'go');c.t+=.3+i%3}})
test('both ask: both go, in either order, and then it starts from nothing',()=>{for(const [a,b] of [[0,1],[1,0]]){const {c,F}=open();assert.equal(F.press(a,[0,1]),'wait');assert.deepEqual(F.waits(),[a]);c.t+=4;assert.equal(F.press(b,[0,1]),'go');c.t+=4;assert.equal(F.press(a,[0,1]),'wait')}})
test('a wish gets old, and it goes with whoever leaves the game',()=>{const {c,F}=open();F.press(0,[0,1]);c.t+=TOGETHER+1;assert.equal(F.press(1,[0,1]),'wait');const q=open();q.F.press(1,[0,1]);q.c.t+=2;assert.equal(q.F.press(0,[0]),'go')})
test('three people: all three',()=>{const {c,F}=open();assert.equal(F.press(0,[0,1,2]),'wait');c.t+=2;assert.equal(F.press(2,[0,1,2]),'wait');c.t+=2;assert.equal(F.press(1,[0,1,2]),'go')})
test('into another world by hand only side by side',()=>{assert.equal(together([[0,0,0]]),true);assert.equal(together([[0,0,0],[0,900,0]]),true);assert.equal(together([[0,0,0],[0,9000,0]]),false)})
