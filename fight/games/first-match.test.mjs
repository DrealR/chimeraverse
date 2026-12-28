import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cases} from './first-rule/cases.mjs'
import {at_open} from './first-rule/laws.mjs'
test('All two-byte opening states agree with the independent cases',()=>{
 for(let n=0;n<=255;n++)for(let k=0;k<=255;k++)assert.equal(at_open(n,k),cases.at_open(n,k))
})
