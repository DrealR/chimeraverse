// The last minute belongs to the street too. Try to borrow a later pose
// for an earlier picture, then take the jump out of that minute entirely.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'

test('returning to the very step of a jump brings back the same words and every joint of its print',async t=>{
  const page=openPage({search:'?open'})
  try{
    await import('../play.mjs?walltime')
    const C=globalThis.chimera,T=globalThis.chimeraTime
    C.hold(true)
    const wall=()=>C.folks.wall.state
    const leap=()=>wall().topics.find(t=>t.story.kind==='leap')
    const frames=n=>{for(let i=0;i<n;i++)C.one(1/60)}
    frames(5)
    page.down('Space');frames(5);page.up('Space')
    const old=structuredClone(leap())
    assert.ok(old?.print?.cast[0].joints)
    const born=old.born
    frames(32);C.run(.52);frames(3)
    const end=T.past.newest
    t.diagnostic('the moment '+born+' in '+T.past.oldest+' to '+end)
    assert.ok(T.past.oldest<born&&born<end)
    T.past.to(born-1)
    assert.ok(!leap())
    T.past.to(born)
    const back=leap()
    assert.ok(back)
    assert.deepEqual(back.lines,old.lines)
    assert.deepEqual(back.print.cast[0].joints,old.print.cast[0].joints)
    assert.deepEqual(back.print,old.print)
    T.past.to(end)
    assert.equal(T.drift,0)
    T.past.to(born-1)
    T.past.cut()
    T.touched()
    C.run(.2)
    assert.ok(!leap())
    assert.ok(!wall().used.some(l=>l.by===old.lines[0].author))
  }finally{page.close()}
})
