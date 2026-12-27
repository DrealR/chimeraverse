import test from 'node:test'
import assert from 'node:assert/strict'
import {copper} from './copper.mjs'

test('the bevel is curved, indexed, bounded and solid in the middle, with no square backing',()=>{
  const {points,faces}=copper()
  assert.ok(points instanceof Float32Array&&faces instanceof Uint16Array)
  assert.equal(points.length%5,0)
  assert.equal(faces.length%3,0)
  assert.ok(points.length/5<3000)
  assert.ok(faces.every(i=>i<points.length/5))
  for(let i=0;i<points.length;i+=5){
    const [x,y,r,g,b]=points.subarray(i,i+5)
    assert.ok(x>=0&&x<=1&&y>=0&&y<=1)
    assert.ok([r,g,b].every(n=>n>=0&&n<=1))
  }
  const covers=(x,y)=>{
    for(let i=0;i<faces.length;i+=3){
      const sides=[0,1,2].map(j=>{
        const a=faces[i+j]*5,b=faces[i+(j+1)%3]*5
        return (points[b]-points[a])*(y-points[a+1])-(points[b+1]-points[a+1])*(x-points[a])
      })
      if(sides.every(s=>s>1e-9)||sides.every(s=>s< -1e-9))return true
    }
    return false
  }
  for(const [x,y] of [[.013,.017],[.967,.029],[.027,.945],[.966,.951]])assert.ok(!covers(x,y))
  for(let i=0;i<9;i++)for(let j=0;j<9;j++)assert.ok(covers(.0831+.103*i,.2103+.076*j))
})
test('the curved frame stays below half the old count of two thousand triangles',()=>{
  assert.ok(copper().faces.length<=3000)
})
