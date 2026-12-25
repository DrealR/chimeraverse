// One of two controllers drops out, and a third one turns up.
// Rule: whoever comes back gets their own body, wherever the browser lists the controller then, and nobody else is moved or thrown out meanwhile.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {only,visit,apart,pad} from './twohands.mjs'
import {AT} from './padmap.mjs'
for(const gone of [0,1])for(const back of [gone,2])
  test(`controller ${gone+1} drops out while the others play on, and comes back at place ${back}: its own body, and nobody else was moved`,only,()=>visit('',p=>{
    p.key('KeyD');p.tap(0);p.tap(1);apart(p,0);const me=p.g.me
    p.at[gone]=-1;p.hold(30);assert.deepEqual(p.lost(),[!gone,!!gone],'the page knows whose is gone');p.tap(1-gone);p.key('KeyD');p.tap(1-gone);assert.deepEqual([p.body(1),p.body(2)],[me,1-me],'the one who plays on keeps their body');assert.equal(p.g.desk.seatOf('pad '+(1-gone))===null,!!gone,'and their seat')
    p.at[gone]=back;p.hold(20);p.tap(gone);p.hold(6);apart(p,0)
  }))
test('a third controller finds no body free, and takes nobody’s',only,()=>visit('',p=>{
  p.tap(0);p.tap(1);apart(p,0);const list=globalThis.navigator.getGamepads,three=down=>()=>{const l=[...list()];l[2]=pad(down,2);return l}
  globalThis.navigator.getGamepads=three([]);p.hold(6);globalThis.navigator.getGamepads=three([AT.cross]);p.hold(6);globalThis.navigator.getGamepads=three([]);p.hold(6);apart(p,0)
}))
