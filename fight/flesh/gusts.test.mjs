// Does the picture rate steer the hair? Asked under six patterns of gusts, because one can be luck.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeThreads} from './threads.mjs'
import {makePose} from '../pose.mjs'
import {body} from './fixture.mjs'
const KINDS=['aster','oro'],GUSTS=[1,2,3,4,5,6] // one pattern of gusts can be luck, so the picture rate is asked under six
const start=(kind,o={},seed=1)=>{const pose=makePose(kind),T=makeThreads(kind,seed),f=body(o);const go=(n,dt)=>{for(let k=0;k<n;k++){for(let j=0;j<3;j++)f.x[j]+=f.v[j]*dt;pose.step(f,{dt});T.step(pose.bone,f,{dt})}};return {pose,T,f,go}}

test('the same fight moves every hair the same way twice, and one motion seen 30 or 60 times a second ends in the same place',()=>{
  const ramp=t=>{const u=Math.max(0,Math.min(1,(t-1)/.3))-Math.max(0,Math.min(1,(t-1.8)/.3));return u*u*(3-2*u)}
  const run=(kind,dt,seed)=>{const {T,f,go}=start(kind,{},seed);for(let k=1;k*dt<4+1e-9;k++){const u=ramp(k*dt);f.v=[40*u,6*u,20*u];go(1,dt)}return T.at.slice()}
  for(const kind of KINDS)for(const seed of GUSTS){const a=run(kind,1/60,seed),c=run(kind,1/30,seed);if(seed===1)assert.deepEqual(a,run(kind,1/60,seed));let most=0;a.forEach((v,k)=>{most=Math.max(most,Math.abs(v-c[k]))});assert.ok(most<.12,`${kind} gusts ${seed}: ${most.toFixed(3)}`)}
})

// Aster's back cloth is 1.3 m long and its end moves at ten metres a second: there the limit is .17 m, a sixtieth of a second of its way. Under one gust pattern
// it used to be .12 and passed by luck; asked of twelve patterns that body gave up to .48 m, and this one gives .16.
// The test above looks once, four seconds in, and that can be luck. This one looks ten times a second, on the way too.
// Two hard stops (Aster at 60 and 70 m/s) are not held to it: there a lock may land on the other side of a shoulder.
test('the picture rate does not steer the hair on the way either, and a push too small to see never grows',()=>{
  const ramp=t=>{const u=Math.max(0,Math.min(1,(t-1)/.3))-Math.max(0,Math.min(1,(t-1.8)/.3));return u*u*(3-2*u)}
  const film=(kind,way,dt,nudge=0,seed=1)=>{const {T,f,go}=start(kind,{},seed),log=[];for(let k=1;k*dt<4+1e-9;k++){const u=ramp(k*dt);f.v=[way[0]*u+nudge,way[1]*u,way[2]*u];go(1,dt);if(Math.abs(k*dt*10-Math.round(k*dt*10))<1e-6)log.push(T.at.slice())}return log}
  const gaps=(a,b)=>a.map((p,n)=>Array.from({length:p.length/3},(_,i)=>Math.hypot(p[i*3]-b[n][i*3],p[i*3+1]-b[n][i*3+1],p[i*3+2]-b[n][i*3+2])).sort((x,y)=>x-y))
  for(const [name,way] of Object.entries({side:[40,6,20],up:[0,45,0],away:[-10,0,-70],toward:[5,-8,60],drop:[12,-50,8]}))for(const kind of KINDS){const a=film(kind,way,1/60);assert.equal(a.length,40)
    if(name==='side'||name==='up')for(const seed of GUSTS){const most=Math.max(...gaps(film(kind,way,1/60,0,seed),film(kind,way,1/30,0,seed)).map(x=>x[Math.floor(x.length*.95)]));assert.ok(most<(kind==='aster'&&name==='side'?.17:.12),`${kind} ${name} gusts ${seed}: nineteen knots of twenty within ${most.toFixed(3)} m`)}
    const h=Math.max(...gaps(a,film(kind,way,1/60,1e-9)).map(x=>x.at(-1)));assert.ok(h<.001,`${kind} ${name}: a billionth of a metre a second moves a knot ${h.toFixed(4)} m`)}
})

test('hair remembers how it was combed: given six quiet seconds, 30 and 60 pictures a second lie in the same place',()=>{
  const ramp=t=>{const u=Math.max(0,Math.min(1,(t-1)/.3))-Math.max(0,Math.min(1,(t-1.8)/.3));return u*u*(3-2*u)},run=(kind,dt,seed)=>{const {T,f,go}=start(kind,{},seed);for(let k=1;k*dt<8+1e-9;k++){const u=ramp(k*dt);f.v=[40*u,6*u,20*u];go(1,dt)}return T.at}
  for(const kind of KINDS)for(const seed of GUSTS){const a=run(kind,1/60,seed),b=run(kind,1/30,seed);let most=0;a.forEach((v,k)=>{most=Math.max(most,Math.abs(v-b[k]))});assert.ok(most<.04,`${kind} gusts ${seed}: still ${most.toFixed(3)} m apart`)}
})

