import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP,BEAM_COST} from './law.mjs'
import {bell,DAY,bearing,sail,reached,progress,homeSide,homeSlot} from './sky.mjs'
import {receive,recover,putAboard,tagMine,weight,settle,scatter} from './cargo.mjs'
import {continueDay,pageCheck} from './book.mjs'
import {shelf} from './shelf.mjs'
import {course,quickActions} from './helm.mjs'
const start=(seat=-1)=>createMatch({seed:405,sky:405,seat,forever:true})
function balance(m){
  const a=m.audit()
  assert.ok(a.lightErrJ<1&&a.minPoolJ>=-1e-6&&a.stoneErrKg<1e-6&&a.metalErrKg<1e-6)
  for(const q of m.s.stats.day.arks){
    assert.ok(Math.abs(q.lightIn-q.outJ-q.charge)<.001)
    assert.ok(!q.built||q.metalKg===156&&q.stoneKg===108)
  }
}
test('one crossing, two homes, thirty individual hands, only their own crew takes wishes',()=>{
  const m=start(29),s=m.s
  assert.deepEqual(s.planets.map(p=>p.spec.key),['spark','lantern','cinder'])
  assert.deepEqual(s.planets.map(p=>p.worldIndex),[0,1,2])
  assert.deepEqual(s.planets.map(p=>p.gravity),[1,1.2,1.32])
  assert.deepEqual(s.planets.map(p=>s.fighters.filter(f=>f.planet===p.index).length),[10,10,10])
  assert.ok(Math.hypot(...s.arch.sample(.5).map((x,k)=>x-s.planets[2].top[k]))<40)
  for(const f of s.fighters){
    assert.equal(s.sides[homeSide(f.i)].roster[homeSlot(f.i)].id,f.i)
    assert.ok(course(s,f).title)
  }
  assert.throws(()=>m.step({wish:{id:22,job:'guard'}}),/crew wish/)
  assert.doesNotThrow(()=>m.step({wish:{id:10,job:'guard'}}))
  assert.throws(()=>start(30),/seat/)
  assert.throws(()=>createMatch({seat:20}),/seat/)
  assert.equal(createMatch({sky:405}).s.fighters.length,20)
  balance(m)
})
test('a pilot born on Lantern Reach can close and return from the edge of the roster',()=>{
  let file=null
  const load=()=>shelf(405,()=>({getItem:()=>file,setItem:(key,value)=>{file=value}}))
  const m=start(29),a=load()
  a.open(createMatch)
  m.run(.16,()=>({seat:29,gather:true}))
  assert.ok(a.keep(m,{day:1,base:405,born:1,first:29,route:'fly'},true))
  const resumed=load().open(createMatch)
  assert.equal(resumed.match.seat,29)
  assert.equal(resumed.match.book.save(),m.book.save())
  assert.equal(resumed.pilot.born,1)
})
test('both crews finish both legs without overshooting or showing a half-complete launch',()=>{
  for(const [from,to] of [[0,1],[1,0],[0,2],[2,0],[1,2],[2,1]]){
    const f={planet:from,destPlanet:to,u:from===2?.5:from},dir=bearing(f)
    assert.equal(progress(f),0)
    for(let n=0;n<34&&!reached(f);n++){
      const last=progress(f)
      f.u=sail(f,dir,.031)
      assert.ok(progress(f)>last)
    }
    assert.ok(reached(f)&&progress(f)>.998)
  }
  assert.deepEqual([0,89,90,299,300,479,480,DAY-STEP,DAY].map(t=>bell(t).name),
    ['Morning','Morning','Noon','Noon','Evening','Evening','Night','Night','Morning'])
})
test('a mixed load split with a ship brings home only the imported fraction, once',()=>{
  const m=start(),s=m.s,d=s.stats.day,p=s.planets[0],sh={}
  const f=s.fighters[0]
  tagMine(d,0,{kind:'stone',stoneKg:216,metalKg:0})
  putAboard(d,f,sh,130,54)
  assert.deepEqual(sh.fromCinder,{metalKg:0,stoneKg:54})
  assert.equal(weight(d.source[0]),162)
  p.stockpile.stoneKg=800
  receive(s,p,0,d.source[0],0,()=>{})
  assert.equal(d.shipped[0],162)
  assert.equal(p.stockpile.stoneKg,692)
  assert.equal(d.arks[0].built,false)
  receive(s,p,0,d.source[0],0,()=>{})
  assert.equal(d.shipped[0],162)
  assert.equal(p.stockpile.stoneKg,692)
  receive(s,p,0,sh.fromCinder,0,()=>{})
  assert.equal(d.shipped[0],216)
  assert.equal(weight(sh.fromCinder),0)
})
test('a stranded load has one position and one next owner, including a thief',()=>{
  const m=start(),s=m.s,f=s.fighters[0],d=s.stats.day
  const q={side:1,from:{stoneKg:0,metalKg:20},localPos:[...f.localPos],zone:'planet',planet:1,metalKg:20,stoneKg:0}
  d.fall.push(q)
  s.wreckage.metalKg=20
  assert.equal(recover(s,f,()=>{}),false)
  q.planet=f.planet;q.localPos[0]+=7
  assert.equal(recover(s,f,()=>{}),false)
  q.localPos[0]-=2
  const events=[]
  assert.ok(recover(s,f,(kind,e)=>events.push(e)))
  assert.equal(recover(s,f,()=>{}),false)
  assert.equal(events[0].stolen,true)
  assert.equal(weight(d.source[0]),20)
  assert.equal(s.wreckage.metalKg,0)
  assert.equal(f.carry.metalKg,20)
})

for(const zone of ['planet','space'])test('Grab in '+zone+' takes a loose load, turns home and leaves no second copy',()=>{
  const m=start(0),s=m.s,f=s.fighters[0],d=s.stats.day,p=s.planets[2]
  if(zone==='space'){
    Object.assign(f,{zone,u:.262,u0:.262,spaceLat:22,spaceAlt:11,destPlanet:2,crossStartedAt:0})
    s.arch.sample(f.u,f.spaceLat,f.spaceAlt,f.worldPos)
  }else{
    // Outside every mining radius. A mining action used to mask the missed grab.
    f.localPos[1]+=32;f.worldPos[1]+=32
  }
  const n=p.nodes.find(q=>q.metalKg>0),metalKg=n.metalKg
  p.groundMetalKg-=metalKg;n.mined=true;s.wreckage.metalKg+=metalKg
  d.fall.push({zone,side:1,planet:f.planet,localPos:[...f.localPos],at:[...f.worldPos],u:f.u,spaceLat:f.spaceLat,spaceAlt:f.spaceAlt,stoneKg:0,metalKg,from:{stoneKg:0,metalKg}})
  assert.equal(course(s,f).act,'fetch')
  m.step({seat:0,grab:true})
  assert.equal(f.carry.metalKg,metalKg);assert.equal(d.source[0].metalKg,metalKg)
  assert.equal(d.fall.length,0);assert.equal(s.wreckage.metalKg,0)
  assert.equal(s.stepEvents.find(e=>e.type==='picked-up').stolen,true)
  if(zone==='space')assert.equal(f.destPlanet,0)
  m.step({seat:0,grab:true})
  assert.equal(s.stepEvents.some(e=>e.type==='picked-up'),false)
  balance(m)
})

test('a damaged day cannot turn an empty hand into a shipment, an unpaid lantern or an extra passenger',()=>{
 const m=start(11),page=m.book.save()
 for(const breakIt of [
   d=>d.number++,d=>d.phase='Night',d=>d.claim[1]=11,d=>d.pace[0]=301,
   d=>d.source[11]={stoneKg:0,metalKg:40},d=>d.arks[0].built=true,
   d=>d.arks[0].lightIn=10e6,d=>d.arks[1].carryingBody=7,
   d=>d.fall.push({side:0,at:[1,2,0],zone:'planet',planet:1,localPos:[0,0,0],from:null,stoneKg:60,metalKg:0})
 ]){
   const {check,...saved}=JSON.parse(page)
   breakIt(saved.now.stats.day)
   const replaced=JSON.stringify({...saved,check:pageCheck(saved)})
   assert.throws(()=>continueDay(createMatch,replaced,405),/Cannot reopen/)
 }
 assert.equal(continueDay(createMatch,page,405).book.save(),page)
})

test('a crate falls faster in heavier gravity and remains in the wreckage account until collected',()=>{
 const m=start(),s=m.s,d=s.stats.day
 const sh={zone:'planet',localPos:[0,85,0],worldPos:[0,85,0],u:0,side:0}
 s.wreckage.stoneKg+=20;s.planets[0].groundStoneKg-=20
 for(const i of [0,2]){
   scatter(d,{...sh,planet:i},{stoneKg:10,metalKg:0},null)
 }
 settle(d,s.planets,.125,()=>5,10)
 const [a,b]=d.fall
 assert.ok(85>a.localPos[1]&&a.localPos[1]>b.localPos[1])
 assert.equal(b.at[1],s.planets[2].top[1]+b.localPos[1])
 for(let i=0;i<40;i++)settle(d,s.planets,.125,()=>5,10)
 assert.equal(a.localPos[1],5);assert.equal(b.localPos[1],5)
 assert.equal(s.wreckage.stoneKg,20)
 balance(m)
})

test('a rescued pilot sees the flight and the remaining distance to the heart',()=>{
  const s=start(29).s,f=s.fighters[29],a=s.stats.day.arks[1]
  Object.assign(f,{zone:'space',state:'carried',carriedBy:-3})
  Object.assign(a,{zone:'space',carryingBody:29,planet:2,u:.75})
  const h=course(s,f)
  assert.equal(h.title,'Your lantern has you')
  assert.equal(h.progress,.5)
  assert.match(h.tip,/km to Lantern Reach/)
  assert.equal(h.act,null)
  Object.assign(a,{zone:'planet',planet:1,u:1})
  assert.match(course(s,f).tip,/heart/)
  f.carriedBy=10
  assert.equal(course(s,f).title,s.fighters[10].name+' is carrying you')
})

test('the empty crossing and full hands offer only usable controls',()=>{
  const {s}=start(0),me=s.fighters[0],rival=s.fighters[10]
  Object.assign(me,{zone:'space',u:.22,destPlanet:2,charge:0})
  s.arch.sample(me.u,0,0,me.worldPos)
  for(const charge of [0,1e6,1e6+.01,6e6]){
    me.charge=charge
    const q=course(s,me),keys=quickActions(s,me,q)
    assert.equal(keys.includes('boost'),charge>1e6)
    assert.equal(keys.includes('beam'),charge>=BEAM_COST)
    assert.equal(q.tip.includes('Coasting'),charge<=1e6)
    assert.equal(keys.length,3)
  }
  Object.assign(rival,{zone:'space',worldPos:[...me.worldPos]})
  me.carry.metalKg=55
  const guard=course(s,me)
  assert.equal(guard.act,'guard')
  assert.ok(!quickActions(s,me,guard).some(v=>v==='strike'||v==='beam'))
})

test('a saved trip from the first platform keeps its coordinates and cannot claim both names',()=>{
  const m=start(29),old=JSON.parse(m.book.save())
  const legacy=row=>{row['local']=row.localPos;delete row.localPos}
  old.people.forEach(legacy);old.now.stats.day.arks.forEach(legacy)
  const pack=()=>{const {check,...data}=old;return JSON.stringify({...data,check:pageCheck(data)})}
  const a=continueDay(createMatch,pack(),405)
  assert.deepEqual(m.s.fighters[29].localPos,a.s.fighters[29].localPos)
  assert.deepEqual(m.s.stats.day.arks[1].localPos,a.s.stats.day.arks[1].localPos)
  old.people[0].localPos=[0,0,0]
  assert.throws(()=>continueDay(createMatch,pack(),405),/two positions/)
})

test('a guest follows the rescuing lantern both ways before the crew transfer',()=>{
  for(const i of [0,10]){
    const s=start(i).s,f=s.fighters[i],side=1-f.side,a=s.stats.day.arks[side],dock=s.planets[side],own=s.planets[f.side]
    Object.assign(f,{zone:'planet',planet:2,state:'carried',carriedBy:-2-side})
    Object.assign(a,{built:true,zone:'planet',carryingBody:i,planet:2,u:.5})
    assert.equal(course(s,f).tip,'Leaving '+s.planets[2].name+' for '+dock.name+'.')
    Object.assign(a,{zone:'space',u:side?.75:.25})
    const h=course(s,f)
    assert.ok(h.tip.endsWith('km to '+dock.name))
    assert.equal(h.home,own.name)
    assert.equal(h.progress,.5)
    assert.equal(h.act,null)
    Object.assign(a,{zone:'planet',planet:side,u:side})
    own.heartAlive=false
    assert.match(course(s,f).tip,/bringing you/)
    dock.heartAlive=false
    own.heartAlive=true
    assert.match(course(s,f).tip,/relight/)
    assert.equal(f.side,1-side)
  }
})
