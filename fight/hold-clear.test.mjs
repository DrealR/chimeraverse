// Order B ("say what the time powers do"):
//   1. Rattle laws (hold_can_sustain, hold_next) exact across all 131,072 byte pairs
//   2. Holding Hold it keeps a non-person target (beam, stone, falling tower) stopped past 2.5 s while paying exact light; letting go or running dry resumes cleanly
//   3. A person stays capped at 0.5 s for fairness even when held; tapping a thing stays 2.5 s; pressing again releases at once
//   4. Throwing Slow behind while chased slows the pursuer without slowing you, and padmap rows accurately describe slow, hold, again
//   5. Controller L2+Triangle sets holding & pauses gather (no free refill), one-world words preserve holding across 60 Hz steps, rewind/print deterministic
//   6. World-anchored beside-target line (holdtag.mjs) sits beside the stopped target, never clings to screen edge, and suppresses edge caption when visible
import assert from 'node:assert/strict'
import test from 'node:test'
import {performance} from 'node:perf_hooks'
import {arena, STEP} from './arena.mjs'
import {HOLD, SLOW, OPEN, READY, REST} from './clocks.mjs'
import {hold_can_sustain, hold_next} from './hold-rattle/laws.mjs'
import {cases} from './hold-rattle/cases.mjs'
import {besideSpot, holdLine, makeHoldTag} from './holdtag.mjs'
import {AT, LAYOUT, MOVES, N, SETS, holding} from './padmap.mjs'
import {makePad} from './pad.mjs'
import {hands as wireHands, lasting, lost} from './one-world/words.mjs'
import {copy, back} from './kept.mjs'

const len = a => Math.hypot(...a)
const still = () => ({move: [0, 0, 0], boost: false, stroke: null, guard: false, power: null})
const put = (f, x, v = [0, 0, 0]) => { f.x = [...x]; f.v = [...v]; f.p = v.map(k => k * f.mass); f.trail = [] }
const openFight = (more = {}) => {
  const a = arena({seed: 5, minds: [false, false], pours: true, whole: true, might: true, force: true, tempo: true, ...more})
  for (let n = 0; n < 400 && a.s.phase !== 'fight'; n++) a.step([still(), still()])
  assert.equal(a.s.phase, 'fight')
  for (const f of a.s.f) f.charge = 4e7
  return a
}

test('1. Rattle hold_can_sustain and hold_next match reference oracle on all 131,072 byte pairs', () => {
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      assert.equal(hold_can_sustain(a, b), cases.hold_can_sustain(a, b), `sustain ${a} ${b}`)
      assert.equal(hold_next(a, b), cases.hold_next(a, b), `next ${a} ${b}`)
    }
  }
  for (let g = 0; g < 16; g++) assert.equal(hold_can_sustain(4, g), 0, 'a person is never sustained')
  for (let c = 0; c < 16; c++) {
    assert.notEqual(hold_next(READY, c), OPEN, 'never skips SHOWS')
    assert.notEqual(hold_next(REST, c), OPEN, 'never skips READY')
  }
  assert.throws(() => hold_can_sustain(-1, 0), RangeError)
  assert.throws(() => hold_next(0, 256), RangeError)
})

test('2. Holding Hold it keeps a beam, loose stone, and falling tower stopped past 2.5 s while paying light, and resumes on release or dry', () => {
  // 2a. Beam held for 4.2 s, then released
  const a = openFight(), [f, o] = a.s.f
  o.target = 0; f.target = 1
  let openTicks = 0, sustainedSeen = false, b = null
  const charge0 = f.charge, tempoPaid0 = a.s.tempo.paid, home0 = a.s.atom?.home ?? 0
  let pLast = null
  for (let n = 0; n < Math.round(4.4 / STEP); n++) {
    put(f, [0, 190, 0]); put(o, [0, 190, 90])
    b ??= a.s.beams.find(q => q.by === 1)
    a.step([{...still(), power: n === 8 ? 'hold' : null, holding: n >= 8}, {...still(), power: n === 0 ? 'beam' : null}])
    const p = a.s.tempo.places.find(q => q.kind === 'hold' && q.stage === OPEN)
    if (p) { openTicks++; pLast = p; if (p.sustained) sustainedSeen = true }
  }
  const heldSec = openTicks * STEP
  assert.ok(heldSec > 4.0, `beam stayed held past 2.5 s: ${heldSec.toFixed(2)} s`)
  assert.equal(sustainedSeen, true, 'place marked sustained past base window')
  assert.equal(a.clock().look(0).hold.sustained, true, 'look() reports sustained')
  assert.ok(b && !b.done, 'beam is still stopped while button stays held')
  const tempoSpent = a.s.tempo.paid - tempoPaid0
  assert.ok(tempoSpent > HOLD.cost + 1e6, `paid opening + sustain light: ${tempoSpent}`)
  assert.ok(Math.abs(tempoSpent - pLast.J) < 1e-3, `exact place J conserved in s.tempo.paid (${tempoSpent} vs ${pLast.J})`)
  assert.ok(charge0 - f.charge > HOLD.cost + 1e6, `fighter charge actually drained: ${charge0 - f.charge}`)
  if (a.s.atom) assert.ok(a.s.atom.home - home0 >= tempoSpent - 1e-3, 'spent light returned to s.atom.home')
  // Release button -> beam immediately resumes and finishes
  for (let n = 0; n < 45; n++) {
    put(f, [0, 190, 0]); put(o, [0, 190, 90])
    a.step([still(), still()])
  }
  assert.equal(a.s.tempo.st[0].hold, REST, 'releasing after 2.5 s ends Hold at once')
  assert.ok(b.done, 'beam resumed after release')

  // 2b. Fast loose stone (90 m/s) AND hurled stone (330 m/s) stay trapped inside moving bubble for 6.0 s
  for (const speed of [90, 330]) {
    const s2 = openFight(), [f2, o2] = s2.s.f
    put(f2, [0, 190, 0]); put(o2, [0, 190, 140])
    f2.face = [0, 0, 1]
    const L = s2.s.loose
    const idx = L.n++
    L.mode[idx] = 0; L.id[idx] = 1; L.by[idx] = 1; L.age[idx] = 0; L.home[idx] = 0
    L.x[idx * 3] = 0; L.x[idx * 3 + 1] = 190; L.x[idx * 3 + 2] = 36
    L.v[idx * 3] = 0; L.v[idx * 3 + 1] = 0; L.v[idx * 3 + 2] = -speed
    let stoneOpen = 0, maxGap = 0
    const cStart = f2.charge
    for (let n = 0; n < Math.round(6.0 / STEP); n++) {
      put(f2, [0, 190, 0]); put(o2, [0, 190, 140])
      s2.step([{...still(), aim: [0, 0, 1], power: n === 0 ? 'hold' : null, holding: true}, still()])
      const p = s2.s.tempo.places.find(q => q.kind === 'hold' && q.what === 'stone' && q.stage === OPEN)
      if (p) {
        stoneOpen++
        const gap = Math.hypot(L.x[idx * 3] - p.at[0], L.x[idx * 3 + 1] - p.at[1], L.x[idx * 3 + 2] - p.at[2])
        if (p.open >= 1) maxGap = Math.max(maxGap, gap)
      }
    }
    assert.ok(stoneOpen * STEP > 5.5, `${speed} m/s stone stayed stopped for 6 s: ${(stoneOpen * STEP).toFixed(2)} s`)
    assert.ok(maxGap < 1.0, `${speed} m/s stone never escaped bubble: maxGap=${maxGap.toFixed(3)} m`)
    assert.ok(cStart - f2.charge > HOLD.cost + 1.5e6, `${speed} m/s stone paid real KE sustain light`)
  }

  // 2c. Falling tower slab held past 3.5 s, then runs dry of light -> ends cleanly
  const s3 = openFight(), [f3, o3] = s3.s.f
  put(f3, [0, 190, 0]); put(o3, [0, 190, 140])
  f3.charge = 5.2e6 // enough to open (3 MJ) + hold briefly past 2.5 s, then run dry
  s3.s.slabs.push({at: [0, 190, 26], v: [0, -18, 0], way: [0, 0, 1], axis: [1, 0, 0], angle: 0.1, spin: 0, age: 0, tall: 12, blocks: [{id: 1, o: [0, 0, 0], home: 0}], hands: []})
  let towerOpen = 0, endedByDry = false
  for (let n = 0; n < Math.round(8.0 / STEP); n++) {
    put(f3, [0, 190, 0]); put(o3, [0, 190, 140])
    s3.step([{...still(), aim: [0, 0, 1], power: n === 0 ? 'hold' : null, holding: true}, still()])
    if (s3.s.tempo.places.some(p => p.kind === 'hold' && p.what === 'tower' && p.stage === OPEN)) towerOpen++
    if (s3.s.events.some(e => e.type === 'hold' && e.part === 'ends') && f3.charge <= 1.2e4) endedByDry = true
  }
  assert.ok(towerOpen * STEP > 2.8, `tower stayed stopped past 2.5 s while light held: ${(towerOpen * STEP).toFixed(2)} s`)
  assert.equal(endedByDry, true, 'tower released cleanly when light ran dry')
})

test('3. Fairness & controls: person stays 0.5 s max even when held; tapped thing stops at 2.5 s; pressing again releases at once', () => {
  // 3a. Person stays capped at HOLD.some (0.5 s) even with button held continuously
  const a = openFight(), [f, o] = a.s.f
  put(f, [0, 190, 0]); put(o, [0, 190, 30], [50, 0, 0])
  let personHeld = 0, openTicks = 0
  for (let n = 0; n < Math.round(2.0 / STEP); n++) {
    a.step([{...still(), power: n === 0 ? 'hold' : null, holding: true}, still()])
    if (o.clock < 0.5) personHeld += STEP
    if (a.s.tempo.places.some(p => p.kind === 'hold' && p.of === 1 && p.stage === OPEN)) openTicks++
  }
  assert.ok(openTicks * STEP > 0.45 && openTicks * STEP <= HOLD.some + 0.02, `person OPEN stage capped at 0.5 s: ${(openTicks * STEP).toFixed(3)} s`)
  assert.ok(personHeld > 0.3 && personHeld <= HOLD.some + HOLD.shuts, `person stays short even when held: ${personHeld.toFixed(3)} s`)
  assert.equal(o.clock, 1, 'person freed cleanly after 0.5 s')

  // 3b. Quick tap on a beam still ends at HOLD.lasts (2.5 s)
  const b = openFight(), [f2, o2] = b.s.f
  o2.target = 0; f2.target = 1
  let tapOpen = 0
  for (let n = 0; n < Math.round(3.5 / STEP); n++) {
    put(f2, [0, 190, 0]); put(o2, [0, 190, 90])
    b.step([{...still(), power: n === 8 ? 'hold' : null, holding: n >= 8 && n < 16}, {...still(), power: n === 0 ? 'beam' : null}])
    if (b.s.tempo.places.some(p => p.kind === 'hold' && p.stage === OPEN)) tapOpen++
  }
  assert.ok(tapOpen * STEP > 2.3 && tapOpen * STEP < 2.65, `tapped beam ends at ~2.5 s: ${(tapOpen * STEP).toFixed(2)} s`)

  // 3c. Pressing again mid-hold releases at once even when remaining charge is below HOLD.cost (3 MJ)
  const c = openFight(), [f3, o3] = c.s.f
  o3.target = 0; f3.target = 1; f3.charge = 4.5e6
  let releasedEarly = false
  for (let n = 0; n < Math.round(2.0 / STEP); n++) {
    put(f3, [0, 190, 0]); put(o3, [0, 190, 90])
    const ask = n === 8 || n === 100
    c.step([{...still(), power: ask ? 'hold' : null, holding: n >= 8 && n < 18}, {...still(), power: n === 0 ? 'beam' : null}])
    if (n === 99) assert.ok(f3.charge < HOLD.cost, `charge below 3 MJ before release: ${f3.charge}`)
    if (n === 101 && c.s.tempo.st[0].hold === REST) releasedEarly = true
  }
  assert.equal(releasedEarly, true, 'pressing again releases immediately even below 3 MJ')

  // 3d. Knocked down while sustaining past 2.5 s releases cleanly
  const d = openFight(), [f4, o4] = d.s.f
  o4.target = 0; f4.target = 1
  for (let n = 0; n < Math.round(3.2 / STEP); n++) {
    put(f4, [0, 190, 0]); put(o4, [0, 190, 90])
    if (n === Math.round(2.8 / STEP)) f4.down = 1.0
    d.step([{...still(), power: n === 8 ? 'hold' : null, holding: n >= 8}, {...still(), power: n === 0 ? 'beam' : null}])
  }
  assert.equal(d.s.tempo.st[0].hold, REST, 'knocked down ends sustained hold cleanly')
})

test('4. Throwing Slow behind while chased keeps working without slowing you, and padmap says what Slow, Hold it and Again do', () => {
  // 4a. Close pursuer behind while runner flies forward (far < 14 m triggers behind-drop)
  const a = openFight(), [f, o] = a.s.f
  put(f, [0, 190, 20], [0, 0, 20]); f.face = [0, 0, 1]; f.target = 1
  put(o, [0, 190, 9], [0, 0, 16]); o.face = [0, 0, 1]
  let minPursuer = 1, minRunner = 1
  for (let n = 0; n < Math.round(1.0 / STEP); n++) {
    a.step([{...still(), move: [0, 0, 0.5], aim: [0, 0, 1], power: n === 0 ? 'slow' : null}, {...still(), move: [0, 0, 0.35]}])
    minPursuer = Math.min(minPursuer, o.clock)
    minRunner = Math.min(minRunner, f.clock)
  }
  const p = a.s.tempo.places.find(q => q.kind === 'slow')
  assert.ok(p && p.stage === OPEN, 'Slow opened behind runner')
  assert.ok(p.at[2] < f.x[2], `Slow landed behind runner (${p.at[2].toFixed(1)} < ${f.x[2].toFixed(1)})`)
  assert.equal(minRunner, 1, 'runner stays on own full clock throughout chase')
  assert.ok(minPursuer < 0.5, `pursuer slowed inside Slow zone: ${minPursuer}`)

  // 4b. Looking back over shoulder while flying forward throws Slow onto farther pursuer
  const b = openFight(), [f2, o2] = b.s.f
  put(f2, [0, 190, 25], [0, 0, 20]); f2.face = [0, 0, 1]; f2.target = 1
  put(o2, [0, 190, -10], [0, 0, 18]); o2.face = [0, 0, 1]
  let minPursuer2 = 1, minRunner2 = 1
  for (let n = 0; n < Math.round(1.0 / STEP); n++) {
    b.step([{...still(), move: [0, 0, 0.5], aim: [0, 0, -1], power: n === 0 ? 'slow' : null}, {...still(), move: [0, 0, 0.35]}])
    minPursuer2 = Math.min(minPursuer2, o2.clock)
    minRunner2 = Math.min(minRunner2, f2.clock)
  }
  const p2 = b.s.tempo.places.find(q => q.kind === 'slow')
  assert.ok(p2 && p2.stage === OPEN && p2.at[2] < f2.x[2], 'Slow thrown behind on backward look')
  assert.equal(minRunner2, 1, 'runner stays on own full clock on backward throw')
  assert.ok(minPursuer2 < 0.5, `farther pursuer slowed on backward throw: ${minPursuer2}`)

  // 4b. Padmap wording accurately explains all three time powers
  assert.match(MOVES[N.slow].does, /not you/i, 'Slow says you are not slowed')
  assert.ok(!/You too/i.test(MOVES[N.slow].does), 'old misleading "You too" text removed')
  assert.match(MOVES[N.hold].does, /Hold/i, 'Hold it explains holding longer')
  assert.match(MOVES[N.again].does, /Hold/i, 'Again explains echo hold')
  for (const id of ['slow', 'hold', 'again']) {
    assert.ok(MOVES[N[id]].does.length <= 76, `${id} line stays concise (${MOVES[N[id]].does.length})`)
  }
})

test('5. Controller L2+Triangle sets holding without free gather, one-world words preserve holding, and print/rewind stay deterministic', () => {
  const g = (...down) => ({connected: true, axes: [0, 0, 0, 0], buttons: Array.from({length: 18}, (_, i) => ({pressed: down.includes(i)}))})
  const p = makePad()
  p.layout = holding(LAYOUT, SETS[2])
  const idle = p.read([g()], true)
  assert.equal(idle.holding, false, 'quiet output initializes holding: false')
  assert.equal(idle.late, false, 'quiet output initializes late: false')
  assert.equal(p.read([g(AT.l2)], true).gather, true, 'L2 alone gathers light')
  const frames = Array.from({length: 30}, () => p.read([g(AT.l2, AT.triangle)], true))
  assert.equal(frames.filter(o => o.power === 'hold').length, 1, 'single hold power press')
  assert.ok(frames.every(o => o.holding === true), 'holding stays true while button stays down')
  assert.ok(frames.every(o => o.gather === false), 'holding L2+Triangle stops free gather refill')
  assert.ok(frames.every(o => o.active === true), 'stationary L2+Triangle hold stays active (never trips idle auto)')
  const up = p.read([g(AT.l2)], true)
  assert.ok(!up.holding, 'releasing Triangle ends holding')
  assert.equal(up.gather, true, 'L2 alone gathers again after releasing Triangle')

  // one-world wire hygiene
  const h = wireHands({move: [0, 0, 1], power: 'hold', holding: true})
  assert.equal(h.holding, true)
  assert.equal(lasting(h).holding, true, 'holding survives 60 Hz lasting()')
  assert.deepEqual(lost({holding: true}), [], 'holding is never reported lost')

  // Determinism + rewind parity across sustained Hold
  const runSeq = () => {
    const a = openFight(), [f, o] = a.s.f
    o.target = 0; f.target = 1
    for (let n = 0; n < Math.round(3.1 / STEP); n++) {
      put(f, [0, 190, 0]); put(o, [0, 190, 90])
      a.step([{...still(), power: n === 8 ? 'hold' : null, holding: n >= 8}, {...still(), power: n === 0 ? 'beam' : null}])
    }
    return a
  }
  const a1 = runSeq(), a2 = runSeq()
  assert.equal(a1.print(), a2.print(), 'two runs match bit-for-bit')
  const snap = copy([a1])
  const after1 = []
  for (let n = 0; n < 90; n++) {
    put(a1.s.f[0], [0, 190, 0]); put(a1.s.f[1], [0, 190, 90])
    a1.step([{...still(), holding: n < 30}, still()])
    if (n % 15 === 0) after1.push(a1.print())
  }
  back(snap)
  const after2 = []
  for (let n = 0; n < 90; n++) {
    put(a1.s.f[0], [0, 190, 0]); put(a1.s.f[1], [0, 190, 90])
    a1.step([{...still(), holding: n < 30}, still()])
    if (n % 15 === 0) after2.push(a1.print())
  }
  assert.deepEqual(after2, after1, 'rewind restores holdDown/sustained bit-for-bit')
})

test('6. Beside-target line sits beside the stopped target, never clings to the edge when off-screen, and suppresses edge caption', () => {
  // Pure placement checks
  assert.equal(besideSpot(null, {wide: 1280, tall: 800}), null, 'behind camera -> hidden')
  assert.equal(besideSpot({x: -10, y: 400}, {wide: 1280, tall: 800}), null, 'off left edge -> hidden')
  assert.equal(besideSpot({x: 1290, y: 400}, {wide: 1280, tall: 800}), null, 'off right edge -> hidden')
  const mid = besideSpot({x: 500, y: 360}, {wide: 1280, tall: 800})
  assert.equal(mid.side, 'right'); assert.ok(mid.x > 500 && mid.x < 560)
  const rightEdge = besideSpot({x: 1180, y: 360}, {wide: 1280, tall: 800})
  assert.equal(rightEdge.side, 'left'); assert.ok(rightEdge.x < 1180 && rightEdge.x > 1100)

  // Pure text checks
  const tapText = holdLine({kind: 'hold', stage: OPEN, open: 1, by: 0, of: -1, t: 0.4, keeping: false, sustained: false}, {mine: true, me: 0, charge: 2e7, full: 4e7})
  assert.equal(tapText.title, 'Stopped')
  assert.equal(tapText.sub, 'Hold to keep · press again to release')
  const heldText = holdLine({kind: 'hold', stage: OPEN, open: 1, by: 0, of: -1, t: 3.1, keeping: true, sustained: true}, {mine: true, me: 0, charge: 2e7, full: 4e7})
  assert.equal(heldText.title, 'Held'); assert.match(heldText.sub, /Paying light/i); assert.equal(heldText.share, 0.5)
  const personText = holdLine({kind: 'hold', stage: OPEN, open: 1, by: 0, of: 1, t: 0.2}, {mine: true, me: 0, charge: 2e7, full: 4e7})
  assert.match(personText.sub, /0\.5 s/i)

  // Minimal DOM mount check + zero-frame-lag tells(free) check before first paint
  const children = []
  const makeNode = tag => ({
    tag, className: '', innerHTML: '', textContent: '', style: {opacity: 0, transform: ''},
    setAttribute() {},
    append(n) { children.push(n) },
    querySelector() { return {style: {transform: ''}} },
  })
  const stage = makeNode('div')
  const doc = {
    head: makeNode('head'),
    getElementById: id => id === 'stage' ? stage : null,
    createElement: makeNode,
  }
  const tag = makeHoldTag({document: doc, calm: true})
  const s = {f: [{charge: 3e7}], tempo: {places: [{kind: 'hold', stage: OPEN, open: 1, by: 0, of: -1, t: 0.5, at: [0, 190, 20], keeping: true, sustained: false}]}}
  assert.equal(tag.tells({type: 'hold', part: 'open', by: 0, what: 'beam', at: [0, 190, 20]}, 0, {mine: true, free: true, see: () => ({x: 640, y: 360}), size: {wide: 1280, tall: 800}}), true, 'tells(free:true) works on frame 1 before first paint')
  assert.equal(tag.paint({s, me: 0, mine: true, free: true, see: () => ({x: 640, y: 360}), full: 4e7, size: {wide: 1280, tall: 800}}), 1)
  assert.equal(tag.showing, true)
  assert.equal(tag.tells({type: 'hold', part: 'open', by: 0, what: 'beam', at: [0, 190, 20]}, 0, {mine: true, free: false, see: () => ({x: 640, y: 360}), size: {wide: 1280, tall: 800}}), false, 'tells(free:false) immediately falls back with zero 1-frame lag')
  assert.equal(tag.tells({type: 'hold', part: 'open', by: 0, what: 'beam', at: [0, 190, 20]}, 0, {mine: true, free: true, see: () => null, size: {wide: 1280, tall: 800}}), false, 'allows fallback caption if off-screen')
  assert.equal(tag.paint({s, me: 0, mine: true, free: true, see: () => null, full: 4e7, size: {wide: 1280, tall: 800}}), 0, 'hides cleanly when target leaves view')
  assert.equal(tag.showing, false)
})

test('7. Sustained Hold stays fast (<= 1 ms/frame)', () => {
  const a = openFight(), [f, o] = a.s.f
  o.target = 0; f.target = 1
  const t0 = performance.now()
  const steps = Math.round(4.0 / STEP)
  for (let n = 0; n < steps; n++) {
    put(f, [0, 190, 0]); put(o, [0, 190, 90])
    a.step([{...still(), power: n === 8 ? 'hold' : null, holding: n >= 8}, {...still(), power: n === 0 ? 'beam' : null}])
  }
  const msPerStep = (performance.now() - t0) / steps
  assert.ok(msPerStep < 1.0, `fast enough: ${msPerStep.toFixed(3)} ms/step`)
})
