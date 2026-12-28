import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {onScreen} from '../games/camera.mjs'
import {newField} from './field.mjs'
import {glance,shortcut,offerFor} from './glance.mjs'

test('the sticks speak the pad map and leave every fighting button in the fighter’s hands',()=>{
  for(const [move,answer] of [['jump','find'],['quick','with'],['heavy','against']]){
    assert.equal(shortcut({asked:[move]},false),answer)
    assert.equal(shortcut({asked:[move]},true),null)
    assert.equal(shortcut({on:[move]},false),null)
  }
  assert.equal(shortcut({view:true},true),'find')
  for(const k of ['lock','guard','beam','join','own','give','chat','break','grab']){
    assert.equal(shortcut({asked:[k]},true),null)
    assert.equal(shortcut({asked:[k]},false),null)
  }
})
test('side offers belong to the friend in sight, then the last one found, never the local or sleeping hand',()=>{
  const people=[{i:1,me:true},{i:3,away:true},{i:5},{i:7}]
  assert.equal(offerFor(people,7,5),7)
  assert.equal(offerFor(people,3,7),7)
  assert.equal(offerFor(people,1,3),5)
  assert.equal(offerFor(people.slice(0,2),1,3),-1)
})
const base={eye:[-5,10,8],r:[1,0,0],f:[0,0,-1],far:8,fov:.92}
const empty=()=>false
function pair(calm=false){
  const field=newField(),g=field.match
  const at=g.s.f.map((f,i)=>[i?6:-6,10,0])
  const lens=glance(g,calm)
  const frame=(dt=1/60,aspect=1.5)=>lens.frame(base,at,0,true,dt,aspect,empty)
  return {g,field,lens,frame,at}
}
test('one glance flies the eye to a friend and eases home, leaving the borrowed hand, lock and sum alone',()=>{
  const {g,field,lens,frame,at}=pair(),before=field.fingerprint()
  assert.equal(frame(),base)
  lens.find(1)
  const first=frame()
  assert.ok(Math.hypot(...first.eye.map((x,i)=>x-base.eye[i]))<1)
  let shot
  for(let t=0;t<65;t++)shot=frame()
  assert.equal(shot.friend,1)
  for(const p of at.slice(0,2))assert.ok(onScreen(shot,p,1.5).on)
  assert.equal(field.fingerprint(),before)
  assert.equal(g.seat,-1)
  for(let t=0;t<210;t++)shot=frame()
  assert.equal(shot,base)
})
test('calm uses a short dissolve without a traveling camera. A move always brings the eye home',()=>{
  const {lens,frame,at}=pair(true)
  lens.find(1)
  let shade=0,shot
  for(let t=0;t<60;t++){
    shot=frame(1/60,.48)
    if(shot.friend===undefined)assert.equal(shot,base)
    shade=Math.max(shade,lens.shade)
  }
  assert.ok(shade>.8)
  assert.ok(onScreen(shot,at[1],.48).on)
  assert.equal(lens.shade,0)
  lens.home()
  for(let t=0;t<24;t++)shot=frame()
  assert.equal(shot,base)
})
