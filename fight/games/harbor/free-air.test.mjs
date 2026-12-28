import test from 'node:test'
import assert from 'node:assert/strict'
import {freeInFlight} from './free-air.mjs'
import {arena,wear} from '../../arena.mjs'
import {makePerson} from '../../person.mjs'
import {SLOTS} from '../../flesh/body.mjs'
import {BONE} from '../../flesh/rig.mjs'
import {can_carve} from './curve-rule/laws.mjs'

test('flight in an open stance takes the same speed floor as a bank',()=>{
 for(let i=0;i<256;i++)for(let k=0;k<256;k++)assert.equal(can_carve(i,k),Number(i>=12&&!k))
 for(const stance of [{guard:0},{guard:-1,gather:true}]){
   const f={v:[12,0,0],...stance}
   assert.equal(freeInFlight(f),true)
   assert.equal(freeInFlight(f,true),false)
   assert.equal(freeInFlight({...f,v:[11.999,0,0]}),false)
   assert.equal(freeInFlight({...f,v:[0,Infinity,0]}),false)
   for(const field of ['out','onFoot','swim','down','knock','grip','hold','act','step','upFrozen','draw','seam','charging'])
      assert.equal(freeInFlight({...f,[field]:true}),false,field)
   for(const a of [{within:0},{heldBy:[0]},{fist:{move:1}},{fist:{dodge:true}},{fist:{rush:1}},{fist:{reel:1}}])
      assert.equal(freeInFlight({...f,...a}),false)
 }
 assert.equal(freeInFlight({guard:-1,v:[42,0,0]}),false)
})

// Watch the same body twice. Both readings see all of the same fight steps.
test('a fast mid-air guard moves between beats, with the same impact clock',()=>{
 const a=arena({seed:12,minds:[false,false]}),s=a.s,f=s.f[0]
 const bodies=[false,true].map(airborne=>makePerson(0,wear(),{airborne,grip:true,kind:'reemy'}))
 let last=null,still=[0,0],changed=0
 for(let t=1;t<=120;t++){
   a.step()
   Object.assign(f,{x:[t/4,90,.2],onFoot:false,guard:t/120,v:[30,0,0],within:-1,face:[1,0,0]})
   const before=[...f.x,...f.v,...f.face,f.guard]
   const sample=bodies.map(p=>{
      p.follow(s,0,null)
      if(t%4)return
      p.draw(null,f,f.x,{time:s.time,dt:1/30,foe:s.f[1]})
      const q=p.rig.bones
      return ['pelvis','chest','head','wristA','wristB','kneeA','kneeB','ankleA','ankleB'].flatMap(j=>Array.from(q.slice(SLOTS[j]*BONE,SLOTS[j]*BONE+3)))
   })
   assert.deepEqual([...f.x,...f.v,...f.face,f.guard],before)
   assert.deepEqual(bodies[0].clock,bodies[1].clock)
   if(t%4)continue
   if(last)for(let j=0;j<2;j++)if(sample[j].every((v,k)=>v===last[j][k]))still[j]++
   if(sample[0].some((v,k)=>v!==sample[1][k]))changed++
   last=sample
 }
 assert.ok(still[0]>0&&changed>0,JSON.stringify({still,changed}))
 assert.ok(still[1]<still[0],JSON.stringify({still,changed}))
})
