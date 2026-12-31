import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pressure,bankBack,plate,kickBack} from './strike.mjs'
import {shapeOf} from '../ray.light.mjs'
import {pour} from './flow.mjs'
const body=(x,y,z)=>({x,y,z})
const fighter=()=>({belt:body(0,0,0),chest:body(0,1,0),neck:body(0,1.4,0),top:body(0,1.7,0),feet:[{toe:body(0,-2,0)}],arms:[{base:body(0,1,.3),joint:body(.1,.7,.6),hand:body(.2,.4,.9)}]})
const F=()=>({f:[{x:[12,0,0]},{x:[0,0,0]}],seams:[{fight:{run:{by:0,phase:'drive',targets:[{id:1}],elapsed:.083,used:.14}}}]})
test('beam meets the turned plate, the soles stay down and every part keeps its length',()=>{
 const s=F(),before=JSON.stringify(s),r=fighter(),a=pressure(s,1)
 assert.ok(a.angle>.25&&a.angle<.8)
 r.beams=[{base:r.arms[0].hand,tip:body(.2,1.8,.9)}]
 kickBack(r,a)
 assert.ok(r.chest.x<0&&r.chest.y>0)
 assert.ok(Math.abs(Math.hypot(r.chest.x,r.chest.y)-1)<1e-10)
 assert.deepEqual(r.feet[0].toe,body(0,-2,0))
 const b=plate([{i:1,rush:{rig:r}}],s.f.map(f=>f.x),1,s.f[0].x)
 assert.ok(b[0]>r.chest.x&&b[1]>.64&&b[1]<r.chest.y)
 assert.equal(JSON.stringify(s),before)
 assert.equal(plate([],[],4,[0,1,0]),null)
 const white=bankBack({pitch:0,roll:0},a,0)
 assert.ok(white.roll>0&&Math.abs(white.pitch)<1e-8)
})
test('same instant, calm and quiet reactions, no contact for the passer or the one firing',()=>{
 const s=F(),q=s.seams[0],r=q.fight.run
 assert.deepEqual(pressure(s,1),pressure(s,1))
 assert.equal(pressure(s,0),null)
 assert.ok(pressure(s,1,true).angle<pressure(s,1).angle)
 r.phase='run';assert.equal(pressure(s,1),null)
 r.phase='drive';r.used=1;assert.equal(pressure(s,1).angle,0)
 q.gone=.16;assert.equal(pressure(s,1),null)
})
test('light reaches the armor on both paths with a round end, never a flat slab through the belt',()=>{
 const a=[0,1,30],p=[0,1,.32],hue=[.2,.76,1],rays=[],bars=[]
 const glow=(x,y,w,kind,...rest)=>bars.push({x,y,w,kind,rest})
 const fire=pen=>pour(pen,a,p,4,hue,1,true,.04,false)
 fire({glow,light:q=>{rays.push(q);return true}})
 const ray=rays[0],shape=shapeOf(ray)
 assert.ok(ray.fine&&ray.b===a[2]-p[2]&&shape.body[0]>1.5&&shape.guard[0]===-4&&shape.guard[1]===ray.r)
 assert.ok(bars.every(b=>[...b.x,...b.y,b.w,...b.rest].every(Number.isFinite)))
 bars.length=0;fire({glow})
 const core=bars.filter(b=>b.kind>=7.5)
 assert.ok(core.some(b=>b.w>1.5))
 const tips=core.filter(b=>b.x===p||b.y===p)
 assert.equal(tips.length,2)
 assert.ok(tips.every(b=>b.x===p&&b.w*(1-2*(8-b.kind))<.4))
 assert.ok(core.every(b=>Math.min(b.x[2],b.y[2])>=p[2]-1e-8))
})
