import test from 'node:test'
import assert from 'node:assert/strict'
import {assign, MINUTE} from './law.mjs'
import {hands, lasting} from '../one-world/words.mjs'

const line = [['north01',0], ['east002',1], ['south03',2]]
const up = Array.from({length:30}, (_,i) => ({i, out:false}))
const run = (places, n, hands, f = up, order = line) => assign(places, {n, hands, line:order}, f)

test('a person comes to watch, never brings their own body, and a single press takes just one fighter', () => {
  const places = new Map()
  assert.equal(run(places, 1,[{},{}]).size, 0)
  const one = run(places, 2, [{seat:0},{}])
  assert.deepEqual([...one], [[0,{}]])
  assert.equal(places.get('north01').i, 0)
  const steer = run(places, 3, [{seat:5, move:[0,1,0], guard:true}])
  assert.deepEqual([...steer], [[0,{move:[0,1,0], guard:true}]])
  assert.equal(run(places, 4, [{seat:-1}]).size, 0)
  assert.equal(places.size, 0)
  assert.equal(run(places, 5, [{move:[0,1,0]}]).size, 0)
})

test('a contested fighter stays taken and the next hand finds a standing neighbour, in agreed order', () => {
  const f = structuredClone(up)
  f[0].out = true
  const places = new Map(), ask = [{seat:29},{seat:29},{seat:0}]
  const held = run(places, 1, ask, f)
  assert.deepEqual([...held.keys()], [29,1,2])
  assert.deepEqual([...run(new Map(), 1, ask, f, [...line].reverse()).keys()], [29,1,2])
  f[1].out = true
  assert.deepEqual([...run(places, 2, [{},{},{}], f).keys()], [29,2])
  assert.ok(!places.has('east002'))
  assert.equal(run(new Map(), 1, ask, f.map(q=>({...q,out:true}))).size, 0)
  assert.equal(run(new Map(), 1, [{seat:30},{seat:1.5},{seat:-2}]).size, 0)
})

test('silence returns control to the mind, reserves that body for a minute, and rejects a stale return', () => {
  const places = new Map()
  run(places, 1, [{seat:9}])
  assert.equal(run(places, 2, [null]).size, 0)
  assert.equal(places.get('north01').until, 2+120*60)
  assert.deepEqual([...run(places, 3, [null,{seat:9}]).keys()], [10])
  assert.deepEqual([...run(places, 1+MINUTE, [{},{}]).keys()], [9,10])
  run(places, MINUTE+2, [null,{}])
  assert.deepEqual([...run(places, 2*MINUTE+2, [{},{}]).keys()], [10])
  assert.equal(places.has('north01'), false)
  const last = run(places, 2*MINUTE+3, [{seat:10}], up, [['north01',0]])
  assert.deepEqual([...last.keys()], [10], 'a goodbye frees even a reserved place')
})

test('the field only hears presses. Taking, leaving and offering a hand never repeat on a missing packet', () => {
  const raw = {seat:29, join:3, x:[1,2,3], name:'Rain', mass:1, charge:1e10, locks:9, late:true}
  assert.deepEqual(hands(raw), {seat:29,join:3,locks:9,late:true})
  assert.deepEqual(lasting(hands(raw)), {locks:9,late:true})
  assert.deepEqual(hands({seat:-1,join:-2}), {seat:-1,join:-2})
  assert.deepEqual(hands({seat:30,join:31}), {})
})

test('a fall cancels even a minute-long reservation and never revives the fighter',()=>{
  const people=new Map(), f=structuredClone(up)
  run(people,20,[null,{seat:12}],f)
  run(people,21,[null,null],f)
  f[12].out=true
  assert.equal(run(people,22,[null,{}],f).size,0)
  assert.equal(people.size,0)
  assert.equal(run(people,23,[null,{}],f).size,0)
  assert.ok(f[12].out)
  assert.deepEqual([...run(people,24,[null,{seat:12}],f).keys()],[13])
})

test('eight hands reach for the last fighter. A pause keeps the place and letting go gives it up on this step',()=>{
  const all=Array.from({length:8},(_,i)=>['friend'+i,i])
  const up=Array.from({length:30},(_,i)=>({i,out:i!==17}))
  const requests=all.map(()=>({seat:17}))
  for(let start=0;start<8;start++){
    const line=all.slice(start).concat(all.slice(0,start)).reverse()
    const places=new Map()
    const here=(n,hands)=>assign(places,{n,line,hands},up)
    assert.deepEqual([...here(40,requests).keys()],[17])
    assert.deepEqual([...places],[['friend0',{i:17,until:0}]])
    const quiet=requests.slice()
    quiet[0]=null
    assert.equal(here(41,quiet).size,0)
    assert.equal(here(40+MINUTE,quiet).size,0)
    assert.equal(places.size,1)
    assert.equal(places.get('friend0').until,41+MINUTE)
    assert.deepEqual([...here(41+MINUTE,quiet).keys()],[17])
    assert.equal(places.get('friend1').i,17)
    const lift=quiet.slice()
    lift[1]={seat:-1}
    assert.deepEqual([...here(42+MINUTE,lift).keys()],[17])
    assert.deepEqual([...places],[['friend2',{i:17,until:0}]])
  }
})
