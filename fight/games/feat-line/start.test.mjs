import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFeat} from './show.mjs'

// On the station a step finishes before its first picture. All cameras
// must measure the same run even when a picture joins it part way along.
function travel(ticks,starts){
  const feat=makeFeat({doc:null})
  const f={i:0,x:[0,45,0],within:-1},s={f:[f],beams:[]},g={many:30,s}
  const view={at:()=>f.x,project:()=>({x:0,y:0,w:1}),w:1280,h:720}
  for(let k=0;k<=ticks+2;k++){
    s.tick=k;s.time=k/120
    f.x[0]=Math.min(k,ticks)*2
    feat.hear(g)
    for(const [id,first] of Object.entries(starts))if(k>=first)feat.look(id,view)
  }
  return feat
}

test('the first picture and the result measure the full 310 metres',()=>{
  const feat=travel(155,{page:0,kick:1,'first-person':30,x:50})
  assert.deepEqual(feat.state.top.shown,{speed:240,way:310,time:1.3})
  for(const id of ['page','kick','first-person','x']){
    const card=feat.camState(id).card
    assert.deepEqual(card?.shown,feat.state.top.shown,id)
    assert.deepEqual(card.from,[0,45,0])
    assert.deepEqual(card.to,[310,45,0])
  }
})

test('a late camera cannot turn the tail of a flight into a fresh record',()=>{
  const feat=travel(420,{kick:0,x:260,'first-person':168,page:169})
  assert.equal(feat.state.top.shown.way,840)
  for(const id of ['kick','first-person'])assert.equal(feat.camState(id).card?.shown.way,840,id)
  for(const id of ['x','page']){
    assert.equal(feat.camState(id).best,0,id)
    assert.equal(feat.camState(id).card,null,id)
  }
})

test('leaving the stage drops its eyes without erasing the score',()=>{
  const feat=travel(155,{kick:0,page:30})
  const winner=feat.line(()=> 'Mica')
  assert.match(winner,/310 m in 1.3 s/)
  feat.leave()
  assert.equal(feat.camState('page'),null)
  assert.equal(feat.camState('kick'),null)
  assert.equal(feat.line(()=> 'Mica'),winner)
})
