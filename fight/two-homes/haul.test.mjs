import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP} from './law.mjs'
import {continueDay} from './book.mjs'
import {ports} from './ports.mjs'
import {goods,source,liftHere,bank,soundLoad,letGo} from './parcels.mjs'
import {roads,weightError,outfit,RESERVE} from './keeps.mjs'
import {groundHeightAt} from './spec.mjs'
const play=()=>createMatch({seed:405,sky:405,forever:true,atlas:true,seat:0})
const place=(s,f,i,dx=0)=>{
 const p=s.planets[i],at=source(p,groundHeightAt)
 f.zone='planet';f.planet=i;f.destPlanet=i;f.launching=false
 f.localPos.splice(0,3,at[0]+dx,at[1],at[2]);f.v.fill(0)
 for(let k=0;k<3;k++)f.worldPos[k]=p.top[k]+f.localPos[k]
}
function crew(m,i,n){
 const s=m.s,f=s.fighters[m.seat]
 const hands=[f,...s.fighters.filter(x=>x.side===f.side&&x.i!==f.i&&x.kin.canCarry&&x.kin.canFly)].slice(0,n)
 assert.equal(hands.length,n)
 hands.forEach((x,j)=>place(s,x,i,j*.8))
 return hands
}
const again=m=>{
 const note=m.book.save(),r=continueDay(createMatch,note,405)
 assert.equal(r.book.save()===note,true,'same day, same hands')
 return r
}
const hush=()=>{}
test('nobody can lift 368 kg alone or strike on a lift. One load, four bodies, one direction',()=>{
 const m=play(),s=m.s,a=goods(s),w=a.lots[4],hands=crew(m,4,4),[lead]=hands
 assert.equal(liftHere(s,w,lead,hands.slice(1,3),groundHeightAt,hush),false)
 assert.equal(w.stock,RESERVE)
 m.step({cargo:'take',strike:true,beam:true})
 assert.equal(w.unit.ids.length,4)
 assert.equal(w.stock,RESERVE-1)
 assert.equal(weightError(a),0)
 const r=again(m)
 for(let j=0;j<95;j++){
   const keys={move:[1,0,0],strike:true,beam:true,grab:true,mine:true}
   m.step(keys);r.step(keys)
   assert.ok(s.fighters.filter(f=>w.unit.ids.includes(f.i)).every(f=>!f.wantStrike&&!f.wantBeam&&f.carryingBody<0))
   assert.equal(s.stepEvents.some(e=>['strike','beam'].includes(e.type)&&w.unit.ids.includes(e.by)),false)
 }
 assert.equal(r.stateHash(),m.stateHash())
 assert.ok(soundLoad(s));assert.equal(m.audit().treasureErrKg,0)
 assert.ok(m.audit().lightErrJ<1)
 const ids=w.unit.ids.slice()
 w.unit.ids[1]=w.unit.ids[0]
 assert.equal(soundLoad(s),false)
 w.unit.ids=ids
 w.stock++
 assert.equal(soundLoad(s),false)
})
test('no credit at the find. Drop into rival hands, keep the same weight and only pay at a home yard',()=>{
 const m=play(),s=m.s,a=goods(s),w=a.lots[3],[lead]=crew(m,3,1)
 const foe=s.fighters.find(f=>f.side===1&&f.kin.canCarry)
 place(s,foe,3,1)
 assert.ok(liftHere(s,w,lead,[],groundHeightAt,hush))
 assert.ok(!bank(s,w,hush));assert.equal(outfit(a,0,3),0)
 assert.ok(letGo(s,w,false,hush));assert.equal(w.unit.where,'loose')
 for(let j=0;j<5;j++)m.step()
 assert.equal(w.unit?.home,1)
 assert.equal(w.unit.ids[0],foe.i)
 assert.equal(roads(a,s.time).length,0)
 assert.ok(!bank(s,w,hush))
 place(s,foe,1)
 foe.localPos=[...s.planets[1].yardAt]
 assert.ok(bank(s,w,hush));assert.ok(!bank(s,w,hush))
 assert.equal(outfit(a,0,3),0);assert.equal(outfit(a,1,3),1)
 assert.equal(weightError(a),0)
})
test('an untaken throw flies under local gravity before a hand can meet it',()=>{
 const m=play(),s=m.s,[f]=crew(m,3,1)
 const w=goods(s).lots[3]
 m.step({cargo:'take'});m.step({cargo:'throw'})
 assert.equal(w.unit.where,'loose')
 const y=w.unit.pos[1],v=w.unit.v[1]
 m.step()
 assert.equal(w.unit.v[1],v-STEP*s.planets[3].medium.fallG)
 assert.notEqual(w.unit.pos[1],y)
 again(m)
})
