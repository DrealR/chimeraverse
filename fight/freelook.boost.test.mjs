// The lens has weight: left behind on a boost, close on the brake, and you never leave the picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,step,shotOf,towOf,TOW,REST_TILT} from './freelook.mjs'
const still={turn:[0,0],zoom:1,pinch:1},{sin,cos,hypot,abs,max,min}=Math
// Boosts along `way` from 8 to `top` m/s between second 2 and 5, and says where you stand in the picture: how far off, and how far from the middle.
function run({way=[0,0,-1],top=220,calm=false,rate=60}={}){
  let x=[0,300,0],v=8,arm=begin({yaw:0,tilt:REST_TILT,dist:6.8,place:'shoulder'}),was=null;const out=[]
  for(let i=0;i<rate*9;i++){const t=i/rate,dt=1/rate,on=t>2&&t<5;v+=((on?top:8)-v)*(1-Math.exp(-6.3*dt));x=x.map((q,k)=>q+way[k]*v*dt)
    const w={hero:{x,v:way.map(q=>q*v),face:[0,0,-1]},foes:[],aspect:16/9,travel:false,drift:false,boost:on,calm,low:-1e9}
    arm=step(arm,still,w,dt);const s=shotOf(arm,w),F=[sin(s.yaw)*cos(s.tilt),sin(s.tilt),-cos(s.yaw)*cos(s.tilt)],R=[cos(s.yaw),0,sin(s.yaw)],U=[-sin(s.yaw)*sin(s.tilt),cos(s.tilt),cos(s.yaw)*sin(s.tilt)]
    const d=[0,1,2].map(k=>x[k]-(s.x[k]-F[k]*s.dist+R[k]*s.dist*.13+(k===1?s.dist*.1:0))),on_=a=>d[0]*a[0]+d[1]*a[1]+d[2]*a[2],b=on_(F)
    out.push({t,b,side:on_(R)/b,up:on_(U)/b,jump:was===null?0:abs(b-was)});was=b}
  return {at:t=>out[Math.round(t*rate)],most:(a,b,q)=>max(...out.filter(o=>o.t>a&&o.t<b).map(q)),least:(a,b,q)=>min(...out.filter(o=>o.t>a&&o.t<b).map(q))}}
test('on a boost the lens is left behind, and it catches up while you still fly',()=>{
  const r=run(),rest=r.at(1.9).b,far=r.most(2,5,o=>o.b);assert.ok(far>rest+2.5,`${rest} to ${far}`);assert.ok(far<rest+4.6,far)
  assert.ok(r.at(4.9).b<rest+.6,'at a steady speed it is back: '+r.at(4.9).b)})
test('on the brake it comes in close, and never into you',()=>{
  const r=run(),rest=r.at(1.9).b,near=r.least(5,7,o=>o.b);assert.ok(near<rest-.7,near);assert.ok(near>rest*.7,near);assert.ok(abs(r.at(8.8).b-rest)<.15)})
test('a small step moves it hardly at all',()=>{const r=run({top:14});assert.ok(r.most(2,5,o=>o.b)-r.at(1.9).b<.35)})
test('whichever way you go you stay in the picture',()=>{
  for(const way of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.6,.5,-.62]]){const r=run({way}),a=r.at(1.9)
    assert.ok(r.most(2,8,o=>abs(o.side-a.side))<.24,'side '+way+' '+r.most(2,8,o=>abs(o.side-a.side)));assert.ok(r.most(2,8,o=>abs(o.up-a.up))<.2,'up '+way+' '+r.most(2,8,o=>abs(o.up-a.up)))}})
test('it glides: no picture jumps, and it is the same at 30 and at 120 pictures a second',()=>{
  const r=run();assert.ok(r.most(1.5,8,o=>o.jump)<.32,r.most(1.5,8,o=>o.jump));const a=run({rate:30}).most(2,5,o=>o.b),b=run({rate:120}).most(2,5,o=>o.b);assert.ok(abs(a-b)<.35,a+' '+b)})
test('a calm picture stays where it is',()=>{const r=run({calm:true});assert.ok(r.most(1.5,8,o=>o.b)-r.least(1.5,8,o=>o.b)<.2)})
test('from far away nothing is towed, and what it lags by has an end',()=>{
  assert.ok(hypot(...towOf([0,0,-300],0,0,40))<1e-9);for(const v of [50,300,3000])assert.ok(hypot(...towOf([v,v,-v],0,-.1,7))<=7*hypot(TOW.back,TOW.side,TOW.up)+1e-9)})

test('one more push says less when you are already fast',()=>{const far=o=>hypot(...towOf([0,0,-200],0,0,7,o));assert.ok(far(0)>3.5);assert.ok(far(420)<far(0)*.55);assert.ok(far(2000)<.3)})
