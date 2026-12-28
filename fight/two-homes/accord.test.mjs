import {showGift} from './models.mjs'
import {guest_reply} from './watch-share.mjs'
// Witness in a natural sky, then give the same person four possible answers.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP} from './law.mjs'
import {continueDay,pageCheck} from './book.mjs'
import {account,beginSweep,canReturn,homeAt,homeSide,pending,reply,seek,signed} from './accord.mjs'
import {boardPilot,makeCamera} from './camera.mjs'
import {minutes,checkSquare} from './square.mjs'

const start=()=>createMatch({seed:405,sky:405,forever:true})
const read=text=>continueDay(createMatch,text,405)
const until=(m,time)=>{while(m.s.time<time)m.step()}
const gold=m=>{
 const a=m.audit()
 assert.ok(a.minPoolJ>=-1e-6&&a.lightErrJ<.01&&a.stoneErrKg<1e-6&&a.metalErrKg<1e-6)
 assert.ok(checkSquare(m.s)&&account(m.s),'two intact crews at '+m.s.time)
 const b=m.book.save(),copy=read(b)
 assert.equal(copy.stateHash(),m.stateHash())
 assert.ok(copy.book.save()===b,'same page at '+m.s.time)
 return b
}
// A real return after being rescued on the far shore. No pilot placement.
function homeTrip(invitation){
 const m=read(invitation),s=m.s,f=pilot(m),p=s.planets[0]
 m.step({seat:3,welcome:'join'})
 until(m,954)
 assert.equal(f.side,1)
 for(const end of [2,0]){
   const from=f.planet
   while(s.time<1040&&f.charge<36e6&&f.state==='up')m.step({seat:3,gather:true})
   assert.ok(f.charge>=36e6)
   while(s.time<1044&&f.zone==='planet'&&f.state==='up')m.step({seat:3,launchSolo:true})
   assert.equal(f.zone,'space')
   assert.equal(f.destPlanet,end)
   assert.notEqual(end,from)
   while(s.time<1060&&f.zone==='space')m.step({seat:3})
   assert.equal(f.planet,end)
 }
 while(s.time<1060&&dist(f.localPos,p.heartAt)>15)m.step({seat:3})
 assert.ok(s.time<1060&&f.state==='up')
 assert.equal(p.heartAlive,false)
 assert.equal(f.side,1)
 assert.equal(canReturn(s,f),false)
 const dark=gold(m)
 m.step({seat:3,welcome:'return'})
 assert.equal(f.side,1,'a dead hearth cannot take a return or spend for me')
 const before=f.charge
 assert.ok(before>=16e6)
 m.step({seat:3,welcome:'kindle'})
 assert.ok(p.heartAlive,'one can carry back a spark')
 assert.ok(m.events.some(e=>e.type==='heart-mended'&&e.by===3&&e.paid===8e6))
 assert.equal(f.side,1,'a gift is not a signature')
 assert.equal(before-f.charge,8e6)
 assert.ok(f.charge>=8e6&&canReturn(s,f))
 const fire=gold(m)
 m.step({seat:3,welcome:'kindle'})
 assert.equal(before-f.charge,8e6)
 assert.equal(signed(s,3).lit.price,8e6)
 const goal=gold(m)
 const again=read(dark)
 for(const welcome of ['return','kindle','kindle'])again.step({seat:3,welcome})
 assert.ok(gold(again)===goal)
 const back=read(fire)
 back.step({seat:3,welcome:'return'})
 assert.equal(location(back),0)
 assert.deepEqual(back.s.sides.map(t=>t.roster.length),[15,15])
 assert.equal(back.s.stats.day.welcome.visits[0].lit.price,8e6)
 assert.equal(signed(back.s,3),undefined)
 gold(back)
 for(const change of [
   (p,g)=>p.broken=true,(p,g)=>p.heartAlive=true,(p,g)=>g.charge=15999999,
   (p,g)=>g.localPos[0]+=20,(p,g)=>g.carry.metalKg++,(p,g)=>g.launching=true,
   (p,g)=>g.zone='space',(p,g)=>g.state='down'
 ]){
   const z=read(dark),p=z.s.planets[0],g=pilot(z)
   change(p,g)
   const charge=g.charge
   assert.equal(reply(z.s,3,'kindle',()=>{},()=>{}),false,change+'')
   assert.equal(g.charge,charge)
 }
 for(const update of [l=>l.price--,l=>l.at=0,l=>l.at=Infinity,l=>l.i=1]){
   const item=JSON.parse(fire);delete item.check;update(item.now.stats.day.welcome.visits[0].lit)
   assert.throws(()=>read(JSON.stringify({...item,check:pageCheck(item)})),/two crews|Unusable/)
 }
}

const inv=m=>pending(m.s,3)
const location=m=>m.s.fighters[3].side
const pilot=m=>m.s.fighters[3]
const host=m=>m.s.stats.day.arks[1]
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))

test('previously stranded for two sunsets, a pilot may be found, refuse, or join on a paid flight',()=>{
 const m=start(),s=m.s,a=host(m),f=pilot(m)
 until(m,922)
 assert.equal(f.state,'down')
 assert.equal(f.planet,1)
 assert.equal(f.hidden,true)
 assert.ok(f.downTime>600&&a.built&&a.target===-1)
 assert.ok(dist(a.worldPos,f.worldPos)>300)
 assert.equal(seek(s,a),null,'no seeing past the rim')
 const old=gold(m),funds=a.outJ
 until(m,927)
 assert.ok(a.headland>=0&&a.outJ>funds)
 assert.equal(a.target,-1,'still too far')
 const midway=gold(m)
 until(m,936)
 assert.ok(inv(m)&&!inv(m).asked)
 assert.ok(dist(a.worldPos,f.worldPos)<=2)
 assert.equal(location(m),0)
 const lens=makeCamera({calm:true})
 const view=()=>lens.frame(s,1/60)
 assert.equal(view().followId,3)
 assert.match(view().subject,/offers/)
 lens.setFollow(9,30)
 assert.equal(view().followId,9,'a chosen view belongs to the viewer')
 assert.equal(lens.frame(s,1/60,{seat:7}).followId,7,'a seated view always wins')
 const m2=read(midway)
 until(m2,936)
 assert.ok(gold(m)===gold(m2),'same approach from a saved search')
 const auto=read(gold(m))
 until(auto,956)
 assert.equal(location(auto),1)
 assert.equal(signed(auto.s,3).chosen,false)
 assert.ok(signed(auto.s,3).yes-inv(m).at>=4)
 gold(auto)

 // The person held this pilot, switched to Watch *before* the light came
 // and answered from the crew card. The AI cannot agree in their place.
 const person=read(old)
 person.step({seat:3})
 person.step({seat:-1})
 until(person,936)
 assert.equal(inv(person).asked,true)
 const guest=boardPilot(person.s.fighters,0,0,3,person.s)
 assert.equal(guest.i,3)
 assert.notEqual(boardPilot(person.s.fighters,1,10,3,person.s).i,3)
 const invitation=gold(person)
 homeTrip(invitation)
 for(const answer of ['stay','silent','watch']){
   const p=read(invitation),bank=host(p).aid
   if(answer==='stay')p.step({seat:3,welcome:'stay'})
   else if(answer==='silent')p.step({seat:3})
   until(p,954)
   assert.equal(inv(p),null)
   assert.equal(location(p),0)
   assert.equal(pilot(p).state,'down')
   assert.equal(host(p).aid,bank)
   assert.ok(!signed(p.s,3))
   gold(p)
 }
 const g=read(invitation),r=g.s,t=pilot(g),h=host(g)
 assert.equal(reply(r,3,'join',()=>{}),false,'a watcher cannot sign')
 assert.throws(()=>g.step({seat:-1,welcome:'join'}),/invitation/)
 assert.throws(()=>g.step({seat:3,welcome:'yes'}),/invitation/)
 const flight=h.outJ,revives=t.revivesGot
 g.step({seat:3,welcome:'join'})
 assert.equal(h.carryingBody,3);assert.equal(t.state,'carried')
 assert.equal(t.side,0,'a ride is not a crew change')
 assert.equal(homeSide(t.i),0)
 until(g,941)
 const ride=gold(g)
 assert.ok(h.outJ>flight&&h.outJ-flight<1e6)
 const cancelled=read(ride)
 cancelled.s.planets[1].heartAlive=false
 cancelled.step()
 assert.equal(inv(cancelled),null)
 assert.equal(location(cancelled),0)
 assert.equal(pilot(cancelled).carriedBy,-1)
 assert.equal(pilot(cancelled).state,'down')
 assert.equal(host(cancelled).carryingBody,-1)

 let arrival
 while(r.time<955){
   g.step()
   const e=g.events.find(e=>e.type==='guest-joined')
   if(e){
     assert.equal(arrival,undefined)
     assert.ok(g.events.some(y=>y.type==='revive'&&y.who===3))
     assert.ok(dist(t.localPos,r.planets[1].heartAt)<1)
     arrival=r.time
   }
 }
 assert.ok(arrival>941&&inv(g)===null)
 const v=signed(r,3)
 assert.equal(v.at,arrival);assert.equal(v.chosen,true)
 assert.equal(v.paid,10e6);assert.ok(h.outJ-flight>v.paid)
 assert.equal(t.revivesGot,revives+1);assert.equal(t.side,1)
 assert.equal(homeAt(r,3,v.ask),0);assert.equal(homeAt(r,3,v.at),1)
 assert.deepEqual(r.sides.map(q=>q.roster.length),[14,16])
 assert.equal(r.sides[1].roster[t.slot].id,t.i)
 assert.equal(t.name,f.name)
 const copy=read(ride)
 until(copy,955)
 const joined=gold(g)
 assert.ok(joined===gold(copy),'the passenger pays once after resuming')
 assert.equal(canReturn(r,t),false)
 assert.equal(reply(r,3,'return',()=>{}),false)
 assert.throws(()=>g.step({seat:3,wish:{id:0,job:'guard'}}),/crew wish/)
 g.step({seat:3,wish:{id:10,job:'guard'}})
 until(g,1201)
 const town=minutes(r,1)
 assert.ok(town.roll.includes(3)&&!minutes(r,0).roll.includes(3))
 assert.ok(town.cards.length)
 g.step({seat:3,vote:{side:1,kind:town.cards[0].kind}})
 assert.ok(town.voters.some(row=>row[0]===3))
 assert.throws(()=>g.step({seat:3,vote:{side:0,kind:town.cards[0].kind}}),/morning vote/)
 gold(g)

 // Move only this test witness to the birth dock. Returning is a press,
 // never automatic, and requires clear hands and the evening window.
 const home=read(joined),x=pilot(home),p=home.s.planets[0]
 x.planet=0;x.zone='planet';x.localPos=[...p.heartAt];x.worldPos=p.top.map((n,k)=>n+x.localPos[k])
 assert.ok(canReturn(home.s,x))
 x.carry.metalKg=1;assert.equal(canReturn(home.s,x),false);x.carry.metalKg=0
 home.step({seat:3,welcome:'return'})
 assert.equal(x.side,0);assert.equal(homeSide(x.i),0)
 assert.equal(homeAt(home.s,x.i,952),1)
 assert.ok(!signed(home.s,x.i))
 assert.deepEqual(home.s.sides.map(q=>q.roster.length),[15,15])
 gold(home)

 for(const change of [
   d=>d.now.stats.day.welcome.visits[0].paid=0,
   d=>d.now.stats.day.welcome.visits[0].wait=599,
   d=>d.now.stats.day.welcome.visits[0].host=0,
   d=>d.now.stats.day.welcome.visits[0].chosen=false,
   d=>d.sides[1].roster[0].id=3,
   d=>d.now.stats.day.hands.push(3),
 ]){
   const d=JSON.parse(joined);delete d.check;change(d)
   assert.throws(()=>read(JSON.stringify({...d,check:pageCheck(d)})),/two crews/)
 }
})

test('a player must answer in person, even at the last whole second',()=>{
 for(const age of [0,1,3,4,5,13]){
   assert.equal(guest_reply(age,1),1)
   assert.equal(guest_reply(age,2),2)
   assert.equal(guest_reply(age,0),age<4?1:2)
   assert.equal(guest_reply(age,3),0)
 }
 for(const v of [0,1,2,3,255])assert.equal(guest_reply(14,v),0)
 assert.equal(guest_reply(0,255),0)
 assert.throws(()=>guest_reply(-1,0),/bytes/)
})
test('no night signing, unpaid patrol, borrowed rescue or early vision through the dark',()=>{
 const m=start(),s=m.s,a=host(m),f=pilot(m)
 s.time=927;s.tick=s.time/STEP;s.stats.day.number=2
 Object.assign(a,{built:true,charge:15999999})
 Object.assign(f,{state:'down',hidden:true,downTime:602,planet:1,zone:'planet',worldPos:[...a.worldPos]})
 assert.equal(seek(s,a),null)
 assert.equal(beginSweep(s,a),false)
 a.charge++
 assert.equal(seek(s,a),f)
 s.stats.day.arks[0].target=f.i
 assert.equal(seek(s,a),null)
 s.stats.day.arks[0].target=-1
 f.carry.stoneKg=1;assert.equal(seek(s,a),null);f.carry.stoneKg=0
 f.downTime=599;assert.equal(seek(s,a),null);f.downTime=602
 s.time=1080
 assert.equal(seek(s,a),null)
 assert.equal(beginSweep(s,a),false)
 assert.throws(()=>createMatch({sky:405,forever:true,tape:[[1,3,{wish:{id:10,job:'build'}}]]}),/crew wish/)
})

test('a spark returned is a single frame of two crews and one bead per MJ',()=>{
 const p={index:0,top:[10,20,30],heartAt:[1,0,1],heartAlive:true}
 const gift={host:1,until:926,lit:{i:0,at:925,price:8e6}}
 const s={time:927,stats:{day:{welcome:{visits:[gift]}}}}
 const read=(time,calm=false,phone=false)=>{
   const beads=[],ribbons=[]
   const ink={curve:(fn,n,w,hue,k)=>ribbons.push([fn(0),fn(.5),fn(1),n,hue,k]),bead:(...a)=>beads.push(a)}
   showGift(ink,{...s,time},p,p.top,['local','host'],calm,phone)
   return {beads,ribbons}
 }
 const shot=read(927)
 assert.deepEqual(shot.ribbons.map(r=>r[4]),['local','host'])
 assert.equal(shot.beads.length,8)
 assert.equal(read(927,true,true).beads.length,8)
 assert.ok(read(927,true,true).ribbons[0][3]<shot.ribbons[0][3])
 assert.deepEqual(read(927,true),read(928,true))
 assert.notDeepEqual(shot,read(928))
 assert.equal(read(931).ribbons.length,0)
 assert.equal(read(924.99).beads.length,0)
 assert.deepEqual(read(927),shot)
 p.index=1;assert.equal(read(927).beads.length,0)
 p.index=0;p.heartAlive=false;assert.equal(read(927).beads.length,0)
 assert.deepEqual(gift,{host:1,until:926,lit:{i:0,at:925,price:8e6}})
})
