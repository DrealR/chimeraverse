import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stand_share} from './watch-share.mjs'
import {body,limits,invite,station,raise,settle,validStand,MJ,END} from './stand.mjs'

test('every pair of single bytes agrees with the Rattle source',()=>{
 for(let n=0;n<256;n++)for(let bits=0;bits<256;bits++)
   assert.equal(stand_share(n,bits),bits===127?Math.min(12,Math.max(0,n-8)):0)
 for(const n of [-1,.1,Infinity,256,NaN])assert.throws(()=>stand_share(n,127))
})

test('twice the reach needs eight times the mass and light, with only four times the support',()=>{
 const a=body(6),b=body(48),c=body(162)
 assert.equal(a.height,12);assert.equal(b.height,24);assert.equal(c.height,36)
 assert.equal(b.kg,a.kg*8);assert.equal(b.frame,a.frame*4)
 assert.equal(body(0).height,0)
 assert.ok(b.stride>a.stride&&b.jump<a.jump&&c.jump<b.jump)
 assert.throws(()=>body(-1));assert.throws(()=>body(NaN));assert.throws(()=>body(181))
})

function scene(){
 const heart={name:'Spark City',index:0,heartAt:[0,4,0],heartAlive:true,top:[0,0,0],heartLightJ:40*MJ,gravity:1,
  stockpile:{stoneKg:480,metalKg:960},heartHp:1}
 const fighters=Array.from({length:15},(_,i)=>({side:0,i,name:'Pilot '+i,charge:26*MJ,cap:40*MJ,
  state:'up',zone:'planet',planet:0,localPos:[1,4,2],carry:{stoneKg:0,metalKg:0},carryingBody:-1,carriedBy:-1}))
 const s={time:492,tick:492*120,stats:{day:{number:1,phase:'Night'}},planets:[heart],fighters,seat:0}
 const f=fighters[0],g=invite(1,0,24*MJ,1),events=[],emit=(type,v)=>events.push({type,...v})
 let heat=0
 const give=(who=f,it={raise:true})=>raise(s,g,who,it,emit)
 const close=()=>settle(s,g,j=>{heat+=j},emit)
 return {s,g,p:heart,f,events,give,close,heat:()=>heat}
}

test('one pilot, one share, only with both hands free in reach of a living home',()=>{
 for(const deny of [
   ({s})=>s.time=END,({s})=>s.stats.day.phase='Noon',({f})=>f.side=1,({f})=>f.planet=1,
   ({f})=>f.zone='space',({f})=>f.state='down',({f})=>f.localPos[0]=15,
   ({p})=>p.heartAlive=false,({p})=>p.broken=true,({f})=>f.carry.stoneKg=1,
   ({f})=>f.carry.metalKg=1,({f})=>f.carryingBody=1,({f})=>f.carriedBy=1,
   ({p})=>p.stockpile.stoneKg=5,({p})=>p.stockpile.metalKg=11,({f})=>f.charge=8.999*MJ
 ]){
   const w=scene();deny(w);const before=JSON.stringify(w)
   assert.equal(w.give(),0,deny+'');assert.equal(JSON.stringify(w),before)
 }
 for(const it of [{},{raise:1},{raise:true,beam:true},{raise:true,strike:true},{raise:true,guard:true},{raise:true,mine:true},{raise:true,give:true}]){
   const w=scene();assert.equal(w.give(w.f,it),0)
 }
 const {s,f,g,p,give}=scene()
 f.charge=10.25*MJ
 assert.equal(give(),2);assert.equal(f.charge,8.25*MJ);assert.equal(give(),0)
 f.charge+=20*MJ
 assert.equal(give(),10);assert.equal(give(),0)
 assert.equal(g.by.length,1);assert.equal(g.by[0].mj,12)
 assert.equal(g.inJ,12*MJ);assert.equal(f.charge,18.25*MJ)
 assert.deepEqual(p.stockpile,{stoneKg:408,metalKg:816})
 assert.ok(validStand(s,g,0))
})

test('short stores limit a share and the night book refuses counterfeit or doubled light',()=>{
 const {s,g,p,give}=scene()
 p.stockpile.metalKg=24
 assert.equal(give(),2)
 assert.equal(g.inJ,2*MJ)
 assert.equal(p.stockpile.metalKg,0)
 for(const change of [
   x=>x.inJ++,x=>x.charge+=MJ,x=>x.by[0].mj++,x=>x.by.push(x.by[0]),x=>x.by[0].i=93,
   x=>x.metalKg++,x=>x.stoneKg--,x=>x.by[0].role='captain',x=>x.emberJ*=2,x=>x.outJ=NaN
 ]){
   const copy=structuredClone(g);change(copy)
   assert.ok(!validStand(s,copy,0),change+'')
 }
})

test('a dozen hands catch what a lone pilot cannot, and every joule and plate returns once',()=>{
 for(const n of [0,1,12]){
   const {s,g,f,p,give,close,heat}=scene()
   p.stockpile.stoneKg=864;p.stockpile.metalKg=1728
   for(const h of s.fighters.slice(0,n))give(h)
   const kept=g.inJ,crew=g.by.length
   assert.equal(crew,n)
   if(n===12){
     assert.equal(new Set(g.by.map(b=>b.role)).size,4)
     assert.ok(limits(g).catchJ>=24*MJ)
     assert.ok(station(g,s.fighters[2].i))
   }
   const target=40*MJ+s.fighters.length*26*MJ+24*MJ
   s.time=END;close()
   assert.equal(g.blockedJ===24*MJ,n===12)
   assert.equal(p.heartLightJ,16*MJ+g.blockedJ)
   assert.equal(g.charge+g.emberJ+g.metalKg+g.stoneKg,0)
   assert.equal(g.outJ,kept)
   assert.equal(p.stockpile.stoneKg,864);assert.equal(p.stockpile.metalKg,1728)
   assert.ok(Math.abs(s.fighters.reduce((t,u)=>t+u.charge,0)+p.heartLightJ+heat()-target)<.001)
   assert.ok(validStand(s,g,0))
   const after=JSON.stringify({s,g,heat:heat()});close();assert.equal(JSON.stringify({s,g,heat:heat()}),after)
   assert.equal(give(f),0)
 }
})

test('a short yard can fit only six full shares and eight more MJ',()=>{
 const {s,g,p,give}=scene()
 for(const h of s.fighters)give(h)
 assert.equal(g.by.length,7);assert.equal(g.by[6].mj,8)
 assert.equal(g.inJ,80*MJ);assert.equal(p.stockpile.stoneKg+p.stockpile.metalKg,0)
 assert.equal(s.fighters[7].charge,26*MJ)
})

test('a full visiting crew can share the last few MJ without exceeding the 180 MJ frame',()=>{
 const {s,g,p,f,give,close}=scene()
 const ids=[0,1,2,3,4,5,6,7,8,9,20,21,22,23,24,10,11,12]
 s.fighters=Array.from({length:30},(_,i)=>({...structuredClone(f),i,side:ids.includes(i)?0:1,charge:18*MJ}))
 s.stats.day.welcome={visits:ids.slice(-3).map(i=>({i,host:0,at:457}))}
 p.stockpile={stoneKg:1800,metalKg:3600}
 const all=ids.map(i=>s.fighters[i])
 all[0].charge+=2*MJ
 assert.deepEqual(all.map(h=>give(h)),[12,...Array(16).fill(10),8])
 assert.equal(g.inJ,180*MJ)
 assert.equal(g.by.length,18)
 assert.ok(validStand(s,g,0))
 assert.equal(give(all[17]),0)
 assert.equal(all[17].charge,10*MJ)
 assert.doesNotThrow(()=>limits(g))
 const bad=structuredClone(g)
 bad.by[17].mj++;bad.inJ+=MJ;bad.charge+=MJ;bad.stoneKg+=6;bad.metalKg+=12
 assert.equal(validStand(s,bad,0),false)
 s.time=END;close()
 assert.ok(validStand(s,g,0))
 assert.deepEqual(p.stockpile,{stoneKg:1800,metalKg:3600})
})
