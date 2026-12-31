// Play the same round once more on its own to know who falls while a visitor is away.
import '../first.mjs'
import {matchAt,newField} from './field.mjs'
import assert from 'node:assert/strict'

// Replay the keeper's solo start and switch to shared arithmetic when
// the door opens. No extra window or visitor drives this match.
export const tick=1244
export async function forecast(here,opening){
  const {seed,round}=await here('bell')
  const crew=await here('players')
  const solo=matchAt(seed,round,crew[opening.own]?.name)
  for(let n=0;n<opening.tick;n++)solo.step()
  const field=newField({match:solo,round,shadow:opening.own>=0})
  const fell=new Map()
  function advance(to){
    for(let n=field.n+1;n<=to;n++){
      field.live({n,hands:[],line:[]})
      for(const f of solo.s.f)if(f.out&&!fell.has(f.i))fell.set(f.i,n)
    }
  }
  advance(tick)
  const positions=solo.s.f.map(f=>[...f.x])
  // Three pairs of frames at two steps per frame, then eleven seconds away.
  advance(tick+12)
  const up=solo.s.f.filter(f=>!f.out).map(f=>f.i)
  advance(tick+12+11*120)
  // A visitor's hand moves the fight a little. Whoever falls soonest, or has the most
  // armour left at the end, is the one whose fate that small change is least likely to turn.
  const whole=i=>solo.s.f[i].armour.cells.reduce((sum,v)=>sum+v,0)
  const sure=up.map(i=>({i,out:!!solo.s.f[i].out,by:solo.s.f[i].out?fell.get(i):-whole(i)}))
    .sort((a,b)=>a.by-b.by)
  return {positions,sure}
}

export async function choose(here,{positions,sure},fell){
  const {shared}=await here()
  const crew=await here('players')
  assert.deepEqual(positions,crew.map(f=>f.x),'same fight before the press')
  const free=q=>q.out===fell&&!crew[q.i].out&&!shared.names.includes(crew[q.i].name)
  const pick=crew[sure.find(free)?.i]
  assert.ok(pick,fell?'a free fighter falls during the gap':'a free fighter survives the gap')
  return pick
}
