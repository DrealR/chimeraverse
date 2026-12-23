import test from 'node:test'
import assert from 'node:assert/strict'
import {MATTER,SOURCES,GRADES,ofId} from './matter.table.mjs'
import {laws,LUM} from './matter.mjs'
import {paints} from '../fight/city.mjs'

const lum=c=>c[0]*LUM[0]+c[1]*LUM[1]+c[2]*LUM[2],near=(a,b,by,why='')=>assert.ok(Math.abs(a-b)<=by,`${why} ${a} is not within ${by} of ${b}`)
// How light it looks, 0 black to 100 white: the measure the stone papers report (CIE 1976 L*).
const L=y=>y>.008856?116*Math.cbrt(y)-16:903.3*y

// ---- what each thing is made of
test('every material says where its colour comes from, and says so when it was only chosen',()=>{
  assert.deepEqual(GRADES,['table','quoted','chosen'])
  for(const [name,m] of Object.entries(MATTER)){
    assert.ok(GRADES.includes(m.grade),name);assert.equal(m.color.length,3,name)
    for(const v of [...m.color,m.rough,m.metal,m.drinks])assert.ok(Number.isFinite(v)&&v>=0&&v<=1,`${name} ${v}`)
    if(m.grade==='chosen')assert.ok(m.why?.length>10,`${name}: a chosen colour says why`)
    else assert.ok(m.from.length&&m.from.every(k=>SOURCES[k]),`${name}: names a source on the list`)
  }
  for(const [k,s] of Object.entries(SOURCES))assert.ok(s.what&&s.read,`${k} says what it is and how it was read`)
})
test('the nine things the order names are all here',()=>{for(const n of ['cedar','paper','bronze','glass','stone','steel','water','cloth','skin'])assert.ok(MATTER[n],n)})
test('a bare metal mirrors what its measured n and k say it mirrors',()=>{
  for(const name of ['steel','stainless','bronze','bell','gold']){const m=MATTER[name];assert.equal(m.grade,'table');assert.equal(m.nk.length,3)
    m.nk.forEach(([n,k],i)=>near(laws.mirror(n,k),m.color[i],.075,`${name} ${i}`))}
})
test('glass and water mirror face on what their index says',()=>{near(laws.mirror(MATTER.glass.n,0),.0432,.0004);near(laws.mirror(MATTER.water.n,0),.0206,.0004)})
test('every block the city is built from has a material, and red timber is not dark timber',()=>{
  for(const [name,id] of Object.entries(paints))assert.ok(MATTER[ofId(id)],name)
  assert.notEqual(ofId(paints.cedarRed),ofId(paints.cedarDark));assert.throws(()=>ofId(64),RangeError);assert.throws(()=>ofId(NaN),RangeError);assert.throws(()=>ofId('__proto__'),RangeError)
})
test('the red paint is the city\'s own red, reached from two named pigments',()=>{
  const was=[.46,.085,.045],now=MATTER.red.color;now.forEach((v,i)=>near(v,was[i],.03,'red '+i))
})

// ---- wet
test('wet sand is as dark as Angstrom measured it: .182 dry, .091 wet',()=>near(laws.wetten(.182),.091,.015))
test('water darkens the middle most and never brightens anything',()=>{
  for(let r=0;r<=1.0001;r+=.05)assert.ok(laws.wetten(r)<=r+1e-9,'at '+r);near(laws.wetten(0),0,1e-9);assert.ok(laws.wetten(1)>.95)
  const drop=r=>r-laws.wetten(r);assert.ok(drop(.5)>drop(.05)&&drop(.5)>drop(.98))
})
test('rain soaks a wall in minutes and the sun takes longer to dry it',()=>{
  let w=0;for(let i=0;i<60;i++)w=laws.soak(w,8,1);assert.ok(w>.6&&w<=1,'after a minute of hard rain '+w);const soaked=w;for(let i=0;i<60;i++)w=laws.soak(w,0,1);assert.ok(w<soaked&&w>.3*soaked,'a minute later '+w)
  assert.equal(laws.soak(0,0,9),0);assert.throws(()=>laws.soak(NaN,0,1),RangeError);assert.throws(()=>laws.soak(.5,1,Infinity),RangeError)
})

// ---- years
test('soiling grows with the square root of time: four times the years, twice the dirt, while it is thin',()=>near(laws.grime(.4,0)/laws.grime(.1,0),2,.12))
test('a hundred years: sheltered limestone is as black as the church fronts, washed limestone is as pale',()=>{
  const at=wash=>{const g=laws.grime(100,wash);return L(lum(MATTER.stone.color)*(1-g)+lum(MATTER.crust.color)*g)}
  assert.ok(at(0)<37,'sheltered '+at(0));assert.ok(at(1)>62,'washed '+at(1));assert.ok(at(.5)<at(1)&&at(.5)>at(0))
})
test('the top three tenths of a wall catch seven tenths of the driven rain',()=>{
  let top=0,all=0;for(let i=0;i<1000;i++){const f=(i+.5)/1000,c=laws.caught(f);all+=c;if(f<.3)top+=c}near(top/all,.7,.03)
})
test('paint with no weather on it does not wear, however the grain runs',()=>{for(let g=0;g<=1;g+=.05)for(const soft of [.25,.65])assert.equal(laws.bare(0,g,soft),0)})
test('paint with all its weather on it is gone, however the grain runs',()=>{for(let g=0;g<=1;g+=.05)assert.ok(laws.bare(1,g,.25)>.97)})
test('hands reach a rail and the wall beside it, not the wall above',()=>{
  assert.ok(laws.reach(1.05)>.95);assert.ok(laws.reach(1.6)<.25);assert.ok(laws.reach(.1)<.05)
})
test('the side toward the noon sun is dosed several times harder than the far side, and a roof harder still',()=>{
  const s=laws.facing([0,0,1],[0,1]),n=laws.facing([0,0,-1],[0,1]),e=laws.facing([1,0,0],[0,1]),w=laws.facing([-1,0,0],[0,1]),up=laws.facing([0,1,0],[0,1]);assert.ok(s>3*n,`${s} ${n}`);near(e,w,1e-9);assert.ok(e<s&&e>n);assert.ok(up>s&&up<=1)
})
test('a fire leaves the soot its fuel makes: the same ledger as its smoke',()=>{
  // 46 MJ is a kilogram of fuel; a twentieth of it is soot; a kilogram blocks 8700 m2.
  near(laws.stain(46e6,1)*4*Math.PI,435,1e-6);near(laws.stain(46e6,2)/laws.stain(46e6,1),.25,1e-9);assert.throws(()=>laws.stain(Infinity,1),RangeError);assert.throws(()=>laws.stain(1e6,0),RangeError)
})
