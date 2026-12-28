import '../first.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grow,slots,SLOTS} from '../flesh/body.mjs'
import {comb} from '../flesh/threads.mjs'
import {dress} from './suits.mjs'

test('turning to Deji finds the ordinary pilot ready, down to every loose knot',async()=>{
  const start=performance.now()
  const clothes=await dress({pilot:true}),at=performance.now()
  const pilot=clothes.find(q=>q.body.kind==='deji')
  assert.ok(pilot,'the first camera turn should not have to grow Deji')
  const {body,threads}=pilot
  assert.equal(body.level,2)
  assert.equal(grow('deji',2),body)
  assert.equal(comb('deji'),threads)
  assert.equal(threads.length,3*(slots('deji')-SLOTS.threads))
  const fresh=await import('../flesh/threads.mjs?fresh')
  const plain=grow('deji',2,{fresh:true})
  const loose=fresh.comb('deji')
  console.log('Three prepared suits',Math.round(at-start),'ms, making Deji from scratch',
    Math.round(performance.now()-at),'ms, points',body.count,'knots',threads.length/3)
  assert.deepEqual(threads,loose)
  assert.deepEqual(body,plain)
})
