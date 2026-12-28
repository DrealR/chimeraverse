// Games Keeper. Check beam contacts and impact light.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games.mjs'
import {makeStage} from '../stage.mjs'
import {makeSparks,BRIGHT} from '../sparks.mjs'
import {contactSwell,SWELL_LIFE} from '../../pour.light.mjs'
import {blastOf,glassWhite} from '../../meeting.light.mjs'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const nop=()=>{}
const bell=()=>games({seed:411,many:30,place:21,town:'bell',contest:2,show:true,own:{name:'Reemy'}})

function pen(){
 const light=[],shells=[],sheets=[],lamps=[]
 const view={light,shells,sheets,lamps,begin:nop,draw:nop,cube:nop,old:{gl:{createShader:nop}},
    glow(a,b,...v){assert.ok([...a,...b,...v].every(Number.isFinite));light.push([a,b,...v])},
    shell:(...args)=>shells.push(args),sheet:q=>sheets.push(q),lamp:(...args)=>lamps.push(args)}
 return view
}
const lens={eye:[0,30,38],r:[1,0,0]}
const event=(z=0)=>({type:'burn',by:3,to:8,energy:33.6e6,at:[0,30,z]})
function hits(sparks,{time,events}){
 const rayHits=new Map(events.filter(e=>e.type==='burn').map(e=>[e,[0,3,4]]))
 sparks.hear({time,events,rayHits})
 for(const dir of rayHits.values())dir[1]=-30
}
function show(sparks,time,eye=lens.eye){
 const p=pen()
 sparks.draw(p,{...lens,eye},.01,nop,p,time)
 return p
}
test('a ray opens along its direction at impact and fades on the fight clock',()=>{
 const b=event(),sparks=makeSparks()
 hits(sparks,{time:1,events:[b]})
 b.at[0]=700
 const p=show(sparks,1.1)
 assert.equal(p.sheets.length,1)
 assert.deepEqual(p.sheets[0].at,[0,30,0])
 assert.deepEqual(p.sheets[0].axis,[0,.6,.8])
 assert.equal(p.shells.length,1)
 assert.equal(p.lamps.length,1)
 assert.equal(p.light.filter(q=>q[3]===0).length,1)
 assert.ok(p.sheets[0].open<11)
 const stop=show(sparks,1.1)
 assert.deepEqual(stop.sheets,p.sheets)
 assert.deepEqual(stop.light,p.light)
 assert.ok(show(sparks,1.6).sheets[0].light<p.sheets[0].light)
 assert.equal(show(sparks,1+SWELL_LIFE+.001).light.length,0)
 assert.equal(sparks.live,0)
 assert.deepEqual(contactSwell({...event(),from:[-10,30,0]},1).way,[1,0,0])
})
test('a nearby hit and a quiet or phone camera keep a silhouette without a second flash',()=>{
 for(const [opts,eye] of [[{phone:true},lens.eye],[{calm:true},lens.eye],[{},[0,30,3]]]){
   const sparks=makeSparks(opts)
   hits(sparks,{time:0,events:[event()]})
   const p=show(sparks,.08,eye)
   assert.equal(p.sheets.length,0)
   assert.ok(p.light.length>0)
   assert.equal(p.light.filter(q=>q[3]===0).length,1)
 }
})
test('punches and beams share the three bright slots while the other impacts remain visible',()=>{
 assert.equal(BRIGHT,3)
 const sparks=makeSparks()
 hits(sparks,{time:1,events:[{...event(),type:'hit'},event(1),event(2),event(3)]})
 const p=show(sparks,1.03)
 assert.deepEqual(p.sheets.map(q=>q.at[2]),[1,2])
 assert.ok(p.light.some(q=>q[0][2]===3&&q[3]===0))
 assert.deepEqual(p.sheets,show(sparks,1.03).sheets)
 hits(sparks,{time:2.01,events:[event(4)]})
 assert.deepEqual(show(sparks,2.02).sheets.map(q=>q.at[2]),[4])
})
test('World Circuit keeps the blast centre and the shell and removes light added to the whole screen',()=>{
 const impact=blastOf({energy:55e6},.02)
 assert.equal(impact.white,1)
 assert.ok(impact.shell>1&&impact.glow>0)
 assert.equal(glassWhite(true,false),0)
 assert.equal(glassWhite(true,true),0)
 assert.equal(glassWhite(false,false),.55)
 assert.equal(blastOf({energy:55e6},.02,true).white,0)
})
test('at tick 71 the original painter receives the actual ray into fighter 10 and stays out of a fresh round',()=>{
 const g=bell(),stage=makeStage({town:{draw:nop}})
 stage.begin(g)
 for(let i=0;i<71;i++){stage.before();g.step();stage.after()}
 const hit=g.s.events.find(e=>e.type==='burn'&&e.by===17&&e.to===10)
 assert.equal(hit?.energy,33.6e6)
 const expected=[.9968676764316219,.045090661687922154,.06497436351642231]
 assert.ok(!('rayDir' in hit))
 assert.ok(!JSON.stringify(g.s.events).includes('rayDir'))
 expected.forEach((n,i)=>near(n,g.s.rayHits.get(hit)[i]))
 const options={part:1,follow:10,city:()=>[],look:{drag:[0,0],turn:[0,0],scale:1}}
 const view=pen()
 stage.draw(view,1/30,options)
 const belongs=q=>q?.at?.every((x,i)=>Math.abs(hit.at[i]-x)<1e-6)
 const crown=view.sheets.find(belongs)
 assert.ok(crown,'Missing the contact on the real stage')
 expected.forEach((n,i)=>near(n,crown.axis[i]))
 g.step()
 assert.equal(g.s.rayHits.has(hit),false)
 stage.begin(bell())
 const fresh=pen()
 stage.draw(fresh,1/30,options)
 assert.ok(!fresh.sheets.some(belongs))
})
test('a hit on a side feed keeps its colour and axis even a kilometre from the arena camera',()=>{
 const p=pen(),sparks=makeSparks(),eye=[1000,30,0]
 hits(sparks,{time:0,events:[event()]})
 sparks.draw(p,{eye},.033,nop,p,.06,[1,2,8])
 assert.equal(p.sheets.length,1)
 assert.ok(p.sheets[0].open<7)
 assert.deepEqual(p.light[0][0],event().at)
 assert.ok(p.light.filter(q=>q[3]===7).every(q=>q[2]<.25))
 assert.deepEqual(p.sheets[0].axis,[0,.6,.8])
 assert.equal(show(sparks,.06,eye).sheets.length,0)
})

// Exercise hands through the arena, alongside the autonomous braced tests.
// A knockdown and the heldBy flag are controlled inputs to the release rule.
import {arena,FULL} from '../../arena.mjs'
const free={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
function breakLock(kind,braced=true){
 const a=arena({seed:5,minds:[false,false],whole:true,force:true,grabs:true,might:true,beamContest:true,braced})
 const s=a.s,[winner,other]=s.f
 s.f.forEach((f,i)=>{f.x=[i?30:-30,150,0];f.face=[i?-1:1,0,0];f.charge=FULL})
 const beam={...free,power:'beam'},press={...free,lean:1.7}
 const action={guard:{guard:true},step:{power:'step'},strike:{stroke:[[0,0,0],[1,0,.12]]}}
 let locked=null,at=null,seam,initial,blast,empty=0
 for(let t=0;t<800;t++){
   if(locked!==null&&t===locked+20){
     at=t
     if(kind==='down')other.down=.4
     if(kind==='both')winner.down=other.down=.4
     if(kind==='grab')other.heldBy.push(winner.i)
   }
   a.step(t===0?[beam,beam]:[press,at===null?press:{...free,...(action[kind]??{lean:false})}])
   if(locked===null&&winner.seam&&winner.seam===other.seam){locked=t;seam=winner.seam}
   if(t===at)initial={locked:other.seam===seam,push:other.push,action:!!other.act,step:!!other.step}
   if(seam&&!seam.it.s.over&&!s.f.every(f=>f.seam===seam))empty++
   blast=s.events.find(e=>e.type==='clash-blast')
   if(blast){
     assert.ok(at!==null)
     assert.equal(blast.light+blast.shock,blast.energy)
     assert.ok(Math.abs(seam.it.ledger().off)<.001)
     return {empty,initial,wait:t-at,blast,outcome:seam.it.s.over.how}
   }
 }
 assert.fail('The two hands did not resolve')
}

test('release, guard, strike and step stop paying without abandoning a live lock',()=>{
 const before=breakLock('release',false)
 assert.ok(before.empty>0,'This check needs to catch the original walk-out')
 for(const move of ['release','guard','strike','step']){
   const {initial,empty,wait,blast}=breakLock(move)
   assert.deepEqual(initial,{locked:true,push:0,action:false,step:false},move)
   assert.equal(empty,0,move)
   assert.ok(wait>0,move)
   assert.deepEqual([blast.by,blast.to],[0,1],move)
 }
})
test('external interruption ends a one-sided lock on the same step and still attributes the impact',()=>{
 for(const kind of ['down','grab']){
   const {empty,wait,blast,outcome}=breakLock(kind)
   assert.equal(wait,0)
   assert.equal(empty,0)
   assert.deepEqual([blast.by,blast.to,outcome],[0,1,'reached'])
 }
})
test('both sides down ends the light on the same step without inventing a winner',()=>{
 const {empty,wait,blast,outcome}=breakLock('both')
 assert.equal(wait,0)
 assert.equal(empty,0)
 assert.equal(outcome,'burst')
 assert.equal(blast.by,-1)
 assert.equal(blast.to,undefined)
})
