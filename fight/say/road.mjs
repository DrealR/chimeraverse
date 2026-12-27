// Empty town and the same fighters as a real match, for replays.
import assert from 'node:assert/strict'
import {arena} from '../arena.mjs'
import {city} from '../city.mjs'
export const street=(opts={})=>arena({minds:[false,false],city:city(1,'sky'),...opts})
export const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
export function ledger(s){
  const m=s.say
  if(!m)return
  const remaining=m.air.reduce((n,q)=>n+q.energy,0)
  near(m.paid,m.heat+m.work+m.given+remaining,Math.max(1e-5,m.paid*1e-11))
  assert.ok([m.paid,m.work,m.given,m.heat,remaining].every(n=>Number.isFinite(n)&&n>=0))
  assert.ok(m.air.every(q=>q.energy>0&&q.mass>0&&q.radius>0&&[...q.dir,...q.x].every(Number.isFinite)))
}
export function advance(a,n,hands=()=>null,until=''){
  const events=[]
  for(let i=0;i<n;i++){
    const s=a.step(hands(i))
    ledger(s)
    const words=s.events.filter(e=>e.type==='word')
    events.push(...words)
    if(until&&words.some(e=>e.part===until))break
  }
  return events
}
