import test from 'node:test'
import assert from 'node:assert/strict'
import {sheds,shed,armorVisible,middleOf,visibleMetal} from '../wreck/look.mjs'
import {makeEye,onScreen} from '../camera.mjs'
import {makeFalls} from './law.mjs'
import {landfall,nextExchange,frameMark} from './mark.mjs'
const up=(i,x)=>({i,x,v:[0,0,0],within:-1,face:[1,0,0],out:false,target:-1})
function field(height=46,ocean=true,wind=72){
 const f=up(0,[12,height,0]),r=up(1,[46,30,0])
 const g={show:true,seat:-1,many:30,s:{time:0,f:[f,r],grid:{district:ocean,X:1024,Y:210,Z:1024,cell:2,get:()=>0}},tally:[{},{}],a:{sea:()=>({open:()=>ocean})},calm:true}
 const pose={...f},x=[...f.x];g.s.airPose={f:[pose,r]}
 const falls=makeFalls(landfall),watch=(auto=true,follow=0)=>falls.watch(g,{auto,follow,playing:g.seat>=0})
 watch()
 const entry={},view={glow(){}}
 const box={g,entry,view,distance:0,x,f:pose}
 sheds(box);f.out=pose.out=true;pose.v=f.v=[wind,-2,0];g.tally[0]={out:0,by:1};watch()
 const data=new Float32Array(16*60)
 for(let i=0;i<60;i++){
   const offset=i*16
   data[offset]=data[offset+5]=data[offset+10]=1
   data[offset+3]=x[0]+((i%5)-2)*.22
   data[offset+7]=x[1]-2+Math.floor(i/10)*.55
   data[offset+11]=i%2*.37
 }
 const bins=new Map([['hull',{n:60,data}]])
 if(!sheds(box))throw Error('expected plates')
 shed(bins,new Map(),entry.shed)
 return {g,f,pose,r,watch,falls,entry}
}
function projection({ocean=true,aspect=16/9,height=46,wind=72,hz=30}={}){
 const {g,f,falls,watch}=field(height,ocean,wind)
 const lens=makeEye({calm:true}),old=makeEye({calm:true})
 let n=0,empty=0,worst=0,release=null
 for(let k=1;k<=hz*12+1&&!(release?.down&&release.left);k++){
   const t=g.s.time=k/hz
   // The old body keeps sailing east. For a stronger check, stop it on
   // the water and give it zero speed while the plate is still falling.
   f.x[0]=12+wind*Math.min(1,t);f.x[1]=Math.max(-2.1,height-35*t)
   if(t>1)f.v=[0,0,0]
   const here=watch(),q=landfall(g,0,true)
   if(!q)throw Error('lost the wreck')
   if(here<0){release??={t,aside:falls.aside};if(q.over)release.down??=t;if(falls.aside<0)release.left??=t;continue}
   const mark=frameMark(falls.mark,0,{},false)
   if(!mark)throw Error('anchor missing')
   const snap=(cam,who)=>onScreen(cam.frame({who,id:0,dt:1/hz,aspect,pace:Math.hypot(...f.v)},{}),q.at,aspect)
   const a=snap(lens,mark),b=snap(old,f.x)
   if(!b.on)empty++
   if(!a.on)throw Error('off screen '+JSON.stringify({k,aspect,t,a,q}))
   worst=Math.max(worst,Math.abs(a.x),Math.abs(a.y));n++
 }
 return {n,empty,worst,release}
}
test('a shell stays in frame for the main half of its way down, and the small picture takes it on',()=>{
 const water=projection(),dry=projection({ocean:false})
 assert.ok(water.empty>0&&dry.empty>0)
 for(const a of [water,dry]){const {t,aside,left,down}=a.release;assert.equal(aside,0);assert.ok(Math.abs(t/down-.5)<.12&&Math.abs((left-t)/t-.5)<.06,JSON.stringify(a.release))}
 assert.ok(dry.n>water.n)
 let n=0,misses=0,old=0
 for(const height of [5,17,46,125,260])
 for(const wind of [-141,-33,0,72,160])
 for(const hz of [15,30])
 for(const aspect of [16/9,9/16])
 for(const ocean of [true,false]){
   const a=projection({height,wind,hz,aspect,ocean})
   n+=a.n;old+=a.empty;misses+=Number(!a.release||a.worst>=.8)
 }
 assert.equal(misses,0)
 assert.ok(n>9000&&old>=200)
})
test('a hand, a full body, a new game and a passenger interrupt the shot without moving any body',()=>{
 const {g,watch,falls,f,pose}=field()
 g.s.time=2
 const before=JSON.stringify(g)
 assert.equal(watch(),0)
 const q=falls.mark
 assert.ok(q.at[0]>50)
 assert.equal(frameMark(q,0,{drag:[1,0]},false),null)
 assert.equal(frameMark(q,0,{},true),null)
 assert.equal(frameMark(q,1,{},false),null)
 assert.equal(landfall(g,0,false),null)
 assert.equal(landfall({...g,seat:1},0,true),null)
 assert.equal(landfall({...g,flight:{}},0,true),null)
 assert.equal(landfall({...g,result:{}},0,true),null)
 assert.equal(landfall({...g,many:2},0,true),null)
 assert.equal(landfall({...g,s:{...g.s,airPose:null}},0,true),null)
 assert.equal(JSON.stringify(g),before)
 pose.within=1
 assert.equal(landfall(g,0,true),null)
 pose.within=-1
 f.out=false
 assert.equal(landfall(g,0,true),null)
 assert.equal(watch(),-1)
 assert.equal(falls.mark,null)
})
test('the only desk that saw the splash can take the exchange, even while the hit is recent',()=>{
 const {g,watch,falls}=field()
 g.s.time=4
 assert.equal(watch(),-1)
 assert.equal(falls.mark,null)
 assert.equal(nextExchange(g,0,0),0)
 assert.equal(nextExchange(g,0,-1),1)
 g.s.f[1].out=true
 assert.equal(nextExchange(g,0,-1),0)
})

test('the draw pass still admits falling armour when the body has left the picture',()=>{
 const {g,f,entry,watch,falls}=field()
 const VP=new Float32Array(16)
 VP[0]=1.3;VP[5]=2.2;VP[11]=-1
 const moved={rush:true,x:[84,-2.1,0]}
 const before=JSON.stringify(g)
 for(const t of [2,1,2,3]){
   g.s.time=t
   assert.ok(watch()===0||falls.aside===0,"one of the two pictures still shows it")
   const q=landfall(g,0,true)
   entry.shed.t=t
   const off=q.at.map((v,k)=>-v-(k===2?14:0))
   assert.deepEqual(middleOf(entry.shed.m,t),q.at)
   assert.ok(visibleMetal(q.at,VP,off,false))
   assert.equal(armorVisible(moved,VP,off,false),false,'previous draw pass would drop this frame')
   assert.ok(armorVisible({...moved,shed:entry.shed},VP,off,false))
   assert.ok(!armorVisible({...moved,shed:entry.shed},VP,[0,0,800],false))
   assert.ok(!armorVisible({shed:entry.shed,x:q.at},VP,off,false))
   assert.ok(armorVisible({rush:true,x:q.at},VP,off,false))
   assert.ok(!visibleMetal(q.at,VP,[0,0,120],true))
 }
 g.s.time=0
 assert.equal(JSON.stringify(g),before)
 assert.equal(f.x[0],12)
})
