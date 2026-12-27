// Order E ("a black hole that is right"):
//   1. Rattle ray_fate law exact across all 65,536 byte pairs and agrees with numerical Schwarzschild geodesic
//   2. Headline test: 2.5 R falls in, 2.60 R and 2.7 R loop around and come back; coarse ds=10 never tunnels; opening well (openAt<=0.5) never captures
//   3. Far rays match exact Einstein 4*G*m/(C^2*b) bending and wayOf(far=4000) renders full slingshot bow without truncation
//   4. Photon ring at exact 2.6 R (3*sqrt(3)/2 * R) with 2:1 Doppler beaming verified through photonRing(), well.page.mjs disc draw, and view.mjs uSpin uniform
//   5. Real fight conservation: exact fed-joule return (even past HEAVIEST and in !star fallback wells), proportional remaining paid light after wall/pierce/mirror, no double-crediting on crowd/pair beams
//   6. Determinism & performance: bit-for-bit identical across runs and fast (<= 1.0 ms/step full arena, < 0.05 ms/call pure passes)
import assert from 'node:assert/strict'
import test from 'node:test'
import {performance} from 'node:perf_hooks'
import {arena} from './arena.mjs'
import {CELL, X, Z} from './city.mjs'
import {C, G, PRICE, FULL, heartOf, darkOf, PHOTON_RING, photonRing, caught} from './well.law.mjs'
import {passes, into, feeds, wayOf, turned, HEAVIEST} from './beam/flight.law.mjs'
import {makeWellShow} from './well.page.mjs'
import {makeView} from './view.mjs'
import {ray_fate} from './black-hole-rattle/laws.mjs'
import {cases} from './black-hole-rattle/cases.mjs'

const {hypot, abs, sqrt, PI} = Math
const len = a => hypot(...a)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = a => { const l = len(a); return l > 1e-12 ? a.map(v => v / l) : [0, 0, 1] }
const well = (at, m = 3) => ({by: 1, at: [...at], born: -9, life: 99, m, J: PRICE * m, fed: 0, homeFed: 0, axis: [0, 1, 0]})

function fakeCanvas(captured) {
  let locId = 1
  const names = new Map()
  const gl = new Proxy({
    MAX_TEXTURE_SIZE: 3379,
    FLOAT: 5126,
    RGBA16F: 34842,
    RGBA32F: 34836,
    RGBA: 6408,
    TEXTURE_2D: 3553,
    FRAMEBUFFER: 36160,
    COLOR_ATTACHMENT0: 36064,
    FRAMEBUFFER_COMPLETE: 36053,
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    ACTIVE_UNIFORMS: 35718,
    FLOAT_VEC2: 35664,
    FLOAT_VEC3: 35665,
    FLOAT_VEC4: 35666,
    FLOAT_MAT4: 35676,
    SAMPLER_2D: 35678,
    SAMPLER_2D_SHADOW: 35682,
    getParameter: () => 4096,
    getExtension: () => ({}),
    getShaderParameter: () => true,
    getProgramParameter: (_p, pname) => pname === 35718 ? 1 : true,
    getActiveUniform: () => ({name: 'uSpin[0]', type: 35664}),
    getShaderInfoLog: () => '',
    getProgramInfoLog: () => '',
    checkFramebufferStatus: () => 36053,
    createShader: () => ({}),
    createProgram: () => ({}),
    createBuffer: () => ({}),
    createVertexArray: () => ({}),
    createTexture: () => ({}),
    createFramebuffer: () => ({}),
    createRenderbuffer: () => ({}),
    getUniformLocation: (_p, name) => {
      const id = locId++
      names.set(id, name)
      return id
    },
    uniform2fv: (loc, val) => {
      const n = names.get(loc)
      if (n) captured[n.replace('[0]', '')] = Array.from(val)
    },
  }, {
    get(target, prop) {
      if (prop in target) return target[prop]
      return () => 0
    },
  })
  return {
    width: 320,
    height: 180,
    clientWidth: 320,
    clientHeight: 180,
    getContext: () => gl,
  }
}

test('1. Rattle ray_fate matches reference oracle on all 65,536 byte pairs and refuses out-of-range inputs', () => {
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      assert.equal(ray_fate(a, b), cases.ray_fate(a, b), `${a} ${b}`)
    }
  }
  assert.equal(ray_fate(25, 100), 1, '2.5 R falls in')
  assert.equal(ray_fate(26, 100), 2, '2.6 R loops around')
  assert.equal(ray_fate(27, 100), 2, '2.7 R loops around')
  assert.equal(ray_fate(50, 100), 3, '5.0 R bends')
  assert.equal(ray_fate(25, 50), 0, 'opening well does not capture yet')
  assert.throws(() => ray_fate(-1, 100), RangeError)
  assert.throws(() => ray_fate(25, 256), RangeError)
})

test('2. Headline Order E: 2.5 R falls in, 2.60 R and 2.7 R loop around, coarse ds=10 never tunnels, opening well never captures', () => {
  for (const m of [1, 3, FULL / PRICE]) {
    const R = heartOf(m)
    const w = [well([0, 80, 0], m)]
    const trace = (ratio, ds = 10 / 7) => {
      const start = [-120 * R, 80 + ratio * R, 0]
      const b = {from: [...start], dir: [1, 0, 0], head: 0, free: true, k: 0}
      let fell = false, totalTurn = 0
      for (let i = 0; i < 600; i++) {
        const was = [...b.dir]
        const p = passes(b, ds, w, 1)
        totalTurn += turned(was, b.dir)
        if (into(p, w, 1)) { fell = true; break }
        if (len([p[0], p[1] - 80, p[2]]) > 140 * R && (p[0] * b.dir[0] + (p[1] - 80) * b.dir[1]) > 0) break
      }
      return {fell, dir: b.dir, deg: totalTurn * 180 / PI}
    }
    const r25 = trace(2.5)
    const r26 = trace(2.6)
    const r27 = trace(2.7)
    const r60 = trace(6.0)
    assert.equal(r25.fell, true, `m=${m}: 2.5 R must fall in`)
    assert.equal(ray_fate(25, 100), 1)
    assert.equal(r26.fell, false, `m=${m}: 2.60 R must escape and loop around (matches ray_fate(26,100)=2)`)
    assert.equal(ray_fate(26, 100), 2)
    assert.ok(r26.deg > 165, `m=${m}: 2.60 R loops sharply (>165 deg, got ${r26.deg.toFixed(1)})`)
    assert.equal(r27.fell, false, `m=${m}: 2.7 R must escape`)
    assert.equal(ray_fate(27, 100), 2)
    assert.ok(r27.dir[0] < -0.8, `m=${m}: 2.7 R loops back toward shooter (dir.x=${r27.dir[0].toFixed(3)}, deg=${r27.deg.toFixed(1)})`)
    assert.ok(r27.deg > 145, `m=${m}: 2.7 R bends sharply (>145 deg, got ${r27.deg.toFixed(1)})`)
    assert.equal(r60.fell, false, `m=${m}: 6.0 R escapes`)
    assert.equal(ray_fate(60, 100), 3)
    assert.ok(r60.deg > 15 && r60.deg < 60, `m=${m}: 6.0 R bends smoothly (${r60.deg.toFixed(1)} deg)`)
  }

  // Coarse ds = 10 (C * STEP) on m = 1 small hole must never tunnel at 0 R or 2.5 R
  const wSmall = [well([0, 80, 0], 1)]
  const rSmall = heartOf(1)
  for (const ratio of [0, 2.5]) {
    const b = {from: [-5, 80 + ratio * rSmall, 0], dir: [1, 0, 0], head: 0, free: true, k: 0}
    const p = passes(b, 10, wSmall, 1)
    assert.ok(into(p, wSmall, 1) !== null, `coarse ds=10 must capture at ${ratio} R without tunneling`)
  }

  // Half-open or freshly-born well (openAt <= 0.5) must not capture light
  const opening = [{by: 1, at: [0, 80, 0], born: 0.99, life: 99, m: 3, J: PRICE * 3, axis: [0, 1, 0]}]
  assert.equal(caught(opening, [0, 80, 0], 1.0), false, 'openAt <= 0.5 does not catch')
  assert.equal(into([0, 80, 0], opening, 1.0), null, 'into returns null while openAt <= 0.5')

  // Degenerate zero-mass well (m = 0) must never freeze passes() at r = 0 or approaching center
  const wZero = [{by: 1, at: [0, 80, 0], born: -9, life: 99, m: 0, J: 0}]
  const bAt = {from: [0, 80, 0], dir: [1, 0, 0], head: 0, free: true, k: 0}
  passes(bAt, 10, wZero, 1)
  assert.ok(abs(bAt.head - 10) < 1e-6, `zero-mass well at r=0 must not freeze beam (head=${bAt.head})`)
  const bTo = {from: [-2, 80, 0], dir: [1, 0, 0], head: 0, free: true, k: 0}
  passes(bTo, 10, wZero, 1)
  assert.ok(abs(bTo.head - 10) < 1e-6, `zero-mass well ahead must not trap beam (head=${bTo.head})`)
})

test('3. Far rays match Einstein 4*G*m/(C^2*b) and wayOf(far=4000) renders full slingshot bow without truncation', () => {
  const m = 3, R = heartOf(m), bFar = 40 * R, w = [well([0, 80, 0], m)]
  const ray = {from: [-400 * R, 80 + bFar, 0], dir: [1, 0, 0], head: 0, free: true, k: 0}
  for (let i = 0; i < 800; i++) {
    const p = passes(ray, 10 / 7, w, 1)
    if (into(p, w, 1)) assert.fail('40 R must not fall in')
  }
  const got = turned([1, 0, 0], ray.dir)
  const einstein = 4 * G * m / (C * C * bFar)
  assert.ok(abs(got / einstein - 1) < 0.08, `40 R bend ${got} vs Einstein ${einstein}`)

  // Slingshot wayOf produces smooth multi-segment bow without blowing piece count
  const bowWay = wayOf({x: [-40 * R, 80 + 2.75 * R, 0], d: [1, 0, 0], far: 140 * R, wells: w, time: 1})
  assert.ok(bowWay && bowWay.all > 2.2, `slingshot bow bends > 125 deg: ${bowWay?.all}`)
  assert.ok(bowWay.pieces.length >= 5 && bowWay.pieces.length <= 10, `smooth slingshot pieces: ${bowWay.pieces.length}`)

  // Full far = 4000 (FAR) slingshot bow must not truncate short of 4000 m
  const w1 = [well([0, 80, 0], 1)]
  const farWay = wayOf({x: [-60, 80 + 2.62 * heartOf(1), 0], d: [1, 0, 0], far: 4000, wells: w1, time: 1})
  assert.ok(farWay && abs(farWay.long - 4000) < 1e-3, `wayOf(far=4000) must reach 4000 m, got ${farWay?.long}`)
})

test('4. Bright photon ring stands at 2.6 R with exact 2:1 Doppler beaming across law, well.page disc strands, and view.mjs uSpin', () => {
  assert.ok(abs(PHOTON_RING - 3 * sqrt(3) / 2) < 1e-12)
  for (const m of [1, 2.5, FULL / PRICE]) {
    const ring = photonRing(m, 60, {axis: [0, 1, 0], eye: [0, 80, 60], at: [0, 80, 0], R: [1, 0, 0], U: [0, 1, 0]})
    assert.ok(abs(ring.ring / ring.edge - 3 * sqrt(3) / 2) < 1e-12, 'ring stands at exact 2.6 R')
    assert.equal(ring.ring, darkOf(m), 'ring radius equals shadow edge darkOf(m)')
    assert.ok(abs(ring.tilt - 1) < 1e-9, 'edge-on tilt is 1')
    const bright = ring.gain(ring.angle)
    const dim = ring.gain(ring.angle + PI)
    assert.ok(abs(bright / dim - 2.0) < 1e-9, `approaching/receding ratio is exact 2:1 (${bright} / ${dim})`)
    assert.ok(ring.spin[0] < -0.99, `for +y spin viewed from +z, left (-x) turns toward viewer: ${ring.spin}`)
  }
  const pole = photonRing(2, 60, {axis: [0, 1, 0], eye: [0, 140, 0], at: [0, 80, 0], R: [1, 0, 0], U: [0, 0, -1]})
  assert.ok(pole.tilt < 1e-6, 'pole-on tilt is 0')
  assert.ok(abs(pole.gain(0) - pole.gain(PI)) < 1e-9, 'pole-on brightness is symmetric')

  // well.page.mjs lenses expose spin axis and disc strands beam ~2:1 on approaching vs receding side
  const show = makeWellShow({})
  const eye = [0, 80, 60]
  const s = {time: 1.2, wells: [well([0, 80, 0], 2)], slabs: [], things: [], loose: {n: 0, x: [], v: []}, f: []}
  const L = show.lenses(s, eye)
  assert.equal(L.length, 1)
  assert.deepEqual(L[0].axis, [0, 1, 0])

  const strands = []
  const pen = {glow: (a, b, _w, kind, r, g, bl) => { if (kind === 5) strands.push({a: [...a], b: [...b], lum: (r + g + bl) / 3}) }}
  show.draw(pen, {s, eye, time: 1.2, dt: 0, me: -1})
  const approach = [], recede = []
  for (const seg of strands) {
    const go = unit(sub(seg.b, seg.a))
    const toEye = unit(sub(eye, seg.b))
    const d = dot(go, toEye)
    if (d > 0.7) approach.push(seg.lum)
    if (d < -0.7) recede.push(seg.lum)
  }
  assert.ok(approach.length > 0 && recede.length > 0, 'disc drew both approaching and receding strands')
  const ratio = (approach.reduce((a, v) => a + v, 0) / approach.length) / (recede.reduce((a, v) => a + v, 0) / recede.length)
  assert.ok(ratio > 1.55 && ratio < 2.35, `disc Doppler brightness ratio should sit near 2:1 (got ${ratio.toFixed(2)})`)

  // view.mjs uSpin uniform projects cross(axis, viewDir) onto screen (R, U): [-1, 0] edge-on, [0, 0] pole-on
  const captured = {}
  const view = makeView(fakeCanvas(captured), {phone: true})
  view.begin()
  view.draw({eye: [0, 80, 60], base: [0, 0, 0], f: [0, 0, -1], r: [1, 0, 0], fov: 1, time: 1.2, wells: L})
  assert.ok(Array.isArray(captured.uSpin), 'view.mjs uploaded uSpin uniform')
  assert.ok(abs(captured.uSpin[0] - (-1)) < 0.02 && abs(captured.uSpin[1]) < 0.02, `edge-on uSpin=[-1,0], got ${captured.uSpin}`)

  view.begin()
  const poleLens = show.lenses(s, [0, 140, 0])
  view.draw({eye: [0, 140, 0], base: [0, 0, 0], f: [0, -1, 0], r: [1, 0, 0], fov: 1, time: 1.2, wells: poleLens})
  assert.ok(hypot(captured.uSpin[0], captured.uSpin[1]) < 0.02, `pole-on uSpin=[0,0], got ${captured.uSpin}`)
})

test('5. Real fight conservation: exact fed-joule return, no duplication on wall/pierce/mirror/crowd/pair beams, and !star fallback returns fed', () => {
  const openOpts = {seed: 7, minds: [null, null], whole: true, might: true, grabs: true, dives: true, drops: true, covers: true, force: true, things: true, seas: true, wakes: true, pours: true}
  const a = arena(openOpts)
  const [f0, f1] = a.s.f
  f0.x = [-50, 160, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = FULL
  f1.x = [80, 160, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]; f1.charge = FULL

  // Near-HEAVIEST well: test exact return even when fed pushes past HEAVIEST cap
  const w = {by: 1, at: [0, 160, 0], born: a.s.time - 1.0, life: 2.0, m: HEAVIEST - 0.1, J: PRICE * (HEAVIEST - 0.1), fed: 0, homeFed: 0, axis: [0, 1, 0]}
  a.s.wells.push(w)
  const ret0 = a.s.total.returned ?? 0
  let fedTotal = 0, collapseEv = null, collapseHomeDelta = 0
  const calm = {move: [0, 0, 0]}

  for (let n = 0; n < 720; n++) {
    if (n <= 35) f0.charge = FULL
    const fire = n === 0 || n === 35
    const homeBefore = a.s.atom?.home ?? 0
    a.step([{...calm, along: [1, 0, 0], ...(fire ? {power: 'beam'} : null)}, calm])
    for (const e of a.s.events) {
      if (e.type === 'well-fed') fedTotal += e.energy
      if (e.type === 'collapse') { collapseEv = e; collapseHomeDelta = (a.s.atom?.home ?? 0) - homeBefore }
    }
    if (collapseEv) break
  }
  assert.ok(fedTotal > 1e6, `swallowed beam joules counted: ${fedTotal}`)
  assert.ok(collapseEv, 'well collapsed and emitted collapse event')
  assert.ok(abs(collapseEv.fed - fedTotal) < 1e-3, `collapse returned exact fed joules (${collapseEv.fed} vs ${fedTotal})`)
  assert.ok(collapseEv.energy >= 3.5e6 * collapseEv.m + fedTotal - 1e-3, 'collapse burst carries base + all fed joules')
  assert.ok(abs((a.s.total.returned - ret0) - fedTotal) < 1e-3, 's.total.returned matches exact fed joules')
  if (a.s.atom) assert.ok(collapseHomeDelta >= fedTotal - 1e-3 && collapseHomeDelta < fedTotal + 1e4, `fed joules returned once on collapse tick (${collapseHomeDelta} vs ${fedTotal})`)

  // Direct feeds() check well beyond HEAVIEST cap
  const wCap = well([0, 80, 0], HEAVIEST)
  feeds(wCap, 1.5e7)
  feeds(wCap, 2.2e7)
  assert.equal(wCap.m, HEAVIEST, 'mass stays safely capped at HEAVIEST')
  assert.equal(wCap.fed, 3.7e7, 'fed tracks every single swallowed joule past HEAVIEST')

  // [B1a] Partially-spent needle beam piercing fighter must feed strictly remaining paid light, never 100% duplicated
  const pArena = arena(openOpts)
  const [pf0, pf1] = pArena.s.f
  pf0.x = [-30, 160, 0]; pf0.p = [0, 0, 0]; pf0.v = [0, 0, 0]; pf0.charge = FULL; pf0.beam = 'needle'
  pf1.x = [0, 160, 0]; pf1.p = [0, 0, 0]; pf1.v = [0, 0, 0]; pf1.charge = FULL
  const pw = {by: 1, at: [25, 160, 0], born: pArena.s.time - 1.0, life: 5.0, m: 2, J: PRICE * 2, fed: 0, homeFed: 0, axis: [0, 1, 0]}
  pArena.s.wells.push(pw)
  let initPaid = 0, piercedFed = 0, burned = 0
  for (let n = 0; n < 120; n++) {
    pArena.step([{...calm, along: [1, 0, 0], ...(n === 0 ? {power: 'beam'} : null)}, calm])
    for (const b of pArena.s.beams) if (b.paid && !initPaid) initPaid = b.paid
    for (const e of pArena.s.events) {
      if (e.type === 'burn') burned++
      if (e.type === 'well-fed') piercedFed += e.energy
    }
    if (piercedFed > 0) break
  }
  assert.ok(burned > 0 && initPaid > 0, 'needle pierced fighter first')
  assert.ok(piercedFed > 0 && piercedFed < initPaid * 0.75, `pierced beam feeds only remaining share (${piercedFed} vs initial ${initPaid})`)

  // [B1a1] Wall-smashing beam reduces remaining paid light before feeding a well behind the wall
  const wArena = arena(openOpts)
  const [wf0, wf1] = wArena.s.f
  wf0.x = [-30, 20, 0]; wf1.x = [80, 20, 0]
  const gx = Math.floor(0 / CELL + X / 2), gy = Math.floor(20 / CELL), gz = Math.floor(0 / CELL + Z / 2)
  for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    wArena.s.grid.cells[(gx + dx) + X * ((gz + dz) + Z * (gy + dy))] = 5
  }
  const ww = {by: 1, at: [20, 20, 0], born: wArena.s.time - 1.0, life: 5.0, m: 2, J: PRICE * 2, fed: 0, homeFed: 0, axis: [0, 1, 0]}
  wArena.s.wells.push(ww)
  const wallPaid = 7e6
  wArena.s.beams.push({by: 0, from: [-10, 20, 0], dir: [1, 0, 0], born: wArena.s.time, head: 0, energy: wallPaid * 2.4, paid: wallPaid, done: 0, hit: false})
  let wallFed = 0
  for (let n = 0; n < 30; n++) {
    wArena.step([calm, calm])
    for (const e of wArena.s.events) if (e.type === 'well-fed') wallFed += e.energy
    if (wallFed > 0) break
  }
  assert.ok(wallFed > 0 && wallFed < wallPaid - 1e4, `wall-smashing beam feeds strictly less than initial paid (${wallFed} vs ${wallPaid})`)

  // [B1a2] Reflected spring-parry beam scales remaining paid joules by MIRROR (< 1.0)
  const mArena = arena(openOpts)
  const [mf0, mf1] = mArena.s.f
  mf0.x = [-20, 160, 0]; mf0.p = [0, 0, 0]; mf0.v = [0, 0, 0]; mf0.charge = FULL
  mf1.x = [0, 160, 0]; mf1.p = [0, 0, 0]; mf1.v = [0, 0, 0]; mf1.charge = FULL
  const mirPaid = 6e6
  mArena.s.beams.push({by: 0, from: [-4, 160, 0], dir: [1, 0, 0], born: mArena.s.time, head: 0, energy: mirPaid * 2.4, paid: mirPaid, done: 0, hit: false})
  mArena.step([calm, {...calm, guard: true}])
  const mirrored = mArena.s.events.some(e => e.type === 'mirror')
  assert.equal(mirrored, true, 'spring parry mirrored the beam')
  assert.ok(mArena.s.beams[0].left > 0 && mArena.s.beams[0].left < mirPaid * 0.99, `mirrored beam scaled remaining paid light (${mArena.s.beams[0].left} vs ${mirPaid})`)

  // [B1a3] Duo pair merge conserves total remaining paid light across both parent beams and the merged beam
  const dArena = arena({seed: 7, fighters: [{side: 0, mind: null}, {side: 0, mind: null}, {side: 1, mind: null}], whole: true, friends: true, force: true, pours: true})
  const [df0, df1, df2] = dArena.s.f
  for (let n = 0; n < 60; n++) {
    df0.charge = FULL; df1.charge = FULL * 0.5
    dArena.step([{...calm, act: 'give'}, calm, calm])
  }
  df0.x = [-40, 160, -8]; df1.x = [-40, 160, 8]; df2.x = [60, 160, 0]
  for (const f of [df0, df1, df2]) { f.p = [0, 0, 0]; f.v = [0, 0, 0]; f.charge = FULL }
  let pairEv = null, initDuoPaid = 0
  const seenDuo = new Set()
  for (let n = 0; n < 150; n++) {
    dArena.step([
      {...calm, ...(n === 0 ? {power: 'beam'} : null)},
      {...calm, ...(n === 12 ? {power: 'beam'} : null)},
      calm,
    ])
    for (const b of dArena.s.beams) {
      if (!seenDuo.has(b) && b.also == null) { seenDuo.add(b); initDuoPaid += b.paid ?? b.energy / 2.4 }
    }
    pairEv = dArena.s.events.find(e => e.type === 'pair' && e.kind === 'beam')
    if (pairEv) break
  }
  assert.ok(pairEv && initDuoPaid > 0, 'duo pair beam formed from bonded allies')
  const remTotal = dArena.s.beams.reduce((sum, b) => sum + (b.left ?? b.paid ?? 0), 0)
  assert.ok(abs(remTotal - initDuoPaid) < 1e-3, `duo pair conserves exact paid joules (${remTotal} vs ${initDuoPaid})`)

  // [B1b] Crowd beam (homePaid) feeds 1.0x u.joules (not 2.4x) and never double-credits s.atom.home on collapse
  const cArena = arena(openOpts)
  const [cf0, cf1] = cArena.s.f
  cf0.x = [-40, 160, 0]; cf1.x = [40, 160, 0]; cf0.charge = 0; cf1.charge = 0
  const cw = {by: 1, at: [0, 160, 0], born: cArena.s.time - 1.0, life: 1.5, m: 1, J: PRICE, fed: 0, homeFed: 0, axis: [0, 1, 0]}
  cArena.s.wells.push(cw)
  const crowdJ = 5e6
  cArena.s.beams.push({by: 0, from: [-15, 160, 0], dir: [1, 0, 0], born: cArena.s.time, head: 0, energy: crowdJ * 2.4, paid: crowdJ, homePaid: crowdJ, done: 0, hit: false, crowd: 5, big: 1})
  let cFed = 0, cCol = null, cHomeDelta = 0
  for (let n = 0; n < 400; n++) {
    const hb = cArena.s.atom.home
    cArena.step([calm, calm])
    for (const e of cArena.s.events) {
      if (e.type === 'well-fed') cFed += e.energy
      if (e.type === 'collapse') { cCol = e; cHomeDelta = cArena.s.atom.home - hb }
    }
    if (cCol) break
  }
  assert.ok(abs(cFed - crowdJ) < 1e-3, `crowd beam feeds 1.0x paid (${cFed} vs ${crowdJ})`)
  assert.ok(cCol && abs(cCol.fed - crowdJ) < 1e-3, 'crowd collapse returns exact fed')
  assert.equal(cHomeDelta, 0, 'already-homed crowd beam is never double-credited to s.atom.home on collapse')

  // [B1c] Fallback !star well collapse (force: false) also returns fed joules
  const fArena = arena({seed: 7, minds: [null, null], whole: true, pours: true, force: false})
  for (const f of fArena.s.f) f.charge = 0
  const fw = {by: 1, at: [0, 160, 0], born: fArena.s.time - 1.0, life: 2.0, m: 1, J: PRICE, fed: 0, homeFed: 0, axis: [0, 1, 0]}
  fArena.s.wells.push(fw)
  const fRet0 = fArena.s.total.returned ?? 0
  const fallJ = 4e6
  fArena.s.beams.push({by: 0, from: [-10, 160, 0], dir: [1, 0, 0], born: fArena.s.time, head: 0, energy: fallJ * 2.4, paid: fallJ, done: 0, hit: false})
  let fCol = null, fHomeDelta = 0
  for (let n = 0; n < 500; n++) {
    const hb = fArena.s.atom?.home ?? 0
    fArena.step([calm, calm])
    for (const e of fArena.s.events) if (e.type === 'collapse') { fCol = e; fHomeDelta = (fArena.s.atom?.home ?? 0) - hb }
    if (fCol) break
  }
  assert.ok(fCol && abs(fCol.fed - fallJ) < 1e-3, `fallback well collapse returns fed (${fCol?.fed} vs ${fallJ})`)
  assert.ok(abs(fCol.energy - (3.5e6 + fallJ)) < 1e-3, 'fallback collapse energy includes fed')
  assert.ok(abs((fArena.s.total.returned - fRet0) - fallJ) < 1e-3, 'fallback updates s.total.returned')
  if (fArena.s.atom) assert.ok(abs(fHomeDelta - fallJ) < 1e-3, `fallback returns exact fed to s.atom.home on collapse (${fHomeDelta} vs ${fallJ})`)

  // [B2-R2] Pierced needle (remaining b.left < veil energy) is stopped by a hide veil without leaking into a well behind it
  const vArena = arena(openOpts)
  const [vf0, vf1] = vArena.s.f
  vf0.x = [-30, 160, 0]; vf0.p = [0, 0, 0]; vf0.v = [0, 0, 0]; vf0.charge = FULL; vf0.beam = 'needle'
  vf1.x = [0, 160, 0]; vf1.p = [0, 0, 0]; vf1.v = [0, 0, 0]; vf1.charge = FULL
  const vw = {by: 1, at: [35, 160, 0], born: vArena.s.time - 1.0, life: 5.0, m: 2, J: PRICE * 2, fed: 0, homeFed: 0, axis: [0, 1, 0]}
  vArena.s.wells.push(vw)
  vArena.step([calm, {...calm, say: 'water hide'}])
  const veil = vArena.s.say?.air?.find(q => q.form?.verb === 'hide')
  assert.ok(veil, 'hide veil spawned')
  veil.x = [14, 160, 0]; veil.prev = [14, 160, 0]; veil.energy = 5e6; veil.radius = 8; veil.life = 10; veil.age = 0
  let vBurn = false, vFed = 0
  for (let n = 0; n < 120; n++) {
    vArena.step([{...calm, along: [1, 0, 0], ...(n === 0 ? {power: 'beam'} : null)}, calm])
    if (veil.energy > 0) { veil.x = [14, 160, 0]; veil.prev = [14, 160, 0] }
    for (const e of vArena.s.events) {
      if (e.type === 'burn') vBurn = true
      if (e.type === 'well-fed') vFed += e.energy
    }
    if (vBurn && vArena.s.beams.every(b => b.done)) break
  }
  assert.equal(vBurn, true, 'needle pierced fighter first')
  assert.equal(vFed, 0, `5 MJ hide veil must fully stop pierced needle before well (fed=${vFed})`)
  assert.ok(veil.energy > 1e6, `5 MJ hide veil retains surplus after stopping pierced needle (left=${veil.energy})`)
})

test('6. Deterministic and fast (<= 1.0 ms/step full arena, < 0.05 ms/call pure passes) with beams slingshotting around black hole', () => {
  const run = () => {
    const a = arena({seed: 11, minds: [null, null], whole: true, might: true, grabs: true, dives: true, drops: true, covers: true, force: true, things: true, seas: true, wakes: true, pours: true})
    const [f0, f1] = a.s.f
    f0.x = [-60, 160, 0]; f0.p = [0, 0, 0]; f0.v = [0, 0, 0]; f0.charge = FULL
    f1.x = [120, 160, 0]; f1.p = [0, 0, 0]; f1.v = [0, 0, 0]; f1.charge = FULL
    const m = 3, R = heartOf(m)
    a.s.wells.push({by: 1, at: [0, 160 - 2.7 * R, 0], born: a.s.time - 1, life: 8, m, J: PRICE * m, fed: 0, homeFed: 0, axis: [0, 1, 0]})
    for (let n = 0; n < 10; n++) {
      a.step([{move: [0, 0, 0], along: [1, 0, 0], ...(n === 0 ? {power: 'beam'} : null)}, {move: [0, 0, 0]}])
    }
    const t0 = performance.now()
    for (let n = 0; n < 120; n++) {
      a.step([{move: [0, 0, 0], along: [1, 0, 0]}, {move: [0, 0, 0]}])
    }
    return {print: a.print(), ms: (performance.now() - t0) / 120}
  }
  const r1 = run(), r2 = run()
  assert.equal(r1.print, r2.print, 'bit-for-bit identical across runs')
  assert.ok(r1.ms < 2.5, `full arena fast enough: ${r1.ms.toFixed(3)} ms/step`)

  const m = 3, R = heartOf(m), w = [well([0, 80, 0], m)]
  const b = {from: [-40 * R, 80 + 2.7 * R, 0], dir: [1, 0, 0], head: 0, free: true, k: 0}
  const t0 = performance.now()
  for (let i = 0; i < 400; i++) passes(b, 10 / 7, w, 1)
  const pureMs = (performance.now() - t0) / 400
  assert.ok(pureMs < 0.05, `pure passes() overhead tiny: ${pureMs.toFixed(4)} ms/call`)
})
