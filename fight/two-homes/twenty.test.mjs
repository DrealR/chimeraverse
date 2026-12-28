import {soundLoad,goods} from './parcels.mjs'
import {createMatch} from './law.mjs'
import {weightError} from './keeps.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'

// Keep the whole world. The same ten witnesses in both arms can still
// fight and build but cannot take a shift on a carrying team.
function watch(seed,light){
 const m=createMatch({seed,sky:seed,forever:true,atlas:true,seat:-1}),s=m.s
 const a=goods(s),crew=new Set()
 for(const f of s.fighters.slice(20))f.kin={...f.kin,canCarry:false}
 assert.equal(s.fighters.filter(f=>f.kin.canCarry).length,20)
 let brought=0,route=0,stolen=0,group=0
 for(let i=0;i<340*120;i++){
   if(!light)a.traces.length=0
   m.step()
   for(const e of s.stepEvents){
     if(e.type==='home-treasure'){brought++;if(e.crew.length>1)group++}
     if(e.type==='treasure-stolen')stolen++
     if(e.type==='crew-formed'){if(e.follows)route++;for(const id of e.crew)crew.add(id)}
   }
   if(i%120===0)assert.ok(soundLoad(s),'valid cargo in '+seed+' at '+i)
 }
 assert.ok([...crew].every(i=>i<20))
 if(!light)assert.equal(route,0)
 assert.equal(weightError(a),0)
 assert.ok(m.audit().lightErrJ<1)
 assert.equal(a.lots.reduce((v,w)=>v+w.bank[0]+w.bank[1],0),brought)
 return {brought,route,stolen,group}
}
test('twenty hands over ten paired skies bring home more with the light of previous crossings',()=>{
 let withLight=0,without=0,following=0
 for(let seed=401;seed<=410;seed++){
   const base=watch(seed,false),lit=watch(seed,true)
   without+=base.brought;withLight+=lit.brought;following+=lit.route
   console.log('report',seed,base.brought,lit.brought,lit.route,lit.stolen,lit.group)
 }
 console.log('finish',without,withLight,following)
 assert.ok(following>0&&withLight>without)
})
