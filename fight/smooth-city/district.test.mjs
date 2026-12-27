import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'
import {districts} from './district.mjs'
import {changes} from './law.mjs'

const shape={X:144,Y:80,Z:144}

test('the map spares every untouched column beyond a soft border, even at a corner',()=>{
  const d=districts(),mask=changes(shape)
  for(const k of [0,8,72,80,40])d.touch(k,true)
  d.touch(40,true)
  d.paint(mask,false)
  assert.equal(d.count,5)
  const out=new Map()
  const sent=mask.flush((x,y,z,w,h,l,rgba)=>{
    assert.equal(y,79)
    assert.equal(h,1)
    for(let j=0;j<l;j++)for(let i=0;i<w;i++)
      if(rgba[4*(i+j*w)+3])out.set((x+i)+9*(z+j),rgba[4*(i+j*w)+3])
  })
  assert.deepEqual([...out.keys()],[0,8,40,72,80])
  assert.equal(sent,9*9*4)
  assert.ok(d.shows(0)&&d.shows(10+81*4)&&d.shows(49))
  assert.ok(!d.shows(11)&&!d.shows(4+81))
  d.touch(40,false)
  for(let i=0;i<50;i++)d.paint(mask,false)
  assert.equal(d.count,5,'one missing stone remains')
  assert.equal(mask.flush(()=>{}),0)
  d.touch(40,false)
  for(let i=0;i<50;i++)d.paint(mask,true)
  assert.equal(d.count,5,'the worker is still finishing')
  d.paint(mask,false)
  assert.equal(d.count,5)
  assert.equal(mask.flush(()=>{}),4)
  for(let i=0;i<50;i++)d.paint(mask,false)
  assert.equal(d.count,4)
  assert.ok(!d.shows(40))
  assert.ok(d.shows(80))
  d.touch(40,true)
  d.paint(mask,false)
  assert.equal(d.count,5)
})

test('one hit in a 500 metre view uncovers the true corner and spares the rest of the skyline',async()=>{
  const g={...shape,cells:new Uint8Array(144*80*144)},i=68+144*(70+144*4)
  g.cells[i]=17
  const front={...corner(),districts:true}
  const r=street({grid:g,grids:[g],keeps:true,walls:[corner(40,12),corner(39,6),corner(0,15)],
    fronts:new Map([[g,front]])})
  await r.open()
  r.frame.eye=[0,500,0];r.frame.off=[0,-500,0]
  r.frame.VP=[1,0,0,0, 0,0,-1,-1, 0,1,0,0, 0,0,-.7,0]
  const s=r.join.stats
  for(let j=0;j<80;j++)r.picture()
  assert.equal(s.triangles,1)
  function flip(v){
    g.cells[i]=v
    r.join.hear(g,[i])
    r.picture()
    const {key,n}=r.sent.shift()
    r.answer({key,n,done:true,walls:[],layers:[],cuts:[]})
  }
  flip(0)
  assert.equal(s.maskBytes,8)
  assert.equal(s.districts,1)
  assert.equal(s.patches,2)
  assert.equal(s.triangles,7)
  r.picture()
  assert.equal(s.missing,1)
  assert.equal(s.patches,2)
  flip(17)
  r.picture()
  assert.equal(s.patches,2,'the return eases in')
  assert.ok(r.join.busy(g))
  for(let j=0;j<42;j++)r.picture()
  assert.equal(s.patches,0)
  assert.equal(s.triangles,1)
  assert.equal(r.join.busy(g),false)
  r.join.end()
})
