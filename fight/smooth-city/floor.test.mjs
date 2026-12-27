import assert from 'node:assert/strict'
import test from 'node:test'
import {street,corner} from './street.rig.mjs'

test('the floor rises with the wall on the exact picture that Mend lays it',async()=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const i=72+144*(72+144*5)
  g.cells[i]=g.cells[i+1]=g.cells[i+2]=17
  const wall=corner(40,15),lining={...corner(40,24),inside:true}
  wall.homes=Uint32Array.of(i,0,i+2,6)
  lining.homes=Uint32Array.of(i,0,i+1,9,i+2,15)
  const draws=[]
  const r=street({grid:g,keeps:true,walls:[wall],layers:[lining],watch(k,a){
    if(k==='drawElements')draws.push(a[1])
  }})
  await r.open()
  function place(j,v){
    g.cells[j]=v
    r.join.hear(g,[j])
    draws.length=0
    r.picture()
    return r.sent.shift()
  }
  function finish(m){r.answer({key:m.key,n:m.n,walls:[],layers:[],cuts:[]});r.picture()}
  finish(place(i+1,0))
  const first=place(i+1,17)
  assert.equal(r.join.stats.lumps,0,'a finished floor is never a loose stone')
  assert.ok(draws.includes(6),'the six real corners of this floor')
  finish(first)
  assert.equal(r.join.stats.homeFaces,0)
  finish(place(i,0))
  const second=place(i,17)
  assert.equal(r.join.stats.lumps,0)
  assert.ok(draws.includes(6)&&draws.includes(9),'the outside and the inside of the same wall')
  finish(second)
  assert.equal(r.join.stats.homeFaces,0)
  r.join.end()
})
