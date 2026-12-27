import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,ledger,near} from './road.mjs'
import {AGAIN} from '../clocks.mjs'
import {energyOf,body} from '../clash.mjs'
import {care} from './care.mjs'
import {choose,mend} from '../share.mjs'
import {add} from './law.mjs'

const cast=(a,line,ticks=1,aim=[1,0,0])=>advance(a,ticks,i=>i?null:[{say:line,aim}])

test('hold hangs in the air and spends light holding back a moving body, guard answers it',()=>{
  const a=street(),s=a.s,f=s.f[1]
  cast(a,'wind hold',70)
  const q=s.say.air[0],x=q.x[0]
  near(q.travel,q.range)
  advance(a,20)
  near(q.x[0],x)
  f.x=[x+1,71,0];f.v=[-30,0,0];f.p=body({mass:f.mass,v:f.v}).p
  const E=q.energy
  const held=advance(a,1,()=>[{}, {move:[-1,0,0]}])
  assert.ok(held.some(e=>e.part==='hold'))
  assert.ok(q.energy<E&&Math.abs(f.v[0])<30)
  assert.ok(!f.chips.length)
  const guard=advance(a,3,()=>[{}, {guard:true}])
  assert.ok(guard.some(e=>e.part==='catch'))
})
test('a growing seed opens over time, spends on a wider circle and can be cut short by its speaker',()=>{
  const a=street(),s=a.s
  cast(a,'seed grow wide')
  const q=s.say.air[0],r=q.radius
  advance(a,110)
  assert.ok(q.radius>r*2)
  assert.ok(q.travel<=q.range)
  const e=advance(a,1,()=>[{say:'no'}])
  assert.ok(e.some(e=>e.part==='let'))
  assert.equal(s.say.air.length,0)
  assert.ok(s.say.heat>0)
})
test('a veil drinks a passing beam, and only up to the light it still has',()=>{
  for(const ratio of [.2,5]){
    const a=street(),s=a.s
    cast(a,'dark hide',70)
    const q=s.say.air[0],fuel=q.energy,E=ratio*fuel
    const b={by:1,energy:E,from:[q.x[0]+5,q.x[1],0],dir:[-1,0,0],head:0,born:s.time,done:0}
    s.f[0].x[2]=24 // room past the veil to observe the surviving light
    s.beams.push(b)
    const e=advance(a,1).find(e=>e.part==='hide')
    assert.ok(e&&e.energy>0)
    assert.ok(E-b.energy<=fuel+.0001)
    near(E-b.energy,e.energy)
    assert.equal(b.done>0,ratio<1)
    assert.equal(s.say.air.length,ratio<1?1:0)
  }
})
test('carry offers a gift. Only a gathering friend can take it, and only once',()=>{
  for(const yes of [true,false]){
    const a=street({gentle:true,fighters:[0,1,2].map(i=>({side:i===2?'far':'here',mind:false,x:[i*13,70,0]}))}),s=a.s
    const f=s.f[1],before=f.charge
    const e=advance(a,170,i=>[{say:i?null:'light carry',aim:[1,0,0]},{gather:yes},{}])
    const gifts=e.filter(e=>e.part==='carry')
    assert.equal(gifts.length,yes?1:0)
    near(f.charge-before,s.say.given)
    assert.ok(!yes||s.say.given>0&&s.say.given<s.say.paid)
    assert.equal(s.f[2].chips.length,0)
  }
})
test('call wheels back to the speaker with a real loose piece moving in its wake',()=>{
  const a=street(),s=a.s,L=s.loose
  s.f[1].x[0]=100
  L.n=1;L.x.set([-6,72,0]);L.id[0]=6
  cast(a,'stone call',50)
  const q=s.say.air[0]
  assert.ok(q.dir[0]>0)
  assert.ok(L.v[0]<0)
  const after=energyOf(body({mass:216,v:Array.from(L.v.slice(0,3))}))
  assert.ok(after<=s.say.paid)
  const e=advance(a,240)
  assert.ok(e.some(e=>e.part==='home'))
  assert.equal(s.say.air.length,0)
  assert.equal(L.n,1)
})
function missing(f){
  const g=f.armour
  for(let x=0;x<g.X;x++)for(let y=0;y<g.Y;y++)for(let z=0;z<g.Z;z++){
    const id=g.get(x,y,z)
    if(!id)continue
    g.set(x,y,z,0)
    f.chips.push({cell:{x,y,z,id},x:[f.x[0]+6,70,0],v:[0,0,0],still:true,id,age:1})
    f.sore++
    return ()=>g.get(x,y,z)
  }
}
test('mend fetches the plate you lost along a continuous path and pays the price of a plate',()=>{
  const a=street(),s=a.s,f=s.f[0],check=missing(f)
  cast(a,'thread mend')
  const chip=f.chips[0],away=chip.x.slice()
  assert.equal(check(),0)
  advance(a,36)
  assert.ok(chip.x[0]<away[0]&&check()===0)
  const e=advance(a,300)
  assert.ok(e.some(e=>e.part==='mend'))
  assert.equal(f.chips.length,0)
  assert.equal(check(),chip.id)
  assert.equal(f.sore,0)
  assert.ok(s.say.work>=AGAIN.plate)
  ledger(s)
})
test('an empty coat gives nothing to mend. A plate you cannot pay for stays lost',()=>{
  const a=street(),s=a.s,f=s.f[0]
  const full=f.armour.cells.slice()
  cast(a,'light mend',600)
  assert.deepEqual(f.armour.cells,full)
  const check=missing(f)
  f.charge=1e5
  cast(a,'thread mend',500)
  assert.equal(check(),0)
  assert.equal(s.say.given,0)
  assert.equal(s.say.work<AGAIN.plate,true)
})
test('dark pulls where stone pushes, wind lifts and time borrows the same short pause for both',()=>{
  for(const root of ['dark','stone','wind','time']){
    const a=street(),s=a.s,[f,o]=s.f
    const hit=advance(a,170,i=>i?null:[{say:root+' push'}],'hit').at(-1)
    assert.equal(hit?.part,'hit',root)
    if(root==='time')assert.ok(f.pause===o.pause&&o.pause>0&&o.pause<=.11)
    else if(root==='wind')assert.ok(o.p[1]>0)
    else assert.equal(o.p[0]>0,root==='stone')
  }
})
test('fire entering the real sea loses heat to steam before it can touch another body',()=>{
  const a=street({seas:true}),s=a.s
  s.f[0].x=[-4,6,0];s.f[1].x=[4,6,0]
  const e=cast(a,'fire push',55,[0,-1,0])
  assert.ok(e.some(e=>e.part==='steam'&&e.kilos>0))
  assert.equal(s.say.air.length,0)
})

test('the crack in a real plate gives its stored light back to the same Super Atom as a hand would',()=>{
  const a=street({whole:true}),s=a.s,f=s.f[0],check=missing(f)
  const before=s.atom.home
  const paid=f.charge
  cast(a,'thread mend')
  advance(a,300)
  assert.ok(check()>0)
  assert.ok(s.atom.home>before,'the returning light reaches home')
  assert.ok(f.charge<paid,'the gift from the crack does not refill the speaker')
  ledger(s)
})

test('the exact joules from closing a seam come home, separate from the word and the aura',()=>{
  const a=street({whole:true}),s=a.s,f=s.f[0]
  const check=missing(f),c=f.chips[0],{x,y,z}=c.cell
  const to=add(add(add(f.x,[f.face[2],0,-f.face[0]],(x-3)*.24),[0,1,0],(y-6)*.24),f.face,(z-1.5)*.24)
  c.x=to
  const q={by:0,form:{verb:'mend'},x:to,dir:[0,0,1],energy:1e6,radius:1}
  const who=choose({...f,charge:q.energy-AGAIN.plate},'mend')
  const hand=mend(who,{x:c.x,v:c.v,kilos:.8,home:to,mat:c.id&7,cell:.19,of:0},1/120,f)
  assert.ok(hand.set&&hand.back>0)
  const before=s.atom.home
  const tend=care({s,solid:()=>0,spend:(q,J)=>{q.energy-=J},tell:()=>{},trace:()=>{}})
  tend(q,1/120,[{},{}])
  assert.equal(check(),c.id)
  near(s.atom.home-before,hand.back)
  near(q.energy,0)
})

test('a thread waits until a chip is safe for the law of weight to carry',()=>{
  const a=street({whole:true}),s=a.s,f=s.f[0],check=missing(f),c=f.chips[0]
  c.v=[1201,0,0]
  const q={by:0,form:{verb:'mend'},x:[...c.x],dir:[1,0,0],energy:1e6,radius:1}
  const tend=care({s,solid:()=>0,spend:()=>assert.fail('the thread had no valid plate'),tell:()=>{},trace:()=>{}})
  assert.equal(tend(q,1/120,[{},{}]),undefined)
  assert.equal(check(),0)
  assert.equal(f.chips.length,1)
})
