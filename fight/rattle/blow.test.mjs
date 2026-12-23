import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cases} from './cases.mjs'
import {blow,door} from './laws.mjs'
import {age8,ends,ending,text} from '../blow.mjs'
import {laws} from '../clash.mjs'
import {text as doorText} from '../door.mjs'
const source=readFileSync(new URL('./src/lib.rt',import.meta.url),'utf8')

test('each table answers all 65,536 byte pairs the way the separate cases do',()=>{
  for(let g=0;g<256;g++)for(let s=0;s<256;s++){if(blow(g,s)!==cases.blow(g,s))assert.fail(`blow ${g}, ${s}`);if(door(g,s)!==cases.door(g,s))assert.fail(`door ${g}, ${s}`)}
  for(const bad of [-1,256,1.5,'3',null,NaN])assert.throws(()=>blow(bad,1),RangeError)
})
test('the page shows the very text the table was built from',()=>{for(const t of [text,doorText])assert.ok(source.includes('#[total]\n'+t+'\n'))})
test('a guard older than two seconds is still a guard, never the byte for none',()=>{
  assert.equal(age8(-1),255);assert.equal(age8(0),0)
  for(const age of [2.11,2.125,2.2,60,1e9]){assert.equal(age8(age),254);assert.equal(ending(age,1),'soak')}
  assert.equal(255/120,2.125);assert.equal(blow(Math.round(2.125*120),1),2,'the raw count would have called it an open hit')
})
test('a tenth of a second springs at any frame rate, one step later soaks',()=>{
  for(const hz of [30,60,90,120,144,240]){let age=0,n=0;const last=Math.floor(hz/10+1e-9);for(;n<last;n++)age+=1/hz;assert.equal(ending(age,1),'spring',hz+' '+age);age+=1/hz;assert.equal(ending(age,1),'soak',hz+' '+age)}
})
test('the byte and the spring law agree about every guard age',()=>{for(let i=-1;i<=1200;i++){const age=i<0?-1:i/1000;assert.equal(ending(age,2)==='spring',laws.spring(age)>.9,String(age))}})
test('an age that is not a number is refused, not guessed',()=>{for(const bad of [NaN,Infinity,'0.1',null,undefined])assert.throws(()=>age8(bad),RangeError)})
test('the names cover every answer',()=>{assert.deepEqual([...ends],['none','clash','hit','spring','soak'])})
