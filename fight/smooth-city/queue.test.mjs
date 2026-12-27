import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'

const i=144*144+144*10+9
function town(){
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*80*144)}
  g.cells[i]=17
  const wall=corner(0,12)
  wall.homes=Uint32Array.of(i,0)
  const r=street({grid:g,keeps:true,auto:false})
  return {...r,wall}
}
async function start(r){
  const a=r.open(),{key}=r.sent.shift()
  r.answer({key,walls:[r.wall],layers:[],cuts:[],n:0,done:true,batch:4})
  r.picture()
  r.answer({key,far:{parts:[],turning:[],globe:[144,144,8000]}})
  assert.ok(await a)
  r.sent.length=0
  return {
    step(v){if(v!==undefined){r.g.cells[i]=v;r.join.hear(r.g,[i])}r.picture()},
    reply(entries){
      const numbers=entries.map(q=>q.n)
      r.answer({key,n:numbers.at(-1),numbers,walls:[],layers:[],cuts:[],done:true})
    }
  }
}

test('a delayed echo cannot cancel a third visit to the same window',async()=>{
  const r=town(),{step,reply}=await start(r)
  step(0)
  const first=r.sent.splice(0)
  step(17);step(0)
  const second=r.sent.splice(0)
  assert.deepEqual(second.map(m=>m.to),[[1],[0]])
  reply(first);step()
  step(17)
  assert.deepEqual(r.sent.at(-1).to,[1])
  assert.equal(r.join.stats.homeFaces,1)
  reply(second);step()
  assert.equal(r.join.stats.homeFaces,1)
  reply(r.sent.splice(0));step()
  assert.equal(r.join.stats.homeFaces,0)
  assert.equal(r.join.stats.missing,0)
  assert.equal(r.join.busy(r.g),false)
  r.join.end()
})

test('a worker that stops halfway through a new wall leaves the old face until the next press',async()=>{
  const g=town().g,front=corner(0,18)
  const r=street({grid:g,keeps:true,grids:[g],fronts:new Map([[g,front]]),auto:false})
  assert.ok(await r.open())
  const first=r.sent.find(m=>m.do==='city')
  r.answer({key:first.key,n:0,walls:[corner(0,52002)],layers:[],cuts:[],done:true})
  r.picture()
  assert.equal(r.join.stats.outline,1)
  assert.ok(r.join.stats.meshBytes>0)
  r.worker.onerror({message:'lost'})
  r.answer({key:first.key,n:0,walls:[corner(0,6)],layers:[],cuts:[],done:true})
  for(let n=0;n<60;n++)r.picture()
  assert.equal(r.join.stats.outline,1)
  assert.equal(r.join.stats.triangles,6)
  assert.equal(r.join.busy(g),false)
  r.join.end()
})
