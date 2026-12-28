// Field replay and integration. Reuse the independent Planet Tour #7 fixture for the arena itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games.mjs'
import {mediumOf} from '../tour.law.mjs'
import {still} from '../../arena.mjs'
const field=(town,mediumRevision=1)=>games({seed:422,town,many:30,show:true,contest:1,routing:1,mediumRevision,place:4,own:{name:'Reemy'}})
test('one downed body and one beam feel the actual city, including the same water on Spark and Breakwater',()=>{
 const ways=new Map()
 for(const town of ['bell','spark','lantern','breakwater']){
   const g=field(town),m=mediumOf(town,{district:true}),f=g.s.f[2]
   assert.equal(g.s.grid.town,town);assert.equal(g.medium.key,town)
   const sea=g.a.sea()
   let water
   scan:for(let r=40;r<=1080;r+=20)for(let k=-r;k<=r;k+=20){
     for(const [x,z] of [[k,r],[k,-r],[-r,k],[r,k]])if(sea.open(x,z)){water=[x,-5,z];break scan}
   }
   assert.ok(water,'open water on '+town)
   const b={by:2,energy:1e7,big:1}
   assert.ok(sea.beam(b,water,15))
   assert.ok(Math.abs(b.energy/1e7-Math.exp(-15/m.beamFades))<1e-9)
   f.down=2;f.x=[0,510,0];f.p=[0,0,0];f.v=[0,0,0]
   g.a.step(g.s.f.map(()=>still))
   ways.set(town,{v:f.v[1],beam:b.energy})
 }
 const [b,s,l,p]=['bell','spark','lantern','breakwater'].map(key=>ways.get(key))
 assert.ok(l.v<s.v&&s.v<b.v&&b.v<0,JSON.stringify([...ways]))
 assert.ok(b.beam>l.beam)
 assert.deepEqual(p,s)
 console.log('# physical samples',JSON.stringify([...ways]))
})
