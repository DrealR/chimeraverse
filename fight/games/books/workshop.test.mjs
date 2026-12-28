import assert from 'node:assert/strict'
import test from 'node:test'
import {lineup} from './company.mjs'
import {emblems} from './emblems.mjs'
import {tide,moon,bill,printCard} from './loom.mjs'
import {face} from './woodcut.mjs'

test('The veil has a stop, a threshold and an underdamped return even on a slow phone',()=>{
 const spring=tide()
 spring.pull(26,0);assert.equal(spring.open,false)
 spring.pull(84,0);assert.equal(spring.open,true)
 spring.step(1);assert.equal(spring.f.x,64)
 spring.pull(NaN,0);assert.equal(spring.f.x,64)
 spring.release()
 let crossed=false
 for(let i=0;i<90;i++){
   spring.step(.05)
   if(spring.f.x<0)crossed=true
   assert.ok(Math.abs(spring.f.x)<=64)
 }
 assert.ok(crossed);assert.deepEqual(spring.f,{x:0,y:0,vx:0,vy:0})
 assert.ok(spring.open)
})
const pos=(x,y,z)=>({x,y,z})
const rig={scale:1,angle:.53,top:pos(0,2,0),chest:pos(0,1,0),belt:pos(.1,.6,.2),
   arms:[{hand:pos(.5,1,.2)},{hand:pos(-.5,1,-.2)}]}
function check(args){
 for(const x of args){
   if(typeof x==='number')assert.ok(Number.isFinite(x))
   if(x&&typeof x==='object')check(Object.values(x))
 }
}
test('Eight distinct ornaments on both detail levels with finite transforms, kept off a broken body',()=>{
 for(const lod of [0,2]){
   const looks=new Set()
   for(const hero of lineup){
     const strokes=[]
     const add=(...a)=>{check(a);strokes.push(a)}
     const h={stamp:add,bar:add},a={legend:hero,rig,alive:true,moon:true,id:hero.i,yaw:.5}
     emblems(h,a,.8,lod)
     assert.ok(strokes.length>2,hero.id)
     looks.add(JSON.stringify(strokes))
     strokes.length=0
     for(const change of [{alive:false},{legend:null},{broken:[true]}])emblems(h,{...a,...change},.8,lod)
     assert.equal(strokes.length,0)
   }
   assert.equal(looks.size,8)
 }
})
function recorder(){
 let depth=0
 const log=[]
 const g=new Proxy({},{
  get:(_,key)=>(...args)=>{
    check(args)
    if(key==='save')depth++
    if(key==='restore')depth--
    assert.ok(depth>=0)
    log.push([key,...args])
  }})
 return {g,log,depth:()=>depth}
}
test('Original portraits, a silent round without a card, full moon, tidy canvas and reduced motion',()=>{
 const cuts=new Set()
 for(const h of lineup){
   const {g,log,depth}=recorder()
   face(g,h.id,0,0,74)
   assert.equal(depth(),0)
   cuts.add(JSON.stringify(log))
 }
 assert.equal(cuts.size,8)
 const {g,log,depth}=recorder()
 bill(g,null);assert.equal(log.length,0)
 bill(g,{hero:'monkey',name:'Monkey King',action:'Parry',seconds:2.5,lines:['A','B'],tint:'#fda',feathers:8},.4)
 assert.equal(depth(),0)
 assert.ok(log.some(([k,s])=>k==='fillText'&&s.includes('MONKEY KING')))
 for(const dir of [-1,1])for(const partner of [null,'count']){
    printCard(g,{hero:'monkey',partner,lead:true,name:'Monkey King',action:'Clash',tick:345,
      round:3,seconds:2.8,silhouette:{dir,rise:-13},lines:['After you.','No, after you.'],tint:'#ffb038',feathers:8,moon:true})
    assert.equal(depth(),0)
 }
 const frame=(t,calm)=>{
   const {g,log,depth}=recorder()
   moon(g,0,0,8,t,undefined,calm)
   assert.equal(depth(),0)
   return JSON.stringify(log)
 }
 assert.equal(frame(.3,true),frame(.85,true))
 assert.notEqual(frame(.3,false),frame(.85,false))
})
