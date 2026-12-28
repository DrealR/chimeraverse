// Mei · no teleport or injected charge. Use the same yardWalk as the page.
import {yardWalk} from './walk.mjs'
import {createMatch} from './law.mjs'
import {goods,inHand,closest,soundLoad} from './parcels.mjs'
import {course,quickActions} from './helm.mjs'
import {groundHeightAt} from './spec.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'

function crossing(aim,{boost=true,interrupt=false}={}){
 const seed=405,m=createMatch({seed,sky:seed,forever:true,atlas:true,seat:0}),s=m.s,f=s.fighters[0]
 const a=goods(s),w=a.lots[aim],step=yardWalk()
 let approach=false,within=false,crew=null,order=-1000,delivered=false,checkedSpace=false
 for(let i=0;i<120*120;i++){
   let cmd={}
   const load=inHand(a,0)
   if(i===0)cmd.course=aim
   else if(i===1)cmd.cargo='take'
   else if(f.state!=='up')break
   else if(f.zone==='space'){
     cmd.boost=boost
     if(load&&!checkedSpace){
       const q=course(s,f)
       assert.equal(q.pack,'Drop')
       assert.ok(!quickActions(s,f,q).includes('hurl'))
       cmd.cargo='throw'
     }
   }else if(f.planet===aim&&!load){
     const q=closest(s,f,groundHeightAt)
     if(!q||q.w!==w)break
     if(!step.on&&i-order>=60){
       order=i;cmd.cargo='take'
       if(q.gap<=8)within=true
     }
   }else if(f.planet===0&&load){
     if(!step.on)cmd.cargo='take'
   }else if(f.zone==='planet')cmd=f.charge<(f.planet===0?35e6:32e6)?{gather:true}:{launch:true}
   const input=step.steer(s,f,{...cmd,move:[0,0,0]},'fly')
   if(step.on&&f.planet===aim&&!load){
     assert.ok(Math.hypot(...input.move)>0)
     approach=true
     if(interrupt){
       const move=[-1,0,0]
       assert.deepEqual(step.steer(s,f,{move},'fly').move,[-1,0,0])
       assert.equal(step.on,false)
       assert.equal(w.bank[0],0)
       return {approach}
     }
   }
   m.step(input)
   if(cmd.cargo==='throw'){
     assert.equal(inHand(a,0),w)
     checkedSpace=true
   }
   for(const e of s.stepEvents){
     if(e.type==='treasure-lifted'&&e.by===0){
       assert.ok(within,'only a second, close-up press lifts')
       assert.equal(e.origin,aim)
       crew=e.crew
     }
     if(e.type==='home-treasure'&&e.by===0&&e.origin===aim){
       assert.equal(f.planet,0)
       assert.deepEqual(e.crew,crew)
       delivered=true
     }
   }
   if(i%120===0)assert.ok(soundLoad(s))
   if(delivered||w.bank[0])break
 }
 assert.ok(soundLoad(s))
 return {approach,within,crew,delivered,checkedSpace,bank:w.bank[0]}
}

test('a pilot can break away from an approach at the first step',()=>{
 assert.ok(crossing(3,{interrupt:true}).approach)
})
test('fresh water comes back in the calling pilot’s hands',()=>{
 const q=crossing(3)
 assert.deepEqual(q,{approach:true,within:true,crew:[0],delivered:true,checkedSpace:true,bank:1})
})
test('four share the heart. The same route with a different crossing can be lost',()=>{
 const rushed=crossing(4),patient=crossing(4,{boost:false})
 assert.equal(rushed.crew.length,4)
 assert.equal(rushed.delivered,false)
 assert.equal(rushed.bank,0)
 assert.ok(patient.approach&&patient.within&&patient.checkedSpace,JSON.stringify(patient))
 assert.equal(patient.crew[0],0)
 assert.equal(new Set(patient.crew).size,4)
 assert.ok(patient.delivered)
 assert.equal(patient.bank,1)
})
