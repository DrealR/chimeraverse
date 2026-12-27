import test from 'node:test'
import assert from 'node:assert/strict'
import {OWN,skyFS} from './light.mjs'
import {rate,meet} from './own-time.mjs'
const n=k=>Number(OWN[k])
test('the smaller the cloud and the smaller the wave, the faster its own picture runs',()=>{assert.ok(n('bank')<n('puff')&&n('puff')<n('wisp'));assert.ok(n('swell')<n('wave')&&n('wave')<n('ripple'))})
test('the speeds are the law\'s: two clouds differ by exactly what their sizes say',()=>{assert.ok(Math.abs(n('wisp')/n('bank')-rate(150)/rate(1900))<1e-3);assert.ok(Math.abs(n('ripple')/n('swell')-rate(7)/rate(64))<1e-3)})
test('all six come back together',()=>assert.ok(meet([1900,540,150,64,23,7])>0&&meet([1900,540,150,64,23,7])<=64))
test('space is the slowest of all, and no star blinks: one breath takes 4 s or longer',()=>{assert.ok(rate(1e9)<=rate(1900));assert.ok(n('veil')<n('thread'));assert.ok(n('star')<=.25)})
test('each of them is in the sky\'s own code, as a plain number',()=>{for(const [k,v] of Object.entries(OWN)){assert.match(v,/^0\.\d{6}$/,k);assert.ok(skyFS.includes('uT*'+v),k)}assert.ok(!skyFS.includes('undefined')&&!skyFS.includes('${'))})
