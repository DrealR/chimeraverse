import test from 'node:test'
import assert from 'node:assert/strict'
import {materials,tallest,radiusFor,crushHeight,soundDelay,strike,settle,count,makeGrid} from './law.mjs'

const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e*Math.abs(b),`${a} is not within ${e} of ${b}`)

test('a column stands as high as Greenhill says, against a worked example',()=>{
  // Steel, 1 cm radius, Earth: h = (7.8373 * E * r^2 / (4 * rho * g))^(1/3)
  const m={young:200e9,density:7850}
  near(tallest(m,.01,9.80665),Math.cbrt(7.8373*200e9*1e-4/(4*7850*9.80665)),1e-3)
})
test('radiusFor undoes tallest, and a safety factor only thickens it',()=>{
  for(const m of Object.values(materials))for(const g of [.4,1,1.15])for(const h of [2,9,24]){
    near(tallest(m,radiusFor(m,h,g*9.80665),g*9.80665),h,1e-9)
    assert.ok(radiusFor(m,h,g*9.80665,6)>radiusFor(m,h,g*9.80665))
  }
})
test('less gravity lets the same column stand taller, by the cube root',()=>{
  near(tallest(materials.cedar,.2,.4*9.80665)/tallest(materials.cedar,.2,9.80665),Math.cbrt(1/.4),1e-9)
})
test('crushing height is strength over weight',()=>{
  near(crushHeight({strength:30e6,density:2400},9.80665),30e6/(2400*9.80665),1e-12)
})
test('a knock takes distance over sound speed to arrive',()=>{
  const m={young:70e9,density:2500}
  near(soundDelay(m,10),10/Math.sqrt(70e9/2500),1e-12)
})
const wall=()=>{
  const g=makeGrid(24,20,24)
  for(let x=4;x<20;x++)for(let z=10;z<13;z++)for(let y=0;y<12;y++)g.set(x,y,z,materials.glass.id)
  return g
}
test('a strike breaks near cells before far ones, and a weak one breaks nothing',()=>{
  const g=wall(),hits=strike(g,{x:12,y:6,z:11,energy:4000})
  assert.ok(hits.length>10)
  for(let i=1;i<hits.length;i++)assert.ok(hits[i].at>=hits[i-1].at)
  assert.equal(strike(wall(),{x:12,y:6,z:11,energy:1e-9}).length,0)
})
test('tougher material loses fewer grains to the same strike',()=>{
  const a=wall(),b=wall();for(let i=0;i<b.cells.length;i++)if(b.cells[i])b.cells[i]=materials.bronze.id
  assert.ok(strike(b,{x:12,y:6,z:11,energy:4000}).length<strike(a,{x:12,y:6,z:11,energy:4000}).length)
})
test('nothing is lost: every grain is still there after it breaks, falls and settles',()=>{
  const g=wall(),before=count(g)
  const hits=strike(g,{x:12,y:3,z:11,energy:90000})
  const r=settle(g,hits,{gravity:9.80665})
  assert.equal(count(g),before)
  assert.ok(r.fallen>0)
  // Whatever is left is held up: no grain floats free of the ground.
  assert.equal(r.floating,0)
})
test('same strike, same world, same result',()=>{
  const run=()=>{const g=wall();settle(g,strike(g,{x:9,y:4,z:11,energy:30000}),{gravity:4});return Buffer.from(g.cells).toString('base64')}
  assert.equal(run(),run())
})
test('hostile input is refused, not guessed',()=>{
  const g=wall()
  for(const bad of [NaN,Infinity,-1,'5',null])assert.throws(()=>strike(g,{x:1,y:1,z:1,energy:bad}))
  assert.throws(()=>strike(g,{x:.5,y:1,z:1,energy:1}))
  assert.throws(()=>tallest(materials.glass,.1,0))
  assert.throws(()=>makeGrid(0,4,4))
})
// A cube written with ** is worked out by the chip and can differ in its last bit from one machine to the next.
test('radiusFor multiplies its cube out, so every machine gets the same radius',()=>{
  const m={young:200e9,density:7850},g=9.80665
  for(let h=1;h<200;h+=.37)assert.equal(radiusFor(m,h,g),Math.sqrt(4*m.density*g*(h*h*h)/(7.8373*m.young)),`at height ${h}`)
})
