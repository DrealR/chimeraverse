import test from 'node:test'
import assert from 'node:assert/strict'
import {makeGrid} from '../law.mjs'
import {near,DAY} from '../skyline.mjs'
import {makeFolk} from '../people/law.mjs'
import {clear,saw,voices} from './sight.mjs'

const eye=[-5,3,1],leap=[5,4.2,1],Wick={name:'Wick',id:'p1',eye}
const street=()=>makeGrid(16,10,16,2)
test('a leap has a witness only within reach, awake, outside and in clear sight',()=>{
  const grid=street()
  assert.ok(saw(grid,Wick,leap,11))
  for(const q of [{asleep:true},{awake:false},{inside:true},{out:true},{eye:null},{eye:[NaN,0,1]}])
    assert.equal(saw(grid,{...Wick,...q},leap,11),false)
  assert.equal(saw(grid,Wick,leap,10),false)
  grid.set(8,1,8,1)
  assert.equal(saw(grid,Wick,leap,11),false)
  grid.set(8,1,8,0)
  assert.ok(saw(grid,Wick,leap,11))
})
test('even a thin slice of a corner stops a look in either direction',()=>{
  const grid=street();grid.set(8,1,8,1)
  for(const [a,b] of [
    [[-4,3,4.001],[4,3,-3.999]], [[1,10,1],[1,1,1]], [eye,[1,3,1]]
  ]){
    assert.equal(clear(grid,a,b),false)
    assert.equal(clear(grid,b,a),false)
  }
  assert.ok(clear(grid,[-4,3,3.99],[4,3,-4.01]))
  assert.ok(clear(grid,eye,eye))
  assert.equal(clear(grid,eye,[Infinity,2,3]),false)
})
test('the named street keeps the town’s hours and the fighters keep their own feet',()=>{
  const town=near('spark',4),folk=makeFolk({town,seed:81})
  const f=[{i:0,name:'Reemy',x:leap},{i:1,name:'Oro',x:eye,down:1}]
  const early=voices(folk,{f,time:0}),late=voices(folk,{f,time:DAY/2})
  assert.ok(early.some(w=>w.name==='Reemy'))
  assert.ok(!early.some(w=>w.name==='Oro'))
  assert.ok(early.length>5&&late.length>5)
  assert.ok(early.some(w=>!late.some(v=>v.id===w.id)))
  assert.deepEqual(early,voices(folk,{f,time:DAY}))
  const p=folk.S.people.find(p=>early.some(v=>v.name===p.name))
  p.inside=true
  assert.ok(!voices(folk,{f,time:0}).some(v=>v.name===p.name))
})

test('a small witness cannot borrow a taller pair of eyes to see over a parapet',()=>{
  const grid=street(),folk={S:{people:[]}},s={time:0,f:[]}
  const standing=k=>{
    s.f=[{i:0,name:'Oro',x:[-1,2+2.2*k,1],bulk:{at:k}}]
    return voices(folk,s,[])[0]
  }
  grid.set(8,1,8,1)
  assert.equal(saw(grid,standing(1),leap,12),true)
  assert.equal(saw(grid,standing(.25),leap,12),false)
  assert.equal(saw(grid,standing(2),leap,12),true)
  grid.set(8,1,8,0)
  assert.equal(saw(grid,standing(.25),leap,12),true)
})
