import {test} from 'node:test'
import assert from 'node:assert/strict'
import {breakPoint,clip,split,finish} from './pierce.mjs'
import {FULL} from './struggle.law.mjs'
import {emerge} from './emerge.mjs'
import {lines} from './takeover.light.mjs'

const body=(i,x,z=0)=>({i,x:[x,3,z],mass:482,tough:1.5,armour:{cells:[1,1,1,1]},guard:-1,within:-1})
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)
function rig(opts={}){
 const f=[body(0,-14),body(1,0),body(2,6,opts.side??0),body(3,10)]
 const r={by:0,energy:FULL*.657,elapsed:0,used:0,sources:[{id:0,share:1,watts:1e6}]}
 const t={id:1,share:1,at:f[1].x,watts:2e6,exit:breakPoint(f[1],r.energy,4)}
 r.targets=[t]
 const paid=[],news=[]
 const w={s:{f},pals:()=>opts.friends,solid:p=>opts.wall&&p[0]>=4&&p[0]<6,
   chip:(f,j)=>{paid.push([f.i,j]);return 1},say:(what,p,data)=>news.push({what,...data})}
 let total=0
 const step=i=>{
   r.elapsed=.8*i/96
   total+=split(w,r,t,1e5/96,i/96)
   r.used=i/96
 }
 function play(){
   for(let i=1;i<=96;i++)step(i)
   finish(w,r,t);finish(w,r,t)
   close(total+t.exit.outside,1e5)
   assert.ok(t.exit.second<=t.exit.outside)
   close(t.exit.passed*1e5,t.exit.outside)
 }
 return {w,r,t,paid,news,f,play,step}
}
test('the weaker confirmed drive stops, the stronger one crosses the same shell after pressure builds',()=>{
 const f=body(0,0)
 assert.equal(breakPoint(f,8799500,4),null)
 const e=breakPoint(f,35472794,4)
 assert.ok(e&&e.fraction>0&&e.fraction<1)
 assert.equal(breakPoint(f,35472794*.5,4),null)
 f.guard=0
 assert.equal(breakPoint(f,35472794,4),null)
 f.guard=-1;f.armour.cells[0]=0
 assert.ok(breakPoint(f,35472794,4).fraction>e.fraction)
 const a=rig()
 a.step(1)
 assert.equal(a.t.exit.distance,0)
})
test('one line of bodies shares the original burn and only the first extra body can pay',()=>{
 const a=rig()
 a.play()
 assert.equal(a.news.length,1)
 assert.equal(a.news[0].to,2)
 assert.equal(a.news[0].through,1)
 close(a.news[0].energy,.2*a.r.energy*a.t.exit.transfer)
 assert.ok(a.paid.length&&a.paid.every(([id])=>id===2))
 close(a.paid.reduce((n,[,x])=>n+x,0),a.t.exit.second)
 close(a.t.exit.distance,4.95)
})
test('an empty path is lit but nobody pays, a sidestep misses and a wall stops the ray',()=>{
 const miss=rig({side:2});miss.f[3].out=true;miss.play()
 assert.ok(miss.t.exit.distance>20);assert.equal(miss.paid.length,0)
 const wall=rig({wall:true});wall.play()
 assert.equal(wall.t.exit.block,'wall');close(wall.t.exit.distance,4)
 assert.equal(wall.news.length,0)
 const friend=rig({friends:true});friend.play()
 assert.equal(friend.news.length,0);assert.equal(friend.paid.length,0)
 close(friend.t.exit.distance,4.95)
})
test('a glancing line sees a thin sliver of masonry and never samples through its far face',()=>{
 const d=Math.SQRT1_2
 const w={CELL:2,solid:([x,y,z])=>x<0&&x>=-2&&z<2&&z>=0}
 close(clip(w,[1,1,.999],[-d,0,d],18),1/d)
 close(clip(w,[0,1,.5],[-1,0,0],14),0)
 close(clip(w,[0,1,2],[1,0,0],14),14)
})
test('one visible exit even with two supporting hands, same stop on both light paths',()=>{
 const {r,t,play}=rig({wall:true})
 play()
 r.sources.push({id:4,share:.5,watts:1e6})
 r.phase='drive';r.duration=.18;r.age=1;r.used=.5
 const z={contest:{run:r},lean:r.sources.map(a=>({...a,side:0,from:[-15,3,0]}))}
 t.exit=Object.assign(t.exit,{source:breakPoint(body(1,0),r.energy,4,[{id:0,watts:25},{id:4,watts:2800}]).source})
 const list=lines(z)
 assert.equal(list.find(a=>a.exit)?.id,4)
 assert.equal(list.filter(a=>a.exit).length,1)
 const glows=[],light=[]
 const pen={glow:(a,b,...c)=>glows.push([a,b,c]),light:o=>{light.push(o);return true}}
 const plate=[-.2,3.88,0]
 emerge(pen,t.exit,plate,[1,.32,.1],1,false)
 close(light[0].b,4.2)
 assert.deepEqual(light[0].from.map((x,i)=>x+light[0].b*light[0].dir[i]),t.exit.tip)
 assert.ok(glows.length>4)
 glows.length=0;pen.light=()=>false
 emerge(pen,t.exit,plate,[1,.32,.1],1,true)
 assert.deepEqual(glows[0][1],t.exit.tip)
 assert.ok(glows.length<=6)
})
