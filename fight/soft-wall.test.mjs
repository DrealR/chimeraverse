import test from 'node:test'
import assert from 'node:assert/strict'
import {SOFT,EYES,soft,softFor,softLine,asked,SOFT_WALL} from './soft-wall.mjs'
import * as light from './light.mjs'

test('a wall in the shade is as it was, a bright one is softer, and none is brighter',()=>{
  for(const x of [0,.01,.05,SOFT.from])assert.equal(soft(x),x)
  let was=0;for(let x=.001;x<40;x*=1.05){const y=soft(x);assert.ok(y<=x);assert.ok(y>was,'a brighter wall is still the brighter one');was=y}
  assert.ok(soft(4)-soft(.05)<(4-.05)*.25,'the jump from a dark wall to a white window is less than a quarter of what it was')
  assert.ok(Math.abs(soft(SOFT.from*1.0001)-SOFT.from)<1e-5,'no edge where it begins')
})

test('only the town passes through it, last of all, and never a beam or the sky',()=>{
  assert.ok(SOFT_WALL.includes('id<64')&&SOFT_WALL.includes('vGlow.a<.05')&&SOFT_WALL.includes('uDistrictCell>3.'))
  const n=light.cellFS.split(SOFT_WALL);assert.equal(n.length,2);assert.match(n[1].trim(),/^oC=vec4\(c[^;]*;\}$/)
  for(const [k,v] of Object.entries(light))if(k!=='cellFS'&&typeof v==='string')assert.ok(!v.includes('shine_'),k)
})

test('it asks whose eye is looking before anything else, and a camera that is not named is left alone',()=>{
  assert.match(SOFT_WALL.trim(),/^if\(uDaylightMore\.w>\.5&&/)
  assert.ok(softFor('first-person'));assert.ok(!softFor('someone else'));assert.ok(!softFor(undefined))
  for(const e of EYES)assert.ok(softFor(e))
})

test('it has its own switch, and off is the program from before',()=>{
  assert.equal(asked(''),true);assert.equal(asked('?open&field=30'),true);assert.equal(asked('?soft=on'),true);assert.equal(asked('?open&soft=off'),false)
  assert.equal(softLine(false),'')
})
