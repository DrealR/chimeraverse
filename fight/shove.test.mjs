// A beam has weight: whoever it touches is carried by it. Measured under the open world's own rules, two bodies high in the air, 60 m apart.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {SETS} from './padmap.mjs'
const N=[0,0,0],T0=20
export function shoved({held=0,guard=false,stick=null,size=0}={}){
  const a=arena({seed:5,minds:[false,false],city:'wall',tempo:true,sizes:true,endless:{worlds},climb:{home:0,worlds},pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,seas:true,wakes:true}),[f,o]=a.s.f
  a.s.climb.atoms=[40,40];a.s.climb.wings[0]=a.s.climb.wings[1]=true;f.face=[1,0,0];o.face=[-1,0,0];f.charge=FULL;o.charge=2e7
  let hit=null,x0=0,z0=0
  for(let t=0;t<600;t++){
    f.x=[-40,400,0];f.p=[...N];f.v=[...N]
    if(hit===null){o.x=[20,400,0];o.p=[...N];o.v=[...N]}
    a.step([{move:t<18?[0,1,0]:N,along:[1,0,0],gaze:[1,0,0],power:t===T0?'beam':null,pouring:t>=T0&&t<T0+held},{move:t<18?[0,1,0]:stick&&hit!==null?stick:N,guard}])
    if(hit===null&&a.s.events.some(e=>['burn','hit'].includes(e.type)&&e.by===0)){hit=t;x0=o.x[0];z0=o.x[2]}
    if(hit!==null&&t===hit+120)return {along:o.x[0]-x0,side:Math.abs(o.x[2]-z0),down:o.down}
  }
  assert.fail('the beam never touched them')
}
test('a quick beam throws somebody more than 75 m in its first second',()=>assert.ok(shoved().along>75))
test('a held beam carries them farther than a quick one',()=>assert.ok(shoved({held:300}).along>shoved().along*1.15))
test('leaning against it does not stop it',()=>assert.ok(shoved({held:300,stick:[-1,0,0]}).along>75))
test('a guard still shoves you, and much less',()=>{const g=shoved({guard:true}).along,o=shoved().along;assert.ok(g>15&&g<o*.45,`${g} of ${o}`)})
test('whoever leans across it gets out to the side',()=>assert.ok(shoved({held:300,stick:[0,0,1]}).side>shoved({held:300}).side+4))
test('the same beam twice is the same shove, bit for bit',()=>assert.deepEqual(shoved({held:200}),shoved({held:200})))
test('no button under L2 opens the wish while you fight',()=>assert.ok(!SETS.flat().includes('wish')))
