import test from 'node:test'
import assert from 'node:assert/strict'
import {heaved,drawWithin,nameOf} from './heave.mjs'
import {SHAPES} from './things.mjs'
const count=(e,few=1)=>{const n={spark:0,puff:0},all=[];let k=1;const r=()=>(k=(k*16807)%2147483647)/2147483647;const out={spark:(...a)=>{n.spark++;all.push(a)},puff:(...a)=>{n.puff++;all.push(a)}};const back=heaved(e,{out,r,few});return {...n,all,back}}
const bus={at:[1,2,3],kind:'bus',mass:4140,speed:110},cart={at:[1,2,3],kind:'cart',mass:117,speed:110}
test('the heavier it is the more dust there is and the harder the picture shakes, for all three moments',()=>{
  for(const type of ['lift','fling','slam']){const a=count({...bus,type}),b=count({...cart,type});assert.ok(a.spark+a.puff>b.spark+b.puff*1.0+4,type);assert.ok(a.back.shake>b.back.shake,type);assert.ok(a.back.shake<=1.2&&a.back.kick<=.9)}
})
test('what lands slowly leaves less than what lands fast, and a phone draws less of it',()=>{
  const fast=count({...bus,type:'slam'}),slow=count({...bus,type:'slam',speed:20});assert.ok(fast.spark>slow.spark*1.4);assert.ok(count({...bus,type:'slam'},.5).spark<fast.spark*.6)
})
test('every number it hands on is a number, whatever it is told',()=>{
  for(const kind of [...Object.keys(SHAPES),'rubble'])for(const mass of [0,1e9,NaN,undefined,-4])for(const speed of [undefined,NaN,-3,1e6])for(const type of ['lift','fling','slam'])for(const a of count({type,kind,mass,speed,at:[0,0,0]}).all)assert.ok(JSON.stringify(a).indexOf('null')<0,`${kind} ${mass} ${speed}`)
})
test('it keeps still about everything that is not about a thing',()=>{
  for(const e of [null,undefined,{},{type:'slam',at:[0,0,0],blocks:8},{type:'fling',at:[0,0,0]},{type:'lift',kind:'toString',at:[0,0,0]},{...bus,type:'slam',at:[NaN,0,0]},{...bus,type:'hit'}])assert.equal(count(e).back,null)
  assert.equal(nameOf({kind:'bus'}),'the bus');assert.equal(nameOf(null),null);assert.equal(nameOf({kind:'constructor2'}),null)
})
test('the line of light under a thing lies along it, and is not there for nothing',()=>{
  const lines=[],pen={glow:(...a)=>lines.push(a)};drawWithin(pen,null);drawWithin(pen,{kind:'bus',long:5,at:[NaN,0,0]});assert.equal(lines.length,0)
  drawWithin(pen,{kind:'bus',long:5,turn:true,at:[0,3,0]});assert.equal(lines.length,4);for(const [a,b] of lines){assert.equal(Math.abs(b[2]-a[2]),10);assert.equal(a[0],b[0]);assert.ok(a[1]<3)}
})
