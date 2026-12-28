// The light is for a spectator's eyes. It has no say in flight or the tally.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wings} from './wings.mjs'

function setUp({calm=false,away=false,d=480}={}){
  const places=new Map([['guest',{i:0,until:away?990:0}]])
  const at=[[0,4,0]],bodies=[{out:false,v:[2,0,-1]}],eye={eye:[0,4,d],r:[1,0,0],f:[0,0,-1]}
  const mark=wings(places,bodies,calm)
  const draw=(dt=1/60,playing=false)=>{
    const ink=[]
    mark({glow:(...v)=>ink.push(v)},at,eye,dt,playing)
    return ink
  }
  const settle=()=>{for(let i=0;i<80;i++)draw();return draw(0)}
  return {places,at,bodies,eye,draw,settle}
}
const span=ink=>Math.max(...ink.flatMap(([a,b])=>[Math.abs(a[0]),Math.abs(b[0])]))
const rise=ink=>Math.max(...ink.flatMap(([a,b])=>[a[1]-4,b[1]-4]))
const light=ink=>ink.reduce((s,[,,,,r,g,b])=>s+r+g+b,0)
test('a hand across a night district has a wake attached to its own body and a clear crest above the roof line',()=>{
  const {places,at,bodies,eye,settle}=setUp()
  const before=structuredClone({places,at,bodies,eye})
  const ink=settle()
  assert.ok(ink.length>=6&&ink.length<=16)
  assert.ok(ink.some(([a])=>Math.hypot(a[0],a[1]-4,a[2])<1.5))
  assert.ok(span(ink)>8&&span(ink)<18)
  assert.ok(rise(ink)>18&&rise(ink)<48)
  for(const [a,b,w,t,r,g,c] of ink){
    assert.ok([...a,...b,w,t,r,g,c].every(Number.isFinite))
    assert.ok(w>0&&r<g&&c>r)
  }
  assert.deepEqual({places,at,bodies,eye},before)
})
test('the reserved hand folds and warms. Still air stays still on a calm page',()=>{
  const {places,settle}=setUp({calm:true})
  const open=settle()
  assert.deepEqual(settle(),open)
  places.get('guest').until=410
  const folded=settle()
  assert.ok(span(folded)<span(open)*.7)
  assert.ok(folded.every(([,,,,r,g,b])=>r>g&&g>b))
  assert.deepEqual(settle(),folded)
  places.get('guest').until=0
  assert.deepEqual(settle(),open)
})
test('the light eases in and out and stays clear of the first person lens and the fight',()=>{
  const {places,draw,settle,bodies,eye}=setUp({d:9})
  const a=light(draw()),b=light(draw()),close=settle()
  assert.ok(0<a&&a<b&&b<light(close))
  assert.ok(span(close)<1.4&&rise(close)<1.4)
  assert.equal(draw(0,true).length,0)
  eye.eye[2]=1
  assert.equal(draw().length,0)
  eye.eye[2]=9
  settle()
  places.clear()
  assert.ok(light(draw())>0&&light(draw())<light(close))
  assert.equal(settle().length,0)
  places.set('new',{i:0,until:0})
  assert.ok(light(settle())>0)
  bodies[0].out=true
  assert.equal(settle().length,0)
})
test('speed bends a wake. Following the wearer moves its whole light with them',()=>{
  const {bodies,at,settle}=setUp({calm:true})
  const moving=settle()
  bodies[0].v=[-30,1,1]
  const turning=settle()
  assert.notDeepEqual(moving,turning)
  at[0][0]=13
  assert.ok(settle().some(([a])=>Math.hypot(a[0]-13,a[1]-4,a[2])<1.5))
})
