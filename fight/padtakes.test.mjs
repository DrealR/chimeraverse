import test from 'node:test'
import assert from 'node:assert/strict'
import {makeTaker,TENTH} from './padtakes.mjs'
const pad=(on=[],axes=[0,0,0,0])=>({connected:true,mapping:'standard',id:'',axes,buttons:Array.from({length:18},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))}),dt=1/60,yes=()=>true
// How many pictures until it takes over, or -1 within n.
const until=(t,list,n,free=yes)=>{for(let i=1;i<=n;i++)if(t(list(i),free,dt)>=0)return i;return -1}
test('a button takes over in the picture it goes down in, every one of them',()=>{for(let b=0;b<18;b++){const t=makeTaker();assert.equal(until(t,()=>[pad()],30),-1);assert.equal(t([pad([b])],yes,dt),0,'button '+b)}})
test('the press that wakes a controller is a press, and one that stays down is only one',()=>{const t=makeTaker();assert.equal(t([pad([0])],yes,dt),0);assert.equal(until(t,()=>[pad([0])],120),-1);t([pad()],yes,dt);assert.equal(t([pad([0])],yes,dt),0)})
test('a stick pushed out takes over after a tenth of a second, a bump does not',()=>{
  for(const axes of [[0,-1,0,0],[.4,0,0,0],[0,0,1,0]]){const t=makeTaker();until(t,()=>[pad()],10);const n=until(t,()=>[pad([],axes)],60);assert.ok(Math.abs(n*dt-TENTH)<=dt+1e-9,`${n} pictures`)}
  const t=makeTaker();until(t,()=>[pad()],10);for(let k=0;k<20;k++){assert.equal(until(t,()=>[pad([],[1,0,0,0])],5),-1);assert.equal(until(t,()=>[pad()],3),-1)}
})
test('a stick that drifts takes nothing: a little, a worn one that rests far out, and one that trembles there',()=>{
  for(const [x,shake] of [[.08,0],[.08,.03],[.14,0],[.25,0],[.22,.03]]){const t=makeTaker();assert.equal(until(t,i=>[pad([],[x+shake*(i%2),0,0,-x])],600),-1,`${x} ${shake}`);assert.equal(t([pad([0],[x,0,0,0])],yes,dt),0,'and its buttons still do')}
})
test('one that belongs to somebody never takes over, and of two the one that is pressed does',()=>{
  const t=makeTaker(),mine=i=>i!==0;until(t,()=>[pad(),pad()],5);assert.equal(t([pad([0]),pad()],mine,dt),-1);assert.equal(t([pad([0]),pad([1])],mine,dt),1)
  const u=makeTaker();until(u,()=>[null,pad(),pad()],5);assert.equal(u([null,pad(),pad([2])],yes,dt),2)
})
