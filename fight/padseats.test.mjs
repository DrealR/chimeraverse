import test from 'node:test'
import assert from 'node:assert/strict'
import {makeSeats,full} from './padseats.mjs'
const pad=(...on)=>({connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:on.includes(i)}))})
function rig(){const at=new Map(),seats=makeSeats({seatOf:w=>at.get(w)??null,move:(a,b)=>{if(!at.has(a)||at.has(b))return false;at.set(b,at.get(a));at.delete(a);return true}});return {at,seats}}
test('a second controller that dropped out gets its own body back, at the same place in the list or at another',()=>{
  for(const back of [1,0,3]){const {at,seats}=rig();at.set('pad 1','guest-1');assert.deepEqual(seats.meet([pad(),pad()],0).map(q=>q.n),[2])
    seats.roll([pad(),null],{own:0});const [q]=seats.list;assert.equal(q.lost,true);assert.equal(at.get('away 2'),'guest-1','the body waits')
    const own=back===0?2:0,all=[null,null,null,null];all[own]=pad(0);all[back]=pad();assert.equal(seats.roll(all,{own}).came.length,0,'lying there is not enough, and the first player pressing is not it');assert.equal(q.lost,true)
    all[back]=pad(2);assert.equal(seats.roll(all,{own}).came[0],q);assert.equal(q.at,back);assert.equal(at.get('pad '+back),'guest-1');assert.equal(at.size,1)}
})
test('when both are gone the first press is the first player and nobody takes the other one\'s body',()=>{
  const {at,seats}=rig();at.set('pad 1','guest-1');seats.meet([pad(),pad()],0);seats.roll([null,null],{own:-1,first:true});assert.equal(seats.list[0].lost,true)
  assert.equal(seats.roll([null,pad(0)],{own:-1,first:true}).came.length,0,'even in the place that was the second one\'s');assert.equal(seats.roll([pad(0),pad(0)],{own:1}).came[0].at,0)
})
test('somebody who went home is forgotten, and the next one gets the lowest free number',()=>{
  const {at,seats}=rig();at.set('pad 1','a').set('pad 2','b');assert.deepEqual(seats.meet([pad(),pad(),pad()],0).map(q=>q.n),[2,3]);at.delete('pad 1');assert.equal(seats.roll([pad(),pad(),pad()],{own:0}).left[0].n,2)
  at.set('pad 3','a');assert.deepEqual(seats.meet([pad(),pad(),pad(),pad()],0).map(q=>q.n),[2]);assert.deepEqual(seats.list.map(q=>q.n),[2,3])
})
test('one with a single stick keeps the simple way in',()=>{assert.equal(full({connected:true,axes:[0,0],buttons:Array(10).fill({})}),false);assert.equal(full(pad()),true);assert.equal(full(null),false)})
