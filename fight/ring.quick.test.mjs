// The search for the first look, with a big fight's worth of blocks in the air.
import test from 'node:test'
import assert from 'node:assert/strict'
import {ring,shows,stand,readable,TILTS} from './ring.mjs'
import {lens,opening} from './voyage.mjs'
import {clearing} from './clearing.mjs'
const dice=seed=>()=>((seed=Math.imul(seed^seed>>>15,0x2c1b3c6d)+0x9e3779b9|0)>>>0)/2**32,sun=[.48,.6,.64]
// Two of them in a town of loose walls, n blocks round about.
const scene=(seed,n,wide=60)=>{const r=dice(seed),h=[r()*8-4,40+r()*8,r()*8-4],o=[h[0]+r()*14-7,h[1]+r()*6-3,h[2]+r()*14-7],near=(k,w)=>h[k]+(r()-.5)*w
  const loose=Array.from({length:n},(_,i)=>{const w=i%3?wide:14;return [near(0,w),near(1,w*.6),near(2,w),.4+r()*2]});return {h,r:o,loose,sun,aspect:seed%2?16/9:9/16,under:seed%3?[]:[[-.4,.4,-1,-.6]],solid:p=>p[1]<20||(Math.sin(Math.floor(p[0]/2)*12.9+Math.floor(p[2]/2)*78.2+Math.floor(p[1]/2)*3.7)*43758.5%1+1)%1<.02}}
test('a look from a place is hidden by exactly the blocks that stand in it',()=>{let hidden=0,open=0
  for(let seed=1;seed<=60;seed++){const q=scene(seed,400),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
    for(const [i,tilt] of TILTS.entries()){const shot=stand(q.h,q.r,seed*.7+i,tilt,q.aspect),{eye}=lens(shot),got=shows(shot,q),bare=shows(shot,{...q,loose:[]}),small=clearing(eye,[q.h,q.r])
      const plain=q.loose.map(b=>({d:b.slice(0,3).map((v,k)=>v-eye[k]),s:b[3]*.6*small(...b)})).filter(b=>b.s>0)
      // The long way round, every block asked for every look: whoever is less open than without the blocks has one in the way, and nobody else has.
      ;[q.h,q.r].forEach((p,w)=>{let n=0;for(const k of [-.45,-.2,.05,.3,.46]){const v=[p[0]-eye[0],p[1]+k*4.16-eye[1],p[2]-eye[2]],l=Math.hypot(...v),d=v.map(c=>c/l);if(plain.some(b=>{const m=dot(b.d,d);return m>0&&m<l-1.2&&dot(b.d,b.d)-m*m<b.s*b.s}))n++}
        const lost=Math.round((bare.who[w].open-got.who[w].open)*5);assert.ok(lost<=n,`scene ${seed}: ${lost} looks lost, ${n} have a block in them`);if(bare.who[w].open===1)assert.equal(lost,n);lost?hidden++:open++})}}
  assert.ok(hidden>20&&open>20,`${hidden} hidden, ${open} open: both have to come up`)})
test('two thousand blocks in the air are read once, not once for every place',()=>{const q=scene(5,2000,90);let reads=0
  q.loose=q.loose.map(([x,y,z,s])=>Object.defineProperty([x,y,z,s],3,{get(){reads++;return s}}));const best=ring(q);assert.ok(best);assert.ok(reads<=2*2000,`${reads} reads of 2000 blocks`)})
test('the same scene gives the same look, and a search does not touch the blocks',()=>{const q=scene(8,900),was=JSON.stringify(q.loose),a=JSON.stringify(ring(q));assert.equal(JSON.stringify(ring(q)),a);assert.equal(JSON.stringify(q.loose),was)
  q.loose.push([q.h[0],q.h[1],q.h[2]+3,2]);ring(q);assert.equal(q.loose.length,901)})
