import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {games} from '../games/games.mjs'
import {makeWhole} from '../one-world/whole.mjs'
import {told, writers} from '../kept.mjs'

test('two pairs of hands borrow the same arena step, with no machine steering or gift', () => {
  const g = games({seed:7, show:true}), users = new Map([
    [3, {move:[0,-1,0],guard:true}], [7,{move:[1,0,0],boost:true}]
  ])
  users.here = 7
  const f = g.s.f[3], o = g.s.f[7]
  f.meet = {to:7,born:0,first:3,n:1,of:5,at:0,sent:-9}
  o.meet = {...f.meet,to:3}
  const before = g.s.tick
  g.step(null, users)
  assert.equal(g.seat, 7)
  assert.equal(g.s.tick, before+1)
  assert.deepEqual(g.hands[3].move, [0,-1,0])
  assert.deepEqual(g.hands[7].move, [1,0,0])
  assert.ok(g.hands[3].guard && g.hands[7].boost)
  assert.equal(g.hands[3].stays, undefined)
  assert.equal(g.hands[7].stays, undefined)
  assert.ok(!g.people.some(p=>p.own))
  assert.equal(g.s.f.length, 30)
  assert.equal(g.stats[3].reads + g.stats[7].reads, 0)
  for (let i = 0; i < 24; i++) g.step(null, new Map())
  assert.ok(g.stats[3].reads && g.stats[7].reads, 'their own drivers are awake again')
})

test('the hands a page follows do not affect the match or the cost of a strike', () => {
  const a = games({seed:13,show:true}), b = games({seed:13,show:true})
  const W = makeWhole({told,hidden:writers})
  for(let k=0; k<150; k++) {
    for(const [g,i] of [[a,8],[b,12]]) {
      const hands = new Map([[8,{move:[0,1,0],boost:true}],[12,{move:[-1,0,0],power:k===2?'beam':null}]])
      hands.here=i
      g.step(null,hands)
    }
  }
  assert.equal(a.seat,8)
  assert.equal(b.seat,12)
  assert.equal(W.sum([a.a,a.step]), W.sum([b.a,b.step]))
  assert.deepEqual(a.s.atom,b.s.atom)
  assert.deepEqual(a.tally,b.tally)
  assert.ok(a.tape.length && b.tape.length, 'the match counts as an exhibition')
})

test('one human and 29 minds still play exactly the existing match', () => {
  const a = games({seed:31,show:true}), b = games({seed:31,show:true})
  const W = makeWhole({told,hidden:writers})
  for (let k=0; k<180; k++) {
    const press = {guard:k%50 < 5,move:[0,1,0],...(k%60===5?{power:'beam'}:{})}
    a.step({seat:12,...press})
    b.step(null,new Map([[12,press]]))
  }
  assert.equal(W.sum([a.a]), W.sum([b.a]))
  assert.deepEqual(a.grow.who,b.grow.who)
})
