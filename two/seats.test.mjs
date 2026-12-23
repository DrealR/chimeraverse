import test from 'node:test'
import assert from 'node:assert/strict'
import {makeSeats,halves,HOLD} from './seats.mjs'
const pad=(o={})=>({connected:true,index:o.index??0,mapping:o.mapping??'standard',axes:o.axes??[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:(o.down??[]).includes(i),value:(o.down??[]).includes(i)?1:0}))})
const list=(...p)=>{const out=[null,null,null,null];for(const q of p)out[q.index]=q;return out}
test('each controller is its own hand, and both can press at the same moment',()=>{
  const s=makeSeats();s.poll(list(pad({index:0}),pad({index:1})),0)
  const new_=s.poll(list(pad({index:0,down:[0]}),pad({index:1,down:[0,3]})),.016)
  assert.deepEqual(new_.map(e=>e.from+' '+e.button).sort(),['pad:0 strike','pad:1 beam','pad:1 strike'])
  assert.equal(s.hand('pad:0').take('strike',.02),true);assert.equal(s.hand('pad:0').take('strike',.02),false);assert.equal(s.hand('pad:1').take('strike',.02),true);assert.equal(s.hand('pad:1').take('beam',.02),true)
})
test('one keyboard is two hands, and no key belongs to both',()=>{
  const l=Object.values(halves.left).flat(),r=Object.values(halves.right).flat();assert.equal(new Set([...l,...r]).size,l.length+r.length)
  const s=makeSeats();assert.equal(s.key('KeyF',true,0)[0].from,'keys:left');assert.equal(s.key('KeyL',true,0)[0].from,'keys:right')
  s.key('KeyD',true,0);s.key('ArrowUp',true,0);assert.deepEqual(s.hand('keys:left').stick,[1,0]);assert.deepEqual(s.hand('keys:right').stick,[0,1])
  assert.deepEqual(s.key('KeyF',true,.1),[],'a key that repeats itself is one press')
})
test('a press waits a moment for the law, and then it is forgotten',()=>{
  const s=makeSeats();s.key('KeyF',true,1);assert.equal(s.hand('keys:left').take('strike',1+HOLD+.01),false);s.key('KeyF',false,2);s.key('KeyF',true,3);assert.equal(s.hand('keys:left').take('strike',3.01),true)
})
test('when the window is left, every hand opens',()=>{
  const s=makeSeats();s.key('KeyD',true,0);s.key('ShiftLeft',true,0);s.poll(list(pad({down:[7],axes:[1,0,0,0]})),0);s.drop()
  assert.deepEqual(s.hand('keys:left').stick,[0,0]);assert.equal(s.hand('keys:left').held.boost,false);assert.equal(s.hand('pad:0').held.boost,false);assert.deepEqual(s.hand('pad:0').stick,[0,0])
})
test('a controller that is unplugged lets go of everything, is told once, and may come back',()=>{
  const s=makeSeats();s.poll(list(pad({axes:[1,0,0,0],down:[7]})),0);assert.equal(s.hand('pad:0').held.boost,true)
  const gone=s.poll(list(),.1);assert.deepEqual(gone,[{from:'pad:0',button:'gone',at:.1}]);assert.deepEqual(s.poll(list(),.2),[]);assert.equal(s.hand('pad:0').here,false);assert.deepEqual(s.hand('pad:0').stick,[0,0]);assert.equal(s.hand('pad:0').held.boost,false)
  assert.equal(s.poll(list(pad({down:[0]})),.3)[0].button,'strike');assert.equal(s.hand('pad:0').here,true)
})
test('a stick has a quiet middle and a full edge, and up is away from you',()=>{
  const s=makeSeats();s.poll(list(pad({axes:[.12,-.1,0,0]})),0);assert.deepEqual(s.hand('pad:0').stick,[0,0]);s.poll(list(pad({axes:[0,-1,0,0]})),0);assert.deepEqual(s.hand('pad:0').stick,[0,1])
  s.poll(list(pad({axes:[.8,.8,0,0]})),0);assert.ok(Math.hypot(...s.hand('pad:0').stick)<=1.0001)
  s.poll(list(pad({down:[15]})),0);assert.deepEqual(s.hand('pad:0').stick,[1,0],'the cross moves too')
})
test('a controller the browser cannot name still has two triggers',()=>{
  const s=makeSeats(),p=(l,r)=>({...pad({mapping:''}),axes:[0,0,0,0,l,r]});s.poll(list(p(-1,-1)),0);assert.equal(s.hand('pad:0').held.boost,false);s.poll(list(p(-1,1)),0);assert.equal(s.hand('pad:0').held.boost,true);s.poll(list(p(1,-1)),0);assert.equal(s.hand('pad:0').held.guard,true);assert.equal(s.hand('pad:0').held.boost,false)
})
test('everything at once does not break a hand',()=>{
  const s=makeSeats(),all=[...Array(17).keys()];for(let i=0;i<50;i++){s.poll(list(pad({index:0,down:i%2?all:[],axes:[NaN,2,-3,undefined]}),pad({index:1,down:i%3?all:[]})),i*.016);for(const k of [...Object.values(halves.left),...Object.values(halves.right)].flat())s.key(k,i%2===0,i*.016)}
  for(const n of ['pad:0','pad:1','keys:left','keys:right']){assert.ok(s.hand(n).stick.every(Number.isFinite));assert.ok(Math.hypot(...s.hand(n).stick)<=1.0001)}
})
test('a flick of the right stick is a cut that way',()=>{
  const s=makeSeats();s.poll(list(pad()),0);s.poll(list(pad({axes:[0,0,1,0]})),.01);const h=s.hand('pad:0');assert.equal(h.take('strike',.02),true);assert.deepEqual(h.flick,[1,0]);s.poll(list(pad({axes:[0,0,1,0]})),.03);assert.equal(h.take('strike',.03),false)
})
