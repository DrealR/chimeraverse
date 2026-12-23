import test from 'node:test'
import assert from 'node:assert/strict'
import {makeHot,drawHot,wanted,ember,SCORCH,FULL,ROAD,MOST} from './hot.mjs'
const DT=1/60,shine=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
const fly=(hot,speed,secs,x=[0,50,0],dt=DT,opt={})=>{for(let t=0;t<secs-1e-9;t+=dt){x=[x[0]+speed*dt,x[1],x[2]];hot.step(x,[speed,0,0],dt,opt)}return x}
const pen=()=>{const g=[],s=[],l=[];return {g,s,l,glow:(...a)=>g.push(a),shell:(...a)=>s.push(a),lamp:(...a)=>l.push(a)}}
test('it is the real speed and the real air: nothing at a run, all of it at full speed, and nothing at all where there is no air',()=>{
  assert.equal(wanted(SCORCH),0);assert.equal(wanted(60),0);assert.equal(wanted(FULL),1);assert.equal(wanted(9e9),1);assert.equal(wanted(FULL,0),0);assert.ok(wanted(FULL,.5)<wanted(FULL,1));let was=0;for(let v=SCORCH;v<=FULL;v+=10){const k=wanted(v);assert.ok(k>=was);was=k}
  for(const v of [NaN,1/0,undefined,-5])assert.equal(wanted(v),0);assert.equal(wanted(500,NaN),0)
})
test('hotter is brighter and whiter',()=>{let was=-1,blue=-1;for(let k=0;k<=1;k+=.05){const c=ember(k);assert.ok(shine(c)>was&&c[2]/c[0]>=blue);was=shine(c);blue=c[2]/c[0];assert.ok(c[0]>c[1]&&c[1]>c[2])}})
test('first the fire, then the person: it comes up fast and goes slowly, and never in a jump',()=>{
  const h=makeHot();let x=fly(h,700,.4);assert.ok(h.k>.9);const top=h.k;let was=top;for(let i=0;i<60;i++){h.step(x,[0,0,0],DT);assert.ok(h.k<=was&&was-h.k<.04);was=h.k;if(i===20)assert.ok(h.k>.4,'still glowing a third of a second after they stopped')}assert.ok(h.k<.25);for(let i=0;i<400;i++)h.step(x,[0,0,0],DT);assert.equal(h.k,0);assert.equal(h.road.length,0)
  const g=makeHot();was=0;x=[0,0,0];for(let i=0;i<30;i++){x=[x[0]+12,0,0];g.step(x,[700,0,0],DT);assert.ok(g.k-was<.14);was=g.k}
})
test('dashing on and off does not make it blink',()=>{const h=makeHot();let x=[0,50,0],low=1,high=0;for(let i=0;i<600;i++){const v=i%20<10?500:80;x=[x[0]+v*DT,50,0];h.step(x,[v,0,0],DT);if(i>200){low=Math.min(low,h.k);high=Math.max(high,h.k)}}assert.ok(high-low<.34,`${low} to ${high}`)})
test('the road behind is the road they flew, it goes out oldest first, and it is never endless',()=>{
  const h=makeHot();fly(h,900,2);assert.ok(h.road.length>8&&h.road.length<=MOST);const a=h.road.map(e=>e.age);assert.ok(a.every((v,i)=>!i||v<=a[i-1])&&a[0]<ROAD);const n=h.road.length;h.step([9e4,0,0],[900,0,0],DT);assert.ok(h.road.length<=1&&n>8,'set down somewhere else')
})
test('the same at 30, 60 and 144 pictures a second',()=>{const ks=[30,60,144].map(n=>{const h=makeHot();fly(h,430,.5,[0,50,0],1/n);return h.k});assert.ok(Math.max(...ks)-Math.min(...ks)<.02,ks.join());const ns=[30,144].map(n=>{const h=makeHot();fly(h,700,1,[0,50,0],1/n);let c=0;for(let t=0;t<1;t+=1/n)c+=h.drops(1/n);return c});assert.ok(Math.abs(ns[0]-ns[1])<5,ns.join())})
test('drawing: nothing for a cool body, a front only while they are fast, the glow stays, and nonsense draws nothing broken',()=>{
  const p=pen(),h=makeHot();drawHot(p,h,[0,0,0],[0,0,0]);assert.equal(p.g.length+p.s.length,0);let x=fly(h,700,.5);let sparks=0;const out={r:()=>.5,any:k=>[k,0,0],spark:(...a)=>{sparks++;assert.ok([...a[0],...a[1]].every(Number.isFinite))},puff(){}}
  drawHot(p,h,x,[700,0,0],{dt:DT,out});assert.equal(p.s.length,1);assert.ok(p.l.length===1&&p.l[0][1]<=360);const q=pen();for(let i=0;i<12;i++)h.step(x,[0,0,0],DT);drawHot(q,h,x,[0,0,0],{dt:DT,out});assert.equal(q.s.length,0,'no wave in front of somebody who stands');assert.ok(q.g.length>0);assert.ok([...p.g,...q.g].flat(2).every(Number.isFinite))
  const b=makeHot();for(const bad of [[NaN,0,0],null,undefined])b.step(bad,[900,0,0],DT);b.step([0,0,0],[900,0,0],NaN);b.step([0,0,0],[900,0,0],-1);assert.equal(b.k,0)
})
