import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {heart,worlds} from '../voyage.mjs'
import {makeDaylight,skyFor} from '../daylight.mjs'
import {makeShade} from '../air.mjs'
import {dawn,makeOutdoors,forget} from '../outdoors.mjs'
import {matchAt} from './field.mjs'
import {fieldPage} from './page.mjs'
import {openField} from './play.mjs'
import {windows,invite} from './invite.mjs'
import * as light from './light.mjs'

const sun=heart.at.map((x,k)=>x-worlds[0].top[k])
const sky=skyFor(worlds[0],sun,3)
const view=(outdoors,grid)=>outdoors.begin({grid,world:0,show:true,eye:[0,1600,0],apart:true,time:0,sky})
test('a visitor without a helper sees real streets under the open sky while daylight grows',async t=>{
  const url='http://127.0.0.1:9483/fight/?open&field=30&watch',key='m'.repeat(22)
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{href:invite(url,{key}),origin:new URL(url).origin,pathname:'/fight/',protocol:'http:'})
  const outdoors=makeOutdoors(screen.gl)
  let grid
  const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>130})
  const b=fieldPage({game:{view:()=>({outdoors})},arrive(f){grid=f.match.s.grid;dawn(grid,0)},
    leave(){},join(){},release(){},follow(){}})
  t.after(()=>{b.close();a.close();forget(grid);screen.close()})
  b.begin(matchAt(1,1),1)
  for(let i=0;i<100&&!b.state?.ready;i++){a.flush();await new Promise(f=>setTimeout(f,6))}
  assert.ok(b.state?.ready&&grid)
  assert.equal(typeof Worker,'undefined')
  const sum=b.sum()
  assert.ok(Number.isFinite(view(outdoors,grid)))
  assert.equal(outdoors.ready,false,'do not stall the first look for a full local sunrise')
  let turns=1
  while(!outdoors.ready&&turns<700){view(outdoors,grid);turns++}
  console.log('Actual daylight in',turns,'drawings')
  assert.ok(outdoors.ready)
  assert.equal(sum,b.sum(),'drawing the sky cannot change one cell of the fight')
  const ordinary=a.field.match.s.grid
  t.after(()=>forget(ordinary))
  dawn(ordinary,0)
  view(outdoors,ordinary)
  assert.ok(outdoors.ready,'the ordinary keeper still sees the ordinary first picture')
})

test('the slow sunrise uses the same rays and knows which wall fell midway',()=>{
  const grid=matchAt(7,1).s.grid
  const c={sun,sky,grid,queue:new Set()}
  assert.equal(typeof light.enterLight,'function')
  assert.equal(light.waitingLight(c,5,.008),false,'a private fight never runs this job')
  light.enterLight(grid)
  assert.ok(light.waitingLight(c,5,.008))
  const bright=makeDaylight(grid,{rounds:5,disc:.008,sky}),shade=makeShade(grid,sun)
  const i=grid.cells.findLastIndex(x=>x>0)
  assert.ok(i>0)
  grid.cells[i]=0
  let n=1
  while(n<700&&light.waitingLight(c,5,.008))n++
  assert.ok(n<700&&c.day&&c.shade)
  assert.deepEqual(c.day.keep(),bright.keep())
  assert.deepEqual(c.shade.map,shade.map)
  assert.deepEqual([...c.queue],[i])
  c.day.touch([...c.queue])
  c.shade.touch([...c.queue])
  assert.deepEqual(c.day.missed(),[])
  assert.deepEqual(c.shade.map,makeShade(grid,sun).map)
  assert.equal(light.waitingLight(c,5,.008),false)
})
