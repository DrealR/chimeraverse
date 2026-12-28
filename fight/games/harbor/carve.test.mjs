import {test} from 'node:test'
import assert from 'node:assert/strict'
import {carve} from './carve.mjs'
import {can_carve} from './curve-rule/laws.mjs'
const xyz=(x,y,z)=>({x,y,z})
const rig=()=>({
 belt:xyz(1,3,2),chest:xyz(1,4,2),neck:xyz(1,4.6,2),top:xyz(1,5,2),
 feet:[{hip:xyz(1,3,2),knee:xyz(.9,2.4,2),ankle:xyz(1,1.7,2),toe:xyz(1,1.6,2.2)}],
 arms:[{base:xyz(.5,4,2),joint:xyz(.1,3.6,2),hand:xyz(0,4,2.5)}],
 beams:[{base:xyz(0,4,2.5),tip:xyz(-1,4,3)}]
})
function practice(turn=1,hz=60){
 const a={glide:{inAir:1},alive:true},b={dt:1/hz,floor:0,y:20,vy:0}
 for(let i=0;i<=hz/2;i++){
   const heading=turn*(i/hz-.5)*2
   b.vx=30*Math.sin(heading);b.vz=30*Math.cos(heading)
   a.rig=rig();carve(a,b,{})
 }
 return {a,b}
}
test('all speed and exclusion pairs agree with the flight rule',()=>{
 for(let s=0;s<256;s++)for(let k=0;k<256;k++)assert.equal(can_carve(s,k),+(s>=12&&k===0))
})
test('accelerating straight ahead and a stop or reversal do not throw the rider sideways',()=>{
 const {a,b}=practice(0)
 for(const vz of [40,100,-100,0,11,30]){
  a.rig=rig();carve(a,{...b,vz},{})
  assert.deepEqual(a.rig,rig())
 }
})
test('bend inwards on either hand at the same speed, with the same reach',()=>{
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
 for(const hz of [20,30,60,120]){
   const l=practice(-1,hz).a.rig,r=practice(1,hz).a.rig
   assert.ok(l.top.x<.4&&r.top.x>1.6)
   assert.ok(Math.abs(l.top.x+r.top.x-2)<1e-9)
   const base=rig()
   for(const p of [l,r]){
     assert.deepEqual(p.belt,base.belt)
     assert.deepEqual(p.beams[0].base,p.arms[0].hand)
     for(const part of [o=>o.top,o=>o.feet[0].toe,o=>o.arms[0].hand,o=>o.beams[0].tip]){
       assert.ok(Math.abs(dist(part(p),p.chest)-dist(part(base),base.chest))<1e-8)
     }
   }
 }
})
test('landings, attacks and interrupted flights have no stored turn',()=>{
 for(const [aa,bb,ff,mm] of [
   [{pinL:true}],[{pinR:true}],[{alive:false}],
   [{},{reset:true}],[{},{floor:17}],[{},{dt:0}],[{},{dt:.2}],[{},{vx:NaN}],
   [{},{brace:1}],[{},{reach:.26}],[{},{hit:1}],
   ...['draw','act','seam','step','hold','heldBy'].map(k=>[{},{},{[k]:[1]}]),
   ...['calm','struck','recover'].map(k=>[{},{},{},{[k]:true}]),[{},{},{},{inAir:.2}]
 ]){
   const {a,b}=practice();a.rig=rig()
   assert.ok(a.glide.curve.lx>.1)
   Object.assign(a,aa);Object.assign(a.glide,mm)
   carve(a,{...b,...bb},ff??{})
   assert.deepEqual(a.rig,rig())
   assert.equal(a.glide.curve,null)
 }
})
test('same tracks at 20 to 120 Hz stay within two degrees',()=>{
 const angle=hz=>{const p=practice(1,hz).a.rig.top;return Math.atan2(p.x-1,p.y-3)}
 for(const hz of [20,30,60])assert.ok(Math.abs(angle(hz)-angle(120))<Math.PI/90)
})
