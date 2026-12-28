import test from 'node:test'
import assert from 'node:assert/strict'
import {STORIES,checkStory,cast,homeOf,roster} from './stories.mjs'

test('the oldest eight keep their books, their doubts and the price of each gift',()=>{
 assert.equal(STORIES.length,8)
 assert.equal(new Set(STORIES.map(a=>a.id)).size,8)
 for(const story of STORIES){
   assert.equal(checkStory(structuredClone(story)).id,story.id)
   for(const [key,val] of [['source',''],['year',null],['book',''],['price',0],['price',NaN],['debt',''],['teacher',{}],['bond',''],['wish',''],['id','../mine'],['id','constructor'],['source','An unlisted book']]){
     assert.throws(()=>checkStory({...story,[key]:val}),key)
   }
   assert.ok(Object.isFrozen(story))
 }
})
test('one home and one living body for each visitor, for each birth sky',()=>{
 for(let seed=-47;seed<=82;seed++){
   const lineup=roster(seed)
   assert.equal(lineup.length,20)
   assert.equal(new Set(lineup.filter(Boolean)).size,8)
   for(const story of STORIES){
     const slot=homeOf(story.id,seed)
     assert.equal(lineup[slot],story)
     assert.equal(cast(seed,slot),story)
     assert.notEqual(Math.floor(slot/10),Math.floor(homeOf(story.id,seed+1)/10))
   }
   for(const i of [0,10])assert.equal(lineup[i],null)
 }
 assert.equal(homeOf('unknown',0),-1)
})
