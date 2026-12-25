import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCharge,flat,sources,SEGMENTS,MOST} from './charge.look.mjs'
import {FULL} from './arena.mjs'
const grid={cell:1,X:64,Y:40,Z:64,inside:()=>true,get:(i,j,k)=>j===0?1:0},hues=[[.3,1.65,1.75],[1.75,.62,.25]]
const body=(id,x)=>({id,x,glow:{bright:1,radius:2,far:8},lens:{bend:0},hush:0,music:{pulse:1}})
const stones=Array.from({length:60},(_,k)=>({x:[k*.1,1.4,0],size:.03+.004*k,age:1,by:k%2,mat:1}))
function run(share,{door=1,frames=60,calm=false,phone=false,view={}}={}){
  const c=makeCharge({phone}),glows=[],pen={glow:(...a)=>glows.push(a),lamp(){},ring(){},bend(){}},x=[0,3.1,0],s={charge:share*FULL,v:[0,0,0]},q=Object.freeze({bodies:Object.freeze([Object.freeze(body(0,x))]),stones,bolts:[],cracks:[],music:{pulse:1},light:0})
  for(let k=0;k<frames;k++){glows.length=0;c.draw(pen,q,{at:()=>x,door:()=>door,tint:i=>hues[i],time:k/60,calm,eye:[0,3,-9],f:()=>s,view,grid})}
  return {c,glows,view,s}
}
test('four charges are four looks, each larger than the last, and the rest gets darker with it',()=>{
  let was=null;for(const share of [.1,.3,.6,.8,1]){const {c}=run(share),n=c.now,l=n.skins[0].look;if(was){assert.ok(l.tongue>was.t*1.4);assert.ok(n.dark>was.d)}was={t:l.tongue,d:n.dark};assert.ok(n.dark<=.33)}
  assert.ok(run(.1).c.dim(1)>.9);assert.ok(run(1).c.dim(1)<.8)
})
test('nobody gathers: nothing is asked of the picture',()=>{const {c,glows,view}=run(.3,{door:0});assert.equal(glows.length,0);assert.equal(view.skin,null);assert.ok(c.dim(1)>.999)})
test('full light keeps a small quiet skin without the threads, the ring or the dark',()=>{const {c,glows,view}=run(1,{door:0});assert.equal(typeof view.skin,'function');assert.equal(glows.length,0);assert.ok(c.now.skins[0].grow<.4);assert.equal(c.now.rings.length,0);assert.ok(c.dim(1)>.999)})
test('the threads run in to the chest and are few',()=>{const {glows}=run(1);assert.ok(glows.length>20&&glows.length<=12*8);for(const [a,b,w,kind,...h] of glows){assert.equal(kind,5);assert.ok(Math.hypot(b[0],b[2])<=Math.hypot(a[0],a[2])+1e-9);assert.ok(w<.07);assert.ok(h.every(Number.isFinite))}})
test('stones: only what can be seen as a stone, never more than the picture has room for',()=>{const {c}=run(1),h=c.now.hung[0];assert.ok(h.list.length>5&&h.list.length<=MOST);assert.ok(h.list.every(s=>s.r>.05))})
test('the calm switch and the telephone ask for less',()=>{const a=run(1).glows.length;assert.ok(run(1,{calm:true}).glows.length<a);assert.ok(run(1,{phone:true}).glows.length<a);assert.equal(run(1,{calm:true}).c.now.skins[0].beat,0)})
test('the law is only read',()=>{const {s}=run(.6);assert.deepEqual(s,{charge:.6*FULL,v:[0,0,0]})})
test('the body lies flat before the eye: up is up, and what is behind the eye is not drawn',()=>{
  const b={r:[1,0,0],u:[0,1,0],f:[0,0,1],off:[0,0,10]},p=flat(b,[0,0,0],null,[0,1,0]);assert.equal(p.segments.length,SEGMENTS*4);assert.ok(p.crown[1]>1);assert.ok(p.segments.every(Number.isFinite));assert.equal(flat({...b,off:[0,0,-10]},[0,0,0],null,[0,1,0]),null)
  assert.ok(flat(b,[0,0,0],null,[0,0,0]).side.every(Number.isFinite),'even with no up to go by')
})
test('every uniform the page sets is one the shaders have',()=>{for(const [vs,fs] of Object.values(sources)){assert.ok(vs.startsWith('#version 300 es')&&fs.startsWith('#version 300 es'));assert.ok(!/smoothstep\(px,-px/.test(fs))}})
