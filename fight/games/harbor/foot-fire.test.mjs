import test from 'node:test'
import assert from 'node:assert/strict'
import {exhaust,push} from './support.mjs'
const foot={ankle:{x:0,y:0,z:0},soleYaw:0}
const fire=(v,jets=1,t=0)=>{const out=[];exhaust({glow:(a,b,w,k,r,g,c)=>out.push({a,b,w,r,g,c})},{rig:{jets,scale:1,feet:[foot]},visualVX:v[0],vy:v[1],visualVZ:v[2]},[.2,1,.8],10,false,false,t);return out}
const way=l=>{const a=l[0].a,b=l.at(-1).b,d=[0,1,2].map(i=>b[i]-a[i]),n=Math.hypot(...d);return d.map(x=>x/n)}
test('who hovers is held up by a flame that points down',()=>{const f=fire([0,0,0]);assert.ok(f.length>4,'no flame while hovering');assert.ok(way(f)[1]<-.98)})
test('the faster, the more it lies back, and it always carries the weight too',()=>{
 const slow=way(fire([0,0,30])),fast=way(fire([0,0,140]));assert.ok(slow[1]<-.8);assert.ok(fast[2]<-.8&&fast[1]<0,'the flame does not push the way they fly');assert.ok(fast[2]<slow[2])
})
test('it is fire, not a rod: knots, a wide middle, a hot root and a warm end',()=>{
 const f=fire([0,0,60]),w=f.map(q=>q.w);assert.ok(new Set(w.map(x=>x.toFixed(3))).size>4,'one width all along');assert.ok(w.at(-1)<Math.max(...w)*.45,'it does not run out')
 assert.ok(f[0].c>f[0].r,'the root is not hot');assert.ok(f.at(-1).r>f.at(-1).c*2,'the end is not warm')
 assert.notDeepEqual(fire([0,0,60],1,0).map(q=>q.b),fire([0,0,60],1,.05).map(q=>q.b),'it stands still')
})
test('more push, longer flame; no push, no flame',()=>{const l=q=>Math.hypot(...[0,1,2].map(i=>q.at(-1).b[i]-q[0].a[i]));assert.equal(fire([0,0,60],0).length,0);assert.ok(l(fire([0,0,60],1))>l(fire([0,0,60],.4))*1.4);assert.ok(Math.abs(Math.hypot(...push(3,4,5))-1)<1e-9)})
