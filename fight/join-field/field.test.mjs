// The whole thirty, no page, no shortcut through the match. Each window has its own arena.
// Stop both directions of one line. A stall delivers its queue late. A cut loses it altogether.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openField} from './play.mjs'

const start = 40 * 120, end = start + 60 * 120
const names = ['north01', 'east002', 'south03', 'west004']

for (const count of [2, 4]) test(`${count} worlds agree every 24 steps for a minute after a 40 s late arrival, a 2 s stall and a 5 s cut`, () => {
  const pages = [], listeners = [], waiting = [], held = [], sums = [], copies = []
  let clock = 0, phase = '', visitor = -1, stalled = false, cut = false, back = 0
  const now = () => clock * 1000 / 120
  function open(i) {
    const way = {
      on(f) { listeners[i] = f },
      close() { listeners[i] = null },
      send(m) {
        if (m.k === 'copy') copies.push([m.to, m.n, m.world.rows?.length ?? 0])
        for (let j = 0; j < listeners.length; j++) {
          if (!listeners[j] || i === j || typeof m.to === 'string' && m.to !== names[j]) continue
          const which = i === 1 || j === 1 ? phase : ''
          if (which === 'cut') continue
          ;(which === 'stall' ? held : waiting).push([j, structuredClone(m)])
        }
      }
    }
    const readings = sums[i] = new Map()
    pages.push(openField({id:names[i], owner:i === 0, seed:1, way, now,
      say(k,v) { if (k!=='in') assert.fail('window '+i+' at '+clock+' reported '+k+' '+v) },
      after(field) {
        if (field.n >= start && field.n <= end && field.n % 24 === 0)
          readings.set(field.n, field.fingerprint())
        // This minute is about the way back, not about who wins. The visited body is mended
        // after the reading, on the same step in every world, so any difference still shows.
        const f = visitor >= 0 && field.n >= start + 240 && field.n % 24 === 0 ? field.match.s.f[visitor] : null
        if (f && !f.out) whole[visitor].forEach((v, k) => { f.armour.cells[k] = v })
      }}))
  }
  function post() { for (const [to, m] of waiting.splice(0)) listeners[to]?.(m) }
  const whole = []
  open(0)
  for (; clock < end + 120; clock++) {
    const t = clock - start
    // Everybody still flying starts the measured minute unhurt, so the watched body lives through it
    // whatever way today's rules have sent the first forty seconds. The others copy this very state.
    if (pages[0].match && !whole.length) whole.push(...pages[0].match.s.f.map(f => [...f.armour.cells]))
    if (t === 0) pages[0].match.s.f.forEach((f, i) => { if (!f.out) whole[i].forEach((v, k) => { f.armour.cells[k] = v }) })
    if (t === 0) for (let i = 1; i < count; i++) open(i)
    phase = t >= 10*120 && t < 12*120 ? 'stall' : t >= 22*120 && t < 27*120 ? 'cut' : ''
    if (!phase && held.length) waiting.push(...held.splice(0))
    post()
    if (t === 120) {
      for (const p of pages) {
        assert.ok(p.ready, 'the door opened')
        assert.equal(p.seat, -1, 'come in watching')
        assert.equal(p.match.s.f.length, 30)
        assert.equal(p.match.own, -1)
        assert.ok(p.match.s.tick >= start, 'already going')
      }
      const home = pages[0]
      const taken = new Set([...home.field.places.values()].map(p => p.i))
      const free = home.match.s.f.filter(f => !f.out && !taken.has(f.i))
        .sort((a,b) => b.x[1] - a.x[1])
      // In the pair, leave the highest flyer on autopilot when possible.
      if (count === 2 && free.length > 1) free.shift()
      const hands = count === 2 ? [1] : [1,0,2,3]
      assert.ok(free.length >= hands.length, 'enough free fighters at 41 seconds')
      visitor = free[0].i
      console.log(count, 'worlds, seats in hand order', hands.map((_,j) => free[j].i))
      assert.ok(!home.match.s.f[visitor].out)
      for (const [j,i] of hands.entries()) assert.ok(pages[i].take(free[j].i))
    }
    for (const [i, page] of pages.entries()) {
      const move = [Math.sin(clock / 99 + i), .16, Math.cos(clock / 99 + i)]
      page.tick({move, guard:clock % 167 < 15, boost:clock % 300 < 80, ...(clock % 402 === 70 ? {power:'beam'} : {})})
      if (clock % 2) page.flush()
    }
    const host = pages[0]
    if (t === 3*120) {
      assert.equal(host.field.seat(names[1]), visitor)
      assert.equal(pages[1].seat, visitor)
      assert.equal(new Set(pages.map(p => p.seat).filter(k => k >= 0)).size, count === 2 ? 1 : 4)
      assert.ok(host.match.hands[visitor].move.some(v => v !== 0), 'visiting hands reach this arena')
    }
    if (t === 11*120 || t === 25*120) {
      assert.equal(host.field.seat(names[1]), -1, 'the mind is flying')
      assert.equal(host.field.reserved(names[1]), visitor)
      if (phase === 'stall') stalled = true
      if (phase === 'cut') cut = true
    }
    if (t === 14*120 || t === 30*120) {
      assert.equal(host.field.seat(names[1]), visitor, 'the very same body is back')
      back++
    }
    if (t === 36*120) pages[1].release()
    if (t === 37*120) {
      assert.equal(host.field.seat(names[1]), -1)
      assert.equal(host.field.reserved(names[1]), -1, 'a willing release is final')
    }
  }
  assert.ok(stalled && cut && back === 2)
  assert.equal(copies.length, count - 1, 'one packed arrival each, no further copies')
  assert.ok(copies.every(([,n,rows]) => n >= start && rows > 0))
  for (let i = 1; i < count; i++) {
    for (let n = start + 24; n <= end; n += 24) {
      assert.ok(sums[0].has(n) && sums[i].has(n), 'read step ' + n + ' on both')
      assert.equal(sums[i].get(n), sums[0].get(n), `world ${i} at ${n}`)
    }
  }
  console.log(count, 'worlds,', 300*(count-1), 'paired whole-field fingerprints, through', end)
  for (const p of pages) p.close()
})
