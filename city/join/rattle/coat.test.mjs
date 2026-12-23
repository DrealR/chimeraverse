import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {cases} from './cases.mjs'
import {coat,sourceId} from './laws.mjs'
test('the table answers all 65,536 byte pairs the way the separate cases do, and was made from this source',()=>{
  for(let f=0;f<256;f++)for(let s=0;s<256;s++)if(coat(f,s)!==cases.coat(f,s))assert.fail(`coat ${f}, ${s}`)
  assert.equal(sourceId,createHash('sha256').update(readFileSync(new URL('./src/lib.rt',import.meta.url),'utf8')).digest('hex'));for(const bad of [-1,256,1.5,null,NaN])assert.throws(()=>coat(bad,1),RangeError)
})
test('take one fact away and the blocks are never left out',()=>{for(let k=0;k<5;k++)for(let s=0;s<256;s++)assert.notEqual(coat(31&~(1<<k),s),2,`without fact ${k}`)})
