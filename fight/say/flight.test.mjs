import test from 'node:test'
import assert from 'node:assert/strict'
import {copy,back} from '../kept.mjs'
import {city,CELL,X,Z} from '../city.mjs'
import {body,energyOf} from '../clash.mjs'
import {street,advance,ledger,near} from './road.mjs'

test('a new pair glows once, the same request in another language is an echo, one voice at a time',()=>{
  const a=street(),s=a.s
  const [first]=advance(a,1,()=>[{say:'wind push'}])
  assert.equal(first.fresh,true)
  const one=s.say.air[0].energy
  const short=advance(a,1,()=>[{say:'wind push'}])
  assert.equal(short[0].part,'refuse')
  assert.equal(s.say.air.length,1)
  advance(a,50)
  const again=advance(a,1,()=>[{say:'empuja el viento'}]).at(-1)
  assert.ok(again.echo&&!again.fresh)
  assert.ok(s.say.air.at(-1).energy<one*.65)
  advance(a,50)
  const other=advance(a,1,()=>[{say:'wind split'}]).at(-1)
  assert.equal(other.fresh,true)
  assert.equal(other.echo,false)
})
test('a fan breaks from one tip into five paths, and never pays or spends the same light twice',()=>{
  const a=street(),s=a.s
  advance(a,1,()=>[{say:'water split many wide'}])
  assert.equal(s.say.air.length,1)
  const cost=s.say.paid
  const forks=advance(a,64)
  assert.ok(forks.some(e=>e.part==='split'))
  assert.equal(s.say.air.length,5)
  assert.equal(new Set(s.say.air.map(q=>q.dir[2])).size,5)
  advance(a,480)
  near(s.say.paid,cost)
  assert.equal(s.say.air.length,0)
  assert.equal(s.say.traces.length,0)
})
test('the water and fire themselves meet in the air, steam rises and only the stronger survives',()=>{
  for(const fireWins of [true,false]){
    const a=street(),s=a.s
    s.f[fireWins?1:0].charge=1e6
    const e=advance(a,160,i=>i?null:[{say:'fire push'},{say:'water push'}],'steam').at(-1)
    assert.equal(e.part,'steam')
    assert.ok(e.kilos>0&&e.at[0]>-16&&e.at[0]<16)
    near(e.kilos*2.6e6,e.energy)
    assert.equal(s.say.air.length,1)
    assert.equal(s.say.air[0].by,fireWins?0:1)
  }
})
test('a gravity well bends a moving word and its heart takes the remaining light',()=>{
  const a=street(),s=a.s
  s.wells.push({by:0,at:[-4,71,6],born:-.6,m:1,life:4})
  advance(a,32,i=>i?null:[{say:'stone push'}])
  const q=s.say.air[0]
  assert.ok(q.dir[2]>.03)
  s.wells[0].at=q.x.slice()
  const m=s.wells[0].m
  const got=advance(a,1)
  assert.ok(got.some(e=>e.part==='well'))
  assert.ok(s.wells[0].m>m)
  assert.equal(s.say.air.length,0)
})
test('a wall between the two of you takes the word before the person behind it',()=>{
  const grid=city(2,'sky'),a=street({city:grid}),s=a.s
  for(let y=33;y<39;y++)for(let z=Z/2-1;z<=Z/2;z++)grid.set(X/2,y,z,1)
  const before=a.blocks()
  const events=advance(a,120,i=>i?null:[{say:'stone push sharp'}],'wall')
  const hit=events.at(-1)
  assert.equal(hit.part,'wall')
  assert.ok(hit.at[0]>=0&&hit.at[0]<CELL)
  assert.equal(s.f[1].p[0],0)
  assert.ok(s.loose.n>0)
  assert.equal(a.blocks(),before)
})
test('the same street at peace never hurts somebody and a friend in a gentle arena is passed by',()=>{
  const a=street({climb:{}}),s=a.s
  s.f[0].x=[-6,80,0];s.f[1].x=[6,80,0]
  const events=advance(a,180,i=>[{aim:[1,0,0],say:i?null:'fire push'},{}])
  assert.equal(s.climb.mood,'calm')
  assert.equal(s.f[1].chips.length,0)
  assert.ok(!events.some(e=>e.part==='hit'))
  const b=street({gentle:true,fighters:[0,1,2].map(i=>({side:i===2?'foe':'pal',mind:false,x:[i*15,70,0]}))})
  const hit=advance(b,200,i=>i?null:[{say:'fire push'}],'hit').at(-1)
  assert.equal(hit.to,2)
  assert.equal(b.s.f[1].chips.length,0)
  assert.ok(b.s.f[2].chips.length>0)
})
test('a person going faster than their width in one step cannot tunnel through a word',()=>{
  const a=street(),s=a.s
  advance(a,30,i=>i?null:[{say:'thread push sharp'}])
  const q=s.say.air[0],f=s.f[1],v=[0,0,1050]
  f.x=[q.x[0],q.x[1],-4.5];f.v=v;f.p=body({mass:f.mass,v}).p
  const had=energyOf(f)
  const hit=advance(a,1).at(-1)
  assert.equal(hit?.part,'hit')
  assert.ok(energyOf(f)-had<=s.say.paid)
})
test('a small unknown word never damages anyone or writes a false discovery',()=>{
  const a=street()
  a.s.f[1].x=[-12,70,0]
  const events=advance(a,180,i=>i?null:[{say:'pluvin'}])
  assert.equal(events[0].tiny,true)
  assert.ok(a.s.say.paid>0&&a.s.say.paid<=8000)
  assert.equal(a.s.f[1].chips.length,0)
  assert.ok(!events.some(e=>e.fresh||e.part==='hit'))
})
test('a rewind respects light still in the air and changes of place empty it',()=>{
  const a=street(),s=a.s
  a.step([{say:'wind split'}])
  const first=copy([a])
  const fly=()=>[advance(a,55),a.print(),structuredClone(s.say)]
  const trace=fly()
  back(first)
  assert.deepEqual(fly(),trace)
  a.drop();ledger(s)
  assert.equal(s.say.air.length,0)
})
