import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from './law.mjs'
import {invite,limits,raise,settle,MJ} from './stand.mjs'
import {drawStand,stance,path} from './sentinel.mjs'
import {inks} from '../games/signs.mjs'
import {makeCamera,handLens,lastLight,overviewFrame} from './camera.mjs'
import {SHAPES} from './many.mjs'

const palette=[[.24,1.35,1.45],[1.75,.68,.24]]
const dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0)
const delta=(a,b)=>a.map((v,i)=>v-b[i])
function sample(hands=8){
 const m=createMatch({seed:405,sky:405,forever:true})
 const {s}=m,d=s.stats.day
 s.time=523;s.tick=s.time*120;d.phase='Night'
 d.watch=s.planets.slice(0,2).map(p=>{
   const g=invite(1,p.index,32*MJ,p.index===0?1:-1)
   const crew=s.fighters.filter(f=>f.side===p.index)
   p.stockpile={metalKg:2880,stoneKg:1800}
   for(const f of crew.slice(0,hands)){
     Object.assign(f,{zone:'planet',planet:p.index,state:'up',charge:24*MJ,localPos:p.heartAt.slice(),
        worldPos:p.heartAt.map((v,i)=>v+p.top[i]),carryingBody:-1,carriedBy:-1,carry:{metalKg:0,stoneKg:0}})
     assert.equal(raise(s,g,f,{raise:true},()=>{}),12)
   }
   return g
 })
 return {s,m,watch:d.watch}
}
function counts(s,cam,phone=false,calm=false){
 let cubes=0,lines=0
 const view={
   cube(...v){cubes++;assert.ok(v.every(Number.isFinite));assert.ok(v[3]>0)},
   glow(a,b,...v){lines++;assert.ok([...a,...b,...v].every(Number.isFinite));assert.ok(v[0]>0)}
 }
 const lamps=[]
 drawStand(view,inks(view),s,cam,cam.base,lamps,calm,phone,palette)
 assert.ok(lamps.every(l=>l.at.every(Number.isFinite)&&l.power>=0))
 return {lines,cubes}
}
test('a split hand lowers the real wrist and changes the load, without taking a second share',()=>{
 const {s,watch:[g]}=sample()
 s.time=575
 const pilot=s.fighters[g.by[2].i],was=stance(s,g),stored=g.inJ,free=pilot.charge
 assert.equal(was.shape.braced,4)
 assert.ok(was.shape.catchJ>g.emberJ)
 assert.equal(raise(s,g,pilot,{raise:true,lean:-1},()=>{}),0)
 const turned=stance(s,g)
 assert.equal(turned.shape.braced,3);assert.ok(turned.shape.catchJ<g.emberJ)
 assert.ok(turned.limbs[0].wrist[1]<was.limbs[0].wrist[1])
 assert.equal(g.inJ,stored);assert.equal(pilot.charge,free)
 pilot.localPos[0]+=21
 raise(s,g,pilot,{raise:true,lean:1},()=>{})
 assert.equal(limits(g).braced,3)
 pilot.localPos[0]-=21
 raise(s,g,pilot,{raise:true},()=>{})
 assert.equal(limits(g).braced,4)
})
test('the angled hand shot holds both feet and the hands on a tall phone and a wide screen',()=>{
 const {s,watch}=sample(12)
 const cam=makeCamera()
 for(const i of [0,1]){
   const g=watch[i],from=s.planets[2].top
   for(const aspect of [9/19.5,.75,1,16/9,2.2])for(const calm of [false,true]){
     for(const t of [563,566,570,573,575.99]){
       s.time=t
       const po=stance(s,g,calm),c=handLens(s,i,.4,1,aspect,calm)
       const [x,y,z]=c.r,[a,b,d]=c.f,up=[y*d-z*b,z*a-x*d,x*b-y*a]
       for(const point of [po.head,po.catchAt,...po.limbs.flatMap(l=>[l.wrist,l.ankle,l.shoulder])]){
         const v=delta(point,c.eye),size=dot(v,c.f)*Math.tan(c.fov/2)
         assert.ok(size>0&&Math.abs(dot(v,c.r))<size*aspect*.94&&Math.abs(dot(v,up))<size*.97)
       }
       assert.deepEqual(path(from,po.catchAt,g.heading,0),po.catchAt)
       assert.ok(Math.hypot(...delta(path(from,po.catchAt,g.heading,96),from))<1e-6)
     }
   }
 }
 s.time=566
 const frame=cam.frame(s,1/30)
 assert.equal(frame.guard,lastLight(s).id)
 const follow=cam.frame(s,1/30,{seat:0})
 assert.equal(follow.followId,0);assert.equal(follow.guard,undefined)
 cam.setFollow(10,s.fighters.length)
 const manual=cam.frame(s,1/30)
 assert.equal(manual.followId,10);assert.equal(manual.guard,undefined)
})
test('both meshes have all 150 points, the phone keeps the rims and the kneeling mark survives sunrise',()=>{
 const {s,watch}=sample(12)
 for(const form of [SHAPES.shield,SHAPES['great hand']]){
   assert.equal(form.points.length,150);assert.ok(form.holds.length>245)
 }
 s.time=575.99
 const wide=counts(s,overviewFrame(s)),c=handLens(s,0,.4,1,1,false)
 assert.equal(wide.cubes,0);assert.ok(wide.lines>60&&wide.lines<140)
 const full=counts(s,c),phone=counts(s,c,true,true)
 assert.ok(full.cubes<360&&full.lines<1150&&full.lines>760)
 assert.ok(phone.cubes<full.cubes&&phone.lines<full.lines*.55)
 s.time=576
 for(const g of watch)settle(s,g,()=>{},()=>{})
 assert.ok(counts(s,c).lines>770)
 s.time=578
 assert.ok(stance(s,watch[0]).fall>0)
 s.time=605
 const mark=counts(s,c)
 assert.equal(mark.cubes,0);assert.ok(mark.lines>=18+12)
 for(const g of watch)g.foot=null
 assert.deepEqual(counts(s,c),{lines:0,cubes:0})
})
test('a helper cannot direct from the crowd or push an arbitrary angle through a tape',()=>{
 const {m,s}=sample(0)
 for(const obj of [{lean:1},{seat:-1,raise:true,lean:1},{seat:0,raise:true,lean:Infinity},{seat:0,raise:true,lean:'1'}])
   assert.throws(()=>m.step(obj),/invalid/)
 assert.equal(s.time,523)
})

test('a spectator sees the rock before the catch on either horizon',()=>{
 const {s,watch}=sample(12)
 for(const g of watch)for(const time of [573,574,575,575.875]){
   s.time=time
   const p=stance(s,g),orb=path(s.planets[2].top,p.catchAt,g.heading,p.left)
   for(const aspect of [.58,1,16/9]){
     const c=handLens(s,g.side,.4,1,aspect,false)
     const [x,y,z]=c.r,[d,e,f]=c.f,up=[y*f-z*e,z*d-x*f,x*e-y*d]
     const v=delta(orb,c.eye),z0=dot(c.f,v)*Math.tan(c.fov/2)
     assert.ok(z0>0&&Math.abs(dot(c.r,v))<.94*aspect*z0&&Math.abs(dot(up,v))<.90*z0,
       'Ember outside the frame '+[g.side,time,aspect])
   }
 }
})
