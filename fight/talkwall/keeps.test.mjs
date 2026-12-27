// The hand in the diary can be held unchanged for hundreds of steps. A look
// or a print belongs only to its own step. Cutting the future removes both.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makePast,LONG,EVERY} from '../past.mjs'
import {keeps} from './keeps.mjs'

function rewind(){
  const S={tick:0,look:null,outside:{rain:false},wall:{next:1,topics:[]}}
  const past=makePast({now:()=>S.tick,roots:()=>[S],step:()=>act()})
  const film=keeps(past)
  const still=[{move:[0,0,0]}],seen=[]
  function act(event){
    const n=++S.tick,cast=film.recall(n,S),before=S.wall.next
    if(event){
      S.outside={rain:true}
      S.look={by:0,wall:0,id:1}
      const print={cast:[{id:'f0',kind:'reemy',joints:[1,2,3]}]}
      S.wall={next:2,topics:[{born:n,print}]}
      film.changed()
    }
    seen.push([n,S.look?.id,S.outside.rain,cast?.[0].joints])
    film.keep(n,S,before)
  }
  function next(event){past.note(still);act(event)}
  return {S,past,next,seen,film}
}

test('a pose and a glance ride with the original hands without asking for a copy of the fight',()=>{
  const {S,past,next,seen}=rewind()
  next();next(true);next()
  assert.equal(past.copies,1)
  assert.equal(past.hands(0),past.hands(2))
  past.to(1)
  assert.equal(S.look,null)
  past.to(2)
  assert.deepEqual(seen.at(-1),[2,1,true,[1,2,3]])
  past.to(3)
  assert.deepEqual(seen.at(-1),[3,1,true,undefined])
  past.to(1)
  past.cut()
  next();next()
  assert.deepEqual(seen.at(-2),[2,undefined,false,undefined])
  past.to(1);past.to(2)
  assert.deepEqual(seen.at(-1),[2,undefined,false,undefined])
})

test('even a very busy minute can only keep as much as the fight can go back',()=>{
  const {past,next,film}=rewind()
  for(let i=0;i<LONG*3;i++)next(true)
  assert.ok(film.count<=LONG+EVERY+1)
  assert.ok(film.count>=past.length)
})
