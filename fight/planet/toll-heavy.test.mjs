// A planet ends: about four fifths of a life for whoever stands on it, however many stand there, and a throw you can feel.
import test from 'node:test'
import assert from 'node:assert/strict'
import {TOLL,thin} from './toll.mjs'
test('what one body meets does not get less when more people stand there',()=>{assert.ok(TOLL.own*(1-TOLL.kicks)/TOLL.life>.75&&TOLL.own*(1-TOLL.kicks)/TOLL.life<.85,'four fifths of a life');assert.equal(TOLL.body,undefined);assert.equal(TOLL.both,undefined)})
test('the throw is a real one',()=>{const v=Math.sqrt(2*TOLL.own*TOLL.kicks/400);assert.ok(v>120&&v<170,'m/s '+v)})
test('one radius further out it is a quarter',()=>assert.equal(thin(12000,6000),.25))
