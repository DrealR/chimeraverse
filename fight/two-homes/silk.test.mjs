import test from 'node:test'
import assert from 'node:assert/strict'
import {makeMantle} from './mantle.mjs'
import {weave,away} from './silk.mjs'
const ritual=t=>({
 time:t, velocity:[4*Math.sin(t),0,7+Math.sin(4*t)],gravity:9.81,
 pole:{a:[-1.9,-1,-.62+.45*Math.sin(4*t)],b:[3.4+.8*Math.cos(3*t),-.94,-.62+.45*Math.sin(4*t)],r:.076},
 line:[[-.66,0,-.34],[.66,0,-.34]],back:[0,0,-1],
 core:{a:[0,.2,0],b:[0,-1.56,0],r:.31}
})

// Prove the whole face clears the staff, including a grazing tip. The
// closest point is on an edge, the projection of an end or an intersection.
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const at=(a,b,k)=>a.map((v,i)=>v+k*b[i])
const clip=x=>Math.max(0,Math.min(1,x))
function edge(a,b,p,q){
 const u=sub(b,a),v=sub(q,p),w=sub(a,p)
 const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w)
 const det=A*C-B*B
 let h=det>1e-12?clip((B*E-C*D)/det):0
 const k=C?clip((E+B*h)/C):0
 h=A?clip((B*k-D)/A):0
 return Math.hypot(...sub(at(a,u,h),at(p,v,k)))
}
function gap(a,b,c,{a:p,b:q,r}){
 const tri=[[a,b],[b,c],[c,a]],n=cross(sub(b,a),sub(c,a)),len=Math.hypot(...n)
 let smallest=Math.min(...tri.map(([u,v])=>edge(u,v,p,q)))
 if(len>1e-10){
   const test=t=>tri.every(([u,v])=>dot(n,cross(sub(v,u),sub(t,u)))>=-1e-12)
   const dp=dot(n,sub(p,a)),dq=dot(n,sub(q,a))
   if(test(p))smallest=Math.min(smallest,Math.abs(dp)/len)
   if(test(q))smallest=Math.min(smallest,Math.abs(dq)/len)
   if(dp*dq<0&&test(at(p,sub(q,p),dp/(dp-dq))))smallest=0
 }
 return smallest-r
}
test('the red flag is a sheet with a stitched border, not a bundle of detached threads',()=>{
 assert.equal(gap([0,0,0],[1,0,0],[0,1,0],{a:[.4,.4,-1],b:[.4,.4,1],r:.05}),-.05)
 for(const n of [5,9]){
   const panel=weave(n),cloth=makeMantle(n),base=[0,0,0]
   let worst=Infinity
   const {vertices:v,indices:t}=panel,vertex=i=>Array.from(v.subarray(i*5,i*5+3))
   const edges=new Map()
   for(let i=0;i<t.length;i+=3){
     const tri=[t[i],t[i+1],t[i+2]]
     for(let j=0;j<3;j++){
       const key=[tri[j],tri[(j+1)%3]].sort((a,b)=>a-b).join('-')
       edges.set(key,(edges.get(key)||0)+1)
     }
   }
   assert.equal([...edges.values()].filter(k=>k===1).length,2*(n-1+8))
   assert.equal(Math.max(...edges.values()),2)
   for(let f=0;f<=120;f++){
     const pose=ritual(f/60)
     panel.fold(cloth.draw(pose,1/60),base)
     assert.ok(v.every(Number.isFinite))
     const vertices=Array.from({length:n*9},(_,j)=>vertex(j))
     for(let i=0;i<t.length;i+=3)worst=Math.min(worst,gap(vertices[t[i]],vertices[t[i+1]],vertices[t[i+2]],pose.pole))
   }
   assert.ok(worst>0,'staff to fabric '+n+' columns, '+worst+' m')
   const before=new Float32Array(v)
   panel.fold(cloth.strands(),[5,8,3])
   for(let i=0;i<v.length;i++)assert.ok(Math.abs(v[i]-before[i]-[5,8,3,0,0][i%5])<1e-5)
 }
})
test('street billboards stay in town even with the second renderer and an interrupted draw',()=>{
 const text=()=>1,old={words:text,beams:text,yard:text,gl:{yard:text}},seen={seen:text}
 for(const view of [old,{old,words:text,gl:old.gl}]){
   const before=Object.keys(view)
   assert.throws(()=>away(view,seen,null,()=>{
     for(const x of [old,view])assert.ok(!x.words&&!x.beams&&!x.yard)
     assert.ok(!seen.seen&&!old.gl.yard)
     throw Error('interrupted')
   }),/interrupted/)
   assert.deepEqual(Object.keys(view),before)
   for(const x of [view.words,old.beams,old.words,old.gl.yard,old.yard,seen.seen])assert.equal(x,text)
 }
})

test('the richer town view cannot replace a visiting sky or follow its pilot home',()=>{
 const calls=[],view={old:{},look_:2,setLook(n){this.look_=n;calls.push(n)}}
 const see=()=>view.look_
 assert.equal(away(view,{},null,see,null,false),2,'the ordinary sky keeps its light')
 assert.equal(away(view,{},null,see,null,true),0,'the crossing uses its own five worlds')
 assert.equal(view.look_,2)
 view.look_=1
 assert.throws(()=>away(view,{},null,()=>{assert.equal(see(),0);throw Error('cut')},null,true),/cut/)
 assert.equal(view.look_,1)
 view.look_=0
 assert.equal(away(view,{},null,see,null,true),0)
 assert.deepEqual(calls,[0,2,0,1])
})
