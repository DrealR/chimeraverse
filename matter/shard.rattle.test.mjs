// The one small rule of the shard law that Rattle can state whole: which neighbours keep a side of a block out of the air.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {cases} from './shard-rattle/cases.mjs'
const here=n=>fileURLToPath(({'shard-rattle/src/lib.rt':new URL('./shard-rattle/src/lib.rt',import.meta.url),'shard.mjs':new URL('./shard.mjs',import.meta.url)})[n]),laws=await import('./shard-rattle/laws.mjs').catch(()=>null)

test('the table answers all 65,536 byte pairs the way the separate cases do, and refuses what is no byte',()=>{
  assert.ok(laws,'no table yet');for(let a=0;a<256;a++)for(let b=0;b<256;b++)if(laws.hides(a,b)!==cases.hides(a,b))assert.fail(`hides ${a}, ${b}`)
  for(const bad of [-1,256,1.5,'3',null,NaN])assert.throws(()=>laws.hides(bad,1),RangeError)
})
test('the table was built from the source beside it, and nobody edited either one alone',()=>{
  assert.ok(laws,'no table yet');assert.equal(laws.sourceId,createHash('sha256').update(readFileSync(here('shard-rattle/src/lib.rt'))).digest('hex'))
})
test('the tracker asks the rule and has no second answer of its own',()=>{
  const s=readFileSync(here('shard.mjs'),'utf8');assert.match(s,/from '\.\/shard-rattle\/laws\.mjs'/);assert.match(s,/hides\(/);assert.doesNotMatch(s,/born<\.1/)
})
test('the words for the graphics card are called glsl and keep to their own names, so they can be pasted beside another law',async()=>{
  const {glsl}=await import('./shard.gl.mjs');assert.equal(typeof glsl,'string');assert.doesNotMatch(glsl,/#version|void main/)
  for(const [,n] of glsl.matchAll(/uniform (?:highp )?\w+ (\w+(?:,\w+)*)/g))for(const x of n.split(','))assert.match(x,/^uShard/)
  for(const [,n] of glsl.matchAll(/^(?:vec4|vec3|float|void) (\w+)\(/gm))assert.match(n,/^shard|S$/)
})
