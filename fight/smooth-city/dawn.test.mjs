import assert from 'node:assert/strict'
import test from 'node:test'
import {fakeGL} from '../fakepage.mjs'
import {makeTown} from '../town.mjs'
import {look} from '../view.mjs'
import {worlds} from '../voyage.mjs'
import {HOLE,punch} from '../../city/skin/scene.mjs'
import {front,wear} from './open.mjs'

test('one hit at the door opens just that house, even if there is no worker',async()=>{
  const town=makeTown(worlds[0]),grid=town.grid,was=grid.cells.slice()
  const {gl}=fakeGL()
  let mode=0,inside=0,bytes=0
  const card=new Proxy(gl,{get(t,k){
    const f=t[k]
    if(typeof f!=='function')return f
    return (...a)=>{
      if(k==='uniform1i'&&a[0]==='uWait')mode=a[1]
      if(k==='drawElements'&&mode===3)inside+=a[1]/3
      if(k==='bufferData')bytes+=a[1].byteLength??0
      return f(...a)
    }
  }})
  front(town)
  const v={gl:card,look,cube(){},begin(){},mark(){},work(){}}
  const j=wear(v,{keeps:true,grids:[grid]})
  const eye=[48,45,21],off=eye.map(n=>-n)
  const frame={grid,world:0,eye,off,from:off,VP:[.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1],
    a:1,b:1,bag:{uT:0,uLamp:new Float32Array(32),uLampC:new Float32Array(24),uSee:new Float32Array(8),uSeeC:new Float32Array(6)},
    mat:{},tint:new Array(12).fill(1),apart:false,day(){}}
  function picture(){
    bytes=inside=0
    v.begin()
    assert.ok(j.prepare(frame))
    assert.ok(j.draw('main',frame))
  }
  try{
    assert.ok(await j.ready(grid,0))
    picture()
    assert.equal(inside,0)
    let n=0
    for(let i=0;i<2;i++){
      const start=performance.now()
      const hit=punch(grid,HOLE.spark[0][0],9)
      assert.equal(hit.length,128)
      v.mark(grid,new Set(hit))
      picture()
      console.log({inside,bytes,ms:performance.now()-start})
      assert.ok(inside>0&&inside<800,'a single house with floors')
      assert.equal(j.stats.missing,128)
      assert.ok(bytes<102400)
      if(i){assert.equal(inside,n);assert.equal(bytes,0)}
      n=inside
      for(const a of hit)grid.cells[a]=was[a]
      v.mark(grid,new Set(hit))
      picture()
      assert.equal(j.stats.missing,0)
      assert.equal(inside,0)
    }
  }finally{j.end()}
})
