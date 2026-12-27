import test from 'node:test'
import assert from 'node:assert/strict'
import {gather} from './edge.mjs'
import {street,corner} from './street.rig.mjs'

test('one long strike cuts a room once, even when a second blow crosses it',()=>{
  const spool=gather(),send=(key,n,at,to,more)=>spool({key,n,at,to,more})
  assert.equal(send(1,1,[19,20],[0,0],true),null)
  assert.deepEqual(send(2,2,[5],[0],false),{at:[5],to:[0],numbers:[2]})
  assert.equal(send(1,3,[20,31],[1,0],true),null)
  assert.deepEqual(send(1,4,[31,5],[1,0],false),{at:[19,20,31,5],to:[0,1,1,0],numbers:[1,3,4]})
  assert.deepEqual(send(1,5,[1],[1]),{at:[1],to:[1],numbers:[5]})
})

test('a stone borrowed for Mend does not wait for its neighbours before showing up',async()=>{
  const wall=corner(0,12),at=[144*144+1,144*144+2,144*144+3]
  wall.homes=Uint32Array.of(at[0],0,at[1],3,at[2],6)
  const r=street({keeps:true,auto:false})
  for(const i of at)r.g.cells[i]=1
  const open=r.open(),first=r.sent.shift()
  const key=first.key
  r.answer({key,n:0,done:true,walls:[wall],layers:[],cuts:[],batch:4})
  r.picture()
  assert.equal(r.sent.shift().do,'far')
  r.answer({key,far:{parts:[],turning:[],globe:[144,144,6000]}})
  assert.ok(await open)
  function tell(places,v){
    for(const i of places)r.g.cells[i]=v
    r.join.hear(r.g,new Set(places));r.picture()
    return r.sent.shift()
  }
  const response=(n,numbers)=>r.answer({key,n,numbers,walls:[],layers:[],cuts:[]})
  const hit=tell(at,0)
  assert.ok(!hit.more)
  response(hit.n,[hit.n]);r.picture()
  const spool=gather()
  for(let k=0;k<3;k++){
    const m=tell([at[k]],1)
    assert.ok(m.more)
    assert.equal(spool(m),null)
    assert.equal(r.join.stats.homeFaces,k+1)
    assert.ok(r.join.busy(r.g))
  }
  // No more news. The worker must still be asked to finish.
  r.picture()
  const last=r.sent.shift()
  assert.ok(!last.more)
  const {numbers,at:back}=spool(last)
  assert.deepEqual(back,at)
  response(last.n,numbers);r.picture()
  assert.equal(r.join.stats.homeFaces,0)
  assert.equal(r.join.busy(r.g),false)
  const again=tell(at,0)
  assert.deepEqual(again.at,[at[2],at[0],at[1]]) // nearest first
  r.join.end()
})
