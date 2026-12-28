import '../first.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grow,slots,SLOTS} from '../flesh/body.mjs'
import {comb} from '../flesh/threads.mjs'
import {matchAt} from './field.mjs'
import {dress} from './suits.mjs'

// A new district changes who is near the lens. Chai and the other
// three local fighters should be as ready as the first pair of pilots.
test('the first turn after the bell has each Spark City body, face and thread ready',async()=>{
  const kinds=matchAt(2,2).people.map(p=>p.skin).filter(Boolean)
  assert.deepEqual(kinds,['chai','mei','ra','wizard'])
  const t=performance.now(),all=await dress({pilot:true,city:true}),ms=performance.now()-t
  const locals=all.filter(q=>kinds.includes(q.body.kind))
  assert.deepEqual(locals.map(q=>q.body.kind),kinds)
  const fresh=await import('../flesh/threads.mjs?wardrobe')
  let points=0,knots=0,faces=0
  const start=performance.now()
  for(const {body,threads} of locals){
    const k=body.kind
    assert.equal(body.level,2)
    assert.equal(grow(k,2),body)
    assert.equal(comb(k),threads)
    assert.equal(threads.length,3*(slots(k)-SLOTS.threads))
    assert.deepEqual(threads,fresh.comb(k))
    assert.deepEqual(body,grow(k,2,{fresh:true}))
    points+=body.count
    faces+=body.index.length/3
    knots+=threads.length/3
  }
  console.log('Seven ready in',ms.toFixed(2),'ms. Four city fighters',points,'points,',faces,'faces and',knots,
    'knots. Growing and checking four took',(performance.now()-start).toFixed(2),'ms')
})
