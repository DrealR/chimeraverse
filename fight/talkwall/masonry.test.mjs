// The town's own grip and unsupported wall. On capture the offsets of
// each torn piece turn into world positions through the arena's spot rule.
import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../skyline.mjs'
import {arena,still,FULL} from '../arena.mjs'
import {paints} from '../city.mjs'
import {saw} from './sight.mjs'
import {report} from './events.mjs'
import {blank,step} from './law.mjs'
import {record} from './moment.mjs'

function depart(lift){
  const {grid}=near('spark',4)
  // Lift a piece of Spark Gap, or take the support out of a little gable.
  if(!lift){
    for(let y=10;y<19;y++)for(let i=-4;i<=4;i++)if(y+Math.abs(i)<19){
      grid.set(69+i,y,60,y===10?paints.bronze:i%2&&y%3?paints.slot:paints.stone)
    }
    grid.set(69,9,60,paints.bronze)
  }
  const a=arena({city:grid,seed:4,minds:[false,false]}),{s}=a
  if(lift){
    Object.assign(s.f[0],{x:[-5,9,-47],face:[0,0,-1],charge:FULL})
    a.step([{...still,grab:true},still])
  }else{
    grid.set(69,9,60,0);s.cracks.push(69,9,60)
    for(let i=0;i<4;i++)a.step([still,still])
  }
  const eye=lift?[-12,10,-40]:[2,15,-15]
  const witness={id:'p0',name:'Lintel',eye}
  const event=s.events.find(e=>e.type===(lift?'tear':'topple'))
  assert.ok(event,s.events.map(e=>e.type).join(' '))
  const story=report(event,s),scene={bodies:s.f,slabs:s.slabs,spot:a.spot}
  assert.ok(story)
  const q=step(blank(4),{tick:s.tick,grid,stories:[story],voices:[witness],scene})
  assert.equal(q.topics[0]?.story.kind,event.type,JSON.stringify(event.at))
  return {a,s,scene,story,witness,print:q.topics[0].print}
}
for(const lift of [true,false])test(lift?'an actual tear shows the very piece in the hand':'an unsupported wall leaves its last visible outline in the ink',()=>{
  const {a,s,scene,story,witness,print}=depart(lift)
  const slab=lift?s.f[0].hold?.piece:s.slabs[0]
  assert.ok(slab)
  assert.ok(print.stones?.length>=4)
  assert.ok(print.stones.length<=48)
  for(const {x,paint} of print.stones){
    assert.ok(saw(s.grid,witness,x,story.reach))
    assert.ok(slab.blocks.some(b=>b.id===paint&&a.spot(slab,b.o).every((v,i)=>v===x[i])))
  }
  const saved=structuredClone(print)
  slab.at[1]+=120
  slab.blocks[0].id=1
  assert.deepEqual(print,saved)
  assert.ok(!record(s.grid,story,witness,scene).stones?.length)
})

test('a tower lifted whole in the same tear is not a second wall falling',()=>{
  const by=0,at=[-5,5,-42],tick=42
  const s={tick,f:[{i:0,x:at,name:'Aster'}],events:[{by,at,tick,type:'tear',blocks:120}]}
  assert.equal(report({tick,type:'topple',at,by,blocks:120},s),null)
})
