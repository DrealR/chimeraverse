import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from './law.mjs'
import {pageCheck,continueDay} from './book.mjs'
import {answer,works,minutes,checkSquare,assemble,quarter,REVIEW,CLOSE} from './square.mjs'
import {receive} from './cargo.mjs'

const open=()=>createMatch({seed:405,sky:405,forever:true})
function visitor(m,t,side,kind){m.step({seat:t,vote:{side,kind}})}
function gold(m){
 const a=m.audit()
 assert.ok(a.minPoolJ>=-1e-6&&a.stoneErrKg<1e-6&&a.metalErrKg<1e-6&&a.lightErrJ<.01)
 assert.equal(checkSquare(m.s),true)
}
const second=(s,time)=>{s.time=time;s.tick=120*time;s.stats.day.number=Math.floor(time/600)+1}
test('watchers cannot spend the works of a day, cross homes, or smuggle a new verb into a vote',()=>{
 const m=open(),s=m.s
 for(const vote of [{side:1,kind:'well'},{side:'0',kind:'wall'},{side:-1,kind:'well'},{side:0,kind:'eval'},null])
   assert.throws(()=>m.step({seat:0,vote}),/vote/)
 assert.equal(s.tick,0)
 visitor(m,-1,1,'well')
 m.step()
 assert.deepEqual(m.tape.slice(-2),[[1,-1,{vote:{side:1,kind:'well'}}],[2,-1,null]])
 assert.equal(works(s,1,'well'),null)
})
test('every model has a living witness and an imported cost, including a short day in an old book',()=>{
 const m=open(),s=m.s,d=s.stats.day
 const p=s.planets[0],f=s.fighters[0],t=s.fighters[10]
 Object.assign(f,{planet:0,zone:'planet',state:'up',charge:4e6,localPos:p.heartAt.slice()})
 Object.assign(t,{planet:0,zone:'planet',state:'up',localPos:p.heartAt.slice()})
 const step=t=>{second(s,t);assemble(s,()=>{},n=>n)}
 step(599);step(600)
 const a=minutes(s,0)
 assert.equal(a.cards.find(w=>w.kind==='wall').wait,2)
 assert.equal(a.cards.find(w=>w.kind==='well').wait,2)
 assert.equal(answer(s,10,{side:0,kind:'well'},()=>{}),false)
 assert.equal(answer(s,-1,{side:0,kind:'well'},()=>{}),true)
 assert.equal(a.voters.length,0)
 assert.equal(answer(s,0,{side:0,kind:'wall'},()=>{}),true)
 assert.equal(answer(s,0,{side:0,kind:'wall'},()=>{}),false)
 assert.equal(answer(s,0,{side:0,kind:'well'},()=>{}),true)
 assert.deepEqual(a.voters,[[0,'well']])
 const before=structuredClone(p.stockpile)
 step(600+CLOSE)
 assert.equal(a.choice,'well');assert.equal(a.built,false)
 assert.deepEqual(p.stockpile,before)
 assert.equal(answer(s,0,{side:0,kind:'wall'},()=>{}),false)
 assert.equal(works(s,0,'well'),null)
 assert.ok(!a.built&&a.closed)
 const tag={stoneKg:250,metalKg:310}
 p.stockpile.stoneKg+=250;p.stockpile.metalKg+=310
 receive(s,p,0,tag,0,()=>{})
 step(600+CLOSE+1)
 assert.equal(works(s,0,'well'),null)
 assert.ok(a.built)
 assert.equal(quarter(s,0).ore.stoneKg,250-108-108)
 assert.equal(quarter(s,0).ore.metalKg,310-156-78)
 f.localPos=[12,4,-12];for(let k=1;k<=REVIEW;k++)step(600+CLOSE+1+k)
 assert.ok(works(s,0,'well'))
 assert.ok(f.charge>4e6)
 const b=structuredClone(s.stats.day.quays)
 assert.equal(checkSquare(s),true)
 s.stats.day.quays[0].town.voters.push([0,'well'])
 assert.equal(checkSquare(s),false)
 s.stats.day.quays=b
 quarter(s,0).ore.stoneKg+=1e6
 assert.equal(checkSquare(s),false)
})

test('from a late return to two different public works, a second siege and a new morning',()=>{
 const m=open(),s=m.s,d=s.stats.day
 m.run(614);gold(m)
 const [a,b]=d.quays
 assert.ok(a.town.voters.length===12&&b.town.voters.length<12)
 assert.equal(s.fighters[b.town.cards.find(c=>c.kind==='beacon').who].name,'Pine')
 const before=m.book.save()
 const restore=()=>continueDay(createMatch,before,405)
 const fail=(edit,what=/morning/)=>{
   const {check,...o}=JSON.parse(before)
   edit(o.now.stats.day.quays[0])
   assert.throws(()=>continueDay(createMatch,JSON.stringify({...o,check:pageCheck(o)}),405),what)
 }
 fail(q=>q.town.cards[0].witnesses++)
 fail(q=>q.town.voters.push(q.town.voters[0]))
 fail(q=>q.yesterday.rows[0][1]=614)
 fail(q=>q.town.support='script')
 fail(q=>q.sample.seconds=42)
 fail(q=>q.ore.metalKg=1e7)
 const replay=restore()
 const witness=restore()
 visitor(witness,-1,1,'beacon')
 assert.equal(minutes(witness.s,1).support,'beacon')
 const count=minutes(witness.s,0).voters.length
 const changed=minutes(witness.s,0).voters.find(v=>v[1]==='well')[0]
 visitor(witness,changed,0,'beacon')
 assert.equal(minutes(witness.s,0).voters.length,count)
 assert.equal(minutes(witness.s,0).voters.find(v=>v[0]===changed)[1],'beacon')
 witness.step({seat:-1})
 const returned=continueDay(createMatch,witness.book.save(),405)
 assert.equal(returned.book.save(),witness.book.save())
 for(const day of [m,replay]){
   day.run(22);gold(day)
   assert.equal(minutes(day.s,0).choice,'well')
   assert.equal(minutes(day.s,1).choice,'beacon')
   assert.equal(minutes(day.s,1).voters.length,12)
   assert.equal(works(day.s,1,'beacon'),null)
   assert.equal(quarter(day.s,1).ore.stoneKg,1350)
   day.run(11);gold(day)
   assert.ok(works(day.s,0,'well'))
   assert.ok(works(day.s,1,'beacon'))
 }
 assert.equal(m.book.save(),replay.book.save())
 const saved=[]
 for(let t=0;t<553*120;t++){
   m.step()
   for(const e of m.events)if(e.type==='wish-home')saved.push(s.fighters[e.who].name)
 }
 assert.deepEqual(saved,['Yarrow','Achilles'])
 assert.equal(works(s,1,'beacon').total,2)
 assert.equal(works(s,1,'beacon').calls,2)
 assert.equal(works(s,0,'well').last,3200000)
 assert.equal(d.arks[0].mendDay,3)
 assert.ok(s.planets[0].heartAlive)
 assert.deepEqual(s.fighters.filter(f=>f.side===0&&f.state==='up').map(f=>f.name),['Captain Nemo'])
 m.run(55);gold(m)
 assert.ok(works(s,0,'wall'))
 assert.equal(quarter(s,0).town.voters.length,1)
 assert.ok(m.book.save().length<128*1024)
})
