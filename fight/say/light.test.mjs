import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../arena.mjs'
import {drawWords} from './light.mjs'
import {ROOTS} from './words.mjs'
import {street,advance} from './road.mjs'

test('a drawing of the breath never moves it',()=>{
  const a=arena({minds:[false,false],city:'sky'})
  a.step([{say:'wind push'}])
  for(let i=0;i<36;i++)a.step()
  const before=structuredClone(a.s.say),lines=[]
  drawWords({glow:(...v)=>lines.push(v)},a.s.say,{lag:.5,eye:[-20,70,5]})
  assert.deepEqual(a.s.say,before)
  assert.ok(lines.length>3)
  assert.ok(lines.flat(2).every(Number.isFinite))
})

const glow=(book,view={})=>{
  const lights=[],strokes=[]
  drawWords({glow:(...s)=>strokes.push(s),lamp:(...v)=>lights.push(v)},book,{eye:[-26,72,9],lag:.75,...view})
  for(const s of strokes){
    assert.ok(s.flat().every(Number.isFinite))
    assert.ok(s[2]>0&&[0,2,3,4,5,6,7].includes(s[3]))
    assert.ok(s.slice(4).every(x=>x>=0&&x<=3))
  }
  return {lights,strokes}
}
test('each of the ten roots has its own colour and its own line even on a phone',()=>{
  const hues=new Set(),lines=new Set()
  for(const root of ROOTS){
    const a=street()
    advance(a,30,i=>i?null:[{say:root+' push'}])
    const q=structuredClone(a.s.say.air[0])
    q.radius=1;q.x=q.prev=[-6,71,0];q.tail=[q.x];q.fresh=false
    const {strokes,lights}=glow({air:[q],traces:[]},{phone:true})
    assert.ok(lights.length===1&&lights[0][1]>0)
    hues.add(lights[0][2].join())
    lines.add(JSON.stringify(strokes.map(([x,y])=>[x,y])))
  }
  assert.equal(hues.size,10)
  assert.equal(lines.size,10)
})
test('a new pair glints, an echo does not. Reduced motion keeps the path and uses less light',()=>{
  const a=street()
  advance(a,30,i=>i?null:[{say:'water split'}])
  const book=a.s.say
  const before=glow(book),soft=glow(book,{calm:true})
  assert.ok(soft.strokes.length<before.strokes.length)
  assert.ok(soft.lights[0][1]<before.lights[0][1])
  const q=book.air[0]
  q.fresh=false
  assert.ok(glow(book).strokes.length<before.strokes.length)
  assert.ok(glow(book,{eye:[-900,70,0]}).strokes.length<soft.strokes.length)
  assert.ok(glow(book,{eye:q.x}).strokes.length<before.strokes.length)
})
test('the last line of light dies away after a hit, steam has its own slower curl',()=>{
  for(const meeting of [false,true]){
    const a=street(),s=a.s
    const e=advance(a,150,i=>i?null:[{say:'fire push'},meeting?{say:'water push'}:{}],meeting?'steam':'hit')
    assert.equal(e.at(-1).part,meeting?'steam':'hit')
    const end={air:[],traces:s.say.traces}
    assert.ok(glow(end).strokes.length>2)
    advance(a,50)
    assert.equal(glow({air:[],traces:s.say.traces}).strokes.length>0,meeting)
    advance(a,120)
    assert.equal(glow(s.say).strokes.length,0)
  }
})
test('a crowded street fits a fixed stroke budget and never needs an extra flash or camera move',()=>{
  const a=street()
  advance(a,26,i=>i?null:[{say:'wind push'}])
  const q=a.s.say.air[0]
  const book={air:Array(16).fill(q),traces:Array(24).fill({kind:'steam',r:3,at:q.x,age:.15,life:.88,tail:q.tail,dir:q.dir,root:'fire'})}
  for(const phone of [false,true]){
    const {strokes,lights}=glow(book,{phone})
    assert.ok(strokes.length<=(phone?300:480),strokes.length)
    assert.ok(lights.length<=4)
  }
})
