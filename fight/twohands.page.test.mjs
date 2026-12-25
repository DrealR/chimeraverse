// Two controllers and somebody at the keys, one screen, the real page.
// Rule: each controller has a body of its own, whoever wakes first and whatever the keys did. The keys share the first player's body: a fight has two bodies.
// Rule: a controller that drops out comes back to its own body, wherever the browser lists it then, and nobody else is moved or thrown out meanwhile.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {only,visit,apart,typed} from './twohands.mjs'
import {AT} from './padmap.mjs'
for(const [where,search] of [['the open world','?open'],['the fight','']])for(const first of [0,1])
  test(`${where}: somebody on the keys, then controller ${first+1} and then the other: two bodies, and the keys are still heard`,only,()=>visit(search,p=>{
    assert.equal(p.g.desk.seats().length,2,'a fight has two bodies, so a third person here shares one');p.key('KeyD');p.tap(first);assert.deepEqual(p.held(),[],'the first one takes your own body');p.key('KeyD');p.tap(1-first);apart(p,first);typed(p,'the keys take their body back at once');apart(p,first)
  }))
test('the page is loaded again with both controllers on: whoever presses first is the first player, the other the second',only,async()=>{
  for(const first of [0,1])await visit('',p=>{assert.deepEqual(p.held(),[],'lying there wakes nobody');p.tap(first);p.tap(1-first);apart(p,first)})
})
test('the page is loaded again while both of them press: still one body each',only,()=>visit('',p=>apart(p,0),{down:[[AT.cross],[AT.cross]],wait:12}))
