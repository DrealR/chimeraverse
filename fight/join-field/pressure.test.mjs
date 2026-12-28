import '../first.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as light from '../clash/struggle.law.mjs'
import * as beams from '../clash/fight.mjs'
import {newField,prepare,readField,matchAt} from './field.mjs'

// The press in Lantern Reach at step 10,661. In two engines the
// fractional power alone differed by one place in the last digit.
function press(together){
  const q=light.fresh(),id=21,cue=.9509125165398213
  const dt=.23691069441794374-.22857953009961057
  const m=q.hands[id]={age:4.214080939156246,down:false,pour:false,
    ready:.3507857407760751,grip:1,kept:.23691069441794374,gives:0,flash:0,push:0}
  const x=m.ready+dt/light.READY
  const [e]=light.struggle(q,[{id,side:0,charge:4e7,push:1.7,cue}],27e6,dt,together)
  return {hard:e.hard,ready:x,beat:light.meets(cue)}
}
test('the same late press has one last digit in both houses',()=>{
  const {hard,ready,beat}=press(true)
  assert.equal(ready,.361893959867186)
  assert.equal(hard,ready*Math.sqrt(ready)*beat)
  assert.equal(hard,.2062399770016202)
})
test('a private press still uses the exact original calculation',()=>{
  const {hard,ready,beat}=press()
  assert.equal(hard,ready**1.5*beat)
})
test('only shared steps take the common rounding, including a restored or new district',()=>{
  const match=matchAt(2,2),begin=prepare(match,2)
  match.step()
  assert.ok(!beams.together?.has(match.s))
  const f=begin(),play=f=>f.live({n:f.n+1,hands:[],line:[]})
  play(f)
  assert.ok(beams.together?.has(match.s))
  const q=f.copy({packed:true}),g=readField(q.world,q.sum)
  play(g)
  assert.ok(beams.together.has(g.match.s))
  const h=newField({seed:1})
  play(h)
  assert.ok(beams.together.has(h.match.s))
  assert.ok(!beams.together.has(matchAt(1,1).s))
})
