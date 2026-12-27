// A power works everywhere you can stand or fly, not only in town.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {WELL} from './well.law.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),unit=a=>a.map(v=>v/len(a)),calm={move:[0,0,0]}
const at=(me,foe=[0,160,30])=>{const a=arena({seed:7,minds:[null,null],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,pours:true});[me,foe].forEach((x,i)=>{const f=a.s.f[i];f.x=[...x];f.p=[0,0,0];f.v=[0,0,0];f.charge=4e7});return a}
const here={'in town':[0,120,-40],'where it failed: 1123 east':[1123,76,-139],'27 km out':[27158,60,-2285],'high over town':[-240,408,-68],'very high':[500,9000,400],'below the ground line of another world':[-8200,-5300,3900]}
for(const [n,me] of Object.entries(here))for(const g of [[1,0,0],[-1,0,0],[0,.4,1],[.3,-.05,-1]])test(`held, ${n}, looking ${g}: it hangs where you look and opens there`,()=>{
  const a=at(me,[me[0]-900,me[1]+5,me[2]+700]),gaze=unit(g);for(let i=0;i<60;i++)a.step([{...calm,placing:true,gaze,...(i?null:{power:'well'})},calm])
  const q=a.s.f[0].star;assert.ok(q,'it hangs');const d=sub(q.at,a.s.f[0].x);assert.ok(len(d)<=WELL.far+1&&len(d)>=4,`${len(d)} m away`);assert.ok(unit(d).every((v,k)=>Math.abs(v-gaze[k])<.05)||me[1]>=3&&q.at[1]<=3.01,`${unit(d).map(v=>v.toFixed(2))}`)
  a.step([calm,calm]);assert.equal(a.s.wells.length,1);assert.ok(len(sub(a.s.wells[0].at,q.at))<2)
})
test('it pulls the one next to it high up too',()=>{const a=at([100,250,0],[160,250,20]);for(let i=0;i<40;i++)a.step([{...calm,placing:true,gaze:[1,0,0],...(i?null:{power:'well'})},calm]);a.step([calm,calm]);const w=a.s.wells[0].at;assert.ok(Math.abs(w[1]-250)<12,`it hangs at ${w[1]}`);let near=1/0;for(let i=0;i<150;i++){a.step([calm,calm]);near=Math.min(near,len(sub(a.s.f[1].x,w)))}assert.ok(near<12,`${near} m`)})
