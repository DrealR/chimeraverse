// The long way down: the fall is the blow, both are hit, and it can be broken.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP} from './arena.mjs'
import {landing,SOFT,TOP} from './dive.mjs'
const on=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0),down={move:[0,-1,0],boost:true}
function drop(from,{struggle=false,seed=5,x=0,z=0}={}){
  const a=arena({seed,minds:[false,false],whole:true,might:true,grabs:true,dives:true}),s=a.s,[f,o]=s.f,put=(q,p)=>{q.x=p;q.p=[0,0,0];q.v=[0,0,0]}
  put(f,[x,from,z]);put(o,[x+2.5,from,z]);const A=on(o),B=on(f);let hit=null,held=0,slip=null,shock=0
  for(let i=0;i<120*6&&!hit;i++){a.step([f.hold?down:{move:[0,0,0],grab:i<30,target:1},struggle&&o.heldBy.length?{move:[0,1,0],boost:true}:{move:[0,0,0]}]);if(f.hold)held=i*STEP;for(const e of s.events){if(e.type==='dive')hit=e;if(e.type==='slip'&&!slip)slip={why:e.why,y:f.x[1]}}}
  shock=s.shocks.length?Math.max(...s.shocks.map(q=>q.energy)):0
  return {hit,held,slip,lost:A-on(o),mine:B-on(f),shock,s,down:o.down}
}
test('the ground gives back what the fall carried',()=>{
  const high=drop(240),low=drop(40);assert(high.hit,'a dive from high up lands');assert.equal(high.hit.by,0);assert.equal(high.hit.to,1)
  assert(high.hit.speed>200);assert(high.lost>=12,`it hurts: ${high.lost}`);assert(high.shock>5e5);assert(low.lost<high.lost,`${low.lost} < ${high.lost}`)
})
test('whoever holds is hit too, and less',()=>{const d=drop(240);assert(d.mine>0);assert(d.mine<d.lost,`${d.mine} < ${d.lost}`)})
test('one dive never ends a round',()=>{for(const seed of [1,2,3,4,5,6])for(const [x,z] of [[0,0],[50,-20],[-40,-46]]){const d=drop(280,{seed,x,z});assert(!d.s.f[1].out&&d.s.phase==='fight');assert(d.lost<90,String(d.lost))}})
test('pulling away breaks the hold sooner',()=>{const calm=drop(120),wild=drop(120,{struggle:true});assert(!wild.hit||wild.hit.speed<calm.hit.speed,'fighting it takes the speed out of it, or ends it')})
test('a soft landing hurts nobody',()=>{assert.equal(landing({fell:SOFT,energy:1e9,bite:1}),null);assert.equal(landing({fell:300,energy:0,bite:1}),null);assert(landing({fell:300,energy:1e12,bite:1}).held.length<=TOP)})
test('two machines take each other the long way down by themselves, both of them',()=>{
  let n=[0,0],t=0;for(const seed of [1,2,3,4]){const a=arena({seed,minds:[true,true],whole:true,might:true,grabs:true,dives:true});for(let i=0;i<120*60;i++){a.step();t+=STEP;for(const e of a.s.events)if(e.type==='dive')n[e.by]++}}
  assert(n[0]>=2&&n[1]>=2,`dives in four minutes: ${n}`)
})
test('a fight that did not ask for it is the same fight as before',()=>{const run=o=>{const a=arena({seed:9,minds:[true,true],whole:true,might:true,...o});for(let i=0;i<1200;i++)a.step();return a.print()};assert.equal(run({}),run({dives:false}))})
