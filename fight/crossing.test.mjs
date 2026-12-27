// Run it inside a laid copy: it reads the body's joints from ./flesh/body.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {CROSS,THREADS,lasts,price,runs,makeCrossing} from './crossing.mjs'
import {SLOTS} from './flesh/body.mjs'
const N=Object.keys(SLOTS).length*8,person=()=>{const bones=new Float32Array(N);for(const [a,b] of THREADS){bones[a+1]=a%7*.2;bones[b+1]=-b%5*.2}return {rig:{bones}}}
const film=()=>{const lines=[];return {lines,glow(a,b,w,k,...c){for(const v of [...a,...b,w,...c])assert(Number.isFinite(v));lines.push([a,b])}}}
test('the farther the longer and the dearer, and both have an end',()=>{assert(lasts(400)>lasts(10));assert(lasts(9e9)===CROSS.most);assert(price(50)>price(5));assert(price(9e9)===CROSS.cap);assert(price(0)===CROSS.base)})
test('each thread leaves the old place and all of them end in the new one, in time',()=>{for(let j=0;j<THREADS.length;j++){assert.equal(runs(j,0,.2).head,0);const r=runs(j,.2,.2);assert(r.head>.97&&r.tail>.9,JSON.stringify([j,r]));for(let t=0;t<=.2;t+=.01){const q=runs(j,t,.2);assert(q.head>=q.tail)}}})
test('somebody who jumps is seen at the old place, on the way and in the new one, and waits until the threads are there',()=>{
  const c=makeCrossing(),p=person();c.keep(0,[0,0,0],p);assert(c.goes(0,[0,0,0],[60,0,0],1));const T=lasts(60);let half=film(),hid=0,seen=0
  for(let t=0;t<1;t+=1/120){const f=film(),h=c.draw(f,{i:0,x:[60,0,0],puppet:p,time:1+t,eye:[30,5,40]});if(h)hid+=1/120;if(Math.abs(t-T/2)<.005)half=f;if(!h&&t<.01)seen++}
  assert(hid>.08&&hid<CROSS.most,String(hid));assert.equal(seen,0);const xs=half.lines.flat().map(q=>q[0]);assert(xs.some(v=>v<3)&&xs.some(v=>v>15&&v<45));assert.equal(c.crossing(0),false);assert.equal(c.landed(0),true);assert.equal(c.landed(0),false,'one landing')})
test('a step to the side is no crossing',()=>{const c=makeCrossing();c.keep(0,[0,0,0],person());assert.equal(c.goes(0,[0,0,0],[1,0,0],0),false)})
test('the step behind somebody: threads until it is there, then the body',()=>{const c=makeCrossing(),p=person();c.keep(1,[0,0,0],p);c.goes(1,[0,0,0],[0,0,0],0,true);assert.equal(c.draw(film(),{i:1,x:[20,0,0],puppet:p,time:.08}),true);c.arrives(1,.1);assert.equal(c.draw(film(),{i:1,x:[30,0,0],puppet:p,time:.12}),false);c.draw(film(),{i:1,x:[30,0,0],puppet:p,time:.4});assert.equal(c.crossing(1),false)})
test('calm: the threads run straight',()=>{const c=makeCrossing({calm:true}),p={rig:{bones:new Float32Array(N)}};c.keep(0,[0,0,0],p);c.goes(0,[0,0,0],[50,0,0],0);const f=film();c.draw(f,{i:0,x:[50,0,0],puppet:p,time:.1});for(const [a,b] of f.lines)assert(Math.abs(a[1])+Math.abs(b[1])+Math.abs(a[2])+Math.abs(b[2])<1e-6)})
