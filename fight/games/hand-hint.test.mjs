import test from 'node:test'
import assert from 'node:assert/strict'
import {handHint} from './hand-hint.mjs'
import {choices} from './entry.mjs'
import {padNames} from '../pad.mjs'
test('the movement hint follows the actual controls, including when a pad disconnects',()=>{
 for(const id of ['DualSense Wireless Controller','Xbox Wireless Controller','DualSense Wireless Controller']){
   const hint=handHint({id}),k=padNames(id)
   assert.ok(hint.includes('Left stick'))
   for(const key of [k.rise,k.guard,k.strike])assert.ok(hint.includes(key))
 }
 assert.match(handHint(),/WASD.*Space.*↑.*F/)
 assert.match(handHint({touch:true}),/Left thumb/)
 assert.match(handHint({touch:true,id:'DualSense Wireless Controller'}),/□/)
 assert.match(handHint({ready:false}),/Get ready/)
 assert.match(handHint({ready:false,focus:false}),/resume control/)
})
test('the eliminated fighter is named and a reservation never promises control early',()=>{
 const r={field:true,active:true,out:true,me:'Reemy',round:3,world:'Bell Deep'}
 const lost=choices(r),next=choices({...r,queued:true})
 assert.match(lost.line,/Reemy is out/);assert.equal(lost.main,'Join round 4')
 assert.match(next.line,/Reserved.*R4 as Reemy/);assert.doesNotMatch(next.line,/Playing/)
 assert.equal(next.main,'Cancel spot')
})
