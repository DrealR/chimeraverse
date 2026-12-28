import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFolk} from './law.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'
// Who walks gets somewhere. A minute-long look at one street: somebody who means to walk and has not come half a metre in twenty seconds is walking on the spot.
export function onTheSpot(town,seed,seconds=300){
 const folk=makeFolk({town,seed}),P=folk.S.people,s={time:0,tick:0,events:[],beams:[],dirty:new Set(),loose:{n:0,x:[],v:[]},f:[]},at=P.map(p=>({x:p.x,z:p.z,t:0})),stuck=new Set()
 let closest=9
 for(let i=1;i<=seconds*120;i++){s.tick=i;s.time=i/120;folk.tick(s);if(i%120)continue
  P.forEach((p,k)=>{const a=at[k],walks=p.path.length>0
   if(p.inside||!walks||Math.hypot(p.x-a.x,p.z-a.z)>=.5){a.x=p.x;a.z=p.z;a.t=s.time;return}
   if(s.time-a.t>=20)stuck.add(p.name)})
  for(const p of P)for(const o of P)if(p.i<o.i&&!p.inside&&!o.inside)closest=Math.min(closest,Math.hypot(p.x-o.x,p.z-o.z))}
 return {stuck:[...stuck],closest,where:P.map(p=>[p.x,p.z])}}
const near=w=>{const t=makeTown(w);return t.near??t}
test('Given an ordinary street, When somebody stands in the way, Then whoever walks goes round them: nobody walks on the spot',()=>{
 for(const w of worlds.slice(0,3)){const town=near(w);for(const seed of [81,7,3,12,40])assert.deepEqual(onTheSpot(town,seed).stuck,[],w.key+' seed '+seed)}})
test('Given the same street twice, When five minutes go by, Then everybody stands in the same place, bit for bit',()=>{
 const town=near(worlds[0]);assert.deepEqual(onTheSpot(town,81).where,onTheSpot(town,81).where)})
