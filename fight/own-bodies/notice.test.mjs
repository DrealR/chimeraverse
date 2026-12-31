// Who stands there notices a bang: head, then shoulders, then back. Who fights does not.
import test from 'node:test'
import assert from 'node:assert/strict'
import {behind} from './behind.mjs'
import {RULES} from './first.mjs'
import {notice} from './notice.mjs'
RULES.upto=9
function hear({at=[30,60,0],bang=120,steps=700,type='crash',act=null,v=[0,0,0],i=3,again=[]}={}){
  const f={i,x:[0,60,0],v:[...v],mass:400,face:[0,0,1],down:0,act,heldBy:[],out:false,struck:null,target:-1},s={tick:0,time:0,f:[f],events:[],dirty:new Set},live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){const k=s.tick++;s.time+=1/120;s.events=k===bang||again.includes(k)?[{type,tick:k,at:[...at]}]:[]}}
  const g=behind(live),out=[];for(let k=0;k<steps;k++){g.step();if(k%2)continue;const p=g.s.f[0],m=notice(p,p.x,g.s.time,0);out.push({tick:g.s.tick,head:m.head,chest:m.chest,duck:m.duck,up:m.up})}
  return out}
const when=(o,k,e)=>o.find(q=>Math.abs(q[k])>e)?.tick??1e9
test('the head first, then the shoulders, then both come back',()=>{const o=hear(),h=when(o,'head',.3),c=when(o,'chest',.12);assert.ok(h>120+12&&h<120+60,'head '+h);assert.ok(c>h+6,'chest '+c+' head '+h);assert.ok(Math.abs(o.at(-1).head)<.03&&Math.abs(o.at(-1).chest)<.03,'stays turned');assert.ok(o.every(q=>Math.abs(q.head)<1.3))})
test('towards the bang, on either side',()=>{const most=o=>o.reduce((a,q)=>Math.abs(q.head)>Math.abs(a)?q.head:a,0);assert.ok(most(hear({at:[30,60,5]}))>.8);assert.ok(most(hear({at:[-30,60,5]}))<-.8);assert.ok(Math.max(...hear({at:[0,110,40]}).map(q=>q.up))>.4)})
test('near is a duck, far is a look, very far is nothing',()=>{const d=x=>Math.max(...hear({at:[x,60,0]}).map(q=>q.duck));assert.ok(d(8)>.4,'near '+d(8));assert.ok(d(110)<.1);assert.equal(when(hear({at:[400,60,0]}),'head',.05),1e9)})
test('who strikes or flies fast does not look round',()=>{assert.equal(when(hear({act:{kind:'strike',age:0}}),'head',.02),1e9);assert.equal(when(hear({v:[60,0,0]}),'head',.02),1e9)})
test('nobody jumps at every bang, and no two alike',()=>{const o=hear({again:[150,180,210,240,270,300,330,360,390,420],steps:560});let n=0,was=0;for(const q of o){const u=q.head>.6?1:0;if(u&&!was)n++;was=u}assert.ok(n<=2,'looks '+n);assert.ok(new Set([1,2,3,4,5,6].map(i=>when(hear({i}),'head',.3))).size>2)})
test('nothing jumps',()=>{for(const o of [hear(),hear({at:[-6,60,-3]})])for(let i=1;i<o.length;i++)assert.ok(Math.abs(o[i].head-o[i-1].head)<.36&&Math.abs(o[i].duck-o[i-1].duck)<.4)})
