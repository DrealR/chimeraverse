import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {glance} from './glance.mjs'
import {newField} from './field.mjs'
import {onScreen} from '../games/camera.mjs'

const base={eye:[-5,10,8],r:[1,0,0],f:[0,0,-1],far:8,fov:.92}
function street(){
  const g=newField().match,at=g.s.f.map((_,i)=>[i?12:-12,10,0])
  const lens=glance(g)
  assert.ok(lens.find(1))
  let probes=0,side=0
  const wall=(x,y,z)=>{probes++;return side*z>4}
  function frame(){
    probes=0
    const view=lens.frame(base,at,0,true,1/60,1.5,wall)
    return {view,probes}
  }
  for(let k=0;k<40;k++)frame()
  return {frame,at,close:z=>{side=Math.sign(z)}}
}

test('a settled wide picture checks both streets once, without scouting a third view',()=>{
  const {frame,at}=street()
  const {view,probes}=frame()
  assert.equal(view.wide,true)
  for(const p of at.slice(0,2))assert.ok(onScreen(view,p,1.5).on)
  // Two lines of sight, one sample at least every .65 m, skipping
  // the first .85 m inside each coat. No samples borrowed from last frame.
  const rays=at.slice(0,2).map(p=>Math.ceil(Math.hypot(...view.eye.map((v,k)=>v-p[k]))/.65))
  const expected=rays[0]+rays[1]-2
  console.log('Open street',probes,'wall readings for two lines of sight',expected)
  assert.equal(probes,expected)
})

test('a new wall on the old side changes the eye without changing hands or jumping',()=>{
  const {frame,at,close}=street()
  const {view}=frame()
  close(view.eye[2])
  const first=frame().view
  assert.ok(Math.hypot(...first.eye.map((v,k)=>v-view.eye[k]))<1)
  let back
  for(let i=0;i<42;i++)back=frame().view
  assert.ok(view.eye[2]*back.eye[2]<0)
  assert.equal(back.friend,1)
  for(const p of at.slice(0,2))assert.ok(onScreen(back,p,1.5).on)
})
