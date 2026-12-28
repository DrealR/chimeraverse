import test from 'node:test'
import assert from 'node:assert/strict'
import {palms,fieldLight} from './beam-line.mjs'
import {seam} from '../../seam.mjs'
import {MOST} from '../../ray.light.mjs'
import {games} from '../games.mjs'

const at=[[-30,60,0],[30,60,0]]
const actors=at.map((x,i)=>({i,p:{palm:[i?-1:1,.5,.25]}}))
const full=new Set([0,1]),eye=[0,60,26]
const tint=i=>i?[2,.35,.1]:[.25,1.5,.7]
function paint({phone=false,calm=false}={}){
 const light=fieldLight({phone,calm}),view={old:{}},bars=[],points=[]
 const pen={lamp(){},sheet(){},shell(){},bend(){},glow(a,b,w,...v){
   assert.ok([...a,...b,w,...v].every(Number.isFinite))
   if(Math.hypot(...a.map((x,j)=>x-b[j]))>2)bars.push([a,b])
   points.push(a)
 }}
 const show=(time,met=[],beams=[])=>{
   light.show(view,pen,{s:{time,beams},met,eye,at,actors,harbor:[],full,tint})
   return view.old.beams
 }
 return {light,show,points,bars}
}
const bolt=(by=0)=>({by,head:20,dir:[by?-1:1,0,0],from:[...at[by]],big:1})
function meeting(){
 const c=seam(),hands={}
 c.s.keeps=true
 for(const i of [0,1]){
   c.lean({id:i,side:i,hz:146.83,from:at[i],bond:.5})
   hands[i]={from:at[i],push:1,charge:3e7}
 }
 for(let i=0;i<29;i++)c.step(hands,1/120)
 return {...c.look(),gone:0,age:c.s.time,who:[{id:0,side:0},{id:1,side:1}]}
}
test('only a current solved hand may move the stem',()=>{
 const wrist={x:29.1,y:60.75,z:-.3},rush={rig:{arms:[{hand:wrist}]}}
 assert.deepEqual(palms(actors,[],at,full)(0),[-29,60.5,.25])
 assert.deepEqual(palms(actors,[{i:1,rush}],at,full)(1),[29.1,60.75,-.3])
 assert.equal(palms(actors,[{i:0,rig:'hull'}],at,full)(0),null)
 assert.equal(palms(actors,[],at,new Set())(1),null)
})
test('the shared round beam takes the hand, paints the previous view, then clears',()=>{
 const {show,light,points}=paint()
 assert.equal(typeof show(.3,[],[bolt()]),'function')
 assert.equal(light.beams.rays,1)
 assert.ok(points.some(a=>a[0]===-29&&a[1]===60.5&&a[2]===.25))
 assert.equal(show(.4),null)
 assert.equal(light.beams.rays,0)
})
test('the existing sheet, streaming light and afterglow use the same clock, including calm mode',()=>{
 for(const calm of [false,true]){
   const {show,light}=paint({calm}),q=meeting(),before=JSON.stringify(q)
   assert.equal(typeof show(.4,[q]),'function')
   assert.equal(JSON.stringify(q),before)
   assert.equal(light.meetings.meets,1)
   assert.equal(light.beams.rays,2)
   const blast={...q,gone:.05,over:{how:'burst',energy:2e7,at:q.at}}
   show(.5,[blast]);show(.5,[blast])
   assert.equal(light.meetings.meets,0);assert.equal(light.meetings.blasts,1)
   assert.equal(typeof show(.65),'function')
   light.clear()
   assert.equal(show(.67),null)
   assert.equal(light.meetings.blasts,0)
 }
})
test('a crowded frame still draws the overflow bolt with the existing geometry',()=>{
 for(const phone of [true,false]){
   const {show,light,bars}=paint({phone}),cap=phone?4:MOST
   show(.2,[],Array.from({length:cap+1},(_,i)=>bolt(i%2)))
   assert.equal(light.beams.rays,cap)
   assert.ok(bars.length)
 }
})
import {span,reflection,rayBox,crestBox,heatGlass} from './beam-window.mjs'
test('the light window includes the reflection, even if the original is off screen',()=>{
 assert.equal(span(null,null),null)
 assert.deepEqual(span([0,10,7,11],[5,5,10,10]),[0,5,15,16])
 assert.deepEqual(reflection(-6,[-2,4,11]),[-2,-16,11])
 const beam={from:[0,5,0],dir:[3,4,0],S:{more:[0,1]},w:1}
 const calls=[]
 const area=q=>{calls.push(q);return q.from[1]<0?[4,4,2,2]:null}
 assert.equal(rayBox(beam,{sea:0},area),null)
 assert.equal(calls.length,1)
 assert.deepEqual(rayBox(beam,{sea:-6},area),[4,4,2,2])
 assert.deepEqual(calls.at(-1).dir,[3,-4,0])
 assert.deepEqual(beam.dir,[3,4,0])
 assert.deepEqual(crestBox([0,5,0],3,{sea:-6},p=>p[1]<0?[2,2,5,5]:[0,0,3,4]),[0,0,7,7])
 assert.equal(crestBox([0,5,0],3,{},p=>p[1]<0?[2,2,5,5]:null),null)
})
test('changing camera size reuses up to three targets and frees the least recently used one',()=>{
 const own={},freed=[],gl={deleteTexture:t=>freed.push(t)}
 const get=w=>heatGlass(own,gl,w,w*9/16)
 const full=get(1280);full.t=1;get(704).t=2;get(800).t=3
 assert.equal(get(1280),full)
 get(960).t=4
 assert.equal(own.lenses.size,3)
 assert.deepEqual(freed,[2])
 assert.equal(get(704).t,null)
 assert.deepEqual(freed,[2,3])
})
