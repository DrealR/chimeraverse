// Order A: Mend you can feel — sealed regression, physics conservation, targeting,
// ground-up + last-broken-first order, walking/flying, tap-plate recall, determinism,
// 60 Hz networked hold continuity, zero-free-KE squatter pricing, and ms/frame tests.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena, FULL} from './arena.mjs'
const CELL = 2
import {body, energyOf} from './clash.mjs'
import {makeGrid, materialOf} from './law.mjs'
import {worlds} from './voyage.mjs'
import {mend_reach, mend_cap, mend_cone} from './mend-rattle/laws.mjs'
import {cases} from './mend-rattle/cases.mjs'
import {mendWindow, mendStep, mendPopCost, MEND_G, MEND_MIN, MEND_BRACE} from './mend.mjs'
import {forceWords} from './will.page.mjs'

const hold = (x = {}) => ({move: [0, 0, 0], boost: false, stroke: null, guard: false, power: null, ...x})

test('1. Rattle mend_reach, mend_cap, and mend_cone match reference spec on all 196,608 byte pairs', () => {
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      assert.equal(mend_reach(a, b), cases.mend_reach(a, b), `mend_reach(${a},${b})`)
      assert.equal(mend_cap(a, b), cases.mend_cap(a, b), `mend_cap(${a},${b})`)
      assert.equal(mend_cone(a, b), cases.mend_cone(a, b), `mend_cone(${a},${b})`)
    }
  }
  assert.throws(() => mend_reach(-1, 3), RangeError)
  assert.throws(() => mend_cap(0, 256), RangeError)
  assert.throws(() => mend_cone(256, 3), RangeError)

  const w0 = mendWindow({held: 0, active: true, charge: 1e6})
  const w6 = mendWindow({held: 6, active: true, charge: 1e6})
  assert.equal(w0.reach, 36)
  assert.equal(w0.cap, 12)
  assert.ok(w0.minCos > 0.4)
  assert.equal(w6.reach, 120)
  assert.equal(w6.cap, 48)
  assert.equal(w6.minCos, -1)
  assert.equal(mendWindow({held: 6, active: true, charge: MEND_MIN - 1}).cap, 0)
  assert.equal(mendWindow({held: 0, active: false, charge: 1e6, tap: true}).reach, 48)
})

test('2. Exact light accounting: heavier materials and higher lifts cost strictly more, energy & squatter pops conserve to the joule', () => {
  const mkCarrier = (charge = 20e6) => ({x: [0, 8, 0], p: [0, 0, 0], v: [0, 0, 0], mass: 400, charge})
  const measureTrip = (matId, startY, homeY) => {
    const mat = materialOf(matId)
    const kilos = mat.density * CELL * CELL * 0.02
    let who = mkCarrier(20e6)
    let piece = {x: [14, startY, 0], v: [0, 0, 0], kilos, home: [14, homeY, 0], mat: matId, cell: CELL}
    let paid = 0, backNoHeal = 0, steps = 0
    const startPE = kilos * MEND_G * startY
    const startE = who.charge + startPE
    while (piece && steps < 600) {
      const prevWho = who, prevPiece = piece
      const g = mendStep(who, piece, 1 / 120, {brace: MEND_BRACE, reach: 60})
      assert.equal(g.ok, true, `step ${steps} failed`)
      const prevKE = energyOf(body({mass: kilos, v: prevPiece.v})) + energyOf(prevWho)
      const nextPos = g.set ? prevPiece.home : g.piece.x
      const nextV = g.set ? [0, 0, 0] : g.piece.v
      const nextKE = energyOf(body({mass: kilos, v: nextV})) + energyOf(g.who)
      const dPE = kilos * MEND_G * (nextPos[1] - prevPiece.x[1])
      const stepBalance = (g.who.charge - prevWho.charge) + (nextKE - prevKE) + dPE + (g.back - g.healed)
      assert.ok(Math.abs(stepBalance) < 1e-5, `energy drift ${stepBalance} at step ${steps}`)
      paid += g.paid
      backNoHeal += g.back - g.healed
      who = g.who
      piece = g.piece
      steps++
    }
    assert.equal(piece, null, 'piece reached home')
    const endE = who.charge + energyOf(who) + kilos * MEND_G * homeY + backNoHeal
    assert.ok(Math.abs(endE - startE) < 1e-4, `total trip conservation drift: ${endE - startE}`)
    return {paid, steps}
  }

  const cedar = measureTrip(2, 2, 16)
  const stone = measureTrip(6, 2, 16)
  const steel = measureTrip(5, 2, 16)
  assert.ok(cedar.paid < stone.paid && stone.paid < steel.paid, `weight order: cedar=${cedar.paid} stone=${stone.paid} steel=${steel.paid}`)

  const low = measureTrip(6, 2, 6)
  const high = measureTrip(6, 2, 24)
  assert.ok(high.paid > low.paid + 5e4, `height order: low=${low.paid} high=${high.paid}`)

  // Zero free energy on step when dry
  const dry = mendStep(mkCarrier(100), {x: [14, 2, 0], v: [0, 0, 0], kilos: 216, home: [14, 22, 0], mat: 6, cell: CELL}, 1 / 120)
  assert.equal(dry.ok, false)
  assert.equal(dry.dry, true)
  assert.equal(dry.paid, 0)
  assert.equal(dry.who.charge, 100)

  // Squatter pop cost is exact and refuses when dry
  const pop = mendPopCost(mkCarrier(1e6), {kilos: 628, v: [0, 0, 0]}, [0, 8, 0], {brace: MEND_BRACE})
  assert.equal(pop.ok, true)
  const kePop = energyOf(body({mass: 628, v: [0, 8, 0]})) + energyOf(pop.who)
  assert.ok(Math.abs(pop.paid - kePop) < 1e-4, `pop paid=${pop.paid} vs ke=${kePop}`)
  assert.ok(pop.who.p[1] < 0, 'carrier took braced downward recoil')
  const dryPop = mendPopCost(mkCarrier(500), {kilos: 628, v: [0, 0, 0]}, [0, 8, 0], {brace: MEND_BRACE})
  assert.equal(dryPop.ok, false)
  assert.equal(dryPop.dry, true)
  assert.equal(dryPop.who.charge, 500)
})

test('3. Headline Order A: 30 s of Mend beside a beam-blasted house brings home >= 1/3 of stones (live copy: 0), conserves blocks, and runs <= 1 ms/frame', () => {
  const a = arena({seed: 3, minds: [false, false], whole: true, force: true})
  const s = a.s
  let bx = -1, bz = -1
  for (let z = 30; z < 90 && bx < 0; z++)
    for (let x = 20; x < 90 && bx < 0; x++)
      if (s.grid.get(x, 12, z)) { bx = x; bz = z }
  assert.ok(bx >= 0 && bz >= 0, 'found a standing building')

  const originCells = []
  for (let y = 1; y <= 16; y++)
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        const id = s.grid.get(bx + dx, y, bz + dz)
        if (id) originCells.push([bx + dx, y, bz + dz])
      }

  const at = a.cell(bx, 6, bz)
  s.f[0].x = [at[0] - 32, 10, at[2]]
  s.f[0].face = [1, 0, 0]
  s.f[0].charge = FULL
  s.f[1].x = [at[0] + 6, 8, at[2]]
  for (let i = 0; i < 60; i++) a.step([hold({power: i === 0 ? 'beam' : null}), hold()])
  s.f[1].x = [160, 140, 0]
  for (let i = 0; i < 720; i++) a.step([hold(), hold()])

  const countMissing = () => originCells.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 0 : 1), 0)
  const missingBefore = countMissing()
  assert.ok(missingBefore >= 30, `expected >= 30 missing building cells, got ${missingBefore}`)

  const blocksBefore = a.blocks()
  s.f[0].x = [at[0] - 30, 8, at[2]]
  s.f[0].face = [1, 0, 0]
  s.f[0].charge = 18e6
  let peakCarries = 0, mendEvents = 0
  const t0 = performance.now()
  for (let i = 0; i < 3600; i++) {
    a.step([hold({act: 'mend', gaze: [1, 0, 0]}), hold()])
    if (s.f[0].carries > peakCarries) peakCarries = s.f[0].carries
    for (const e of s.events) if (e.type === 'mend') mendEvents++
  }
  const msPerFrame = (performance.now() - t0) / 3600
  const missingAfter = countMissing()
  const restored = missingBefore - missingAfter

  assert.ok(restored >= Math.ceil(missingBefore / 3), `restored ${restored}/${missingBefore} (< 1/3)`)
  assert.ok(peakCarries > 10, `expected > 10 stones carried together, peaked at ${peakCarries}`)
  assert.equal(a.blocks(), blocksBefore, 'no stone created or lost')
  assert.ok(s.f[0].charge >= 0 && s.f[0].charge < 18e6, `real light spent: ${s.f[0].charge}`)
  assert.ok(s.atom.home > 0, 'closed crack energy returned to Super Atom')
  assert.equal(mendEvents, 1, 'mend event fired once on hold start')
  assert.ok(msPerFrame <= 1.0, `ms/frame ${msPerFrame.toFixed(3)} exceeded 1.0 ms`)
})

test('4. Looked-at building comes back first; holding longer widens to bring in farther/rear stones', () => {
  const grid = makeGrid(144, 60, 144, 2)
  for (let x = 30; x < 114; x++) for (let z = 30; z < 114; z++) grid.set(x, 0, z, 6)
  // Building A at x = 88 (+32 m in front along +x), Building B at x = 44 (-56 m behind along -x)
  const buildA = [], buildB = []
  for (let y = 1; y <= 6; y++) {
    for (let dz = -1; dz <= 1; dz++) {
      grid.set(88, y, 72 + dz, 6); buildA.push([88, y, 72 + dz])
      grid.set(44, y, 72 + dz, 6); buildB.push([44, y, 72 + dz])
    }
  }
  const a = arena({seed: 9, minds: [false, false], whole: true, force: true, city: grid})
  const s = a.s
  for (const [x, y, z] of [...buildA, ...buildB]) a.pull(x, y, z)
  const center = a.cell(72, 4, 72)
  s.f[0].x = [center[0], 8, center[2]]
  s.f[0].face = [1, 0, 0]
  s.f[0].charge = FULL
  s.f[1].x = [center[0], 120, center[2] + 90]
  for (let i = 0; i < 60; i++) a.step([hold(), hold()])
  const countSet = list => list.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
  const a0 = countSet(buildA), b0 = countSet(buildB)
  // First 2 s looking +x: Building A comes back first while Building B behind stays untouched
  for (let i = 0; i < 240; i++) a.step([hold({act: 'mend', gaze: [1, 0, 0]}), hold()])
  const aEarly = countSet(buildA) - a0, bEarly = countSet(buildB) - b0
  assert.ok(aEarly >= 6, `Building A in gaze restored early: ${aEarly}`)
  assert.equal(bEarly, 0, `Building B behind waited while gaze was tight: ${bEarly}`)

  // Keep holding to 10 s: reach widens past 56 m and cone opens to restore Building B too
  for (let i = 0; i < 960; i++) a.step([hold({act: 'mend', gaze: [1, 0, 0]}), hold()])
  const bLate = countSet(buildB) - b0
  assert.ok(bLate >= 6, `Holding longer widened to restore Building B: ${bLate}`)
})

test('5. Ground-up, last-that-broke-first ordering, and squatter deadlock clearing', () => {
  const grid = makeGrid(144, 60, 144, 2)
  for (let x = 50; x < 94; x++) for (let z = 50; z < 94; z++) grid.set(x, 0, z, 6)
  // Single row at y=1 (x=80, z=70..73) plus upper layer y=2 (x=80, z=70..73)
  for (let z = 70; z <= 73; z++) { grid.set(80, 1, z, 6); grid.set(80, 2, z, 6) }
  const a = arena({seed: 11, minds: [false, false], whole: true, force: true, city: grid})
  const s = a.s
  assert.ok(a.pull(80, 2, 70) && a.pull(80, 1, 70))
  assert.ok(a.pull(80, 2, 71) && a.pull(80, 1, 71))
  for (let i = 0; i < 15; i++) a.step([hold(), hold()])
  assert.ok(a.pull(80, 2, 72) && a.pull(80, 1, 72))
  assert.ok(a.pull(80, 2, 73) && a.pull(80, 1, 73))
  const at = a.cell(80, 1, 72)
  for (let n = 0; n < s.loose.n; n++) {
    s.loose.x[n * 3] = at[0] - 10
    s.loose.x[n * 3 + 1] = 4
    s.loose.x[n * 3 + 2] = at[2]
    s.loose.v[n * 3] = s.loose.v[n * 3 + 1] = s.loose.v[n * 3 + 2] = 0
    s.loose.age[n] = 1
  }
  s.f[0].x = [at[0] - 18, 6, at[2]]
  s.f[0].face = [1, 0, 0]
  s.f[0].charge = FULL
  s.f[1].x = [at[0] + 100, 120, at[2]]
  const blocksBefore = a.blocks()

  const order = []
  const seen = new Set()
  for (let i = 0; i < 600; i++) {
    a.step([hold({act: 'mend', gaze: [1, 0, 0]}), hold()])
    for (let z = 70; z <= 73; z++) {
      if (s.grid.get(80, 2, z) && !seen.has(`2:${z}`)) {
        seen.add(`2:${z}`)
        assert.ok(s.grid.get(80, 1, z) || s.grid.get(80, 2, z - 1) || s.grid.get(80, 2, z + 1), `y=2 at z=${z} landed unsupported`)
      }
      if (s.grid.get(80, 1, z) && !seen.has(`1:${z}`)) {
        seen.add(`1:${z}`)
        order.push(z)
      }
    }
  }
  assert.equal(seen.size, 8, `all 8 cells restored, got ${seen.size}`)
  assert.equal(a.blocks(), blocksBefore, 'blocks conserved')
  assert.ok(order[0] >= 72, `last broken first on y=1: first landed z=${order[0]} (order=${order.join(',')})`)
})

test('6. When light runs out, Mend emits mend-dry strictly ONCE per hold, tears zero world blocks while dry, and keeps restored stones home', () => {
  const a = arena({seed: 3, minds: [false, false], whole: true, force: true})
  const s = a.s
  let bx = -1, bz = -1
  for (let z = 30; z < 90 && bx < 0; z++)
    for (let x = 20; x < 90 && bx < 0; x++)
      if (s.grid.get(x, 10, z)) { bx = x; bz = z }
  const cells = []
  for (let y = 1; y <= 10; y++)
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++)
        if (a.pull(bx + dx, y, bz + dz)) cells.push([bx + dx, y, bz + dz])
  const at = a.cell(bx, 4, bz)
  s.f[0].x = [at[0] - 20, 6, at[2]]
  s.f[0].face = [1, 0, 0]
  s.f[1].x = [150, 120, 0]
  for (let i = 0; i < 180; i++) a.step([hold(), hold()])
  const before = cells.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
  const blocksBefore = a.blocks()
  s.f[0].charge = 4.5e5
  let dryEvents = 0
  for (let i = 0; i < 1200; i++) {
    a.step([hold({act: 'mend', gaze: [1, 0, 0]}), hold()])
    for (const e of s.events) if (e.type === 'mend-dry' && e.by === 0) dryEvents++
    assert.ok(s.f[0].charge >= 0, 'charge never negative')
  }
  const afterDry = cells.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
  assert.ok(afterDry > before, `restored some stones before running out: ${before} -> ${afterDry}`)
  assert.equal(dryEvents, 1, `mend-dry must fire strictly ONCE per continuous hold, got ${dryEvents}`)
  const caption = forceWords({type: 'mend-dry', by: 0}, 0, {})
  assert.ok(caption && /out of light/i.test(caption[0]) && /stays back/i.test(caption[0]))
  // Release Mend and wait 2 s: everything put back stays home
  for (let i = 0; i < 240; i++) a.step([hold(), hold()])
  const afterRest = cells.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
  assert.ok(afterRest >= afterDry, `restored stones stayed home: ${afterDry} -> ${afterRest}`)
  assert.equal(a.blocks(), blocksBefore, 'blocks conserved when running dry')

  // Dry-flight regression: fast-flying carrier with 2500 J (>= MEND_MIN but < stepWork) must rip 0 extra settled/slab blocks vs idle!
  const runDryFlight = useMend => {
    const b = arena({seed: 3, minds: [false, false], whole: true, force: true})
    const sb = b.s
    const bAt = b.cell(bx, 6, bz)
    sb.f[0].x = [bAt[0] - 32, 10, bAt[2]]; sb.f[0].face = [1, 0, 0]; sb.f[0].charge = FULL; sb.f[1].x = [bAt[0] + 6, 8, bAt[2]]
    for (let i = 0; i < 60; i++) b.step([hold({power: i === 0 ? 'beam' : null}), hold()])
    sb.f[1].x = [160, 140, 0]
    for (let i = 0; i < 720; i++) b.step([hold(), hold()])
    sb.f[0].x = [bAt[0] - 24, 10, bAt[2]]
    sb.f[0].charge = 2500
    sb.f[0].v = [-220, 0, 0]
    sb.f[0].p = body({mass: sb.f[0].mass, v: [-220, 0, 0]}).p
    let bDry = 0
    for (let i = 0; i < 360; i++) {
      b.step([hold(useMend ? {act: 'mend', gaze: [1, 0, 0]} : {}), hold()])
      for (const e of sb.events) if (e.type === 'mend-dry' && e.by === 0) bDry++
    }
    return {blocks: sb.total.block, charge: sb.f[0].charge, dry: bDry, carries: sb.f[0].carries ?? 0}
  }
  const idleFlight = runDryFlight(false), mendFlight = runDryFlight(true)
  assert.equal(mendFlight.blocks, idleFlight.blocks, `dry carrier ripped ${mendFlight.blocks - idleFlight.blocks} extra blocks`)
  assert.equal(mendFlight.dry, 1, `dry carrier fires mend-dry strictly once, got ${mendFlight.dry}`)
  assert.equal(mendFlight.carries, 0, 'dry carrier holds 0 stones')

  // Mixed light+heavy continuous hold regression: spending light on an affordable cedar stone must NOT re-trigger mend-dry on a heavy steel stone
  const mg = makeGrid(144, 60, 144, 2)
  for (let x = 50; x < 100; x++) for (let z = 50; z < 100; z++) mg.set(x, 0, z, 6)
  for (let y = 1; y <= 24; y++) mg.set(74, y, 84, 6)
  mg.set(74, 25, 84, 2) // light cedar high up
  mg.set(88, 1, 72, 5)  // heavy steel
  const ma = arena({seed: 31, minds: [false, false], whole: true, force: true, city: mg})
  const ms = ma.s
  ma.pull(74, 25, 84); ma.pull(88, 1, 72)
  for (let n = 0; n < ms.loose.n; n++) { ms.loose.x[n * 3 + 1] = 2; ms.loose.v[n * 3 + 1] = 0; ms.loose.age[n] = 1 }
  const mc = ma.cell(72, 4, 72)
  ms.f[0].x = [mc[0], 8, mc[2]]; ms.f[0].face = [1, 0, 0]; ms.f[0].charge = 75000
  ms.f[1].x = [mc[0] - 90, 90, mc[2]]
  // Tick 0 picks cedar, then continuous hold at fast flight velocity
  ma.step([hold({act: 'mend', gaze: [0, 0, 1]}), hold()])
  ms.f[0].v = [-550, 0, 0]; ms.f[0].p = body({mass: ms.f[0].mass, v: [-550, 0, 0]}).p
  let mixedDry = 0
  for (let i = 0; i < 360; i++) {
    ma.step([hold({act: 'mend', gaze: [1, -0.7, 0]}), hold()])
    for (const e of ms.events) if (e.type === 'mend-dry' && e.by === 0) mixedDry++
  }
  assert.ok(mixedDry <= 1, `mixed cedar+steel continuous hold must emit mend-dry at most once, got ${mixedDry}`)
  // Switching from Mend to Pull immediately clears mendGrace
  ma.step([hold({pull: true}), hold()])
  assert.equal(ms.f[0].mending, false, 'switching from Mend to Pull clears mendGrace immediately')
})

test('7. Works while walking on foot AND while flying; tapping Mend on own or ally hurt brings plates home', () => {
  for (const walking of [true, false]) {
    const city = makeGrid(144, 60, 144, 2)
    for (let x = 20; x < 124; x++) for (let z = 20; z < 124; z++) city.set(x, 0, z, 6)
    const wall = []
    for (let y = 1; y <= 6; y++) for (let dz = -1; dz <= 1; dz++) { city.set(84, y, 72 + dz, 6); wall.push([84, y, 72 + dz]) }
    const a = arena({seed: 5, minds: [false, false], whole: true, force: true, tempo: true, city, climb: {home: 0, worlds}})
    const s = a.s, f = s.f[0]
    if (walking) {
      f.x = [a.cell(72, 1, 72)[0], 2.5, a.cell(72, 1, 72)[2]]
      f.onFoot = true
    } else {
      s.climb.atoms[0] = 6; a.climb().fly(0)
      f.x = [a.cell(72, 8, 72)[0], 18, a.cell(72, 8, 72)[2]]
    }
    f.face = [1, 0, 0]
    f.charge = FULL
    s.f[1].x = [140, 80, 0]
    for (const [x, y, z] of wall) a.pull(x, y, z)
    for (let i = 0; i < 60; i++) a.step([hold(), hold()])
    const before = wall.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
    for (let i = 0; i < 720; i++) a.step([hold({act: 'mend', gaze: [1, 0, 0]}), hold()])
    const after = wall.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
    assert.ok(after >= before + 10, `${walking ? 'walking' : 'flying'} restored ${after - before} stones`)
  }

  // Tapping Mend briefly on own hurt plates brings them home after releasing the button
  const a = arena({seed: 7, minds: [false, false], whole: true, force: true})
  const s = a.s, f = s.f[0]
  f.x = [0, 30, 0]; s.f[1].x = [120, 80, 0]; f.charge = 18e6
  for (let k = 0; k < 6; k++) {
    const cell = {x: 3, y: 4 + k, z: 2}
    f.armour.set(cell.x, cell.y, cell.z, 0)
    f.chips.push({cell, id: 1, x: [f.x[0] + 5 + k, f.x[1] - 2, f.x[2]], v: [0, 0, 0], age: 1.0, still: true})
  }
  const chipsBefore = f.chips.length
  for (let i = 0; i < 10; i++) a.step([hold({act: 'mend'}), hold()])
  for (let i = 0; i < 200; i++) a.step([hold(), hold()])
  assert.ok(f.chips.length < chipsBefore, `tap Mend restored own armour plates: ${chipsBefore} -> ${f.chips.length}`)
  assert.ok(f.charge < 18e6, 'plate tap paid real light')

  // Ally tap regression: tapping Mend when ONLY a nearby ally has fresh chips (age < 0.12) does not cancel on tick 1
  const t = arena({seed: 7, minds: [false, false, false], whole: true, force: true, fighters: [
    {name: 'Chai', side: 'Sisters', mind: false, x: [0, 30, 0]},
    {name: 'Mei', side: 'Sisters', mind: false, x: [6, 30, 0]},
    {name: 'Wizard', side: 'Wizard', mind: false, x: [140, 80, 0]},
  ]})
  t.s.f[0].charge = 18e6
  for (let k = 0; k < 4; k++) {
    const cell = {x: 3, y: 4 + k, z: 2}
    t.s.f[1].armour.set(cell.x, cell.y, cell.z, 0)
    t.s.f[1].chips.push({cell, id: 1, x: [8 + k, 29, 0], v: [0, 0, 0], age: 0.02, still: true})
  }
  for (let i = 0; i < 4; i++) t.step([hold({act: 'mend'}), hold(), hold()])
  for (let i = 0; i < 200; i++) t.step([hold(), hold(), hold()])
  assert.ok(t.s.f[1].chips.length < 4, `ally tap Mend restored fresh chips: 4 -> ${t.s.f[1].chips.length}`)
})

test('8. A second person sees the same: deterministic print, seat 1 parity, and 60 Hz one-world lasting hold continuity', () => {
  const run = seat => {
    const grid = makeGrid(144, 60, 144, 2)
    for (let x = 40; x < 104; x++) for (let z = 40; z < 104; z++) grid.set(x, 0, z, 6)
    const wall = []
    for (let y = 1; y <= 5; y++) for (let dz = -1; dz <= 1; dz++) { grid.set(84, y, 72 + dz, 6); wall.push([84, y, 72 + dz]) }
    const a = arena({seed: 19, minds: [false, false], whole: true, force: true, city: grid, fighters: [{note: 140, mind: false}, {note: 140, mind: false}]})
    const s = a.s
    for (const [x, y, z] of wall) a.pull(x, y, z)
    const at = a.cell(72, 4, 72)
    s.f[seat].x = [at[0], 8, at[2]]; s.f[seat].face = [1, 0, 0]; s.f[seat].charge = 18e6
    s.f[1 - seat].x = [at[0] - 80, 90, at[2]]
    for (let i = 0; i < 60; i++) a.step([hold(), hold()])
    for (let i = 0; i < 600; i++) {
      const inputs = [hold(), hold()]
      inputs[seat] = hold({act: 'mend', gaze: [1, 0, 0]})
      a.step(inputs)
    }
    const restored = wall.reduce((n, [x, y, z]) => n + (s.grid.get(x, y, z) ? 1 : 0), 0)
    return {print: a.print(), restored, charge: s.f[seat].charge, blocks: a.blocks()}
  }
  const r0a = run(0), r0b = run(0), r1 = run(1)
  assert.equal(r0a.print, r0b.print, 'identical runs produce bit-for-bit identical print')
  assert.ok(r0a.restored >= 12 && r1.restored >= 12, `seat 0 (${r0a.restored}) and seat 1 (${r1.restored}) both mend`)
  assert.equal(r0a.restored, r1.restored, 'second person achieves the same restoration')
  assert.ok(Math.abs(r0a.charge - r1.charge) < 1e-3, 'second person pays the exact same light')

  // Networked 60 Hz guest regression: odd ticks use lasting (omitting act), mendHeld ramps smoothly & fires mend once
  const grid = makeGrid(144, 60, 144, 2)
  for (let x = 20; x < 124; x++) for (let z = 20; z < 124; z++) grid.set(x, 0, z, 6)
  const farWall = []
  // Far wall at x = 97 (+50 m in front: requires mendHeld >= 1 s to widen reach from 36 m to 50 m!)
  for (let y = 1; y <= 4; y++) for (let dz = -1; dz <= 1; dz++) { grid.set(97, y, 72 + dz, 6); farWall.push([97, y, 72 + dz]) }
  const a60 = arena({seed: 23, minds: [false, false], whole: true, force: true, city: grid})
  const s60 = a60.s
  for (const [x, y, z] of farWall) a60.pull(x, y, z)
  const c60 = a60.cell(72, 4, 72)
  s60.f[1].x = [c60[0], 8, c60[2]]; s60.f[1].face = [1, 0, 0]; s60.f[1].charge = FULL
  s60.f[0].x = [c60[0] - 80, 90, c60[2]]
  for (let i = 0; i < 60; i++) a60.step([hold(), hold()])
  const press = hold({act: 'mend', gaze: [1, 0, 0]})
  const lastingPress = hold({gaze: [1, 0, 0]}) // mirrors one-world/law.mjs lasting(): omits ONCE field `act` on odd 120 Hz steps
  let maxHeld = 0, mendStartEvents = 0
  for (let i = 0; i < 720; i++) {
    const guestIn = i % 2 === 0 ? press : lastingPress
    a60.step([hold(), guestIn])
    if (s60.f[1].mendHeld > maxHeld) maxHeld = s60.f[1].mendHeld
    for (const e of s60.events) if (e.type === 'mend' && e.by === 1) mendStartEvents++
  }
  const farRestored = farWall.reduce((n, [x, y, z]) => n + (s60.grid.get(x, y, z) ? 1 : 0), 0)
  assert.ok(maxHeld >= 5.5, `60 Hz guest mendHeld ramped smoothly: ${maxHeld.toFixed(2)} s`)
  assert.equal(mendStartEvents, 1, `60 Hz guest emitted mend start once (not 74x): ${mendStartEvents}`)
  assert.ok(farRestored >= 8, `60 Hz guest widened reach to 50 m and restored far wall: ${farRestored}/12`)
})
