import test from 'node:test'
import assert from 'node:assert/strict'
import {give,overlap,room,LONG,WIDE,ROUND} from './law.mjs'
const body=(x,v,mass=400)=>({x:[...x],v:[...v],mass}),open={pals:()=>true,busy:()=>false,free:()=>true,meet(){}}
const DT=1/120
test('two friends who drive inside each other end up side by side, and nobody is thrown',()=>{
  const F=[body([0,1,0],[0,0,45]),body([.4,1,.4],[0,0,45])];let most=0
  for(let n=0;n<120;n++){const was=F.map(f=>[...f.x]);give(F,DT,open);F.forEach((f,i)=>{most=Math.max(most,Math.hypot(f.x[0]-was[i][0],f.x[2]-was[i][2])/DT)})}
  const across=Math.abs(F[0].x[0]-F[1].x[0]);assert.ok(across>WIDE*.97,'only '+across.toFixed(2)+' m apart');assert.ok(most<=9.01,'a jump of '+most)
  assert.ok(Math.abs(F[0].x[0]+F[1].x[0]-.4)<1e-9,'the middle of both stays where it was')
})
test('exactly in the same place still has an answer, and it is the same one every time',()=>{
  const run=()=>{const F=[body([5,1,5],[30,0,0]),body([5,1,5],[30,0,0])];for(let n=0;n<90;n++)give(F,DT,open);return JSON.stringify(F)}
  assert.equal(run(),run());const F=JSON.parse(run());assert.ok(Math.hypot(F[0].x[0]-F[1].x[0],F[0].x[2]-F[1].x[2])>3)
})
test('the heavy one gives way less',()=>{const F=[body([0,1,0],[0,0,40],1200),body([.5,1,0],[0,0,40],400)];for(let n=0;n<90;n++)give(F,DT,open);assert.ok(Math.abs(F[0].x[0])*2.9<Math.abs(F[1].x[0]-.5))})
test('a wall beside one of them: the other one makes the room, and nobody is pushed into the stone',()=>{
  const F=[body([0,1,0],[0,0,40]),body([.5,1,0],[0,0,40])];for(let n=0;n<120;n++)give(F,DT,{...open,free:x=>x[0]<=.6})
  assert.ok(F[1].x[0]<=.6);assert.ok(F[1].x[0]-F[0].x[0]>WIDE*.97)
})
test('behind each other needs the length of a car, above each other is allowed',()=>{
  assert.equal(overlap(body([0,1,0],[0,0,40]),body([0,1,LONG+.1],[0,0,40]),true),null);assert.ok(overlap(body([0,1,0],[0,0,40]),body([0,1,LONG-1],[0,0,40]),true))
  assert.equal(overlap(body([0,1,0],[0,0,40]),body([0,1+WIDE+.1,0],[0,0,40]),true),null)
})
test('foes keep only the room of their bodies, however fast, and a hold is left alone',()=>{
  assert.equal(room(body([0,1,0],[0,0,60]),body([1,1,0],[0,0,60]),false).wide,ROUND)
  const F=[body([0,1,0],[0,0,40]),body([.5,1,0],[0,0,40])];assert.equal(give(F,DT,{...open,busy:()=>true}),0);assert.equal(F[1].x[0],.5)
})
