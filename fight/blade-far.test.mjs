// Your own blade comes home from any distance, while you move. A stranger's blade still has a far.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {FAR} from './drops.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,i)=>x-b[i]),idle={move:[0,0,0]}
const open=()=>arena({seed:5,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,city:'sky'})
const away=(a,i,far)=>{const D=a.arms(),t=D.things[i],f=a.s.f[0];D.part(t,[0,1,0],1,'hit',i);t.x=[f.x[0]+far,f.x[1],f.x[2]];t.v=[0,0,0];return t}
const fly=(a,secs,call)=>{let n=0;for(;n<secs*120;n++){const f=a.s.f[0];f.charge=4e7;a.step([{...idle,move:[0,0,1],...(call(a)??{})},idle]);if(a.arms().armed(f))break}return n/120}
for(const far of [250,600,3000])test(`your blade comes back from ${far} m while you fly on`,()=>{
  const a=open(),t=away(a,0,far);assert(!a.arms().armed(a.s.f[0]),'the hand is empty');assert.equal(a.arms().best(a.s.f[0]),0,'the hand knows what is its own')
  const took=fly(a,4,()=>({call:0}));assert(a.arms().armed(a.s.f[0]),'it is in the hand');assert.equal(t.by,0);assert(took<3,'in '+took+' s')
})
test('a stranger blade beyond FAR stays out of reach, and yours comes before a nearer one',()=>{
  const a=open();away(a,0,600);const o=away(a,1,FAR+50);assert.equal(a.arms().best(a.s.f[0]),0)
  o.x=[a.s.f[0].x[0]+30,a.s.f[0].x[1],a.s.f[0].x[2]];assert.equal(a.arms().best(a.s.f[0]),0,'your own first')
  const b=open();away(b,0,20).by=1;const p=away(b,1,FAR+50);p.x=[b.s.f[0].x[0]+FAR+50,b.s.f[0].x[1],b.s.f[0].x[2]];assert.equal(b.arms().best(b.s.f[0]),-1)
})
