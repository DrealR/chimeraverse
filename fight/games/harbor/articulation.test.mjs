import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hinge,articulate} from './articulation.mjs'
import {carry_bend} from './hinge-rule/laws.mjs'
import {cases} from './hinge-rule/cases.mjs'
const p=(x,y,z)=>({x,y,z}),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
test('Only a recent picture of this body carries a bend',()=>{
  for(let i=0;i<256;i++)for(let j=0;j<256;j++)assert.equal(carry_bend(i,j),cases.carry_bend(i,j))
})
test('Elbow cannot invert in a frame as the hand crosses a line of reach',()=>{
 const base=Object.freeze(p(0,0,0)),hand=Object.freeze(p(0,0,1)),first=p(.5,0,.5),row={}
 hinge(base,first,hand,row,0)
 const next=p(-.5,0,.5)
 hinge(base,next,hand,row,1/30)
 assert(next.x>.44)
 assert(Math.abs(gap(next,base)-Math.SQRT1_2)<1e-9)
 for(let i=0;i<24;i++){next.x=-.5;next.y=0;hinge(base,next,hand,row,1/30)}
 assert(next.x<-.49)
})
test('Grip, foot, mount and both lengths are invariant on moving, folding and straight chains',()=>{
 const memory={}
 for(let i=0;i<7500;i++){
   const k=i/37,base=Object.freeze(p(92*Math.sin(k),79*Math.cos(k),1200+k))
   const end=Object.freeze(p(base.x+Math.sin(k*9),base.y+Math.sin(k*3),base.z+Math.cos(k*11)))
   const joint=p(base.x+Math.cos(k*18),base.y+Math.cos(k*26),base.z+Math.sin(k*14))
   const a=gap(base,joint),b=gap(joint,end)
   hinge(base,joint,end,memory,1/[24,30,48,60,90,120][i%6])
   assert(Math.abs(gap(base,joint)-a)<1e-8&&Math.abs(gap(joint,end)-b)<1e-8)
 }
 const o=Object.freeze(p(0,0,0)),k=p(0,1,0)
 hinge(o,k,o,memory,1/60);assert.deepEqual(k,p(0,1,0))
})
test('Reset, late picture, reverse time and another wearer do not inherit a pose',()=>{
 const snap=()=>({arms:[{base:p(0,0,0),joint:p(1,0,1),hand:p(0,0,2)}],feet:[{hip:p(1,1,0),knee:p(1,.5,1),ankle:p(1,0,0)}]})
 const a=snap(),b=snap()
 articulate(a,9);a.arms[0].joint.x=-1;articulate(a,9.03)
 assert(a.arms[0].joint.x>.85)
 b.arms[0].joint.x=-1;articulate(b,9.04);assert.equal(b.arms[0].joint.x,-1)
 for(const [t,fresh] of [[9.05,true],[9.28,false],[3,false]]){
   a.arms[0].joint=p(-1,0,1);a.feet[0].knee=p(1,.5,-1)
   const copy=structuredClone(a)
   articulate(a,t,fresh);assert.deepEqual(a,copy)
   a.arms[0].joint=p(1,0,1);a.feet[0].knee=p(1,.5,1);articulate(a,t+.01,true)
 }
})
