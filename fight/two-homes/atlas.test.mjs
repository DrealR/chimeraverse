import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP} from './law.mjs'
import {continueDay,pageCheck} from './book.mjs'
import {ports,signal} from './atlas.mjs'
import {course} from './helm.mjs'
import {fronts,whereNext} from './fronts.mjs'
const start=(atlas=true)=>createMatch({seed:405,sky:405,forever:true,atlas,seat:0})
const again=m=>{
 const page=m.book.save(),r=continueDay(createMatch,page,405)
 assert.equal(r.book.save()===page,true,'reopened the exact page at '+m.s.time)
 return r
}
const climb=(m,index)=>{
 const f=m.s.fighters[m.seat]
 m.step({seat:m.seat,course:index})
 assert.equal(m.s.stats.day.routes.aim[f.i],index)
 for(let k=0;k<4800&&f.state==='up'&&f.charge<37e6;k++)m.step({seat:f.i,gather:true})
 for(let k=0;k<2400&&f.state==='up'&&f.zone==='planet';k++)m.step({seat:f.i,launchSolo:true})
 assert.equal(f.zone,'space')
 assert.equal(f.destPlanet,index)
 assert.equal(m.s.stats.day.routes.aim[f.i],-1)
 again(m)
 for(let k=0;k<8900&&f.state==='up'&&f.zone==='space';k++)m.step({seat:f.i})
 return f
}
test('five surveyed shores keep the old addresses, two allegiances and a clear dive',()=>{
 const m=start(),{s}=m
 assert.deepEqual(ports.slice(0,5).map(p=>p.key),['spark','lantern','cinder','saffron','mothwake'])
 assert.deepEqual(s.planets.map(p=>p.key),ports.map(p=>p.key))
 assert.deepEqual(s.planets.slice(0,5).map(p=>s.fighters.filter(f=>f.planet===p.index).length),[10,10,6,2,2])
 assert.equal(new Set(s.fighters.map(f=>f.side)).size,2)
 assert.equal(new Set(s.planets.map(p=>p.gravity)).size,s.planets.length)
 let nearest=Infinity
 for(let k=0;k<=8192;k++)for(const lat of [-50,0,50]){
   const x=s.arch.sample(k/8192,lat,-40)
   for(const p of s.planets)nearest=Math.min(nearest,Math.hypot(...x.map((v,i)=>v-p.at[i]))-p.R)
 }
 assert.ok(nearest>=8-.00001,'clearance '+nearest)
 assert.equal(m.discover(),false)
 assert.throws(()=>m.step({seat:0,course:ports.length}),/invalid course/)
 assert.throws(()=>m.step({seat:0,course:'3'}),/invalid course/)
 assert.throws(()=>m.step({seat:-1,course:2}),/invalid course/)
})
test('surveying an old three-world day in flight keeps its human, cargo, clock, minds and balance',()=>{
 const m=start(false)
 for(let k=0;k<4200&&!m.s.fighters.some(f=>f.zone==='space');k++)m.step({seat:0,gather:true})
 assert.ok(m.s.fighters.some(f=>f.zone==='space'))
 const before=m.book.save(),b=again(m),s=b.s,me=s.fighters[0],roster=s.fighters.map(f=>[f.name,f.side,f.planet,f.destPlanet,f.u,f.state,f.charge,JSON.stringify(f.carry)])
 assert.equal(b.discover(),true)
 assert.equal(s.tick,m.s.tick)
 assert.equal(s.fighters[b.seat],me)
 assert.deepEqual(s.fighters.map(f=>[f.name,f.side,f.planet,f.destPlanet,f.u,f.state,f.charge,JSON.stringify(f.carry)]),roster)
 assert.equal(b.discover(),false)
 assert.equal(s.planets.length,ports.length)
 const b2=again(b)
 for(let k=0;k<860;k++){const hand={seat:0,gather:k%2===0};b.step(hand);b2.step(hand)}
 assert.equal(b2.stateHash(),b.stateHash())
 assert.equal(b2.book.save()===b.book.save(),true)
 assert.ok(b.audit().lightErrJ<1)
 assert.equal(continueDay(createMatch,before,405).s.planets.length,3)
})
test('a repaired checksum cannot change a shore or point at a nonexistent berth',()=>{
 const text=start().book.save()
 for(const change of [
   r=>r.now.stats.day.routes.keys.reverse(),
   r=>r.planets[3].spec.top[0]+=30,
   r=>r.now.stats.day.routes.aim[0]=45,
   r=>r.now.stats.day.routes.signals[0]=1,
   r=>r.people[0].destPlanet=99,
 ]){
  const {check,...r}=JSON.parse(text)
  change(r)
  assert.throws(()=>continueDay(createMatch,JSON.stringify({...r,check:pageCheck(r)}),405))
 }
})
test('a single pilot reaches both outer shores by paid flight, save by save',()=>{
 const m=start()
 for(const index of [3,4]){
   const f=climb(m,index)
   assert.equal(f.state,'up')
   assert.equal(f.planet,index)
   assert.equal(f.zone,'planet')
   assert.ok(m.s.time>10&&m.s.time<120)
   const a=m.audit()
   assert.ok(a.lightErrJ<1&&a.stoneErrKg<.00001&&a.metalErrKg<.00001)
   again(m)
 }
 assert.ok(m.tape.find(a=>JSON.stringify(a).includes('course')))
})
test('a stranded pilot can send one daylight signal and ride a paid lantern back on the same seat',()=>{
 const m=start(),s=m.s,f=s.fighters[0],day=s.stats.day
 for(const index of [3,4])climb(m,index)
 m.step({seat:0,course:2})
 for(let k=0;k<4800&&f.state==='up'&&f.charge<37e6;k++)m.step({seat:0,gather:true})
 for(let k=0;k<2400&&f.state==='up'&&f.zone==='planet';k++)m.step({seat:0,launchSolo:true})
 assert.equal(f.planet,4)
 assert.equal(f.state,'down')
 assert.equal(day.phase,'Morning')
 const first=s.time,seen=new Set()
 let count=0,marked=0,outbound=0
 assert.equal(fronts(s).shore,4)
 for(let k=0;k<240/STEP&&f.state!=='up';k++){
   if(k===530)assert.equal(signal(s,f),'Call')
   m.step({seat:0,grab:k===530||k===535})
   const a=day.arks[0]
   if(k===530){
     const v=fronts(s)
     assert.equal(v.rescue.state,'Sent')
     assert.equal(v.rescue.star,null)
     assert.match(whereNext(v),/4\.9 \/ 16 MJ/)
     assert.match(course(s,f).tip,/4\.9 \/ 16 MJ/)
   }
   if(f.state==='down'&&a.target===f.i&&a.zone==='space'&&k%24===0){
     const v=fronts(s)
     assert.equal(v.rescue.state,'Coming')
     assert.equal(v.rescue.star.u,a.u)
     assert.equal(v.beacon,null)
     assert.equal(v.shore,4)
     assert.equal(course(s,f).title,'Your lantern is coming')
     outbound++
   }
   if(f.carriedBy===-2&&a.zone==='space'&&k%24===0){
     const v=fronts(s)
     assert.equal(v.shore,-1)
     assert.equal(v.rescue,null)
     assert.equal(v.beacon?.u,a.u)
     assert.equal(v.flights.some(p=>p.i===f.i),false)
     assert.equal(whereNext(v),'Lantern ride to '+s.planets[0].name)
     marked++
   }
   for(const e of m.events){
     if(e.type==='signal-sent'&&e.by===0)count++
     if(e.who===0||e.by===0)seen.add(e.type)
   }
   if([530,1190,7910,16060].includes(k))again(m)
 }
 assert.equal(count,1)
 assert.ok(seen.has('lantern-away')&&seen.has('lantern-lift'))
 assert.ok(outbound>1,'the departing lantern can be followed to the pilot')
 assert.ok(marked>1,'the returning lantern keeps the marker between worlds')
 assert.equal(fronts(s).beacon,null)
 assert.equal(fronts(s).shore,0)
 assert.equal(fronts(s).rescue,null)
 assert.equal(signal(s,f),'')
 assert.equal(day.routes.signals[0],null)
 assert.equal(f.state,'up')
 assert.equal(f.planet,0)
 assert.equal(m.seat,0)
 assert.ok(s.time-first>30&&s.time-first<240)
 assert.ok(m.audit().lightErrJ<1)
 again(m)
})
