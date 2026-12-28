import test from 'node:test'
import assert from 'node:assert/strict'
import {lightHands,extension} from './ignition.mjs'
import {dress,stamps} from '../harbor/rush-plates.mjs'
import {blades} from '../harbor/rush-body.mjs'
import {castHarbor} from '../harbor/paint.mjs'
import {uniformFor} from '../harbor/foundry.mjs'
const beam=()=>({lit:true,live:false,base:{x:0,y:0,z:0},tip:{x:0,y:2,z:0}})
function hand(n=10){
  const f={x:[0,0,0],i:0,side:1,target:1,v:[0,0,0],guard:-1,down:0}
  const rival={...f,i:1,side:2,x:[3,0,0],target:0}
  const g={s:{time:0,f:[f,rival]}}
  const r={beams:Array.from({length:n},beam),angle:0,scale:1}
  const step=t=>{g.s.time=t;lightHands(r,f,g);return r.beams.map(extension)}
  const a={alive:true,kind:3,suit:{lit:0x38df9c},rig:r,out:Infinity}
  return {f,rival,g,r,a,step}
}
const shut=a=>assert.ok(a.every(x=>x===0))
const on=a=>assert.ok(a.every(x=>x===1))
test('764: the crowd wakes while X is on the winner. Only the hilts may remain',()=>{
 const {g,rival,r,a,step}=hand()
 const h=stamps()
 on(step(0))
 for(const b of r.beams)b.arc=[{t:0}]
 rival.out=true;g.result={team:[0]}
 shut(step(0))
 assert.ok(r.beams.every(b=>!b.arc.length&&!b.fire))
 for(let j=0;j<368;j++){
   if(j===185)rival.out=false
   shut(step(j/30))
   h.reset();dress(h,a,j/30,0,true)
   const grip=h.bins.get('prism')
   assert.equal(grip.n,10)
   for(let i=0;i<10;i++){
     assert.equal(grip.data[i*16+15],2)
     assert.equal(h.bins.get('seal').data[i*16+15],2)
     assert.ok(Math.hypot(...grip.data.subarray(i*16+4,i*16+7))<.41)
   }
 }
 delete g.result;on(step(0))
})
test('the verdict, intermission, travel, and a missing arm override attack and guard',()=>{
 for(const stop of ['bell','result','flight','out','port']){
   const {r,g,f,step}=hand()
   f.act={tip:2};f.guard=0;on(step(0))
   for(const b of r.beams)b.live=true
   if(stop==='out')f.out=true
   else if(stop==='port')r.beams.forEach(b=>b.lit=false)
   else g[stop]=stop==='flight'?{coasting:true}:{kind:'break'}
   shut(step(0));shut(step(8))
 }
})
test('normal combat still extends, holds, staggers and retracts. No retained arc or future glow',()=>{
 const {r,step,rival,f}=hand()
 rival.out=true;shut(step(0))
 f.guard=0
 assert.ok(step(.05)[0]>0&&extension(r.beams[9])===0)
 for(let j=2;j<=9;j++)step(j/20)
 on(step(.5));f.guard=-1;on(step(.78))
 for(const b of r.beams)b.arc=[{t:.78}]
 for(let j=16;j<=30;j++)step(j/20)
 shut(step(1.55));assert.ok(r.beams.every(b=>!b.arc.length))
 rival.out=false;for(let j=32;j<43;j++)step(j/20)
 on(step(2.2));rival.out=true;shut(step(.02))
})
test('a missing, invalid or closed extent never defaults to a full blade in either rig',()=>{
 const {r,a}=hand(1)
 const out=[],h={stamp:(...v)=>out.push(v),bar(){}}
 for(const open of [undefined,null,NaN,Infinity,-1,.03,0]){
   r.beams[0].open=open;out.length=0
   dress(h,a,0,1,true);blades(h,a,0,{suit:a.suit})
   assert.ok(out.length>0);assert.ok(!out.some(([shape,mat])=>shape==='prism'&&mat!=='chrome'))
 }
})
test('fallback silhouette obeys the same switch even with a last hit in the air',()=>{
 const {f,g,rival}=hand()
 const person={name:'Monarch II',pilot:'Breakwater'}
 assert.equal(uniformFor(person).index,3)
 Object.assign(f,{face:[0,0,1],within:-1,x:[0,4,0]})
 Object.assign(g,{people:[person,{}],show:true,many:30})
 const core=[],view={gl:{getParameter(){}},glow:(a,b,w)=>{if(w===.046)core.push([a,b])},cube(){}}
 const draw=t=>{core.length=0;g.s.time=t;castHarbor({g,at:[f.x,rival.x],view,eye:[0,6,10],follow:0,foe:-1,time:t,full:new Set(),phone:false});return core.length}
 assert.equal(draw(0),10);g.result={team:[0]};assert.equal(draw(.001),0)
 delete g.result;rival.out=true;assert.equal(draw(5),0)
})
import {drawLight} from './light.mjs'
test('a featured fighter 201 m from the main camera keeps the colour on an active blade',()=>{
 const marks=[],pen={glow:(...x)=>marks.push(x),lamp:()=>assert.fail('distant lamp')}
 const o={base:[0,0,0],tip:[0,2,0],body:[0,-1,0],eye:[201,0,0],hue:[.03,1,.33],time:5,n:10,d:201,lamp:true,memory:[]}
 drawLight(pen,o);assert.equal(marks.length,0)
 drawLight(pen,{...o,hero:true,open:0});assert.equal(marks.length,0)
 drawLight(pen,{...o,hero:true})
 assert.ok(marks.length>0&&marks.length<=4)
 assert.ok(marks.some(x=>x[5]>x[4]*2&&x[5]>x[6]))
 assert.ok(marks.every(x=>x[3]!==5))
})
