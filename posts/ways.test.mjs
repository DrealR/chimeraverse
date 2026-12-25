// The ways to the town and back, on the road that the game flies: from every world to every place that a post or a home has.
import test from 'node:test'
import assert from 'node:assert/strict'
import {worlds,voyage,height,heart} from '../fight/voyage.mjs'
import {raise,postWorld,lower} from './world.mjs'
import {plan} from './plan.mjs'
import {homePlan} from './homes/home.mjs'
import {HOMES,MAP} from './homes/all.mjs'
import {samples} from './samples.mjs'
const post=worlds.find(w=>w.post),others=worlds.filter(w=>!w.post),places=[...samples.map(s=>[s.name,plan(s.post)]),...Object.values(HOMES).map(w=>[w.name,homePlan(w,{at:MAP[w.id]})])]
const up=w=>[w.top[0],w.top[1]+70,w.top[2]]
test('every home lies on the map, and no two lie in one another',()=>{const at=Object.keys(HOMES).map(id=>{assert.equal(MAP[id]?.length,3,id);return MAP[id]});at.forEach((a,i)=>{for(const b of at.slice(i+1))assert.ok(Math.hypot(...a.map((v,k)=>v-b[k]))>2*postWorld.R+400);for(const w of others)assert.ok(Math.hypot(...a.map((v,k)=>v-(k===1?postWorld.R:0)-w.at[k]))>postWorld.R+w.R+400,w.key)})})
for(const [name,p] of places)test(`there and back again: ${name}`,()=>{
  raise(p);for(const o of others)for(const [a,b] of [[o,post],[post,o]]){const v=voyage(up(a),up(b));let low=1e9,near=1e9,was=null,step=0;for(let i=0;i<=500;i++){const c=v.at(i/500*v.seconds);assert.ok(c.x.every(Number.isFinite));if(was)step=Math.max(step,Math.hypot(...c.x.map((q,k)=>q-was[k])));was=c.x;for(const w of worlds)low=Math.min(low,height(w,c.x));near=Math.min(near,Math.hypot(...c.x.map((q,k)=>q-heart.at[k])))}
    assert.ok(low>50,`${a.key} to ${b.key}: ${low.toFixed(0)} m over the ground`);assert.ok(near>heart.size*1.02,`${a.key} to ${b.key}: ${near.toFixed(0)} m from the light`);assert.ok(step<v.l/20||!v.l)}
  lower()
})
