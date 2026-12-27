import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../skyline.mjs'
import {blank,step,read} from './law.mjs'
import {report} from './events.mjs'

const grid=near('spark',4).grid,at=[-5,4.2,-21]
const leap={type:'leap',by:0,at,speed:12}
const f=[{i:0,x:at,name:'Reemy',v:[0,12,0]}]
const wick={id:'p1',name:'Wick',eye:[-5,4,-27]}
const moment=()=>report(leap,{grid,f,tick:80})
test('a neighbour catches Reemy’s leap on the nearest wall, where it can be read once',()=>{
  const story=moment(),before=blank(4)
  const after=step(before,{tick:80,grid,voices:[wick],stories:[story]})
  assert.equal(before.topics.length,0)
  assert.equal(after.topics.length,1)
  const [t]=read(after,0,320)
  assert.equal(t.lines[0].name,'Wick')
  assert.match(t.lines[0].text,/Reemy/)
  assert.equal(t.lines[0].saw,true)
  assert.equal(t.lines[0].source,wick.id)
  assert.deepEqual(t.story.at,at)
  assert.deepEqual(step(before,{tick:80,grid,voices:[wick],stories:[story]}),after)
  assert.equal(read(after,0,t.gone).length,0)
})
test('an event without a witness, or a name without a real leap, leaves no words',()=>{
  const before=blank(4)
  for(const voices of [[],[{...wick,asleep:true}],[{...wick,eye:[-5,4,-66]}]]){
    assert.equal(step(before,{tick:80,grid,voices,stories:[moment()]}).topics.length,0)
  }
  for(const e of [{...leap,at:null},{...leap,by:3},{...leap,type:'typed',text:'Rain'}])
    assert.equal(report(e,{grid,f,tick:80}),null)
})
test('two addresses finished on the same beat are two different stories',()=>{
  const a={kind:'house',at:[-5,4,-24],tick:80,house:4,reach:82,subjects:[]}
  const b={...a,at:[-7,4,-23],house:7}
  const voices=[wick,{id:'p5',name:'Thimble',eye:[-5,4,-26]}]
  const q=step(blank(4),{tick:80,grid,voices,stories:[a,b,a]})
  assert.deepEqual(q.topics.map(t=>t.story.house),[7,4])
})
