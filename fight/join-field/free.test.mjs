import test from 'node:test'
import assert from 'node:assert/strict'
import {freeFrom,assign} from './law.mjs'

test('the invitation to fly matches the real choice across falls, reservations and the end of the list',()=>{
  const fighters=Array.from({length:30},(_,i)=>({i,out:i%3===0}))
  const guests=new Map([['guest0',{i:29,until:0}],['guest1',{i:1,until:7201}]])
  assert.equal(freeFrom(29,fighters,guests),2)
  const before=structuredClone({fighters,guests})
  for(let seat=0;seat<fighters.length;seat++){
    const preview=freeFrom(seat,fighters,guests)
    const sealed=assign(structuredClone(guests),{n:2,line:[['guest0',0],['guest1',1],['guest2',2]],
      hands:[{},null,{seat}]},fighters)
    assert.equal([...sealed.keys()].at(-1),preview)
  }
  assert.deepEqual({fighters,guests},before)
  for(const f of fighters)f.out=f.i!==29&&f.i!==1
  for(const i of [0,1,29,30,-1,null,1.1])assert.equal(freeFrom(i,fighters,guests),-1)
  guests.delete('guest1')
  assert.equal(freeFrom(29,fighters,guests),1)
})
