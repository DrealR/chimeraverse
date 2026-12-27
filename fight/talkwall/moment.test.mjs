import test from 'node:test'
import assert from 'node:assert/strict'
import {makePose} from '../pose.mjs'
import {near} from '../skyline.mjs'
import {blank,step} from './law.mjs'
import {report} from './events.mjs'
import {record} from './moment.mjs'

const grid=near('spark',4).grid,eye=[-5,4,-29]
const w={id:'p1',name:'Wick',eye}
const f=()=>({i:0,name:'Reemy',x:[-5,4.2,-21],face:[1,0,0],v:[2,14,3]})
test('the print belongs to the first eyewitness and freezes real moving joints, beams and stone',()=>{
  const a=f(),rigs=[{pose:makePose('reemy')}],bodies=[a],s={grid,f:bodies,tick:51}
  const story=report({type:'beam',at:a.x,by:0},s)
  const beams=[{from:[-3,4,-21],dir:[1,0,0],head:4,by:0}]
  const scene={bodies,rigs,beams,rain:true}
  const q=step(blank(42),{grid,tick:51,stories:[story],voices:[w],scene})
  const [t]=q.topics,p=t.print
  assert.equal(p.by,t.lines[0].author)
  assert.equal(p.tick,51)
  assert.deepEqual(p.eye,eye)
  assert.equal(p.cast[0].name,a.name)
  assert.equal(p.cast[0].joints.length,16*3)
  assert.equal(p.cast[0].joints[6],Math.fround(rigs[0].pose.bone[14]))
  assert.equal(p.beams[0].head,4)
  assert.ok(p.rain)
  const kept=structuredClone(p),col=p.horizon[4]
  a.x[0]=60;a.v.fill(0);rigs[0].pose.bone.fill(0);beams[0].dir[0]=0;beams[0].head=99
  grid.cells[col.index+grid.X*grid.Z*(grid.Y-1)]=1
  assert.deepEqual(p,kept)
  assert.notDeepEqual(record(grid,story,w,scene).horizon,kept.horizon)
  grid.cells[col.index+grid.X*grid.Z*(grid.Y-1)]=0
})
test('no sitter is painted through stone or from a previous moment',()=>{
  const a=f(),h={...f(),i:1,x:[-5,4,-66],name:'Oro'}
  const s={f:[a,h],tick:62,grid},story=report({type:'hit',at:a.x,by:0},s)
  const p=record(grid,story,w,{bodies:s.f})
  assert.deepEqual(p.cast.map(q=>q.name),['Reemy'])
  assert.equal(record(grid,story,{...w,eye:h.x},{}),null)
  const q=step(blank(42),{grid,tick:63,stories:[story],voices:[w]})
  assert.equal(q.topics.length,0)
})

import {makeFolk} from '../people/law.mjs'
import {observe,watch} from './events.mjs'
test('the finished home keeps a print of its actual glass and visible stone, even after the next fight',()=>{
  const town=near('spark',4),g=town.grid,folk=makeFolk({town,seed:4})
  const s={tick:24,f:[],grid:g,events:[]}
  const h=folk.houses[0],[repaired,added]=town.homes.filter(b=>b.cells[0]%(g.X*g.Z)===h.c)
  // Two storeys at this address. Only the upper one is new.
  const i=town.homes.indexOf(added)
  town.homes.splice(i,1)
  const start=watch(folk)
  folk.S.lost[0]=11
  const broken=observe(start,{s,folk})
  town.homes.push(added)
  folk.S.lost[0]=0
  const news=observe(broken.next,{s,folk}).stories
  assert.deepEqual(news.map(a=>a.kind),['home','house'])
  for(const story of news){
    const home=story.kind==='home'?repaired:added
    assert.ok(home.cells.includes(story.pane?.i))
    const at=story.at,[nx,nz]=story.pane.normal
    const eye=[at[0]+nx*1.7,at[1],at[2]+nz*1.7]
    const p=record(g,story,{...w,eye}),centre=p.front.find(a=>!a.u&&!a.v)
    assert.equal(centre.i,story.pane.i)
    assert.equal(centre.paint,g.cells[centre.i])
    assert.equal(centre.glass,true)
    assert.equal(centre.lit,centre.paint===home.on)
    assert.ok(p.front.some(a=>a.i!==centre.i))
    const saved=structuredClone(p),paint=g.cells[centre.i]
    g.cells[centre.i]=0;home.cells.length=0
    assert.deepEqual(p,saved)
    assert.equal(record(g,story,{...w,eye}),null)
    g.cells[centre.i]=paint;home.cells.push(...story.pane.cells)
  }
})
test('an unbroken beam can still have its far end hidden from the artist',()=>{
  const a=f(),story=report({type:'beam',at:a.x,by:0},{f:[a],tick:90,grid})
  const b={by:0,from:[-3,4,-21],dir:[1,0,0],head:6}
  const print=()=>record(grid,story,w,{bodies:[a],beams:[b]})
  const i=grid.at(grid.X/2-1,2,grid.Z/2-13),v=grid.cells[i]
  assert.equal(print().beams.length,1)
  grid.cells[i]=2
  try{
    assert.equal(print().beams.length,0)
  }finally{grid.cells[i]=v}
})
test('a rescued neighbour stands on the paving with the height, facing and hands of their own street pose',()=>{
  const town=near('spark',4),folk=makeFolk({town,seed:81})
  const person=folk.S.people[4],s={tick:12,time:.1,f:[f()],grid:town.grid,events:[]}
  const front=[-3,2,-21]
  const earlier=watch(folk)
  folk.S.wish={kind:'sea',by:0,t:.1,j:4,phase:'done',at:front}
  Object.assign(person,{tall:.78,act:'wave',face:Math.PI/2,speed:0})
  const make=()=>record(town.grid,observe(earlier,{s,folk}).stories[0],w).cast[1]
  const stood=make()
  assert.ok(stood.joints?.length>=45)
  assert.ok(stood.joints.every(Number.isFinite))
  assert.ok(stood.face[0]>.999)
  const floor=stood.x[1]+stood.scale*stood.joints[11*3+1]
  assert.ok(floor>=front[1]&&floor<front[1]+.2,floor)
  const keep=structuredClone(stood)
  person.act='stand';person.face=0;person.tall=1.03
  const tall=make()
  assert.ok(tall.scale>stood.scale)
  assert.notDeepEqual(tall.joints,stood.joints)
  assert.deepEqual(stood,keep)
})
