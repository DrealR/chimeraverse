// While two beams are locked, both bodies stand in the light that comes at them, and whoever is behind gives ground.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
const len=a=>Math.hypot(...a),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mid=(a,q)=>[...a].sort((x,y)=>x-y)[Math.floor(q*(a.length-1))]
function watch(seed,contest){
  const g=games({seed,many:30,show:true,own:{name:'Reemy'},mediumRevision:1,contest}),first=new Map(),off=[],behind=[]
  for(let k=0;k<26*120&&!g.result;k++){g.step();const s=g.s
    for(const q of s.seams){const F=q.fight,S=q.it.s;if(!F||S.over)continue
      const on=S.lean.filter(l=>l.on&&s.f[l.id].seam===q);if(on.length<2)continue
      if(!first.has(q))first.set(q,k);if(k-first.get(q)<60)continue
      for(const l of on){const f=s.f[l.id],w=S.at.map((v,i)=>v-f.x[i]),L=len(w);if(f.down>0||L<4||len(f.v)>40)continue
        const n=w.map(v=>v/L);off.push(Math.acos(Math.max(-1,Math.min(1,dot(f.face,n))))*180/Math.PI)
        if((l.side?F.lead:-F.lead)>.08)behind.push(-dot(f.v,n))}}}
  return {contest:g.contest,off,behind}
}
const runs=[2,3].map(seed=>watch(seed,2)),off=runs.flatMap(r=>r.off),behind=runs.flatMap(r=>r.behind)
test('nobody turns away from a locked beam, whoever else comes near',()=>{
  assert.ok(off.length>300,`only ${off.length} looks`);assert.ok(mid(off,.5)<4,`half ${mid(off,.5)}`);assert.ok(mid(off,.95)<12,`95 of 100 ${mid(off,.95)}`)})
test('whoever is behind is pushed back along the beam',()=>{
  assert.ok(behind.length>60,`only ${behind.length} looks`);assert.ok(mid(behind,.5)>2,`half ${mid(behind,.5)} m/s`);assert.ok(mid(behind,.95)<30,`fastest ${mid(behind,.95)} m/s`)})
test('a match recorded before this keeps its own rule',()=>{const old=watch(3,1);assert.equal(old.contest,1);assert.equal(runs[0].contest,2)
  assert.ok(mid(old.off,.5)>20,`the ruler must see the old fault, saw ${mid(old.off,.5)}`)})
// Keeping a direction held cannot release an active beam contest.
test('nobody walks out of a clash that is still going on',async()=>{
  const {games:G}=await import('../games/games.mjs'),L=v=>Math.hypot(...v)
  let seen=0,empty=0,fast=0,quit=0
  for(const seed of [2,3]){
    const g=G({seed,many:30,show:true,own:{name:'Reemy'},mediumRevision:1,contest:2}),since=new Map(),was=new Map()
    for(let t=0;t<14*120;t++){
      g.step();const s=g.a.s
      for(const [f,q] of was)if(f.seam!==q&&!q.it.s.over&&!(f.down>0)&&!f.out&&!f.heldBy.length)quit++ // left with both feet on the ground, while the light still stood
      was.clear()
      for(const q of s.seams){if(q.it.s.over)continue
        const on=s.f.filter(f=>f.seam===q);if(!since.has(q)){since.set(q,t);seen++}
        for(const f of on){was.set(f,q);if(f.mine!==q){f.mine=q;f.from=t}}
        if(new Set(on.map(f=>q.it.s.lean.find(l=>l.id===f.i).side)).size<2)empty++
        for(const f of on)if(t-f.from>72&&!(f.down>0)&&L(f.v)>60)fast++}
    }
  }
  assert.ok(seen>=4,`only ${seen} clashes seen`);assert.equal(quit,0,'let go of a live clash for free');assert.equal(empty,0,'the light stood with one side empty');assert.equal(fast,0,'still flying .6 s after the beams locked')
})
