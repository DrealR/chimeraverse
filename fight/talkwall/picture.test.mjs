import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {near} from '../skyline.mjs'
import {makePicture} from './picture.mjs'
import {blank} from './law.mjs'
import {WALLS} from './walls.mjs'

const grid=near('spark',4).grid
const title={name:'Bobbin',text:'I want my puppets to jump like Reemy.',tick:1}
const topic={id:1,wall:0,born:1,gone:7201,lines:[title]}
const q={...blank(9),topics:[topic]}
const on={...q,reading:{by:0,since:1,open:97,id:1,wall:0,hold:150}}
const bag=gl=>({gl,off:[5,-6,34],W:1280,H:720,gain:1,VP:[.94,0,0,0,0,1.65,0,0,0,0,-1,-1,0,0,-.7,0]})
test('the wall stays in the street and only the open words go through the clear glass',()=>{
  const page=openPage()
  try{
    for(const calm of [false,true]){
      const brush=makePicture(page.doc,{calm})
      const draw=(state,tick)=>brush.draw(bag(page.gl),state,tick,grid)
      assert.ok(!draw(q,8))
      const count=brush.stats.writes
      for(let i=9;i<30;i++)assert.ok(!draw(q,i))
      assert.equal(brush.stats.writes,count)
      const open=draw(on,180)
      assert.ok(open?.spot&&open?.paint)
      const before=brush.stats.draws
      open.paint()
      assert.equal(brush.stats.draws,before+1)
      const walls=brush.stats.writes
      for(let i=181;i<215;i++)draw(on,i).paint()
      assert.equal(brush.stats.writes,walls)
      assert.ok(draw(q,219)?.paint)
      assert.ok(!draw(q,329))
      const a=WALLS[0].cells[1],cell=grid.cells[a]
      try{grid.cells[a]=0;assert.ok(!draw(on,366))}finally{grid.cells[a]=cell}
    }
  }finally{page.close()}
})
test('an impression has time to fold while the camera is pointing somewhere else',()=>{
  const page=openPage()
  try{
    const b=makePicture(page.doc),draw=(s,t)=>b.draw(bag(page.gl),s,t,grid)
    assert.ok(draw(on,180)?.spot)
    // 0.7 seconds with the wall behind us. No draw call visits this face.
    assert.ok(!draw(q,264))
  }finally{page.close()}
})
test('the lamp is ready before the first look and gets its plate back when the same card returns',()=>{
  const page=openPage()
  try{
    const gl=page.gl,sky=page.doc.getElementById('sky')
    gl.canvas=sky
    let programs=0,textures=0
    const make=gl.createProgram,tex=gl.createTexture
    gl.createProgram=()=>{programs++;return make()}
    gl.createTexture=()=>{textures++;return tex()}
    const pic=makePicture(page.doc,{gl})
    assert.ok(programs&&textures)
    const n=programs,m=textures
    pic.draw(bag(gl),on,180,grid).paint()
    assert.equal(programs,n)
    assert.equal(textures,m)
    assert.ok(pic.stats.ink>0)
    const copy=pic.stats.ink
    pic.draw(bag(gl),on,181,grid).paint()
    assert.equal(pic.stats.ink,copy)
    sky.dispatchEvent(new Event('webglcontextlost'))
    assert.equal(page.doc.getElementById('stage').lastChild.hidden,true)
    sky.dispatchEvent(new Event('webglcontextrestored'))
    pic.draw(bag(gl),on,182,grid).paint()
    assert.equal(programs,2*n)
    assert.equal(textures,2*m)
    pic.hide()
    assert.equal(page.doc.getElementById('stage').lastChild.hidden,true)
  }finally{page.close()}
})
test('a whole wall to the right of the glass does not touch a letter or spend a draw',()=>{
  const page=openPage()
  try{
    const pic=makePicture(page.doc),b=bag(page.gl)
    // Only the north panel remains mounted. Its left edge projects to +1.47.
    const g={cells:{}}
    for(const i of WALLS[0].cells)g.cells[i]=1
    b.off=[40,-6,34]
    pic.draw(b,q,20,g)
    assert.equal(pic.stats.draws,0)
    assert.equal(pic.stats.writes,0)
    b.off[0]=29
    pic.draw(b,q,21,g)
    assert.equal(pic.stats.draws,1)
  }finally{page.close()}
})
test('ink beneath a fully open print waits until the reader starts to fold the story back',()=>{
  const page=openPage()
  try{
    const pic=makePicture(page.doc),draw=(s,t)=>pic.draw(bag(page.gl),s,t,grid)
    draw(q,30);draw(on,180).paint()
    const writes=pic.stats.writes
    const news={...topic,id:2,born:220,gone:7420,lines:[{name:'Wick',text:'A clear view.',tick:220}]}
    const state={...on,topics:[news,topic]}
    for(let n=220;n<260;n+=2)draw(state,n).paint()
    assert.equal(pic.stats.writes,writes)
    const free={...state,reading:null}
    for(let n=260;n<310;n+=2)draw(free,n)?.paint()
    assert.equal(pic.stats.writes,writes+1)
  }finally{page.close()}
})

test('the wet ink waits one picture and the departing letters keep their positions without being set twice',()=>{
  const page=openPage()
  try{
    const gl=page.gl,pic=makePicture(page.doc),draw=(s,t)=>pic.draw(bag(gl),s,t,grid)
    const actual=gl.bufferData,buffers=[]
    gl.bufferData=(...args)=>{
      if(args[1] instanceof Float32Array&&args[2]===gl.DYNAMIC_DRAW)buffers.push(args[1].slice())
      return actual(...args)
    }
    draw(q,30)
    const before=pic.stats.writes
    let measured=0
    const oldTitle={name:title.name,tick:1,get text(){measured++;return title.text}}
    const old={...topic,lines:[oldTitle]}
    draw({...q,topics:[old]},32)
    const ink=buffers.at(-1)
    assert.ok(ink.length>0)
    measured=0
    const next={...q,topics:[{...topic,id:3,born:40,lines:[{name:'Copper',text:'Clear as a struck bell.',tick:40}]}]}
    draw(next,41)
    assert.equal(pic.stats.writes,before+1)
    draw(next,44)
    assert.equal(pic.stats.writes,before+2)
    assert.equal(measured,0)
    const both=buffers.at(-1),prior=both.slice(both.length-ink.length/2)
    // Each outgoing vertex has the same position, print and colour, with a
    // different fading group. The edition before that one is already gone.
    assert.ok(prior.length)
    for(let n=0;n<prior.length;n++)assert.equal(prior[n],ink[n]+(n%12===10?10:0))
  }finally{page.close()}
})
