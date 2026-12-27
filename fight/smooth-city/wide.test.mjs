import test from 'node:test'
import assert from 'node:assert/strict'
import {waiting,changes,notice} from './law.mjs'
const shape={X:144,Y:80,Z:144},N=144*80*144
const cell=(x,y,z)=>x+144*(z+y*144)
const at=i=>[i%144,Math.floor(i/20736),Math.floor(i/144)%144]

test('a wide cut, a second pass in reverse and returns in other streets leave exactly the last addresses',()=>{
  const q=waiting(shape),want=new Map()
  for(let n=0;n<18000;n++){
    const i=(n*7919)%N,v=n&1
    q.set(i,v);want.set(i,v)
    if(n%4===0){q.set(i,1-v);want.set(i,1-v)}
    if(n%7===0){q.delete(i);want.delete(i)}
  }
  for(let n=0;n<3000&&q.size;n++){
    assert.equal(q.size,want.size)
    const selected=q.pick([Math.sin(n)*100,2,45])
    assert.ok(selected.length&&selected.length<=256)
    for(const i of selected){
      assert.ok(want.has(i))
      assert.equal(q.get(i),want.get(i))
      q.delete(i);want.delete(i)
      assert.equal(q.get(i),undefined)
    }
  }
  assert.equal(want.size,0)
  assert.equal(q.size,0)
})

test('the card gets the exact four channels even across every patch edge and in a second wave',()=>{
  const m=changes(shape),want=new Uint8Array(N*4),got=new Uint8Array(N*4)
  for(let wave=0;wave<3;wave++){
    for(let n=0;n<8000;n++){
      const i=n<2?n*(N-1):n*739391%N
      const ch=n%4,v=wave===0||wave===1&&n%3!==0
      m.set(i,ch,v);want[i*4+ch]=v?255:0
    }
    let sent=0
    const size=m.flush((x,y,z,w,h,d,data)=>{
      let from=0
      for(let k=z;k<z+d;k++)for(let j=y;j<y+h;j++)for(let a=x;a<x+w;a++){
        const t=cell(a,j,k)*4
        for(let u=0;u<4;u++)got[t+u]=data[from++]
      }
      assert.equal(from,data.byteLength)
      sent+=from
    })
    assert.equal(sent,size)
    assert.deepEqual(got,want)
    assert.equal(m.dirty,false)
  }
  assert.equal(m.holes.size,0)
})
test('a second notice of the same hit or a lamp changing colour cannot make an extra hole',()=>{
  const cells=new Uint8Array(N).fill(1),grid={...shape,cells},first=cells.slice()
  const c={grid,live:cells.slice(),mine:cells.slice(),missing:0,mask:changes(grid),wait:waiting(grid),sent:new Map(),tailor:{}}
  const i=cell(33,40,55)
  cells[i]=9
  notice(c,first,[i],()=>assert.fail('a lamp came back as rubble'))
  assert.equal(c.wait.size,0)
  cells[i]=0;notice(c,first,[i,i,i],()=>assert.fail('a missing stone came back'))
  assert.equal(c.missing,1)
  assert.equal(c.wait.size,1)
  const [x,y,z]=at(i)
  assert.equal(c.mask.flush((a,b,d)=>assert.deepEqual([a,b,d],[x,y,z])),4)
  cells[i]=5;notice(c,first,[i,i],()=>{})
  assert.equal(c.missing,0);assert.equal(c.wait.size,0)
  assert.equal(c.blew,-1e9)
})
