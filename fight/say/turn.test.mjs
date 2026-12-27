import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,near,ledger} from './road.mjs'
import {len,sub} from './law.mjs'
import {laws,energyOf,body} from '../clash.mjs'
import {copy,back} from '../kept.mjs'
import {makeVoice} from './voice.mjs'
import {listen} from '../talk.mjs'
import {X,Z} from '../city.mjs'

const catchOne=()=>{
  const a=street(),s=a.s
  advance(a,155,i=>[{say:i?null:'water push'}, {guard:true}],'catch')
  advance(a,28,()=>[{}, {guard:true}])
  assert.equal(s.say.air[0].heldBy,1)
  return a
}
test('leaning on release turns the return, and resting the stick still sends it home',()=>{
  for(const z of [-1,0,1]){
    const a=catchOne(),s=a.s,q=s.say.air[0],bill=s.say.paid,E=q.energy
    const e=advance(a,4,()=>[{}, {move:[0,0,z]}],'throw')
    assert.equal(e.at(-1)?.part,'throw')
    assert.equal(q.by,1)
    assert.ok(q.dir[0]<-.5)
    assert.ok(z?q.dir[2]*z>.46:Math.abs(q.dir[2])<.01)
    assert.ok(q.energy<E)
    near(s.say.paid,bill)
    near(len(q.dir),1)
    const events=advance(a,160)
    assert.equal(events.some(x=>x.part==='hit'&&x.to===0),!z)
  }
})
test('a return can follow the focus already chosen by the hand',()=>{
  const fighters=[[-16,70,0],[16,70,0],[16,70,18]].map((x,i)=>({side:i,x,mind:false}))
  const a=street({fighters}),s=a.s
  advance(a,155,i=>[{say:i?null:'water push',aim:[1,0,0]},{guard:true},{}],'catch')
  advance(a,24,()=>[{}, {guard:true,target:2},{}])
  const q=s.say.air[0]
  assert.ok(q.intent&&q.intent[2]>.85)
  const e=advance(a,160,()=>[{}, {target:2},{}],'hit')
  assert.equal(e.at(-1)?.to,2)
})
test('a carried catch cannot come out on the far side of a fresh wall',()=>{
  const a=catchOne(),s=a.s,q=s.say.air[0]
  q.x=[-1,71,1]
  s.f[1].x=[3,70,1]
  s.grid.set(X/2,35,Z/2,5)
  const e=advance(a,24,()=>[{}, {guard:true}])
  assert.ok(e.some(x=>x.part==='let'||x.part==='wall'))
  assert.ok(!s.say.air.length)
  assert.equal(s.grid.get(X/2,35,Z/2),5)
})

function wind(kind='fire',reserve=8e6,side=0){
  const a=street(),s=a.s
  s.f[0].x=[-18,70,0];s.f[1].x=[18,70,0]
  s.f[side].charge=reserve
  const start=s.f.map((_,i)=>({say:i===side?'wind hold wide':kind+' push',aim:[i?-1:1,0,0]}))
  const spoke=advance(a,1,()=>start)
  const sheet=s.say.air[side],word=s.say.air[1-side],E=word.energy,G=sheet.energy
  const watching=[]
  let bent=0,first=null
  for(let k=0;k<190;k++){
    const d=word.dir,old=sheet.energy
    const events=advance(a,1)
    watching.push(...events)
    const angle=len(sub(word.dir,d))
    if(angle>1e-8){
      bent++
      assert.ok(angle<.06,'at most one small turn per tick')
      assert.ok(sheet.energy<old)
      const mass=word.mass,p=mass*word.speed*laws.weight(word.speed)
      assert.ok(p*angle<=laws.beam(old-sheet.energy)+.00001)
      assert.ok(energyOf(body({mass,v:word.dir.map(k=>k*word.speed)}))<=word.energy+.001)
      near(len(word.dir),1)
      first??={angle,tick:s.tick,E:word.energy,heat:s.say.heat,G:sheet.energy}
    }
    if(!word.energy||word.x[0]*(side?-1:1)<-22)break
  }
  ledger(s)
  return {a,s,word,sheet,E,G,events:[...spoke,...watching],first,bent}
}
test('a paid standing wind bends a flame over the defender instead of eating it, on either side',()=>{
  for(const i of [0,1]){
    const {first,bent,events,word,sheet,E,G}=wind('fire',8e6,i)
    assert.ok(first&&bent>=5,'a continuous turn in the gust')
    assert.ok(first.G<G&&first.G>0)
    assert.ok(word.energy>0&&word.energy<=E&&word.dir[1]>.25)
    assert.ok(sheet.energy>0&&sheet.energy<G)
    assert.ok(!events.some(e=>e.part==='hit'&&e.to===i))
    const turns=events.filter(e=>e.part==='bend')
    assert.equal(turns.length,1,'one notice per passage')
    assert.equal(turns[0].by,i)
    assert.equal(turns[0].to,1-i)
  }
})
test('one breath of wind moves heavier stone less, and a thinner wind cannot match a full one',()=>{
  const fire=wind(),stone=wind('stone'),faint=wind('fire',200000)
  assert.ok(fire.first&&stone.first&&faint.first)
  assert.ok(fire.first.angle>stone.first.angle*2)
  assert.ok(fire.first.angle>faint.first.angle*2)
  assert.ok(faint.events.some(e=>e.part==='hit'&&e.to===0))
})
test('a gust already partway through a bend takes exactly the same next steps after rewind',()=>{
  const a=street(),s=a.s
  advance(a,170,i=>i?null:[{say:'wind hold wide',aim:[1,0,0]},{say:'fire push',aim:[-1,0,0]}],'bend')
  assert.ok(s.events.some(e=>e.part==='bend'))
  const snapshot=copy([a])
  const go=()=>{const events=advance(a,45);return [events,a.print(),s.say.paid,s.say.work,s.say.heat,structuredClone(s.say.air)]}
  const first=go()
  back(snapshot)
  assert.deepEqual(go(),first)
})
test('a meeting is remembered from both sides and never gives away the other shape',()=>{
  for(const [pair,detail] of [[['fire push','water push'],/steam/i],[['wind hold wide','fire push'],/bent|wind turned|turned by wind/i]]){
    const a=street(),s=a.s
    const events=advance(a,105,i=>i?null:pair.map((say,j)=>({say,aim:[j?-1:1,0,0]})))
    for(let i=0;i<2;i++){
      const text=[],v=makeVoice({note:t=>text.push(t),ask:()=>{}})
      for(const e of events)v.hear(e,i,s)
      v.send('my words',listen('my words'),{s,me:i})
      assert.match(text.at(-1),detail)
      assert.ok(text.at(-1).includes(pair[i])&&!text.at(-1).includes(pair[1-i]))
    }
  }
})
test('the page follows the original word through a catch and return, not a stranger’s matching shape',()=>{
  const a=street(),s=a.s
  const events=advance(a,165,i=>[{say:i?null:'thread push'},{guard:true}],'catch')
  events.push(...advance(a,4))
  for(let i=0;i<2;i++){
    const text=[],v=makeVoice({note:t=>text.push(t),ask:()=>{}})
    v.hear({part:'speak',energy:1e6,by:i,key:'thread push'},i,s)
    for(const e of events)v.hear(e,i,s)
    v.send('my words',listen('my words'),{s,me:i})
    assert.equal(/thrown back/i.test(text.at(-1)),i===0)
  }
})
