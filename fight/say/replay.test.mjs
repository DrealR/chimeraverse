// The words below go through the real arena at 120 Hz. Count a journey
// only after its final piece has gone. No graphics, stubs or skipped ticks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {energyOf,body,C} from '../clash.mjs'
import {ROOTS,MARKS,VERBS,readWords} from './words.mjs'
import {price,len} from './law.mjs'
import {LIMIT} from './flight.mjs'
import {street,near} from './road.mjs'
const all=function*(){
  for(const root of ROOTS)for(const verb of VERBS)for(let k=0;k<64;k++){
    yield [root,verb,...MARKS.filter((_,i)=>k&(1<<i))].join(' ')
  }
  for(const [i,root] of ROOTS.entries())for(const [j,body] of ROOTS.entries())if(i!==j){
    for(const v of VERBS)yield [root,body,v,MARKS[(i+j)%6]].join(' ')
  }
}
const reset=(f,x)=>{
  for(const c of f.chips)f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id)
  Object.assign(f,{x:[x,70,0],face:[-Math.sign(x),0,0],p:[0,0,0],v:[0,0,0],charge:8e6,
    down:0,out:false,sore:0,pause:0,chips:[],guard:-1,guardWait:0,wantGuard:false,act:null})
}
test('5,840 unique sentences fly to completion, each refused with no light and weighed again with a full or partial voice',t=>{
  const a=street(),s=a.s,[f,o]=s.f
  const visited=new Set(),events=new Set()
  let furthest=0,steps=0,peaks=0
  for(const line of all()){
    const form=readWords(line)
    assert.equal(form.key,line)
    visited.add(line)
    const n=visited.size
    while(s.say&&s.time-s.say.voices[0].last.time<.36)a.step()
    reset(f,-8);reset(o,8)
    const start=s.total.paid,before=s.say?.paid??0
    f.charge=0
    a.step([{say:line}])
    assert.equal(s.say.air.length,0,line)
    assert.equal(s.total.paid,start,line)
    assert.equal(s.say.paid,before,line)
    const offered=f.charge=[4e7,9400000,2100,890000][n%4],bill=price(f,form)
    assert.ok(bill>0&&bill<=offered,line)
    let turns=0
    do{
      a.step(turns===0?[{say:line}]:null)
      turns++;steps++
      const b=s.say
      if(turns===1)assert.ok(s.events.some(e=>e.type==='word'&&e.part==='speak'),line)
      for(const e of s.events)if(e.type==='word')events.add(e.part)
      let fly=0
      peaks=Math.max(peaks,b.air.length)
      for(const q of b.air){
        assert.ok(q.energy>0&&q.mass>0&&q.speed<C&&q.speed>0&&q.radius>0&&q.heldBy<0,line)
        assert.ok(Number.isFinite(len(q.x))&&Math.abs(len(q.dir)-1)<1e-8,line)
        assert.ok(energyOf(body({mass:q.mass,v:q.dir.map(x=>q.speed*x)}))<=q.energy+.001,line)
        fly+=q.energy
      }
      const motion=energyOf(f)+energyOf(o)
      const accounted=b.heat+b.work+b.given+fly
      assert.ok(motion+fly<=bill+.001&&f.charge>=0&&b.air.length<=LIMIT,line)
      assert.ok(Math.abs(b.paid-accounted)<.05&&Math.abs(b.paid-before-bill)<.0001,line)
      assert.ok(turns<=1250,'unfinished '+line)
    }while(s.say.air.length)
    near(offered-f.charge,bill)
    near(s.total.paid-start,bill,.0001)
    furthest=Math.max(furthest,turns)
  }
  assert.equal(visited.size,5840)
  assert.ok(events.has('split')&&events.has('hit')&&events.has('home'))
  t.diagnostic(JSON.stringify({sentences:visited.size,steps,furthest,peaks,events:[...events],light:s.say.paid,balance:s.say.paid-s.say.work-s.say.heat-s.say.given}))
})
test('ordinary unrecognised sounds, broken lines, control marks and long input are deterministic',()=>{
  let seed=73
  const d=()=>{seed=Math.imul(1664525,seed)+1013904223>>>0;return seed}
  const bits=['火','𠮷','☼','A','i','\u0000','\u200d','\u2067','\udfff','\u0301',' “','water','🔥','push','?',' ', 'не',' __proto__','<','x','ñ','１']
  const a=street(),s=a.s
  for(let i=0;i<2400;i++){
    const line=Array.from({length:d()%54},()=>bits[d()%bits.length]).join('')
    const one=readWords(line)
    assert.deepEqual(one,readWords(line))
    s.f[0].charge=0
    a.step([{say:line}])
    assert.ok(!s.say?.air.length)
  }
  assert.equal(s.total.paid,0)
})
