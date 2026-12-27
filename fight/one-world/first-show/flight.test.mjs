// From inside a laid game, run node fight/one-world/first-show/flight.test.mjs.
// For an untouched comparison set GAME to the absolute path of the old game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const game=process.env.GAME?pathToFileURL(resolve(process.env.GAME,'fight')+'/'):new URL('../../',import.meta.url)
const load=file=>import(new URL(file+'.mjs',game))
const {arena,still}=await load('arena'),{C,body,energyOf}=await load('clash'),{beam,seam,meet,mirror,steer}=await load('seam')
const add=(p,q)=>p.map((v,i)=>v+q[i])
const close=(got,want,tol=1e-6)=>assert.ok(Math.abs(got-want)<tol,got+' differs from '+want)
const idle={move:[0,0,0]}
function sky(offset) {
  const a=arena({seed:5,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,city:'sky'})
  for(const f of a.s.f)f.x=add(f.x,offset)
  a.s.aloft.at=add(a.s.aloft.at,offset)
  return a
}
function recall(offset) {
  const a=sky(offset),arms=a.arms(),t=arms.things[0]
  arms.part(t,[0,1,0],20,'hit',1)
  let top=0,back=0
  for(let i=0;i<240;i++){
    a.step([i>10?{...idle,call:true}:idle,idle])
    const v=Math.hypot(...t.v)
    assert.ok(v<C,'step '+i+' speed '+v+' at '+offset)
    top=Math.max(top,v)
    if(t.by===t.owner&&!back)back=i+1
  }
  assert.ok(back>11 && arms.armed(a.s.f[0]),'blade never returned')
  return {top,back}
}
for(const offset of [[26000,0,0],[-200000,0,180000],[0,250000,0]])test('in the moving sky the dropped blade returns just as it does at home, '+offset,()=>{
  const home=recall([0,0,0]),far=recall(offset)
  assert.equal(far.back,home.back)
  close(far.top,home.top)
})
function fire(offset) {
  const a=sky(offset),s=a.s,cast={...still,power:'beam'}
  for(const f of s.f){ f.charge=3e7; f.x=add([(f.i-.5)*22,70,0],offset) }
  const events=[]
  for(let i=0;i<120;i++){
    a.step(i===0?[cast,cast]:[idle,idle])
    for(const e of s.events)if(e.type==='seam-open'||e.type==='burn')events.push([i,e.type])
    for(const q of s.seams){
      const l=q.it.ledger()
      assert.ok(l.part<1e-8,'energy ledger')
      for(const h of q.it.s.lean)assert.deepEqual(h.from,s.f[h.id].x)
    }
  }
  assert.equal(events.filter(e=>e[1]==='seam-open').length,1,'one collision')
  assert.equal(events.filter(e=>e[1]==='burn').length,0,'neither beam passed through')
  return events
}
test('two actual beams meet on the same step beyond 100 km in either direction',()=>{
  const here=fire([0,0,0])
  for(const offset of [[200000,0,0],[-200000,0,-180000],[0,200000,0]])assert.deepEqual(fire(offset),here)
})
test('an entire travelling clash follows the hands across the old boundary',()=>{
  const c=seam({at:[99999,90,0]})
  c.lean({side:0,id:0,from:[99979,90,0]})
  c.lean({side:1,id:1,from:[100019,90,0]})
  c.carry([4,0,0],0)
  c.step([{from:[99983,90,0],push:1,charge:1e7},{from:[100023,90,0],push:1,charge:1e7}],1/120)
  assert.deepEqual(c.s.lean[1].from,[100023,90,0])
  assert.ok(c.ledger().part<1e-8)
})
test('a place is not a direction, a beam length, a teleport or an unbounded number',()=>{
  const ray=beam({from:[200000,0,0]})
  for(const v of [[1e9,0,0],[Infinity,0,0],[NaN,0,0],[0,0],['1',0,0],Array(3)]){
    assert.throws(()=>beam({from:v}),RangeError)
    assert.throws(()=>seam({at:v}),RangeError)
  }
  const far=[200000,0,0]
  for(const bad of [()=>beam({aim:far}),()=>mirror(ray,far),()=>steer(ray,far,1/120),
      ()=>meet(ray,ray,200000,10),()=>seam().carry(far,0)])assert.throws(bad,RangeError)
})
test('an open world has a flat sea wind inside the atmosphere, and no such force outside',()=>{
  function blow(inside,from){
    const a=sky([0,0,0]),arms=a.arms(),t=arms.things[0]
    // The town's open-world mode uses per-person layers instead of the separate sky arena.
    a.s.aloft=null
    a.s.climb={inside:from===0?[inside,!inside]:[!inside,inside]}
    arms.part(t,[0,1,0],1,'hit',1)
    t.x=[26000,3000,0];t.v=[0,0,0];t.from=from
    arms.step(1/120)
    return t.v[0]
  }
  for(const from of [0,1]){
    assert.equal(blow(false,from),0)
    const wind=(26000-165)*4/120
    close(blow(true,from),-wind/Math.hypot(1,Math.hypot(wind,16/120)/C))
  }
})
test('a loose hilt separated from the flying group stays below light on its way back',()=>{
  const a=sky([0,0,0]),arms=a.arms(),t=arms.things[0]
  arms.part(t,[0,1,0],1,'hit',1)
  t.x=[26000,70,0];t.v=[0,0,0]
  for(let i=0;i<120;i++){
    arms.step(1/120)
    assert.ok(Math.hypot(...t.v)<C,'step '+i+' speed '+Math.hypot(...t.v))
  }
  assert.ok(t.x[0]<26000)
})

test('releasing a blade while flying near light keeps all momentum and accounts for the energy',()=>{
  const a=sky([0,0,0]),arms=a.arms(),t=arms.things[0],f=a.s.f[0]
  f.v=[C-5,0,0];f.p=body(f).p
  const before=[...f.p],mass=f.mass,had=energyOf(f)
  arms.part(t,[1,0,0],20,'hit',1)
  const blade=body(t)
  assert.ok(Math.hypot(...t.v)<C && t.v[0]>C-5)
  assert.equal(f.mass+t.mass,mass)
  add(f.p,blade.p).forEach((p,i)=>close(p,before[i],1e-5))
  close(energyOf(f)+energyOf(blade)-had,a.s.arms.given,.01)
})
