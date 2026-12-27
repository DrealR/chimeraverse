import test from 'node:test'
import assert from 'node:assert/strict'
import {grow} from './laws.mjs'
import {cases} from './cases.mjs'
test('the next size: all 65536 pairs as they were written down before the rule',()=>{for(let w=0;w<256;w++)for(let c=0;c<256;c++)assert.equal(grow(w,c),cases.grow(w,c),`${w} ${c}`)})
test('away from yourself costs light, larger than yourself needs room, and the way back needs neither',()=>{
  assert.equal(grow(20,8+2+16+32),21);assert.equal(grow(20,8+2+16),20,'no light');assert.equal(grow(20,8+2+32),20,'no room');assert.equal(grow(20,8+1+32),19,'small needs no room');assert.equal(grow(20,8+1+16),20)
  assert.equal(grow(12,8+2),13,'back up to yourself');assert.equal(grow(60,8+1),59,'back down');assert.equal(grow(60,8+4),20);assert.equal(grow(60,2+16+32),20,'held, down or under water');assert.equal(grow(33,8+3+48),33,'both buttons')
  assert.equal(grow(80,8+2+48),80);assert.equal(grow(4,8+1+48),4)
})
