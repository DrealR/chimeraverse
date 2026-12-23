import test from 'node:test'
import assert from 'node:assert/strict'
import {door,stays} from './laws.mjs'

test('nothing opens the door halfway, and only two bytes are ever asked',()=>{
  for(let h=0;h<153;h++)for(let f=0;f<256;f++)assert.equal(door(h,f),f===127?2:0)
  for(const bad of [-1,256,1.5,'3',null,NaN]){assert.throws(()=>door(bad,1),RangeError);assert.throws(()=>stays(1,bad),RangeError)}
})
test('one more who keeps a law never makes it go',()=>{for(let p=0;p<256;p++)for(let k=1;k<=p;k++)assert.ok(stays(k,p)>=stays(k-1,p))})
