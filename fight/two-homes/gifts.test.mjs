import assert from 'node:assert/strict'
import test from 'node:test'
import {createMatch,STEP,STRIKE_REACH} from './law.mjs'
import {homeOf,STORIES} from './stories.mjs'
import {giftReady,makeGifts} from './gifts.mjs'
import {reserve_ok} from '../force-rattle/laws.mjs'

test('never pay from a future press or from a missing pocket',()=>{
 for(let c=0;c<=255;c++)for(let k=0;k<=255;k++)assert.equal(reserve_ok(c,k),+(c<=40&&k<=40&&c>=16+k))
 for(const hero of STORIES){
   const f={i:0,hero,until:0,nextGift:0,zone:'planet',state:'up'},s={seat:0,tick:1}
   for(const charge of [0,-1,NaN,Infinity,hero.price-1])assert.equal(giftReady(s,{...f,charge}),false)
   f.charge=hero.price
   assert.equal(giftReady(s,f),true)
   s.seat=-1
   assert.equal(giftReady(s,f),false)
   f.charge=16e6+Math.ceil(hero.price/1e6)*1e6
   assert.equal(giftReady(s,f),true)
   assert.equal(giftReady(s,{...f,state:'down'}),false)
   assert.equal(giftReady(s,{...f,zone:'space'}),false)
   assert.equal(giftReady(s,{...f,nextGift:2}),false)
 }
})
function scene(id){
 const i=homeOf(id,100),m=createMatch({sky:100,seat:i,seed:129})
 const s=m.s,f=s.fighters[i],o=s.fighters[10-f.side*10],mate=s.fighters[f.side*10]
 const p=s.planets[f.planet],land=at=>p.top.map((v,i)=>v+at[i])
 for(const [body,x] of [[f,0],[o,12],[mate,-4]]){
   body.localPos=[x,27,0];body.worldPos=land(body.localPos);body.v=[0,0,0];body.face=[1,0,0];body.planet=f.planet
 }
 assert.equal(f.hero.id,id)
 let hits=0
 const g=makeGifts(s,{step:STEP,terrain:()=>0,returnToAtom:n=>s.atom.reserveJ+=n,giveLight:m.giveLight,
  damage:(t,a,pow,j,b,from)=>{assert.equal(t,o);assert.equal(a,f);assert.ok(from);hits++},
  emit:(type,e)=>s.events.push({type,...e})})
 const clean=()=>{assert.ok(m.audit().lightErrJ<.01);assert.ok(m.audit().minPoolJ>=0)}
 return {m,s,p,f,o,mate,g,clean,hits:()=>hits}
}
test('a growing staff reaches farther at a price and folds back',()=>{
 const {f,o,s,g,clean}=scene('monkey'),j=f.charge
 assert.equal(g.staff(f,o,18),false)
 assert.equal(g.staff(f,o,STRIKE_REACH+2),true)
 assert.equal(f.charge,j-f.hero.price)
 assert.ok(g.movement(f,[0,0,0],false)<1)
 assert.equal(g.staff(f,o,12),false)
 s.tick+=250
 assert.equal(g.movement(f,[0,0,0],false),1);clean()
})
test('a real moving arrow can be led, outrun, blocked by a ridge, or lose its target across worlds',()=>{
 for(const how of ['straight','turn','rock','away']){
   const {f,o,g,s,clean,hits}=scene('robin')
   o.localPos[0]=44;o.v[2]=13
   if(how==='rock')g.terrain=(_p,x)=>x>=12&&x<18?55:0
   assert.ok(g.arrow(f,o));assert.equal(hits(),0);assert.equal(s.arrows.length,1)
   for(let i=0;i<=Math.round(1.25/STEP);i++){
     s.tick++;o.localPos[2]+=STEP*o.v[2]
     if(i===5&&how==='turn')o.v[2]=-50
     if(how==='away')o.planet=1-f.planet
     g.fly();clean()
   }
   assert.equal(hits(),+(how==='straight'),how);assert.equal(s.arrows.length,0,how)
   const end=s.events.at(-1)
   assert.equal(end.type,how==='straight'?'arrow-hit':'arrow-miss')
   if(how==='rock')assert.ok(end.at[0]-s.planets[f.planet].top[0]<=19)
 }
})
test('no story can spend a gift it never used',()=>{
 const guard=scene('beowulf')
 guard.f.guarding=true
 assert.equal(guard.g.brace(guard.f,true),1)
 assert.ok(guard.g.brace(guard.f,false)<1);guard.clean()
 const dash=scene('achilles')
 assert.ok(dash.g.movement(dash.f,[1,0,0],true)>1)
 dash.o.localPos[0]=-1
 assert.ok(dash.g.rear(dash.f,dash.o.localPos));dash.clean()
 const talk=scene('scheherazade')
 talk.mate.charge-=7e6;talk.s.atom.reserveJ+=7e6
 assert.ok(talk.g.share(talk.f));assert.ok(talk.mate.charge>5e6);talk.clean()
 const keel=scene('nemo')
 const boat={id:0,side:keel.f.side,planet:keel.f.planet,zone:'planet',cargo:{stoneKg:0,metalKg:0,lightJ:0},fuelJ:0,cradleLightJ:0,stoneKg:0,metalKg:0}
 keel.s.ships.push(boat)
 assert.ok(keel.g.feed(keel.f,boat,2e6));assert.ok(boat.fuelJ>0);keel.clean()
 const c=scene('creature')
 c.f.carryingBody=c.mate.i;c.mate.state='carried'
 assert.ok(c.g.movement(c.f,[1,0,0],false)>1);c.clean()
 const d=scene('count')
 d.o.guarding=true;assert.equal(d.g.toll(d.f,d.o),false)
 d.o.guarding=false;const light=d.f.charge
 assert.ok(d.g.toll(d.f,d.o));assert.ok(d.f.charge>light);d.clean()
})

test('on the supply run Nemo can pay for a keel before the tank fills, without drawing down his reserve',()=>{
 for(const seed of [406,407]){
   const m=createMatch({seed,sky:seed,doctrines:seed===406?['solo','ship']:['ship','solo']})
   const n=m.s.fighters.find(q=>q.hero?.id==='nemo')
   assert.equal(n.charge,12e6)
   while(m.s.time<32&&n.uses===0)m.step()
   assert.equal(n.uses,1,String(seed))
   const gift=m.s.stepEvents.find(e=>e.type==='gift'&&e.by===n.i)
   assert.equal(gift?.price,1800000)
   const ship=m.s.ships.find(q=>q.id===gift.ship)
   assert.equal(ship.side,n.side)
   assert.ok(ship.fuelJ>=gift.price&&!ship.built)
   assert.ok(n.charge>=16e6)
   assert.ok(m.audit().lightErrJ<1)
 }
})
