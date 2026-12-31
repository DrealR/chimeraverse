// What the city's skin knows about a town has to be what was really built, and it may never change a block.
import test from 'node:test'
import assert from 'node:assert/strict'
import {coast} from './coast.mjs'
import {X,Y,Z} from '../../city.mjs'
import {planOf,was,GROUND,TOWNS,HOUSES,LAMP} from './city-plan.mjs'
import {seat} from './city-skin.mjs'
import {asked,wearsCity} from './city-wear.mjs'
const sum=a=>{let h=2166136261;for(const v of a)h=Math.imul(h^v,16777619)>>>0;return h}
test('reading a town for its skin leaves every block as it was',()=>{
 for(const town of TOWNS){const before=sum(coast(town).cells);planOf(town);assert.equal(sum(coast(town).cells),before,town)}
})
test('the skin knows every block that was built, and every arch that was left open',()=>{
 for(const town of TOWNS){const {cells}=coast(town),p=planOf(town);let wrong=0,open=0
  for(let y=0,i=0;y<Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++,i++){if(was(p,x,y,z)!==!!cells[i])wrong++;if(!cells[i]&&y>0&&p[(x+X*z)*4]>y)open++}
  assert.equal(wrong,0,town);assert.ok(open>20,town+' has '+open+' open places under a roof')}
})
test('every house has a front, and the ground is named wherever there is any',()=>{
 for(const town of TOWNS){const {cells}=coast(town),p=planOf(town);let land=0,bare=0
  for(let k=0;k<X*Z;k++){if(p[k*4])assert.ok((p[k*4+1]&~LAMP)>0&&(p[k*4+1]&~LAMP)<=HOUSES.length);if(cells[k]){land++;if(p[k*4+3]===GROUND.water&&!p[k*4])bare++}}
  assert.ok(land>4000,town);assert.equal(bare,0,town)}
})
test('the sun picture holds the whole town at a red dawn, at evening and at high noon',()=>{
 for(const up of [1.5,12.4,40,62.1,85])for(const turn of [-2.55,.3,1.9]){const e=up*Math.PI/180,s=[Math.cos(e)*Math.cos(turn),Math.sin(e),Math.cos(e)*Math.sin(turn)]
  for(const x of [-440,440])for(const z of [-440,440])for(const y of [0,640]){const k=seat([x,y,z],s);for(const v of k)assert.ok(v>0&&v<1,`${up} ${turn} ${x} ${y} ${z}: ${k}`)}
  const near=seat([0,100,0],s),far=seat([s[0]*50,100+s[1]*50,s[2]*50],s);assert.ok(Math.abs(near[0]-far[0])<1e-9&&Math.abs(near[1]-far[1])<1e-9&&far[2]<near[2],'one ray is one dot, and nearer the star is nearer')}
})
test('everybody wears it, the old town does not, and ?rooms=0 takes it off',()=>{
 assert.ok(asked(''));assert.ok(asked('?open&games=1'));assert.ok(!asked('?open&rooms=0'));assert.ok(asked('?rooms=01x'))
 assert.ok(wearsCity({district:true,quarters:1,town:'bell'}));assert.ok(!wearsCity({district:true,quarters:0,town:'bell'}));assert.ok(!wearsCity({town:'bell'}));assert.ok(!wearsCity(null))
})
