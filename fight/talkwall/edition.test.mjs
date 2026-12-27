import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDiary} from '../diary.mjs'
import {near} from '../skyline.mjs'
import {makePose} from '../pose.mjs'
import {report} from './events.mjs'
import {blank,step} from './law.mjs'
import {edition} from './edition.mjs'

const grid=near('spark',4).grid,at=[-5,4.2,-21]
const f={i:0,x:at,v:[0,3,0],face:[1,0,0],name:'Reemy'},rig={pose:makePose('reemy')}
const event=t=>report({type:'leap',at,by:0},{tick:t,f:[f],grid})
const voices=['Quill','Minnow','Copper','Thimble'].map((name,i)=>({id:'p'+i,name,eye:[-5+i,5,-24]}))
const tick=(w,n,stories=[])=>edition(step(w,{tick:n,grid,voices,stories,scene:{bodies:[f],rigs:[rig]}}))

test('the fight can keep an immutable edition in one line without revisiting every stone for every copy',()=>{
  const a={wall:tick(blank(4),1,[event(1)])},d=makeDiary()
  const first=a.wall,print=first.topics[0].print,story=first.topics[0].story
  assert.ok(print.cast[0].joints?.length)
  assert.throws(()=>{print.cast[0].joints[4]=89},TypeError)
  assert.throws(()=>{story.at[1]=67},TypeError)
  assert.throws(()=>{first.used.splice(0)},TypeError)
  assert.equal(edition(first),first)
  const seen=d.note([a],1)
  assert.ok(seen<=2,seen)
  for(let n=2;n<=1500;n++)a.wall=tick(a.wall,n)
  assert.ok(a.wall.topics[0].lines.length>1)
  assert.equal(a.wall.topics[0].print,print)
  const later=a.wall
  d.note([a],1500)
  d.back(1)
  assert.equal(a.wall,first)
  assert.equal(a.wall.topics[0].lines.length,1)
  assert.equal(a.wall.topics[0].print,print)
  d.back(1500)
  assert.equal(a.wall,later)
  d.back(1);d.drop(1)
  a.wall=tick(a.wall,7400)
  assert.equal(a.wall.topics.length,0)
  assert.equal(a.wall.used.length,1)
})
test('putting a print away cannot freeze a live fighter, a viewer or a window in the town',()=>{
  const w=tick(blank(42),12,[event(12)]),old=w.topics[0].print
  const saved=structuredClone(old)
  f.x[1]=9;f.face[0]=-1;rig.pose.bone[7]=7;voices[0].eye[1]=94
  const i=old.near[15].index,stone=grid.cells[i];grid.cells[i]=18
  assert.deepEqual(old,saved)
  grid.cells[i]=stone
})
