import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CLOUDS,rainAt,rainOver} from './rainfall.mjs'
const spark={R:6000,air:820},lantern={R:4700,air:700},bell={R:7400,air:980}
test('in the street it rains as hard as ever, in every world',()=>{for(const w of [spark,lantern,bell]){assert.equal(rainOver([0,2,0],w),1);assert.equal(rainOver([40,200,-30],w),1)}})
test('over the clouds there is no rain, and none in space',()=>{for(const w of [spark,lantern,bell]){assert.equal(rainOver([0,w.air*.66,0],w),0);assert.equal(rainOver([-6281,843,4273],w),0);assert.equal(rainOver([0,40000,0],w),0)}})
test('through the clouds it only ever gets less, with no step',()=>{let was=1;for(let h=300;h<700;h++){const r=rainAt(h,820);assert.ok(r<=was&&was-r<.02);was=r}})
test('it goes round the planet: far to the side and level with the street is high up',()=>{assert.equal(rainOver([6000,0,0],spark),0);assert.equal(rainOver([6000,-6000+40,0],spark),1)})
test('no air, no rain, and never a number that is not one',()=>{assert.equal(rainAt(10,0),0);assert.equal(rainAt(10,undefined),0);assert.equal(rainAt(-50,820),1)})
test('the rain stops where the clouds are drawn',()=>{let s;try{s=readFileSync(new URL('./light.mjs',import.meta.url),'utf8')}catch{return}assert.ok(s.includes('uW[i].z*(.50+.075*float(k))'));assert.equal(CLOUDS[0],.5);assert.ok(Math.abs(CLOUDS[1]-(.5+.075*2))<1e-9)})
