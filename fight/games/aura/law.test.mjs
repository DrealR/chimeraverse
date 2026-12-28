import test from 'node:test'
import assert from 'node:assert/strict'
import {G,REACH,effort,follow,rest,fall,mote,lift,stone,carry} from './law.mjs'
test('Given somebody at rest, When nothing is gathered, Then there is no fire at all',()=>{
 assert.equal(effort({}),0);let q=rest();for(let n=0;n<600;n++)q=follow(q,0,1/60);assert.equal(q.p,0)})
test('Given a fighter who gathers, When the light starts and stops, Then the fire grows and leaves softly, never in one picture',()=>{
 let q=rest(),most=0,last=0;const want=effort({gather:true});for(let n=0;n<90;n++){q=follow(q,want,1/60);most=Math.max(most,q.p-last);last=q.p}
 assert.ok(q.p>.85*want,'full after a second and a half: '+q.p);assert.ok(most<.09,'one picture adds '+most)
 for(let n=0;n<180;n++){q=follow(q,0,1/60);assert.ok(q.p<=last+1e-9||n<9);last=q.p}assert.ok(q.p<.02,'gone after three seconds: '+q.p)})
test('Given more light left, When two fighters work equally hard, Then the fuller one burns higher, and nobody burns out of nothing',()=>{
 assert.ok(effort({gather:true,share:1})>effort({gather:true,share:.05}));assert.equal(effort({share:1}),0);assert.ok(effort({draw:1})>effort({draw:.2}))})
test('Given light that falls in, When it comes closer, Then it gets faster all the way, as a pull of one over the square asks',()=>{
 assert.ok(Math.abs(fall(0)-1)<1e-5&&fall(1)<1e-5);let last=0;for(let n=1;n<=40;n++){const v=fall((n-1)/40)-fall(n/40);assert.ok(v>last-1e-9);last=v}
 // energy: v² = 2k(1/r − 1). The ratio stays the same on the whole way.
 const k=[.3,.5,.7,.85].map(t=>{const r=fall(t),v=(fall(t-1e-3)-fall(t+1e-3))/2e-3;return v*v/(1/r-1)});for(const x of k)assert.ok(Math.abs(x/k[0]-1)<.01,k.join(' '))})
test('Given one moment of a fight, When it is drawn twice, Then every mote is in the same place and none is further than its reach',()=>{
 for(let k=0;k<16;k++)for(let t=0;t<9;t+=.37){const a=mote(4,k,t,1),b=mote(4,k,t,1);assert.deepEqual(a,b);assert.ok(Math.hypot(...a.at)<=REACH*1.05)}})
test('Given stones on the ground, When the pull is weaker than their weight, Then they stay, and When it is stronger, Then they rise and hang',()=>{
 let q=stone(3,1);for(let n=0;n<240;n++)q=carry(q,.2,1/60);assert.equal(q.h,0);assert.equal(q.seen,0)
 const w=lift(1,q.r);assert.ok(w>1);for(let n=0;n<300;n++)q=carry(q,1,1/60);assert.ok(q.h>.2&&q.h<q.top,'hangs at '+q.h);assert.ok(Math.abs(q.v)<.05)})
test('Given a stone in the air, When the fire goes out, Then it falls with the weight everything else here has',()=>{
 const q={...stone(3,1),h:2,v:0};let s=q,n=0;while(s.h>0&&n<999){s=carry(s,0,1/240);n++}
 const t=n/240;assert.ok(Math.abs(t-Math.sqrt(2*2/G))<.03,'fell '+t+' s')})
