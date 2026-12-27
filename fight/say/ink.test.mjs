import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance} from './road.mjs'
import {drawWords} from './light.mjs'
import {gap} from './paths.mjs'

function word(text){
  const a=street()
  advance(a,50,i=>i?null:[{say:text,aim:[1,0,0]}])
  const q=a.s.say.air[0]
  // The same paid width, viewpoint and contrast to compare the actual
  // outline instead of taking root colour or different speeds as proof.
  q.x=q.prev=[0,0,0];q.tail=[q.x];q.radius=1;q.fresh=false
  return q
}
function ink(q,calm=true,phone=true,far=6){
  const pen=[],before=structuredClone(q)
  drawWords({glow:(...a)=>pen.push(a)},{air:[q],traces:[]},{eye:[-far,0,0],phone,calm})
  assert.deepEqual(q,before)
  assert.ok(pen.flat(2).every(Number.isFinite))
  return pen
}
const cut=([,,,kind])=>kind===4||kind===6
function tips(q){
  const lines=ink(q).filter(cut)
  const y=lines.map(([a])=>a[1])
  return y.filter((v,k)=>v>.19&&v>y[(k+y.length-1)%y.length]&&v>=y[(k+1)%y.length])
}
test('a flame has tongues and a drop has one point even without colour on a calm phone',()=>{
  const flame=tips(word('fire push')),drop=tips(word('water push'))
  assert.ok(flame.length>=3,flame)
  assert.equal(drop.length,1)
  assert.ok(Math.max(...drop)>.94)
})
test('a second root has a stroke of its own with reduced motion and a fresh glint',()=>{
  for(const fresh of [true,false]){
    const q=word('wind fire push')
    q.fresh=fresh
    const strokes=ink(q).filter(cut)
    const fire=strokes.filter(([,,,,r,g,b])=>r>g*2.2&&g>b*2)
    assert.ok(fire.length>=7,'a warm inner flame')
    assert.ok(fire.some(([a,b])=>b[1]>.22&&gap(a,b)>.01))
  }
})
test('a hanging breeze, a spreading breeze and a veil read differently at the same width',()=>{
  for(const calm of [false,true]){
    const outlines=new Set()
    for(const verb of ['hold','grow','hide']){
      const q=word('wind '+verb)
      const arcs=ink(q,calm).filter(([a,b,,k])=>k===0&&gap(a,b)>.008)
      assert.ok(arcs.length>=10,verb+' '+calm)
      assert.ok(arcs.every(([a,b])=>gap(a,b)<.76))
      outlines.add(JSON.stringify(arcs.map(([a,b])=>[a,b])))
    }
    assert.equal(outlines.size,3,'different paths as well as different colours')
  }
})
test('the outline of a standing wind stays open from the first curl to the last trace of gold',()=>{
  const q=word('wind hold wide')
  q.fresh=true
  for(const phone of [false,true])for(const calm of [false,true]){
    for(let i=22;i<=112;i++){
      q.age=i/120
      const arcs=ink(q,calm,phone,22).filter(([a,b,,k])=>k===0&&gap(a,b)>.001)
      assert.ok(arcs.length>=10,'field missing at '+i+' ticks')
    }
  }
})
test('a distant, sharp drop has a readable line on a phone and a quiet core in calm air',()=>{
  const q=word('water split sharp')
  q.radius=.43
  const soft=ink(q,true,true,90),full=ink(q,false,true,90)
  assert.ok(Math.max(...soft.filter(cut).map(([, ,w])=>w))>=.18)
  assert.ok(Math.max(...soft.filter(cut).map(([, , , , , ,b])=>b))>.43)
  assert.ok(soft[1][6]<full[1][6])
})
test('a caught curl has a tip you can pick out against the two gold curves',()=>{
  const a=street()
  advance(a,150,i=>[{say:i?null:'water push'},{guard:true}],'catch')
  advance(a,30,()=>[{}, {guard:true,move:[0,0,1]}])
  const q=a.s.say.air[0]
  q.x=q.prev=[0,0,0];q.tail=[q.x];q.hand=null
  const glint=ink(q).find(([a,b,,k,r,g,blue])=>!k&&gap(a,b)<1e-5&&gap(a,q.x)>1.1&&r>g&&g>blue)
  assert.ok(glint,'a little guiding star, centred on the tip')
  assert.ok(gap(glint[0],q.intent.map(v=>v*gap(glint[0],q.x)))<1e-6)
})

test('a still sign has one clean contour when no second word was spoken',()=>{
  for(const root of ['wind','dark','light','thread','seed','sound','time']){
    const strokes=ink(word(root+' push')).filter(cut)
    assert.ok(strokes.length>=18&&strokes.length<=26,root+' '+strokes.length)
  }
})
test('a flame inside a spiral stays upright as the wind turns around it',()=>{
  const q=word('wind fire push')
  for(const age of [.31,.7,1.06,1.4,1.77]){
    q.age=age
    for(const calm of [true,false]){
      const flame=ink(q,calm).filter(cut).filter(([,,,,r,g])=>r>2.2*g)
      const y=flame.map(([a])=>a[1])
      assert.ok(Math.max(...y)>.54,'flame lost its high point at '+age)
      assert.ok(Math.min(...y)<-.46)
    }
  }
})
