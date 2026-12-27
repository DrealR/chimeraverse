import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../skyline.mjs'
import {clear} from './sight.mjs'
import {WALLS,intact,where,atWall} from './walls.mjs'

const g=near('spark',4).grid
test('every painted metre rests on a real Spark wall, with air in front',()=>{
  assert.ok(WALLS.length>=5)
  for(const w of WALLS){
    assert.ok(intact(g,w),w.name)
    assert.ok(w.cells.length>25)
    const p=atWall(w,0,0,3)
    assert.ok(clear(g,p,w.at),w.name)
    for(const cell of w.cells){
      const saved=g.cells[cell]
      g.cells[cell]=0
      assert.equal(intact(g,w),false)
      g.cells[cell]=saved
    }
  }
})
test('the house behind the starting stones has a dry, clear approach',()=>{
  const w=WALLS[0]
  for(let z=-21;z>-52;z--){
    const x=[-5,4.2,z]
    assert.ok(g.get(69,0,Math.floor(z/2)+72))
    assert.ok(clear(g,x,w.at))
  }
  assert.equal(where(g,[-5,4,-21]),0)
  const i=w.cells[5],v=g.cells[i]
  g.cells[i]=0
  assert.notEqual(where(g,[-5,4,-21]),0)
  g.cells[i]=v
})
test('the street lets a frame breathe inside its stone and every letter keeps the same aspect',()=>{
  for(const w of WALLS){
    assert.ok(Math.abs(w.width/w.height-896/768)<1e-9,w.name)
    assert.ok(w.width*w.height<w.cells.length*g.cell**2,w.name)
    assert.ok(w.high||w.width>=9,w.name)
  }
})
test('the whole print and both lines can be seen head on, including over either shoulder',()=>{
  const blocked=new Set()
  for(const w of WALLS)for(const back of [7,17,21])for(const side of [-1.2,0,1.2]){
    const eye=atWall(w,side,w.high?-1.4:-2.2,back)
    for(const y of [1,2,-1])for(const x of [-.42,-.32,0,.32,.42]){
      if(!clear(g,eye,atWall(w,x*w.width,y)))blocked.add(w.name)
    }
  }
  assert.deepEqual([...blocked],[])
})
test('a flier can ease up to the high glass and turn either way above the lower roofs',()=>{
  for(const w of WALLS.filter(q=>q.high)){
    for(const side of [-3,0,3])for(const y of [-7,-5,0,5]){
      assert.ok(clear(g,atWall(w,side,y,2),atWall(w,side,y,21)),w.name+' at '+[side,y])
    }
  }
})
