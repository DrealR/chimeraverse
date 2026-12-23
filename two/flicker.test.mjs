// What made the two-player picture flash, each with the law that ends it. The flashes themselves are counted in the running page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swift} from '../fight/clearing.mjs'
import {lastFS} from '../fight/light.mjs'
// A loose block is two metres wide. From 60 m/s on it skips past its own width between two pictures, so every spot on its way goes on and off.
// When a well let go of 380 blocks at once, 37.9% of a ninth of the picture flashed (the line is 25%). Thinned by their speed: 19.3%.
test('a loose block is drawn thinner the faster it flies, and whole when it is slow',()=>{
  assert.equal(swift(0),1);assert.ok(swift(10)>.95,'a slow block keeps its size')
  assert.ok(swift(120)<=.2,'one that moves its own width in a picture is a fifth of it')
  let was=1;for(let v=0;v<400;v++){const k=swift(v);assert.ok(k<=was&&was-k<.02&&k>0,'it never jumps');was=k}
})
test('the picture asks that law for rubble, and leaves a piece that somebody threw as large as it is',()=>{
  const code=readFileSync(new URL('./scene.mjs',import.meta.url),'utf8')
  assert.match(code,/near=small\(x,y,z\)\*\(mode>1\?1:swift\(sp\)\)/)
})
// The bright ring round a well ran its noise ten times as fast as the dark inside it: 8 big turns in a second where 6 are allowed.
test('nothing in a gravity well turns fast enough to beat',()=>{
  const at=lastFS.lastIndexOf("uWellR[i]>0."),well=lastFS.slice(lastFS.indexOf('uNoise',at)-20,at+1500),runs=[...well.matchAll(/uT\*(\d*\.\d+)/g)].map(m=>+m[1])
  assert.ok(runs.length>=4,'the ring and the inside both turn');assert.ok(Math.max(...runs)<=.06,'one runs at '+Math.max(...runs))
})
// Somebody drawn large turns every spot they sweep past dark and light again, limb after limb. Two fights once went over the line
// that way (28% and 33% of a ninth; 25% is the line), and at seven tenths of that size both stayed under 19%.
test('whoever plays is large enough to find and small enough not to flicker',()=>{
  const [,TALL,MOST,LEAD]=readFileSync(new URL('./scene.mjs',import.meta.url),'utf8').match(/TALL=([\d.]+),MOST=([\d.]+),LEAD=([\d.]+)/).map(Number)
  assert.ok(TALL*LEAD<=.065,`the one who plays fills ${TALL*LEAD} of the height`);assert.ok(TALL*LEAD>=.06,'and can still be found')
  assert.ok(MOST*LEAD<=1.9,`up to ${MOST*LEAD} times life size`)
})

test('the pause card names the buttons that really go on',()=>{
  const page=readFileSync(new URL('./page.mjs',import.meta.url),'utf8')
  assert.ok(page.includes("if(e.button==='menu'||e.button==='strike')resume()"),'Strike and Menu go on')
  assert.ok(!/any button to go on/.test(page),'and no card promises more than that: Grab leaves the fight')
})
