import test from 'node:test'
import assert from 'node:assert/strict'
import {cases} from './cases.mjs'
import {word} from './laws.mjs'

test('the table answers all 65,536 byte pairs the way the separate case does',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++)if(word(a,b)!==cases.word(a,b))assert.fail(`word ${a}, ${b}`)
  for(const bad of [-1,256,1.5,'3',null,NaN]){assert.throws(()=>word(bad,1),RangeError);assert.throws(()=>word(1,bad),RangeError)}
})
test('nothing is said on fewer than 64 acts, and it is never called spreading at one or less',()=>{
  for(let k=0;k<256;k++)for(let o=0;o<256;o++){const w=word(k,o);if(o<64)assert.equal(w,0);if(w===3)assert.ok(k>o);if(w===1)assert.ok(k<o);if(o>=64&&k===o)assert.equal(w,2)}
})
test('one more act started never makes the answer smaller',()=>{for(let o=0;o<256;o++)for(let k=1;k<256;k++)assert.ok(word(k,o)>=word(k-1,o))})
