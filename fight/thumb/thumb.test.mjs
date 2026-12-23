import test from 'node:test'
import assert from 'node:assert/strict'
import {cases} from './cases.mjs'
import {thumb,duo,film} from './laws.mjs'

test('each table answers all 65,536 byte pairs the way the separate cases do',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){if(thumb(a,b)!==cases.thumb(a,b))assert.fail(`thumb ${a}, ${b}`);if(duo(a,b)!==cases.duo(a,b))assert.fail(`duo ${a}, ${b}`);if(film(a,b)!==cases.film(a,b))assert.fail(`film ${a}, ${b}`)}
  for(const bad of [-1,256,1.5,'3',null,NaN])assert.throws(()=>thumb(bad,1),RangeError)
})
test('it does not matter which of two fingers landed first',()=>{for(let a=0;a<256;a++)for(let b=0;b<a;b++)if(duo(a,b)!==duo(b,a))assert.fail(`${a}, ${b}`)})
test('the director films only when nobody claims the view and three whole seconds have gone by',()=>{
  assert.equal(film(0,31),1);assert.equal(film(0,30),0);for(let still=0;still<256;still++)for(let claims=1;claims<256;claims++)if(film(claims,still))assert.fail(`${claims}, ${still}`)
})
