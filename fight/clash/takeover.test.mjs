// Harbor 53. Find each encounter by its hands and its events, never a tick number.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
import {bodyGets,parts} from './struggle.law.mjs'
import {wound} from '../clashes.mjs'
import {drawSeam} from '../stage.mjs'
const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,`${x} vs ${y}`)
const records=[]
for(const seed of [7,11,6]){
  const g=games({seed,many:30,show:true,own:{name:'A'},mediumRevision:1,contest:2,routing:1,walls:2,powers:2,takeover:1})
  const seen=new Map()
  for(let n=0;n<120*(seed===6?10:80)&&!g.result;n++){
    g.step()
    for(const [i,q] of g.s.seams.entries()){
      const z=q.it.s,F=q.fight,r=F.run
      let c=seen.get(q)
      if(!c){c={seed,jump:0,added:0,at:z.at,count:2,steps:0,lines:0,paint:0,paid:0};seen.set(q,c);records.push(c)}
      if(c.end)continue
      c.jump=Math.max(c.jump,gap(z.at,c.at));c.at=z.at
      if(z.lean.length>c.count){c.count=z.lean.length;c.added++}
      if(z.over){c.end=F.blast??z.over;c.run=r;continue}
      if(!r)continue
      assert.ok(q.it.ledger().part<1e-10)
      const pic=g.a.look()[i]
      if(r.phase==='drive'){
        c.steps++
        const front=r.targets.find(t=>t.id>=0),f=g.s.f[front.id]
        if(pic.lines.some(l=>l.power>0&&gap(l.points.at(-1),f.x)<1e-6))c.lines++
        let hit=false
        drawSeam({glow:(a,b,w)=>{if(gap(a,b)>.1&&w>0&&gap(b,f.x)<1e-6)hit=true},lamp(){},sheet(){},shell(){}},pic,{tint:()=>[1,.5,.2],calm:true})
        if(hit)c.paint++
        const paid=front.impulse
        c.peak=Math.max(c.peak??0,paid-c.paid);c.paid=paid
      }
    }
  }
}
for(const c of records)console.log(c.seed,c.end?.how??c.end?.lost,c.run?.reason,c.run?.closing,c.run?.arrived,c.steps,c.peak,c.paid,c.jump,c.run?.targets.map(t=>[t.id,t.share,gap(t.end,c.run.from)]))
const losses=records.filter(c=>c.end?.lost!=null)
test('a joining hand cannot teleport the light',()=>{
  assert.ok(records.some(c=>c.added))
  assert.ok(Math.max(...records.map(c=>c.jump))<=200/120+1e-8,JSON.stringify(records.map(c=>c.jump)))
})
test('the approach stays inside the takeover interval even under the field clock',()=>{
  for(const c of losses)assert.ok(c.run.arrived>=.12&&c.run.arrived<=.3+1e-9,String(c.run.arrived))
})
test('the throw builds over many steps in each world',()=>{
  const driven=losses.filter(c=>c.run?.reason!=='empty')
  assert.ok(new Set(driven.map(c=>c.seed)).size>=2)
  for(const c of driven)assert.ok(c.steps>=12&&c.peak<c.paid/5)
  assert.ok(losses.some(c=>c.seed===11&&c.run?.reason==='empty'))
})
test('light stays on the body right through the drive',()=>{
  assert.ok(losses.some(c=>c.steps));for(const c of losses)assert.equal(c.lines,c.steps)
})
test('the plain picture keeps drawing the beam even without beam shaders',()=>{
  assert.ok(losses.some(c=>c.steps));for(const c of losses)assert.equal(c.paint,c.steps)
})
test('one budget, including the last step, with no second kick or wound',()=>{
  assert.ok(losses.length)
  for(const c of losses){
    const r=c.run;assert.ok(r)
    const S=parts(r.energy).shock
    for(const t of r.targets){
      if(t.id<0)continue
      const J=bodyGets(S,r.lost,r.lost,t.mass)*t.share
      near(t.J,J)
      near(t.total,t.mass*(Math.sqrt(t.v0*t.v0+2*J/t.mass)-t.v0))
      assert.ok(t.impulse<=t.total+1e-6)
      near(t.hurt,wound(.2*r.energy,r.bite)*t.share*r.used)
      near(t.impulse,t.total*r.used)
    }
  }
})
test('a timely new press buys exactly one return',async()=>{
  const {recover}=await import('./takeover.law.mjs')
  const f={push:1.7,charge:1e6},l={cue:1},F={run:{age:.05},hands:{0:{down:false}}}
  assert.ok(recover(F,f,{...l,id:0}));F.run={age:.05};assert.ok(!recover(F,f,{...l,id:0}))
})
