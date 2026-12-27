import assert from 'node:assert/strict'
import {test} from 'node:test'
import {waiting,changes,notice} from './law.mjs'
import {arriving} from './return.mjs'
import {gather,askEdge,finishEdge,BUNDLE} from './edge.mjs'
import {districts} from './district.mjs'

const X=144,Z=144,Y=80,ny=X*Z,cell=(x,y,z)=>x+X*z+ny*y
test('the next stone over the line gets attention before the far corner of this street',()=>{
  const q=waiting({X,Z}),nearest=cell(80,25,72),corner=cell(64,17,64)
  q.set(corner,0)
  q.set(nearest,0)
  assert.equal(q.pick([15,51,1])[0],nearest)
})
test('after a thousand pictures of blows and returns, a slow worker reaches the same last stone',()=>{
  const grid={X,Y,Z,cells:new Uint8Array(ny*Y)},at=[]
  for(let j=0;j<124;j++){
    const i=cell(61+j%23,18+Math.floor(j/23),73+(j*13%7))
    at.push(i);grid.cells[i]=j%7?1:0
  }
  let tick=0,n=0,seed=917
  const random=limit=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>10)%limit}
  const first=grid.cells.slice(),worker=first.slice(),sent=[],read=gather()
  const c={grid,ny,live:first.slice(),mine:first.slice(),sent:new Map(),wait:waiting(grid),district:districts(),
    mask:changes(grid),flying:new Map(),missing:0,back:new Set(),list:new Map(),batch:BUNDLE,out:0,group:0,
    tailor:{postMessage(m){const q=read(m);if(q)sent.push(q)}}}
  const now=()=>tick,stats={mends:0,late:0,worst:0}
  const waitingForReply=()=>c.wait.size||c.group||c.out
  const mask=new Uint8Array(ny*Y*4)
  function picture(force=false){
    tick++
    if(sent.length&&(force||!random(5))){
      const answer=sent.shift()
      answer.at.forEach((i,j)=>worker[i]=answer.to[j])
      finishEdge(c,answer,now,stats)
      for(const a of at)assert.equal(c.mine[a],worker[a])
    }
    if(c.out<2&&(c.group||c.wait.size))askEdge(c,[10,36,4],++n,now,stats)
    assert.ok(c.out<=2)
    assert.equal(c.out,sent.length)
    assert.equal(c.missing,at.filter(i=>first[i]&&!grid.cells[i]).length)
    c.district.paint(c.mask,waitingForReply())
    c.mask.flush((x,y,z,w,h,d,bytes)=>{
      let j=0
      for(let k=z;k<z+d;k++)for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++){
        const start=4*cell(a,b,k)
        for(let q=0;q<4;q++)mask[start+q]=bytes[j++]
      }
    })
    for(const i of at){
      const v=grid.cells[i]
      assert.equal(!!mask[4*i+3],!!first[i]&&!v,'the first room')
      assert.equal(!!mask[4*i],!!c.mine[i]&&!v,'the latest rim')
      assert.equal(c.back.has(i),!!v&&!c.mine[i],'the returning face')
    }
  }
  for(let j=0;j<1000;j++){
    const dirty=[]
    for(let i=0,m=random(22);i<m;i++){
      const k=at[random(at.length)]
      grid.cells[k]=grid.cells[k]?0:17
      dirty.push(k)
    }
    notice(c,first,dirty,arriving)
    picture()
  }
  for(let j=0;j<100&&waitingForReply();j++)picture(true)
  assert.ok(!waitingForReply())
  for(const a of at)assert.equal(!!worker[a],!!grid.cells[a])
  grid.cells.set(first)
  notice(c,first,at,arriving)
  for(let j=0;j<100;j++)picture(true)
  assert.equal(c.flying.size,0)
  assert.equal(c.sent.size,0)
  assert.equal(c.district.count,0)
  assert.equal(c.mask.holes.size,0)
  assert.equal(c.back.size,0)
  assert.deepEqual(worker,first)
})
