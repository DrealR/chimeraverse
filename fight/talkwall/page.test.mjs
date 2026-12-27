// The real arena, street and page on the game's stand-in card.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
const page=openPage({search:'?open'})
await import('../play.mjs')
const C=globalThis.chimera
const frames=n=>{for(let i=0;i<n;i++)C.one(1/60)}

test('a jump from the first stones reaches the north wall and the high glass',()=>{
  const wall=C.folks.wall
  assert.ok(wall)
  const me=C.arena.s.f[0]
  page.down('Space');frames(6);page.up('Space');frames(10)
  const topic=wall.state.topics.find(t=>t.story.kind==='leap')
  assert.ok(topic)
  assert.equal(topic.wall,0)
  assert.ok(topic.lines[0].text.includes(me.name))
  assert.notEqual(topic.lines[0].name,me.name)
  frames(50)
  assert.ok(wall.paint.draws>0)
  assert.equal(page.get('err').textContent,'')
})
test('the open town reports the actual rain and answers only with a traceable voice',()=>{
  const wall=C.folks.wall,raining=C.rainTarget>0
  assert.equal(wall.state.topics.some(t=>t.story.kind==='storm'),raining)
  C.run(14)
  const t=wall.state.topics.find(t=>t.story.kind==='leap')
  assert.ok(t.ended&&t.lines.length>1)
  assert.ok(t.lines.every(l=>l.author!=='f0'))
  for(const line of t.lines)assert.ok(t.eyes.some(w=>w.id===line.source))
  assert.ok(t.lines[1].to===t.lines[0].name)
  assert.equal(page.get('err').textContent,'')
})
test('putting away the street drops a half-gift even if the same hands return',()=>{
  const w=C.folks.wall,life=C.folks.lives[0],s=C.arena.s
  const t=w.state.topics[0];assert.ok(t)
  const look={by:0,id:t.id,wall:t.wall}
  life.S.look=look
  life.S.wall={...life.S.wall,reading:{...look,since:s.tick-300,open:s.tick-204,hold:s.tick-52,down:true}}
  C.folks.set(false)
  frames(2)
  assert.equal(w.state.reading,null)
  assert.equal(life.S.look,null)
  C.folks.set(true)
  frames(3)
  assert.ok(!w.state.topics.some(a=>a.spark))
})
