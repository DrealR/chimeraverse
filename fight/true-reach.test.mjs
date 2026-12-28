// Order R (true-reach):
//   1. Rattle reach_reason law exact across all 65,536 byte pairs and refuses out-of-range inputs
//   2. Headline distances: foe at 27, 109, 134 m works (even with f.ahead / target=-1); 136 and 460 m refuse with exact name, metres and reach
//   3. True refusal reasons: no foe -> "Nobody there.", foe inside something (within>=0 or solid rock) -> "<name> is inside something.",
//      busy hand -> "Your hand is busy.", low light -> "Too little light..." (never false "Too far")
//   4. Look first then foe: stone at 20 m along gaze with foe at 460 m behind moves the stone (no refusal); looked-at foe beats rear foe
//   5. Grab dodged at 3 m says "<name> dodged." (never "Too far"), and padroom.mjs has zero 0.4 s grab timer
//   6. Same law for the machine (both seats obey identical resolution and refusal rules), deterministic and fast
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {arena} from './arena.mjs'
import {CELL, X, Z} from './city.mjs'
import {WILL_REACH, GRAB_REACH, WILL_MIN, reachReason} from './will.mjs'
import {forceWords, reasonText} from './will.page.mjs'
import {reach_reason} from './true-reach-rattle/laws.mjs'
import {cases} from './true-reach-rattle/cases.mjs'

const calm = {move: [0, 0, 0]}
const openOpts = {seed: 7, minds: [false, false], whole: true, grabs: true, force: true, pours: true}

test('1. Rattle reach_reason matches reference oracle on all 65,536 byte pairs and enforces strict refusal priority', () => {
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      assert.equal(reach_reason(a, b), cases.reach_reason(a, b), `${a} ${b}`)
    }
  }
  assert.equal(reachReason({situation: 0}), 0, 'in reach is OK')
  assert.equal(reachReason({situation: 1}), 6, 'beyond reach is TOO_FAR (6)')
  assert.equal(reachReason({situation: 2}), 10, 'nobody there is NOBODY (10), never 6')
  assert.equal(reachReason({situation: 3}), 11, 'inside something is INSIDE (11), never 6')
  assert.equal(reachReason({dodged: true, situation: 1}), 12, 'dodged beats far (12)')
  assert.equal(reachReason({busy: true, situation: 1}), 5, 'busy beats far (5)')
  assert.equal(reachReason({lowLight: true, situation: 1}), 4, 'low light beats far (4)')
  assert.equal(reachReason({noHand: true, lowLight: true, situation: 1}), 3, 'missing hand beats low light (3)')
  assert.equal(reachReason({down: true, noHand: true, situation: 1}), 2, 'down beats missing hand (2)')
  assert.equal(reachReason({over: true, down: true, situation: 1}), 1, 'round over is first (1)')
  assert.throws(() => reach_reason(-1, 0), RangeError)
  assert.throws(() => reach_reason(0, 256), RangeError)
})

test('2. Pull & Push work at 27, 109, and 134 m (even with free look / target=-1) and report exact name, metres, and reach at 136 and 460 m', () => {
  for (const [dist, setupExtra] of [
    [27, (f0) => { f0.target = -1 }],
    [109, (f0) => { f0.target = -1 }],
    [134, () => {}],
  ]) {
    for (const mode of ['pull', 'push']) {
      const a = arena(openOpts)
      const [f0, f1] = a.s.f
      f0.x = [0, 155, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]
      f1.x = [dist, 155, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]; f1.charge = 3e7
      setupExtra(f0, f1)
      let acted = false, refused = null
      for (let n = 0; n < 4; n++) {
        a.step([{...calm, [mode]: true, aim: [1, 0, 0], gaze: [1, 0, 0]}, calm])
        for (const e of a.s.events) {
          if (e.by === 0 && e.type === (mode === 'pull' ? 'will-pull' : 'will-push')) acted = true
          if (e.by === 0 && e.type === 'force-no') refused = e
        }
      }
      assert.equal(refused, null, `${mode} at ${dist} m must NOT refuse (got ${JSON.stringify(refused)})`)
      assert.equal(acted, true, `${mode} at ${dist} m must work`)
      if (mode === 'pull') assert.ok(f1.v[0] < -1, `pull at ${dist} m moves foe toward caster (vx=${f1.v[0]})`)
      else assert.ok(f1.v[0] > 1, `push at ${dist} m moves foe away from caster (vx=${f1.v[0]})`)
    }
  }

  for (const dist of [136, 460]) {
    for (const [mode, label] of [['pull', 'Pull'], ['push', 'Push']]) {
      const a = arena(openOpts)
      const [f0, f1] = a.s.f
      f0.x = [0, 155, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]
      f1.x = [dist, 155, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]; f1.charge = 3e7
      let no = null
      for (let n = 0; n < 3; n++) {
        a.step([{...calm, [mode]: true, gaze: [1, 0, 0]}, calm])
        no ??= a.s.events.find(e => e.by === 0 && e.type === 'force-no')
      }
      assert.ok(no, `${mode} at ${dist} m emits force-no`)
      assert.equal(no.code, 6)
      assert.equal(no.who, 'Oro')
      assert.equal(no.far, dist)
      assert.equal(no.reach, WILL_REACH)
      const [line] = forceWords(no, 0, {})
      assert.equal(line, `Oro is ${dist} m away. ${label} reaches ${WILL_REACH} m.`)
    }
  }
})

test('3. True refusal reasons: no foe, foe inside something (within>=0 and solid rock), busy hand, and low light never say "Too far"', () => {
  // No foe (out=true)
  {
    const a = arena(openOpts)
    const [f0, f1] = a.s.f
    f0.x = [0, 155, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]; f1.out = true
    a.step([{...calm, pull: true, gaze: [1, 0, 0]}, calm])
    const no = a.s.events.find(e => e.by === 0 && e.type === 'force-no')
    assert.ok(no && no.code === 10, `no foe emits code 10, got ${JSON.stringify(no)}`)
    assert.equal(forceWords(no, 0, {})[0], 'Nobody there.')
  }

  // Foe inside another body (within >= 0)
  {
    const a = arena(openOpts)
    const [f0, f1] = a.s.f
    f0.x = [0, 155, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]
    f1.x = [30, 155, 0]; f1.within = 0
    a.step([{...calm, pull: true, gaze: [1, 0, 0]}, calm])
    const no = a.s.events.find(e => e.by === 0 && e.type === 'force-no')
    assert.ok(no && no.code === 11, `foe within>=0 emits code 11, got ${JSON.stringify(no)}`)
    assert.equal(forceWords(no, 0, {})[0], 'Oro is inside something.')
  }

  // Foe enclosed inside solid rock
  {
    const a = arena(openOpts)
    const [f0, f1] = a.s.f
    f0.x = [0, 20, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]
    f1.x = [24, 20, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]
    const gx = Math.floor(24 / CELL + X / 2), gy = Math.floor(20 / CELL), gz = Math.floor(0 / CELL + Z / 2)
    a.s.grid.cells[gx + X * (gz + Z * gy)] = 5
    a.step([{...calm, pull: true, gaze: [1, 0, 0]}, calm])
    const no = a.s.events.find(e => e.by === 0 && e.type === 'force-no')
    assert.ok(no && no.code === 11, `foe inside solid rock emits code 11, got ${JSON.stringify(no)}`)
    assert.equal(forceWords(no, 0, {})[0], 'Oro is inside something.')
  }

  // Low light even when foe is 460 m away
  {
    const a = arena(openOpts)
    const [f0, f1] = a.s.f
    f0.x = [0, 155, 0]; f0.charge = WILL_MIN - 1e5; f0.face = [1, 0, 0]
    f1.x = [460, 155, 0]
    a.step([{...calm, pull: true, gaze: [1, 0, 0]}, calm])
    const no = a.s.events.find(e => e.by === 0 && e.type === 'force-no')
    assert.ok(no && no.code === 4, `low light emits code 4, got ${JSON.stringify(no)}`)
    assert.match(forceWords(no, 0, {})[0], /Too little light/)
  }

  // Busy hand on grab
  {
    const a = arena(openOpts)
    const [f0, f1] = a.s.f
    f0.x = [0, 155, 0]; f0.handWait = 0.3; f1.x = [460, 155, 0]
    a.step([{...calm, grab: true}, calm])
    const no = a.s.events.find(e => e.by === 0 && e.type === 'force-no')
    assert.ok(no && no.code === 5, `busy grab emits code 5, got ${JSON.stringify(no)}`)
    assert.equal(forceWords(no, 0, {})[0], 'Your hand is busy.')
  }
})

test('4. Look first then foe: stone at 20 m along gaze works even with foe at 460 m behind', () => {
  const a = arena(openOpts)
  const [f0, f1] = a.s.f
  f0.x = [0, 155, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]
  f1.x = [-460, 155, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]
  const L = a.s.loose
  const idx = L.n++
  L.x[idx * 3] = 20; L.x[idx * 3 + 1] = 155; L.x[idx * 3 + 2] = 0
  L.v[idx * 3] = 0; L.v[idx * 3 + 1] = 0; L.v[idx * 3 + 2] = 0
  L.id[idx] = 3; L.mode[idx] = 0; L.age[idx] = 0; L.home[idx] = 1; L.by[idx] = -1

  let pulled = false, refused = null
  for (let n = 0; n < 4; n++) {
    a.step([{...calm, pull: true, gaze: [1, 0, 0]}, calm])
    for (const e of a.s.events) {
      if (e.by === 0 && e.type === 'will-pull') pulled = true
      if (e.by === 0 && e.type === 'force-no') refused = e
    }
  }
  assert.equal(refused, null, `stone at 20 m along gaze must NOT refuse (got ${JSON.stringify(refused)})`)
  assert.equal(pulled, true, 'pull emitted will-pull on looked-at stone')
  assert.ok(L.v[idx * 3] < -1, `stone at 20 m pulled toward caster (vx=${L.v[idx * 3]})`)
})

test('5. Grab dodged at 3 m says "Oro dodged." (never "Too far"), far grab reports exact metres, and padroom has no 0.4 s grab timer', () => {
  // Dodged grab at 3 m
  const a = arena({...openOpts, climb: {mood: 'fight'}})
  const [f0, f1] = a.s.f
  f0.x = [0, 155, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = 3e7; f0.face = [1, 0, 0]
  f1.x = [3, 155, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]; f1.charge = 3e7
  // Give f1 an active dodge state (as produced by fists.mjs on dodge press)
  f1.fist.dodge = {way: [0, 0, 1], at: a.s.time, slipped: false, air: true, fast: 45, keep: 0, on: true}
  f1.fist.dodgedAt = a.s.time
  let no = null
  for (let n = 0; n < 4; n++) {
    a.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
    no ??= a.s.events.find(e => e.by === 0 && e.type === 'force-no')
  }
  assert.ok(no && no.code === 12, `dodged grab at 3 m must emit code 12, got ${JSON.stringify(no)}`)
  assert.equal(forceWords(no, 0, {})[0], 'Oro dodged.')
  assert.equal(f0.hold, null, 'dodging rival was not grabbed')

  // Far grab at 460 m reports exact distance & reach
  const b = arena(openOpts)
  const [bf0, bf1] = b.s.f
  bf0.x = [0, 155, 0]; bf0.charge = 3e7; bf0.face = [1, 0, 0]
  bf1.x = [460, 155, 0]
  b.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
  const farNo = b.s.events.find(e => e.by === 0 && e.type === 'force-no')
  assert.ok(farNo && farNo.code === 6, `far grab emits code 6, got ${JSON.stringify(farNo)}`)
  assert.equal(forceWords(farNo, 0, {})[0], `Oro is 460 m away. Grab reaches ${GRAB_REACH} m.`)

  // Verify padroom.mjs no longer contains the 0.4 s blind grab timer string
  const padroomSrc = readFileSync(new URL('./padroom.mjs', import.meta.url), 'utf8')
  assert.equal(padroomSrc.includes('Too far to grab. Get closer'), false, 'blind 0.4 s grab timer removed from padroom.mjs')
})

test('6. Same law for the machine: machine seat obeys identical look-first target resolution and refusal codes, bit-for-bit deterministic', () => {
  const run = () => {
    const a = arena({seed: 19, minds: [false, () => ({...calm, pull: true, gaze: [-1, 0, 0]})], whole: true, grabs: true, force: true, pours: true})
    const [f0, f1] = a.s.f
    f0.x = [-460, 155, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = 3e7
    f1.x = [0, 155, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]; f1.charge = 3e7; f1.face = [-1, 0, 0]
    let machineFar = null
    for (let n = 0; n < 3; n++) {
      a.step([calm, null])
      machineFar ??= a.s.events.find(e => e.by === 1 && e.type === 'force-no')
    }
    // Now put f0 at 109 m with f1.target = -1: machine pull must work identically to human
    f0.x = [-109, 155, 0]; f1.target = -1; f1.charge = 3e7
    let machinePull = false
    for (let n = 0; n < 4; n++) {
      a.step([calm, null])
      if (a.s.events.some(e => e.by === 1 && e.type === 'will-pull')) machinePull = true
    }
    return {machineFar, machinePull, f0vx: f0.v[0], print: a.print()}
  }
  const r1 = run(), r2 = run()
  assert.equal(r1.print, r2.print, 'deterministic bit-for-bit')
  assert.ok(r1.machineFar && r1.machineFar.code === 6 && r1.machineFar.who === 'Aster' && r1.machineFar.far === 460, `machine got exact far refusal: ${JSON.stringify(r1.machineFar)}`)
  assert.equal(reasonText(r1.machineFar.code, r1.machineFar), `Aster is 460 m away. Pull reaches ${WILL_REACH} m.`)
  assert.equal(r1.machinePull, true, 'machine pull works at 109 m with target=-1')
  assert.ok(r1.f0vx > 1, `machine pull moved Aster toward Oro (vx=${r1.f0vx})`)
})

test('7. Adversarial regressions: boundary 135.0/135.4 m, dead-ahead stone beats peripheral foe, counter-grab while held, inside-rock never lunges, non-dodge miss never lies, and live play.mjs uses real name & busy caption', async () => {
  // 7a. Boundary: 135.0 m grab succeeds (inclusive), 135.4 m refuses as 136 m (never "135 m away. Grab reaches 135 m.")
  const b0 = arena(openOpts)
  b0.s.f[0].x = [0, 155, 0]; b0.s.f[0].charge = 3e7; b0.s.f[0].face = [1, 0, 0]
  b0.s.f[1].x = [135, 155, 0]; b0.s.f[1].charge = 3e7
  b0.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
  assert.equal(b0.s.events.some(e => e.by === 0 && e.type === 'force-no'), false, 'exact 135.0 m grab must NOT refuse')
  assert.equal(b0.s.f[0].act?.kind, 'grab', 'exact 135.0 m grab starts reach')

  const b1 = arena(openOpts)
  b1.s.f[0].x = [0, 155, 0]; b1.s.f[0].charge = 3e7; b1.s.f[0].face = [1, 0, 0]
  b1.s.f[1].x = [135.4, 155, 0]; b1.s.f[1].charge = 3e7
  b1.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
  const edgeNo = b1.s.events.find(e => e.by === 0 && e.type === 'force-no')
  assert.ok(edgeNo && edgeNo.code === 6 && edgeNo.far === 136, `135.4 m must report 136 m, got ${JSON.stringify(edgeNo)}`)
  assert.equal(forceWords(edgeNo, 0, {})[0], `Oro is 136 m away. Grab reaches ${GRAB_REACH} m.`)

  // 7b. Dead-ahead stone at 20 m (0 deg) beats peripheral foe at 120 m (~70 deg off-axis, dot ~0.34 > CONE_DOT 0.25)
  const ps = arena(openOpts)
  const [pf0, pf1] = ps.s.f
  pf0.x = [0, 155, 0]; pf0.p = [0, 0, 0]; pf0.v = [0, 0, 0]; pf0.charge = 3e7; pf0.face = [1, 0, 0]
  pf1.x = [120 * Math.cos(70 * Math.PI / 180), 155, 120 * Math.sin(70 * Math.PI / 180)]; pf1.p = [0, 0, 0]; pf1.v = [0, 0, 0]; pf1.charge = 3e7
  const L = ps.s.loose
  const idx = L.n
  L.n = idx + 1
  L.x[idx * 3] = 20; L.x[idx * 3 + 1] = 155; L.x[idx * 3 + 2] = 0
  L.v[idx * 3] = 0; L.v[idx * 3 + 1] = 0; L.v[idx * 3 + 2] = 0
  L.id[idx] = 3; L.mode[idx] = 0; L.age[idx] = 0; L.home[idx] = 1; L.by[idx] = -1
  let pullTo = null
  for (let n = 0; n < 4; n++) {
    ps.step([{...calm, pull: true, gaze: [1, 0, 0]}, calm])
    const ev = ps.s.events.find(e => e.by === 0 && e.type === 'will-pull')
    if (ev && pullTo === null) pullTo = ev.to
  }
  assert.equal(pullTo, -1, `dead-ahead stone at 20 m must beat 70 deg peripheral foe at 120 m (got to=${pullTo})`)
  assert.ok(L.v[idx * 3] < -1, `dead-ahead stone moved toward caster (vx=${L.v[idx * 3]})`)

  // 7c. Counter-grab while held: emits ZERO false busy force-no and grabs rival
  const cg = arena(openOpts)
  cg.s.f[0].x = [0, 155, 0]; cg.s.f[0].charge = 3e7; cg.s.f[0].face = [1, 0, 0]
  cg.s.f[1].x = [2, 155, 0]; cg.s.f[1].charge = 3e7; cg.s.f[1].face = [-1, 0, 0]
  cg.s.f[1].hold = {to: 0, grip: 1}; cg.s.f[0].heldBy = [1]
  cg.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
  assert.equal(cg.s.events.some(e => e.by === 0 && e.type === 'force-no'), false, 'counter-grab while held must not emit false busy force-no')

  // 7d. Grab when rival is inside rock emits code 11 and NEVER starts a grab lunge into rock
  const ir = arena(openOpts)
  ir.s.f[0].x = [0, 155, 0]; ir.s.f[0].charge = 3e7; ir.s.f[0].face = [1, 0, 0]
  ir.s.f[1].x = [20, 155, 0]; ir.s.f[1].within = 0
  ir.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
  const insideNo = ir.s.events.find(e => e.by === 0 && e.type === 'force-no')
  assert.ok(insideNo && insideNo.code === 11, `inside rock grab emits code 11, got ${JSON.stringify(insideNo)}`)
  assert.equal(ir.s.f[0].act, null, 'inside rock grab must NOT start a grab lunge')

  // 7e. Non-dodge grab lunge that times out because rival flew out of range must NOT emit "dodged" (code 12)
  const nm = arena(openOpts)
  nm.s.f[0].x = [0, 155, 0]; nm.s.f[0].p = [0, 0, 0]; nm.s.f[0].v = [0, 0, 0]; nm.s.f[0].charge = 3e7; nm.s.f[0].face = [1, 0, 0]
  nm.s.f[1].x = [80, 155, 0]; nm.s.f[1].p = [0, 0, 0]; nm.s.f[1].v = [0, 0, 0]; nm.s.f[1].charge = 3e7
  nm.step([{...calm, grab: true, gaze: [1, 0, 0]}, calm])
  assert.equal(nm.s.f[0].act?.kind, 'grab', 'grab lunge started at 80 m')
  // Teleport rival 300 m away without dodging; lunge times out / aborts as far, NEVER dodged
  nm.s.f[1].x = [300, 155, 0]
  let missNo = null
  for (let n = 0; n < 24; n++) {
    nm.step([calm, calm])
    missNo ??= nm.s.events.find(e => e.by === 0 && e.type === 'force-no')
  }
  assert.ok(missNo && missNo.code === 6, `non-dodge flyout miss must report code 6 (far), never code 12 (dodged); got ${JSON.stringify(missNo)}`)
  assert.notEqual(missNo.code, 12, 'non-dodge miss must never say dodged')

  // 7f. grab-both / grab-full with code 2 (down) must report down, not override with busy blade message
  assert.equal(forceWords({type: 'force-no', by: 0, code: 2, move: 'grab-both'}, 0, {})[0], 'You are down. Press a button to get up.')
  assert.equal(forceWords({type: 'force-no', by: 0, code: 5, move: 'grab-both'}, 0, {})[0], 'Both hands hold a blade. Drop one to grab.')

  // 7g. Live play.mjs integration via fakepage: real rival name (never "-1") on far grab, and "Your hand is busy." when handWait > 0
  const {openPage} = await import('./fakepage.mjs')
  const page = openPage({search: '?duel', touch: false, wide: 1280, tall: 720})
  try {
    await import('./play.mjs?truereach=1')
    const g = globalThis.chimera
    const run = k => { for (let i = 0; i < k; i++) g.one(1 / 120) }
    g.open(); run(4)
    for (let i = 0; i < 900 && g.arena.s.phase !== 'fight'; i++) run(1)
    page.down('KeyW'); run(2); page.up('KeyW'); run(4)
    const A = g.arena
    A.s.minds[1 - g.me] = false
    A.arms()?.settle?.()
    const me = A.s.f[g.me], foe = A.s.f[1 - g.me]
    for (let i = 0; i < 360 && (me.act || me.step); i++) run(1) // a swing still under way holds the next press back; let it end first
    me.x = [0, 155, 0]; me.p = [0, 0, 0]; me.v = [0, 0, 0]; me.charge = 3e7; me.down = 0; me.face = [1, 0, 0]
    foe.x = [300, 155, 0]; foe.p = [0, 0, 0]; foe.v = [0, 0, 0]; foe.charge = 3e7; foe.down = 0
    run(4)
    page.down('KeyJ'); run(4); page.up('KeyJ'); run(8)
    const farCap = globalThis.document.getElementById('caption').textContent
    assert.match(farCap, /^[A-Z][\w’' -]* is \d+ m away\. Grab reaches 135 m\.$/, `live play.mjs caption must show real rival name, got: ${JSON.stringify(farCap)}`)
    assert.equal(farCap.includes('-1'), false, `caption must never include "-1", got: ${JSON.stringify(farCap)}`)

    // Now set handWait = 0.8 (longer than hand.grab buffer) and press KeyJ: when buffer expires while busy, says "Your hand is busy."
    me.handWait = 0.8
    page.down('KeyJ'); run(4); page.up('KeyJ'); run(90)
    const busyCap = globalThis.document.getElementById('caption').textContent
    assert.equal(busyCap, 'Your hand is busy.', `busy grab buffer expiration must say "Your hand is busy.", got: ${JSON.stringify(busyCap)}`)
  } finally {
    page.close()
  }
})
