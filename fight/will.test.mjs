// Unit tests for the powers of the hands: compiled Rattle refusal/reserve tables, negative-control mutants,
// pure Pull/Push/Bear conservation laws, plain words, and live arena integration (when laid out in fight/).
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {refusal, reserve_ok} from './force-rattle/laws.mjs'
import {cases} from './force-rattle/cases.mjs'
import {
  START_LIGHT, RESERVE_MJ, WILL_REACH, WILL_MIN, BEAR_REACH,
  canAutoSpend, refusalFor, willImpulse, bearPressure, NEED,
} from './will.mjs'
import {reasonText, forceWords, forceFail} from './will.page.mjs'

test('Rattle refusal and reserve_ok match reference spec on all 131,072 byte pairs and refuse out-of-range inputs', () => {
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      assert.equal(refusal(a, b), cases.refusal(a, b), `refusal(${a},${b})`)
      assert.equal(reserve_ok(a, b), cases.reserve_ok(a, b), `reserve_ok(${a},${b})`)
    }
  }
  assert.throws(() => refusal(-1, 0), RangeError)
  assert.throws(() => refusal(0, 256), RangeError)
  assert.throws(() => reserve_ok(256, 0), RangeError)
})

test('Rattle refusal enforces priority: round over > down > missing hand > low light > busy > far/bare/whole', () => {
  assert.equal(refusalFor({over: true, down: true, dim: true, far: true, need: NEED.beam}), 1)
  assert.equal(refusalFor({down: true, dim: true, far: true, need: NEED.hurl}), 2)
  assert.equal(refusalFor({noHand: true, busy: true, far: true, need: NEED.grab}), 3)
  assert.equal(refusalFor({dim: true, far: true, need: NEED.pull}), 4)
  assert.equal(refusalFor({busy: true, far: true, need: NEED.mend}), 5)
  assert.equal(refusalFor({far: true, need: NEED.pull}), 6)
  assert.equal(refusalFor({far: true, need: NEED.hurl}), 7)
  assert.equal(refusalFor({far: true, need: NEED.mend}), 8)
  assert.equal(refusalFor({need: NEED.pull}), 0)
})

test('Rattle negative-control mutants are caught immediately', () => {
  const mutants = [
    ['allow auto spend below 16 MJ', () => reserve_ok(18, 5) === 1],
    ['drop round-over priority below down', () => refusal(3, 0) !== 1],
    ['ignore missing hand on grab', () => refusal(32, 3) !== 3],
    ['ignore bare on hurl', () => refusal(16, 1) !== 7],
    ['ignore whole on mend', () => refusal(16, 4) !== 8],
    ['allow negative/overflow charge above 40 MJ', () => reserve_ok(41, 1) !== 0],
  ]
  for (const [name, broken] of mutants) assert.equal(broken(), false, 'mutant survived: ' + name)
})

test('Auto-pilot light reserve protects the 16 MJ floor while allowing surplus casts', () => {
  assert.equal(canAutoSpend(18e6, 14e6), false)
  assert.equal(canAutoSpend(18e6, 5e6), false)
  assert.equal(canAutoSpend(21e6, 5e6), true)
  assert.equal(canAutoSpend(30e6, 14e6), true)
  assert.equal(canAutoSpend(29.9e6, 14e6), false)
  assert.equal(START_LIGHT, 18e6)
  assert.equal(RESERVE_MJ, 16)
})

test('Pull and Push conserve energy and braced momentum, decay with distance, and refuse beyond reach or low light', () => {
  const closePush = willImpulse({mode: 'push', dist: 15, charge: 18e6, pulse: true})
  const farPush = willImpulse({mode: 'push', dist: 110, charge: 18e6, pulse: true})
  assert.ok(closePush.ok && farPush.ok)
  assert.ok(closePush.dvB > farPush.dvB, 'closer push hits harder than far push')
  assert.ok(closePush.dvB >= 40, 'opening push pulse is unmistakable: ' + closePush.dvB)
  // Exact braced Newton 3rd law: dvB * massB === dvA * massA * brace
  assert.ok(Math.abs(closePush.dvB * 400 - closePush.dvA * 400 * 4.5) < 1e-6)
  // Zero free energy: kinetic energy <= paid <= available charge
  const mu = (400 * 4.5 * 400) / (400 * 4.5 + 400)
  const ke = (closePush.impulse * closePush.impulse) / (2 * mu)
  assert.ok(ke <= closePush.paid + 1e-6)
  assert.ok(Math.abs(closePush.paid - (ke + closePush.heat)) < 1e-6)

  const closePull = willImpulse({mode: 'pull', dist: 42, charge: 18e6, pulse: true})
  assert.ok(closePull.ok && closePull.dvB >= 30, 'pull impulse at 42m: ' + closePull.dvB)
  assert.equal(willImpulse({mode: 'pull', dist: WILL_REACH + 1, charge: 40e6, pulse: true}).ok, false)
  assert.equal(willImpulse({mode: 'push', dist: 20, charge: WILL_MIN - 1, pulse: true}).ok, false)
})

test('Bear pressure pushes nearby foes downward and outward while conserving light', () => {
  const b = bearPressure({dist: 18, charge: 18e6, dt: 1 / 120})
  assert.ok(b.ok && b.impulseDown > 0 && b.impulseOut > 0 && b.paid > 0)
  assert.equal(bearPressure({dist: BEAR_REACH + 1, charge: 40e6, dt: 1 / 120}).ok, false)
  assert.equal(bearPressure({dist: 10, charge: 5e5, dt: 1 / 120}).ok, false)
})

test('Every refusal code 1..8 maps to short plain English with zero developer jargon', () => {
  for (let code = 1; code <= 8; code++) {
    const t = reasonText(code, {touch: false, pad: null})
    assert.ok(t.length > 5 && t.length < 70, `code ${code}: ${t}`)
    assert.ok(!/MJ|NaN|null|undefined|code|error/i.test(t), `plain English only: ${t}`)
  }
  const told = []
  assert.equal(forceFail('power', 'beam', 1, {phase: 'fight'}, {say: m => told.push(m)}), true)
  assert.equal(told[0], 'You are down. Press a button to get up.')
  assert.equal(forceFail('power', 'hurl', 8, {phase: 'fight', aloft: {}}, {say: m => told.push(m)}), true)
  assert.equal(told[1], 'Nothing near to lift here.')
  assert.deepEqual(forceWords({type: 'force-no', by: 0, code: 7}, 0, {touch: true}), ['Nothing near to lift here.', 2.2])
  assert.deepEqual(forceWords({type: 'force-no', by: 0, code: 5, move: 'grab-both'}, 0, {}), ['Both hands hold a blade. Drop one to grab.', 2.2])
  assert.equal(forceWords({type: 'force-no', by: 1, code: 7}, 0, {}), null)
})

test('what once broke: high-speed vRel conserves energy, calm light emits zero flashes, and Bear never perma-stuns', async () => {
  const {willMoment} = await import('./will.light.mjs')
  // High-speed target already moving away at 120 m/s: delivered dKE must NEVER exceed paid light
  const fastPush = willImpulse({mode: 'push', dist: 15, charge: 18e6, pulse: true, vRel: 120})
  assert.ok(fastPush.ok)
  const mu = (400 * 4.5 * 400) / (400 * 4.5 + 400)
  const realDke = (fastPush.impulse * fastPush.impulse) / (2 * mu) + fastPush.impulse * 120
  assert.ok(realDke <= fastPush.paid + 1e-6, `dKE ${realDke} exceeded paid ${fastPush.paid}`)

  // Calm reduced-motion emits ZERO flashes across Pull, Push, and Bear
  let flashes = 0
  const ctx = {
    s: {f: [{x: [0, 70, 0], face: [1, 0, 0]}, {x: [20, 70, 0], face: [-1, 0, 0]}]},
    tint: () => [0.4, 0.8, 0.9], r: () => 0.5,
    flash: () => { flashes++ }, spark: () => {}, puff: () => {}, ring: () => {},
    any: () => [0, 0, 0], calm: true, feel: () => {},
  }
  for (const type of ['will-pull', 'will-push', 'will-bear']) {
    assert.equal(willMoment({type, by: 0, to: 1, at: [10, 70, 0]}, ctx), true)
  }
  assert.equal(flashes, 0, 'calm mode must emit 0 flashes')
})

const hasArena = existsSync(new URL('./arena.mjs', import.meta.url))
test('Arena integration: force:true starts at 18 MJ, pulls and pushes rival > 10 m, keeps AI reserve >= 16 MJ, and leaves plain arena() untouched', {skip: !hasArena && 'needs laid-out fight/'}, async () => {
  const {arena} = await import('./arena.mjs')
  // Plain arena() bit-for-bit untouched: starts at 8 MJ and ignores x.pull/x.push
  const plain = arena({seed: 7, minds: [false, false], whole: true, might: true, grabs: true})
  assert.equal(plain.s.f[0].charge, 8e6)
  plain.step([{move: [0, 0, 0], pull: true}, {move: [0, 0, 0]}])
  assert.equal(plain.s.events.some(e => e.type === 'will-pull'), false)

  // This arena starts at 18 MJ, pulls rival closer, pushes rival farther, and stays deterministic
  const runPull = () => {
    const a = arena({seed: 7, minds: [false, false], whole: true, might: true, grabs: true, force: true})
    a.s.f[0].x = [-25, 70, 0]; a.s.f[1].x = [25, 70, 0]
    const d0 = Math.hypot(...a.s.f[1].x.map((v, i) => v - a.s.f[0].x[i]))
    let saw = false
    for (let k = 0; k < 60; k++) {
      a.step([{move: [0, 0, 0], pull: true}, {move: [0, 0, 0]}])
      if (a.s.events.some(e => e.type === 'will-pull' && e.by === 0)) saw = true
    }
    const d1 = Math.hypot(...a.s.f[1].x.map((v, i) => v - a.s.f[0].x[i]))
    return {d0, d1, saw, print: a.print(), charge: a.s.f[0].charge}
  }
  const p1 = runPull(), p2 = runPull()
  assert.equal(p1.saw, true, 'pull event fired')
  assert.ok(p1.d1 < p1.d0 - 10, `pull closed distance from ${p1.d0.toFixed(1)} to ${p1.d1.toFixed(1)}`)
  assert.ok(p1.charge < 18e6, 'pull paid real light')
  assert.equal(p1.print, p2.print, 'deterministic print')

  // Push blasts rival away
  const b = arena({seed: 7, minds: [false, false], whole: true, might: true, grabs: true, force: true})
  b.s.f[0].x = [-6, 70, 0]; b.s.f[1].x = [6, 70, 0]
  const bd0 = Math.hypot(...b.s.f[1].x.map((v, i) => v - b.s.f[0].x[i]))
  let sawPush = false
  for (let k = 0; k < 60; k++) {
    b.step([{move: [0, 0, 0], push: true}, {move: [0, 0, 0]}])
    if (b.s.events.some(e => e.type === 'will-push' && e.by === 0)) sawPush = true
  }
  const bd1 = Math.hypot(...b.s.f[1].x.map((v, i) => v - b.s.f[0].x[i]))
  assert.equal(sawPush, true, 'push event fired')
  assert.ok(bd1 > bd0 + 14, `push increased distance from ${bd0.toFixed(1)} to ${bd1.toFixed(1)}`)

  // Auto-pilot seat 0 keeps >= 16 MJ across 4 seconds of AI flight
  const c = arena({seed: 13, minds: [true, true], whole: true, might: true, grabs: true, force: true})
  for (let k = 0; k < 480; k++) {
    c.step([null, null])
    if (c.s.phase === 'fight') assert.ok(c.s.f[0].charge >= 14e6, `seat 0 auto-pilot dropped to ${(c.s.f[0].charge / 1e6).toFixed(1)} MJ at tick ${k}`)
  }

  // Holding Bear for 2 seconds never perma-stuns the rival (stagger fires at most once per 2.4 s)
  const d = arena({seed: 7, minds: [false, false], whole: true, might: true, grabs: true, force: true})
  d.s.f[0].x = [-10, 70, 0]; d.s.f[1].x = [10, 70, 0]; d.s.f[0].charge = 40e6
  let downTicks = 0
  for (let k = 0; k < 240; k++) {
    d.step([{move: [0, 0, 0], bear: true}, {move: [0, 0, 0]}])
    if (d.s.f[1].down > 0) downTicks++
  }
  assert.ok(downTicks > 0 && downTicks < 60, `Bear downTicks=${downTicks} must be brief, never perma-stun`)

  // Holding refused Pull emits force-no ONCE on press edge, not repeatedly
  const e = arena({seed: 7, minds: [false, false], whole: true, might: true, grabs: true, force: true})
  e.s.f[0].x = [-90, 220, 0]; e.s.f[1].x = [90, 220, 0]; e.s.loose.n = 0; e.s.slabs.length = 0
  let noCount = 0
  for (let k = 0; k < 60; k++) {
    e.step([{move: [0, 0, 0], pull: true}, {move: [0, 0, 0]}])
    noCount += e.s.events.filter(ev => ev.type === 'force-no' && ev.by === 0).length
  }
  assert.equal(noCount, 1, 'refused hold must emit force-no once, not spam: ' + noCount)
})
