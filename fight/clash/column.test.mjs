import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pour} from './flow.mjs'
import {drawFront,lines} from './takeover.light.mjs'
import {stem,lay} from '../stage.mjs'
import {shapeOf,makeRays,RAY_FS} from '../ray.light.mjs'
const hue=[.24,1.4,1.7],a=[0,7,0],b=[0,7,60]
function sample(mw,hit=false,calm=false,from=a,to=b){
 const lights=[],bars=[]
 pour({light:q=>!!lights.push(q),glow:(...q)=>bars.push(q)},from,to,Math.sqrt(mw/6),hue,1,hit,.12,calm)
 return lights[0]
}
test('the actual two hands keep their own widths before the seam moves',()=>{
 const bars=[],pen={glow(){},light:b=>!!bars.push(b),fineFront:true}
 const lines=[6,24].map((mw,id)=>({id,power:mw*1e6,width:Math.sqrt(mw/6),points:[[0,7,id?120:0],b],cue:.5}))
 const q={fight:{front:{phase:'hold'}},lines,gone:0}
 const before=JSON.stringify(q)
 drawFront(pen,q,{palm:()=>null,body:()=>null,tint:i=>i?hue:[2,.5,.2],stem,lay})
 assert.equal(bars.length,2)
 assert.ok(bars[0].w>=1&&bars[1].w>=2)
 assert.ok(Math.abs(bars[1].w/bars[0].w-2)<1e-7)
 assert.equal(bars[0].dir[2],1)
 assert.equal(bars[1].dir[2],-1)
 for(const bar of bars){
  assert.equal(bar.from[2]+bar.b*bar.dir[2],60)
  assert.ok(bar.open*bar.w<.3)
  assert.equal(shapeOf(bar).span[3],0)
 }
 assert.equal(JSON.stringify(q),before)
})
test('a charged clash fills its span with one width, up to the armor too',()=>{
 for(const calm of [false,true]){
  const held=sample(14,false,calm),end=sample(14,true,calm)
  assert.ok(held.w>=1.5&&held.w<2)
  assert.equal(end.w,held.w)
  assert.equal(held.b,end.b)
  const drawn=shapeOf({...end,calm})
  assert.ok(0<end.tip&&end.tip<.5&&drawn.guard[0]===-4&&drawn.guard[1]===held.r) // round at both ends, as wide as the one that is still held (one-width.mjs)
  assert.ok(drawn.coil[0]>=2&&drawn.body[2]>.28)
  assert.ok(drawn.grow>0&&drawn.body[0]*(1+drawn.grow)<=3.51)
  assert.match(RAY_FS,/if\(uGuard\.x>0\.\)coat=mix\(min\(coat,uGuard\.x\)/)
  assert.deepEqual(held,sample(14,false,calm))
 }
})
test('a dying hand dwindles, a full one stays bounded, zero power draws nothing',()=>{
 let last=0
 for(const n of [.00001,.001,.1,.3,1,3,6,12,18,22,32,40,100,1e4]){
  const beam=sample(n),body=shapeOf(beam)
  assert.ok(beam.w>=last&&beam.w<=2.65&&beam.open<=1)
  assert.ok(beam.w*(1+body.grow)<3.51)
  assert.ok(beam.w*beam.open<=.231)
  last=beam.w
 }
 for(const bad of [0,-1,NaN,Infinity])assert.equal(sample(bad),undefined)
 assert.equal(sample(14,true,false,a,a),undefined)
})
test('the fifth phone column has a shoulder and stops at the exact same plate',()=>{
 const gpu=makeRays({phone:true}),view={},bars=[]
 for(let i=0;i<4;i++)assert.ok(gpu.add(sample(14)))
 gpu.show(view,{time:2})
 assert.equal(gpu.stats.rays,4)
 for(const distance of [.06,.4,1,4,12,60]){
  for(const hit of [false,true]){
   const end=[0,7,distance]
   bars.length=0
   pour({glow:(x,y,w,mode)=>bars.push({x,y,w,mode}),light:()=>false},a,end,2,hue,1,hit,.6,true)
   const solid=bars.filter(r=>r.mode>=7.5)
   assert.ok(solid.length>=4)
   assert.ok(solid.every(r=>r.x[2]>=0&&r.x[2]<=distance&&r.y[2]>=0&&r.y[2]<=distance&&r.w>0))
   // At touching distance both ends can already be narrower than the tip.
   const ends=solid.filter(r=>r.x===end||r.y===end)
   assert.equal(ends.length,2)
   if(distance>=12)assert.ok(solid.some(r=>r.w>1.5))
   if(hit)assert.ok(ends.every(r=>r.w*(r.x===end?1-2*(8-r.mode):1)<.5))
  }
 }
})

test('advance toward a real guard without assigning an early hit to a departed hand',()=>{
 const t={id:1,watts:10e6,share:1,at:[0,7,59.5],end:b}
 const run={by:0,phase:'run',age:.2,duration:.24,used:0,targets:[t],sources:[{id:0,watts:14e6,share:1}]}
 const z={contest:{run},lean:[{id:0,from:a,cue:.6},{id:1,from:b,cue:.7}]}
 for(const fixed of [false,b]){
  t.fixed=fixed
  const rows=lines(z)
  assert.equal(rows[0].target,null)
  assert.equal(rows[0].gap,fixed?undefined:.5)
  const lights=[],flashes=[]
  drawFront({glow(){},lamp:(p,n)=>flashes.push(n),light:q=>!!lights.push(q),fineFront:true},
    {fight:{front:{phase:'run',elapsed:0}},lines:rows,gone:0},{palm:()=>null,body:()=>null,tint:()=>hue,stem,lay})
  const guard=shapeOf(lights[0]).guard
  assert.deepEqual(guard,[-4,lights[0].r])
  assert.ok(!lights[0].fine)
  assert.ok(flashes.every(n=>n<=32))
 }
})

test('the advancing colors meet and climb to the same chest without a last-tick jump',async()=>{
 const {leadIn,mouth}=await import('./column.mjs')
 const pen={fineFront:true,plate:()=>[0,8,59.68]}
 let last=-1
 for(let i=0;i<=80;i++){
   const gap=8-i/10,tip=[0,7,60-gap],t={id:1,at:tip,end:b}
   const q=leadIn(t,{phase:'run'},a)
   const west=mouth({points:[a,tip],...q},pen),east=mouth({points:[b,tip],...q},pen)
   assert.deepEqual(west,east)
   assert.ok(west[1]>=last&&(!i||west[1]-last<.02))
   assert.ok(west[2]<=59.68+1e-8)
   assert.deepEqual(t.at,tip)
   last=west[1]
 }
 assert.equal(last,8)
})
