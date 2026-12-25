import test from 'node:test'
import assert from 'node:assert/strict'
import {LIFT,answers,loadOf,leaves,energy} from './liftoff.law.mjs'
const STONE=21600,BLOCK=1440,push=(mass,speed,more={})=>answers({p:mass*speed,had:energy(mass,speed),stone:STONE,...more})
test('a hop, a fall from a roof and flying down at your leisure leave the street whole',()=>{
  for(const v of [0,4,14.4,21,29.8,33,45]){const q=push(400,v);assert.equal(q.crack,0,'at '+v);assert.equal(q.throws,0)}
})
test('more momentum, a bigger answer, and never more than a street can lose',()=>{
  let last=-1;for(const v of [50,60,75,90])for(const q of [push(400,v)]){assert.ok(q.crack>last,`${v} ${q.crack}`);last=q.crack}
  assert.ok(push(400,51).crack/BLOCK>=1&&push(400,51).crack/BLOCK<4);assert.ok(push(400,75).crack/BLOCK>8);for(const v of [150,300,1100])assert.equal(push(400,v).crack,LIFT.most)
  assert.ok(push(800,50).crack>push(400,50).crack,'a heavy body breaks more at the same speed')
})
test('every joule is the body\'s own: what breaks, flies, runs out and warms the ground is what it had, no more and no less',()=>{
  let n=7;const r=()=>(n=n*16807%2147483647)/2147483647
  for(let k=0;k<4000;k++){const mass=80+r()*2000,v=r()*900,q=push(mass,v,{stone:2000+r()*7e4}),had=energy(mass,v),sum=q.crack+q.throws+q.ring+q.heat
    for(const j of [q.crack,q.throws,q.ring,q.heat])assert.ok(j>=0,`${j}`);assert.ok(Math.abs(sum-had)<=1e-9*Math.max(1,had),`${sum} ${had}`)}
  const poor=answers({p:4e4,had:900,stone:STONE});assert.ok(poor.crack+poor.throws+poor.ring<=900)
})
test('off the ground and down on it are one law: the same momentum, the same answer',()=>{assert.deepEqual(push(400,70),push(400,70));assert.ok(Object.isFrozen(push(400,70)))})
test('holding loads the legs, evenly, up to a limit, and what they give grows with it',()=>{
  assert.equal(loadOf(0),0);assert.equal(loadOf(LIFT.full),1);assert.equal(loadOf(99),1);let was=0;for(let t=0;t<=LIFT.full;t+=.01){const k=loadOf(t);assert.ok(k>=was&&k-was<.05);was=k}
  assert.ok(leaves(0,1)>=10,'never slower than a lift-off ever was');for(const n of [1,6,12]){let v=0;for(let k=0;k<=1;k+=.1){assert.ok(leaves(k,n)>v);v=leaves(k,n)}assert.ok(leaves(1,n)<95,'below the speed that breaks through a wall')};assert.ok(leaves(1,12)>leaves(1,1))
})
test('nonsense in, nothing out',()=>{for(const q of [{},{p:NaN,had:1,stone:1},{p:1e5,had:-4,stone:STONE},{p:-3,had:9,stone:0},{p:Infinity,had:Infinity,stone:STONE}]){const a=answers(q);for(const v of Object.values(a))assert.ok(Number.isFinite(v)&&v>=0,JSON.stringify(q));assert.equal(a.crack,0)}
  assert.equal(loadOf(NaN),0);assert.ok(Number.isFinite(leaves(NaN,NaN)))})
