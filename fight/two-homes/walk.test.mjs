import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP} from './law.mjs'
import {course} from './helm.mjs'
import {yardWalk,unloaded} from './walk.mjs'
import {tagMine} from './cargo.mjs'

function landing(seat=10,distance=53){
  const match=createMatch({seed:405,sky:405,seat,forever:true})
  const s=match.s,f=s.fighters[seat],p=s.planets[f.planet],rock=s.planets[2]
  const n=rock.nodes.find(n=>n.metalKg>0)
  rock.groundMetalKg-=n.metalKg;n.mined=true
  f.carry.metalKg=n.metalKg;tagMine(s.stats.day,seat,n)
  f.localPos.splice(0,3,p.yardAt[0]+distance,p.yardAt[1],p.yardAt[2])
  f.worldPos.splice(0,3,...f.localPos.map((a,i)=>a+p.top[i]))
  const walk=yardWalk()
  const tap=(grab=false,move=[0,0,0],other={})=>walk.steer(s,f,{seat,grab,move,...other},'fly')
  return {match,s,f,p,walk,tap,kg:n.metalKg}
}

for(const seat of [0,10])test('from 53 m away, go to the yard through physical movement and unload once on side '+seat/10,()=>{
  const {s,f,match,tap,kg}=landing(seat)
  assert.equal(course(s,f).label,'Yard')
  let deposits=0,at=0,step=0
  for(;step<8/STEP;step++){
    const raw=tap(true)
    if(!step)assert.equal(raw.deposit,undefined)
    const distance=Math.hypot(...f.localPos.map((v,i)=>v-s.planets[f.planet].yardAt[i]))
    if(raw.deposit)assert.ok(distance<=11)
    assert.equal(raw.grab,false)
    match.step(raw)
    for(const e of match.events)if(e.type==='delivered'&&e.by===seat){
      at=distance;deposits++
      assert.ok(unloaded(e,s).startsWith(Math.round(kg)+' kg delivered'))
    }
    if(deposits&&step>4/STEP)break
  }
  assert.equal(deposits,1)
  assert.ok(at>0&&at<=11)
  assert.ok(s.stats.day.shipped[f.side]>=kg)
  assert.equal(f.carry.metalKg,0)
  const a=match.audit()
  assert.ok(a.lightErrJ<1&&a.metalErrKg<1e-6&&a.stoneErrKg<1e-6)
})
test('a short tap can be cancelled, releasing control to a person on the same tick',()=>{
  const {walk,tap,f}=landing()
  for(const cancel of [()=>tap(false,[0,0,1]),()=>tap(true),()=>tap(false,[0,0,0],{strike:true}),()=>walk.clear()]){
    tap(false);tap(true)
    assert.ok(walk.on)
    assert.ok(tap(false).move[0]<0)
    const raw=cancel()
    if(raw?.move[2])assert.deepEqual(raw.move,[0,0,1])
    assert.equal(walk.on,false)
    assert.deepEqual(tap(false).move,[0,0,0])
  }
  tap(true);f.state='down'
  assert.deepEqual(tap(false).move,[0,0,0])
  assert.equal(walk.on,false)
})
test('the unload zone uses a full three-dimensional distance and cannot be activated on Cinder',()=>{
  const {f,tap,walk,match,s}=landing(0,0)
  f.localPos[1]+=12
  assert.ok(!tap(true).deposit)
  assert.equal(walk.on,true)
  s.time+=3
  assert.deepEqual(tap(false).move,[0,0,0])
  assert.equal(walk.on,false)
  f.localPos[1]-=12
  assert.equal(tap(true).deposit,true)
  walk.clear();f.planet=2
  const raw=tap(true)
  assert.equal(raw.grab,true)
  assert.equal(raw.deposit,undefined)
  assert.equal(walk.on,false)
})
