// The clash subsystem with real seams and real velocity. No city, enemies, or graphics in the timing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {clashes} from '../clashes.mjs'
import {velocity} from '../clash.mjs'
import {BITE,FULL} from '../arena.mjs'
import {sub,length,add} from './takeover.law.mjs'
const dt=1/120,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
function fixture(pairs=1){
  const s={loose:{n:0},seams:[],sides:[0,1],f:[],beams:[],atom:{home:0},wells:[],tick:0,time:0}
  const events=[],wounds=[],noop=()=>{}
  let wall=false
  const c=clashes({s,FULL,BITE,price:{beam:14e6},cruise:58,fight:true,braced:true,shade:true,takeover:1,
    dice:()=>.5,solid:()=>wall,chip:(f,J)=>{wounds[f.i]+=J;return 0},velocity,shock:noop,wave:noop,say:(type,at,o)=>events.push({type,at,...o}),
    CELL:2,grid:{X:0,Y:0,Z:0},room:5000})
  function person(side,x){
    const i=s.f.length
    s.f.push({i,side,x,heldBy:[],charge:FULL,mass:400,down:0,p:[0,0,0],v:[0,0,0]})
    wounds.push(0);return s.f[i]
  }
  for(let j=0;j<pairs;j++)for(let k=0;k<2;k++){
    const f=person(k,[k?25:-25,100,j*80])
    s.beams.push({by:f.i,dir:[k?-1:1,0,0],from:f.x,head:26})
  }
  c.cross();assert.equal(s.seams.length,pairs)
  const step=(input=null)=>{
    s.time+=dt;s.tick++
    c.hands(s.f.map(f=>({move:[0,0,0],lean:input?.(f)??(f.side?.75:1.7)})))
    c.step(dt)
  }
  function until(done,ask){
    for(let i=0;i<1000;i++){if(done())return;step(ask)}
    assert.fail('unreached '+done)
  }
  return {s,c,step,events,wounds,until,person,block(){wall=true},q:s.seams[0]}
}
test('three and four hands share one blow, other simultaneous fights have their own ledgers',()=>{
  for(const n of [3,4]){
    const {s,q,c,person,until,wounds}=fixture(2)
    const first=[...s.seams]
    until(()=>q.it.s.energy>1e6)
    for(let i=2;i<n;i++){const f=person(i===2?1:0,[i===2?25:-25,100,6]);c.draw(f,s.f[0]);assert.equal(f.seam,q)}
    until(()=>q.it.s.energy>4e6)
    q.fight.lead=.86
    until(()=>q.fight.run?.phase==='drive')
    const initial=s.f.map(f=>[...f.p])
    until(()=>q.gone)
    const r=q.fight.run
    assert.equal(r.targets.length,2);assert.equal(r.sources.length,n-2)
    near(r.targets.reduce((a,t)=>a+t.share,0),1)
    const reaction=r.sources.reduce((a,t)=>add(a,t.recoil,1),[0,0,0])
    for(const t of r.targets){
      near(wounds[t.id],t.hurt);assert.ok(t.impulse>0)
      near(length(sub(s.f[t.id].p,add(initial[t.id],t.direction,t.impulse))),0)
    }
    near(length(r.targets.reduce((a,t)=>add(a,t.direction,t.impulse),reaction)),0)
    for(const m of first)near(m.it.ledger().off,0)
  }
})
test('an interruption leaves a fixed address, a replacement there catches the light and a wall ends it',()=>{
  const {q,s,person,step,until,block,events}=fixture()
  until(()=>q.it.s.energy>2e6)
  const other=s.f[1],at=[...other.x]
  other.down=1;step();other.x=[120,40,50]
  const replacement=person(2,at)
  until(()=>q.fight.run.phase==='drive')
  assert.equal(q.fight.run.targets[0].id,replacement.i)
  until(()=>q.fight.run.elapsed>.12)
  assert.ok(replacement.v[0]>0)
  block();step()
  assert.ok(q.gone);assert.equal(q.fight.run.reason,'contact')
  assert.deepEqual(q.fight.blast.at,at);assert.equal(events.filter(e=>e.type==='clash-blast').length,1)
  assert.ok(replacement.safe>s.time)
})
test('one real saving press, then no second chance or double payment',()=>{
  const {q,s,step,until}=fixture()
  until(()=>q.it.s.energy>2e6)
  q.fight.lead=.86;step()
  const save=()=>{q.it.s.phase=0;q.it.s.beat=0;step(()=>1.7)}
  save();assert.ok(q.fight.saved);assert.equal(q.fight.run,null)
  const before=s.f[1].charge
  until(()=>s.time>q.fight.until)
  assert.ok(s.f[1].charge<before)
  q.fight.lead=.86;step();save()
  assert.ok(q.fight.run)
  until(()=>q.gone);near(q.it.ledger().off,0)
})
test('three overlapping contests, approach and drive, mean CPU per step',()=>{
  let us=0,count=0
  for(let i=0;i<18;i++){
    const {step,s}=fixture(3)
    const t=process.cpuUsage()
    let n=0
    while(!s.seams[0].gone&&n<800){step();n++}
    const spent=process.cpuUsage(t)
    assert.ok(s.seams.every(m=>m.fight.run?.used===1))
    if(i>=3){count+=n;us+=spent.user+spent.system}
  }
  console.log('three simultaneous clashes',count,'steps',us/count,'us/step')
  assert.ok(us/count<=150)
})
test('water and ground stop the same drive at the body without a second impulse',()=>{
  for(const ground of [true,false]){
    const {q,s,step,until,events}=fixture()
    until(()=>q.fight.run?.elapsed>.13)
    const t=q.fight.run.targets[0],f=s.f[t.id],before=[...f.p],given=t.impulse
    if(ground)f.rub=s.tick+1
    else f.sea={impact:s.tick+1,wet:.5}
    step()
    assert.ok(q.gone)
    near(length(sub(f.p,before)),t.impulse-given)
    assert.deepEqual(events.find(e=>e.type==='clash-blast').at,f.x)
    assert.equal(q.fight.run.reason,'contact')
  }
})
test('a fall longer than the old guard stays safe through landing even after the picture is gone',()=>{
  const {q,s,step,until}=fixture()
  until(()=>q.gone)
  const f=s.f[q.fight.run.targets[0].id]
  f.down=4
  for(let i=0;i<370;i++){step();assert.ok(f.safe>s.time)}
  f.rub=s.tick+1;step();assert.ok(f.safe>s.time)
  for(let i=0;i<360;i++)step()
  assert.ok(f.safe<s.time)
})
