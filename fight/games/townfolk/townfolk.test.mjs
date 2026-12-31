// Red-first unit, integration & A/B budget tests for REVIEW-10 #2 / REVIEW-13:
//   "The people of the town are on the street during a match" (switch: townfolk, 0 | 1; default 0 = same digits).
// Base: Harbor 63.3 + train/bodies/people-first.patch.mjs (`bodies` laid first; one shared `show` list, one painter).
// Read-only for figures.mjs, figure-dies.mjs, people/law.mjs, view.mjs, play.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

import { games } from '../games.mjs'
import { copy, back } from '../../kept.mjs'
import { show, hide, paint } from '../../people/body.mjs'
import {
  townfolk_react,
  townfolk_return,
  townfolk_draw_cap,
  townfolk_harm,
  townfolk_fit
} from './laws.mjs'
import * as townfolkLaws from './laws.mjs'
import {
  makeTownfolk,
  SHELTER_RADIUS_M,
  QUIET_RETURN_S,
  DEFAULT_DRAW_CAP,
  MAX_DRAW_CAP
} from './law.mjs'
import { makeTownfolkLook } from './look.mjs'

function makeMockGL() {
  let draws = 0, instances = 0, uploads = 0
  const gl = {
    VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, LINK_STATUS: 35714,
    ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044,
    FLOAT: 5126, UNSIGNED_SHORT: 5123, TRIANGLES: 4, TRIANGLE_STRIP: 5,
    TEXTURE0: 33984, TEXTURE_2D: 3553, RGBA32F: 34836, RGBA: 6408,
    TEXTURE_MIN_FILTER: 10241, TEXTURE_MAG_FILTER: 10240, NEAREST: 9728,
    TEXTURE_WRAP_S: 10242, TEXTURE_WRAP_T: 10243, CLAMP_TO_EDGE: 33071,
    UNPACK_ALIGNMENT: 3317, CULL_FACE: 2884, DEPTH_TEST: 2929, LEQUAL: 515,
    BLEND: 3042, ZERO: 0, ONE: 1, SRC_COLOR: 768,
    canvas: { addEventListener() {} },
    getExtension() { return null },
    createProgram() { return {} },
    createShader() { return {} },
    shaderSource() {}, compileShader() {}, attachShader() {}, linkProgram() {},
    getProgramParameter(_p, k) { return k === 35714 ? true : true },
    getProgramInfoLog() { return '' },
    getAttachedShaders() { return [] },
    getShaderInfoLog() { return '' },
    getUniformLocation(_p, name) { return { name } },
    createVertexArray() { return {} },
    bindVertexArray() {},
    createBuffer() { return {} },
    bindBuffer() {},
    bufferData() {},
    enableVertexAttribArray() {},
    vertexAttribPointer() {},
    createTexture() { return {} },
    activeTexture() {},
    bindTexture() {},
    texImage2D() {},
    texParameteri() {},
    pixelStorei() {},
    texSubImage2D() { uploads++ },
    isEnabled() { return true },
    enable() {}, disable() {}, depthMask() {}, depthFunc() {}, blendFuncSeparate() {},
    useProgram() {},
    uniformMatrix4fv() {}, uniform3fv() {}, uniform2fv() {}, uniform1f() {}, uniform1i() {},
    drawArraysInstanced(_m, _f, _c, n) { draws++; instances += n },
    drawElementsInstanced(_m, _c, _t, _o, n) { draws++; instances += n },
    get stats() { return { draws, instances, uploads } },
    resetStats() { draws = 0; instances = 0; uploads = 0 }
  }
  return gl
}

const SKY = {
  uSun: new Float32Array([0.4, 0.7, 0.5]),
  uSunCol: new Float32Array([2.5, 2.2, 1.9]),
  uZen: new Float32Array([0.2, 0.4, 0.8]),
  uHorA: new Float32Array([0.8, 0.6, 0.4]),
  uHorB: new Float32Array([0.3, 0.4, 0.5]),
  uGnd: new Float32Array([0.2, 0.2, 0.2])
}
const VP = new Float32Array(16)
VP[0] = VP[5] = VP[10] = VP[15] = 1

test('1. Rattle laws: 40 m loud shelter, 10 s quiet return, 12..24 draw cap, zero harm', () => {
  assert.equal(SHELTER_RADIUS_M, 40)
  assert.equal(QUIET_RETURN_S, 10)
  assert.equal(DEFAULT_DRAW_CAP, 12)
  assert.equal(MAX_DRAW_CAP, 24)

  // Loud within 40 m -> shelter; > 40 m or quiet -> calm
  assert.equal(townfolk_react(0, 1), 1)
  assert.equal(townfolk_react(40, 1), 1)
  assert.equal(townfolk_react(41, 1), 0)
  assert.equal(townfolk_react(10, 0), 0)

  // Sheltered & >= 10 s quiet -> return; < 10 s or not sheltered -> 0
  assert.equal(townfolk_return(9, 1), 0)
  assert.equal(townfolk_return(10, 1), 1)
  assert.equal(townfolk_return(25, 1), 1)
  assert.equal(townfolk_return(15, 0), 0)

  // Default 12, cap at most 24, bounded by visible count
  assert.equal(townfolk_draw_cap(0, 48), 12)
  assert.equal(townfolk_draw_cap(0, 7), 7)
  assert.equal(townfolk_draw_cap(12, 48), 12)
  assert.equal(townfolk_draw_cap(24, 48), 24)
  assert.equal(townfolk_draw_cap(64, 48), 24)
  assert.equal(townfolk_draw_cap(24, 15), 15)

  // Nobody is ever hurt
  assert.equal(townfolk_harm(0, 0), 0)
  assert.equal(townfolk_harm(255, 0), 0)
  assert.equal(townfolk_harm(255, 1), 0)

  // Shared 64-slot fit law (fighters always come first)
  assert.equal(townfolk_fit(0, 24), 24)
  assert.equal(townfolk_fit(30, 24), 24)
  assert.equal(townfolk_fit(30, 40), 34)
  assert.equal(townfolk_fit(50, 24), 14)
  assert.equal(townfolk_fit(64, 24), 0)
  assert.equal(townfolk_fit(100, 12), 0)
})

test('2. Off = same digits (townfolk=0 matches default) and invalid revision throws RangeError', () => {
  const gBase = games({ seed: 7, many: 30, show: true, town: 'spark', routing: 1, wary: 1, bed: 1, apart: 1, contest: 2, takeover: 3, mediumRevision: 1, walls: 2, powers: 2 })
  const gOff = games({ seed: 7, many: 30, show: true, town: 'spark', routing: 1, wary: 1, bed: 1, apart: 1, contest: 2, takeover: 3, mediumRevision: 1, walls: 2, powers: 2, townfolk: 0 })
  for (let k = 0; k < 60; k++) { gBase.step(); gOff.step() }
  assert.equal(gOff.a.print(), gBase.a.print(), 'townfolk=0 must be byte-identical to default')
  assert.equal(gOff.townfolk, undefined)
  assert.equal(gOff.s.townfolk, undefined)

  assert.throws(() => games({ seed: 1, townfolk: 2 }), RangeError)
  assert.throws(() => games({ seed: 1, townfolk: -1 }), RangeError)
})

test('3. Real match door (REVIEW-11): all 4 districts spawn real street townfolk with zero fight drift', () => {
  for (const town of ['spark', 'lantern', 'bell', 'breakwater']) {
    const gOff = games({ seed: 11, many: 30, show: true, town, routing: 1, wary: 1, bed: 1, apart: 1, contest: 2, takeover: 3, mediumRevision: 1, walls: 2, powers: 2, townfolk: 0 })
    const gOn = games({ seed: 11, many: 30, show: true, town, routing: 1, wary: 1, bed: 1, apart: 1, contest: 2, takeover: 3, mediumRevision: 1, walls: 2, powers: 2, townfolk: 1 })
    assert.equal(gOn.townfolk, 1)
    const state = gOn.townfolkState()
    assert.ok(state && state.people.length >= 24, `${town}: expected >= 24 real street townfolk via games() door, got ${state?.people?.length}`)

    const { grid } = gOn.s
    for (const p of state.people) {
      assert.equal(p.y, grid.cell, `${town}: townsperson ${p.i} must stand on street top y=${grid.cell}`)
      const gx = Math.floor(p.hx / grid.cell) + grid.X / 2
      const gz = Math.floor(p.hz / grid.cell) + grid.Z / 2
      assert.ok(grid.get(gx, 0, gz) > 0, `${town}: home cell must have solid street floor`)
      assert.equal(grid.get(gx, 1, gz), 0, `${town}: home cell must be open air at y=1`)
      assert.equal(grid.get(gx, 2, gz), 0, `${town}: home cell must be open air at y=2`)
      assert.ok(Number.isFinite(p.cx) && Number.isFinite(p.cz), `${town}: shelter coords must be finite`)
    }

    for (let k = 0; k < 60; k++) { gOff.step(); gOn.step() }
    assert.equal(gOn.a.print(), gOff.a.print(), `${town}: townfolk=1 must not alter fight physics digits`)
  }
})

test('4. Loud hit within 40 m -> run to shelter; > 40 m calm; 10 s quiet -> return; zero hurt/scream; rewind-safe', () => {
  const g = games({ seed: 3, many: 30, show: true, town: 'spark', townfolk: 1 })
  const state = g.townfolkState()
  const target = state.people[0]
  // Find a distant townsperson > 60 m away from target
  const farPerson = state.people.find(p => Math.hypot(p.x - target.x, p.z - target.z) > 65)
  assert.ok(farPerson, 'expected at least one townsperson > 65 m away')

  const snap0 = copy([g.a, g.s, g.step])

  // Loud hit at 41 m away from target: target must stay calm!
  const net = makeTownfolk({ s: {}, grid: g.s.grid, seed: 3 })
  const p0 = net.state.people[0]
  const loud1 = [p0.x + 41, p0.y, p0.z]
  const loud2 = [p0.x + 20, p0.y, p0.z]
  const pFar = net.state.people.find(p =>
    Math.hypot(p.x - loud1[0], p.z - loud1[2]) > 60 &&
    Math.hypot(p.x - loud2[0], p.z - loud2[2]) > 60
  )
  assert.ok(pFar, 'expected a townsperson > 60 m from both test hits')
  net.step(1 / 120, { tick: 12, time: 1.0, events: [{ type: 'hit', energy: 8e6, at: loud1 }] })
  assert.equal(p0.state, 0, '41 m loud hit must NOT trigger shelter')

  // Loud hit at 20 m away (<= 40 m): p0 runs to shelter, pFar stays calm!
  net.step(1 / 120, { tick: 24, time: 1.1, events: [{ type: 'hit', energy: 8e6, at: loud2 }] })
  assert.equal(p0.state, 1, 'within 40 m loud hit must send townsperson running to shelter')
  assert.equal(p0.act, 'run')
  assert.equal(pFar.state, 0, 'distant townsperson (> 40 m) must stay calm')
  assert.equal(net.state.harmed, 0, 'nobody is ever hurt')
  assert.equal(net.state.screams, 0, 'nobody ever screams')

  // Step 3 seconds of quiet so p0 reaches shelter indoors/behind wall
  for (let n = 1; n <= 360; n++) {
    net.step(1 / 120, { tick: 24 + n, time: 1.1 + n / 120, events: [] })
  }
  assert.equal(p0.state, 2, 'townsperson must reach shelter')
  assert.equal(p0.inside, true, 'sheltered townsperson must be indoors/behind wall')

  // At 9.5 s quiet (time = 10.6 s, lastLoud = 1.1 s -> 9.5 s quiet): STILL sheltered
  for (let n = 361; n <= 1140; n++) {
    net.step(1 / 120, { tick: 24 + n, time: 1.1 + n / 120, events: [] })
  }
  assert.equal(p0.inside, true, 'at 9.5 s quiet townsperson must still be sheltered')

  // Pass 10.0 s quiet (time = 11.2 s -> 10.1 s quiet): returns to street!
  for (let n = 1141; n <= 1224; n++) {
    net.step(1 / 120, { tick: 24 + n, time: 1.1 + n / 120, events: [] })
  }
  assert.equal(p0.inside, false, 'after 10 s quiet townsperson must return to street')
  assert.equal(p0.state, 0)
  assert.equal(net.state.harmed, 0)
  assert.equal(net.state.screams, 0)

  // Rewind test + live games() loud-event reaction check
  for (let k = 0; k < 60; k++) g.step()
  const liveNoticed = g.townfolkState().noticed
  const afterX = g.townfolkState().people.map(p => [p.x, p.z, p.state, p.inside])
  back(snap0)
  const restored = g.townfolkState().people.map(p => [p.x, p.z, p.state, p.inside])
  for (let k = 0; k < 60; k++) g.step()
  const replayed = g.townfolkState().people.map(p => [p.x, p.z, p.state, p.inside])
  assert.deepEqual(replayed, afterX, 'kept.mjs rewind must replay identical townfolk coordinates & states')
  assert.equal(g.townfolkState().noticed, liveNoticed, 'rewound live match must notice the exact same loud hits')
  assert.ok(liveNoticed >= 1, `expected real 30-fighter match to trigger >= 1 loud street reaction in 0.5 s, got ${liveNoticed}`)
  assert.ok(restored.length >= 24)

  // Non-district match with townfolk=1 stays untouched (M1 district scope)
  const gNonDist = games({ seed: 3, many: 2, show: false, townfolk: 1 })
  assert.equal(gNonDist.townfolk, undefined, 'non-district match must not activate district townfolk')
  assert.equal(gNonDist.s.townfolk, undefined)
})

test('5. Shared show list + bodies single-painter path: 12..24 drawn (>= 1), idempotent, zero avenue hook, < 2% A/B budget', () => {
  hide()
  const g = games({ seed: 5, many: 30, show: true, town: 'spark', townfolk: 1 })
  const state = g.townfolkState()
  const anchor = state.people[0]
  const eye = [anchor.x, anchor.y + 6, anchor.z + 18]
  const gl = makeMockGL()

  const look = makeTownfolkLook({ phone: false, calm: false })
  let baseCalls = 0
  const base = {
    gl,
    avenue: () => { baseCalls++ }
  }
  const view = { old: base }
  const origAvenue = base.avenue

  // Default cap = 12 (start with 12, at most 24; REVIEW-11: drawn === show.n when 0 distant fighters AND >= 1!)
  show.frame++
  show.city = show.frame
  const frame1 = show.frame
  look.show(view, g, { eye, dt: 1 / 60, part: 0.5, calm: false, phone: false })
  assert.equal(base.avenue, origAvenue, 'townfolk must NOT hook base.avenue (`bodies` paints `show` once in view.mjs)')
  assert.equal(show.frame, frame1, 'townfolk must NOT touch show.frame')
  assert.equal(show.city, show.frame, 'show.city === show.frame must remain intact for bodies painter')
  assert.ok(look.stats.drawn >= 1 && look.stats.drawn <= 12, `expected 1..12 drawn by default, got ${look.stats.drawn}`)
  assert.equal(look.stats.drawn, show.n, 'drawn count must equal show.n when 0 fighters are in show')
  assert.ok(show.on && show.n >= 1, 'show.on must be true and show.n >= 1')

  // Single painter pass (exactly as bodies/view.mjs:181 invokes folkPaint)
  gl.resetStats()
  paint(gl, 'folk', { VP, off: [-eye[0], -eye[1], -eye[2]], sky: SKY, own: true })
  assert.ok(gl.stats.draws >= 2, `expected GPU instanced draws via bodies folkPaint, got ${gl.stats.draws}`)
  assert.ok(gl.stats.instances >= look.stats.drawn, 'instances drawn must cover townfolk')
  assert.equal(gl.stats.uploads, 1, 'one texSubImage2D upload per frame')
  assert.equal(baseCalls, 0)

  // Raise cap to 24 and test over-cap clamping at 24 (same-frame idempotency: repeated show() must not duplicate rows!)
  look.show(view, g, { eye, dt: 1 / 60, part: 0.5, calm: false, phone: false, maxDraw: 24 })
  assert.ok(look.stats.drawn >= 13 && look.stats.drawn <= 24, `expected 13..24 drawn at cap 24, got ${look.stats.drawn}`)
  assert.equal(show.n, look.stats.drawn, 'same-frame second call must not accumulate duplicate rows')
  look.show(view, g, { eye, dt: 1 / 60, part: 0.5, calm: false, phone: false, maxDraw: 64 })
  assert.ok(look.stats.drawn <= 24, `cap 64 must still clamp at <= 24, got ${look.stats.drawn}`)
  assert.equal(show.n, look.stats.drawn)

  // Alternating A/B (old, new, old, new) CPU work benchmark against 16.67 ms frame (< 2% = < 0.333 ms/frame)
  const gOff = games({ seed: 5, many: 30, show: true, town: 'spark', townfolk: 0 })
  const N = 400
  const runPass = (on) => {
    const t0 = performance.now()
    for (let k = 0; k < N; k++) {
      hide()
      show.frame++
      show.city = show.frame
      if (on) {
        look.show(view, g, { eye, dt: 1 / 60, part: 0.5, calm: false, phone: false })
        paint(gl, 'folk', { VP, off: [-eye[0], -eye[1], -eye[2]], sky: SKY, own: true })
      } else {
        look.show(view, gOff, { eye, dt: 1 / 60, part: 0.5, calm: false, phone: false })
      }
    }
    return (performance.now() - t0) / N
  }
  // Warmup
  runPass(false); runPass(true)
  const old1 = runPass(false)
  const new1 = runPass(true)
  const old2 = runPass(false)
  const new2 = runPass(true)
  const addedMs = ((new1 + new2) / 2) - ((old1 + old2) / 2)
  const pctOfFrame = (addedMs / 16.6667) * 100
  console.log(`TOWNFOLK_AB: old1=${old1.toFixed(4)}ms new1=${new1.toFixed(4)}ms old2=${old2.toFixed(4)}ms new2=${new2.toFixed(4)}ms added=${addedMs.toFixed(4)}ms (${pctOfFrame.toFixed(3)}% of 16.67ms) drawn=${look.stats.drawn}/${look.stats.total}`)
  assert.ok(pctOfFrame < 2.0, `expected < 2% added CPU per picture (old,new,old,new), got ${pctOfFrame.toFixed(3)}% (${addedMs.toFixed(4)} ms)`)

  // Non-finite camera eye (NaN) must cull cleanly and NEVER inject NaN rows into shared show.rows (Wave Y1)
  hide()
  show.frame++
  show.city = show.frame
  look.show(view, g, { eye: [Number.NaN, 8, 0], dt: 1 / 60, part: 0.5, calm: false, phone: false })
  assert.equal(look.stats.drawn, 0, 'NaN camera eye must cull all townfolk (never bypass far > SEEN)')
  assert.equal(show.n, 0, 'NaN camera eye must never write rows into shared show.rows')

  // rest() clears townfolk state without calling hide() (stage.rest() owns hideFolk())
  show.on = true; show.n = 5
  look.rest()
  assert.equal(look.stats.drawn, 0)
  assert.equal(show.on, true, 'townfolk.rest() must NOT call hide() while fighters may be in show')
  assert.equal(show.n, 5)
  hide()
})

test('6. Falling house beside townsperson: Rattle townfolk_shelter_pick, neighbor retarget <= 32 m, open-street flee > 40 m without sea entry, rewind-safe', () => {
  // (a) 6th total 2-byte Rattle law: townfolk_shelter_pick(wall_ok, alt_dist_m) -> 0 keep, 1 retarget <= 32 m, 2 flee > 40 m
  const pickFn = townfolkLaws.townfolk_shelter_pick
  assert.equal(typeof pickFn, 'function', 'townfolk_shelter_pick Rattle law must be exported from laws.mjs')
  assert.equal(pickFn(1, 0), 0)
  assert.equal(pickFn(1, 255), 0)
  assert.equal(pickFn(0, 0), 1)
  assert.equal(pickFn(0, 32), 1)
  assert.equal(pickFn(0, 33), 2)
  assert.equal(pickFn(0, 255), 2)

  const g = games({ seed: 3, many: 30, show: true, town: 'spark', townfolk: 1 })
  const baseGrid = g.s.grid
  const cell = baseGrid.cell

  // Helper: read-only grid proxy with breakable walls (never mutates Harbor's grid)
  function makeBreakableGrid() {
    const broken = new Set()
    let clearWallsNear = null
    return {
      X: baseGrid.X,
      Z: baseGrid.Z,
      cell,
      district: baseGrid.district,
      docks: baseGrid.docks,
      breakCell(gx, gz) { broken.add(`${gx},${gz}`) },
      restoreCell(gx, gz) { broken.delete(`${gx},${gz}`) },
      clearRadius(x, z, r) { clearWallsNear = { x, z, r } },
      clearReset() { clearWallsNear = null },
      get(gx, gy, gz) {
        if (gy >= 1 && broken.has(`${gx},${gz}`)) return 0
        if (gy >= 1 && clearWallsNear) {
          const wx = (gx - baseGrid.X / 2 + 0.5) * cell
          const wz = (gz - baseGrid.Z / 2 + 0.5) * cell
          if (Math.hypot(wx - clearWallsNear.x, wz - clearWallsNear.z) <= clearWallsNear.r) return 0
        }
        return baseGrid.get(gx, gy, gz)
      }
    }
  }

  // (b) Standing wall breaks while sheltered -> ejected & retargeted to nearest standing neighbor wall <= 32 m
  const gridA = makeBreakableGrid()
  const netA = makeTownfolk({ s: {}, grid: gridA, seed: 3 })
  const pA = netA.state.people.find(p => Number.isInteger(p.wallGx) && p.wallGx >= 0 && gridA.get(p.wallGx, 1, p.wallGz) > 0)
  assert.ok(pA, 'townsperson must record standing wallGx/wallGz on spawn')
  const origWall = [pA.wallGx, pA.wallGz]
  const origCx = pA.cx, origCz = pA.cz

  // Loud hit within 40 m sends pA into shelter behind origWall
  netA.step(1 / 120, { tick: 12, time: 1.0, events: [{ type: 'hit', energy: 8e6, at: [pA.x + 12, pA.y, pA.z] }] })
  for (let n = 1; n <= 360; n++) netA.step(1 / 120, { tick: 12 + n, time: 1.0 + n / 120, events: [] })
  assert.equal(pA.state, 2, 'pA must reach initial shelter')
  assert.equal(pA.inside, true)

  // Snapshot before breaking wall so we can verify kept.mjs rewind across ejection + retarget!
  const snapBeforeBreak = copy([netA])

  // Break the sheltered wall cell!
  gridA.breakCell(origWall[0], origWall[1])
  assert.equal(gridA.get(origWall[0], 1, origWall[1]), 0)

  // Next movement tick (12 law ticks = 0.1 s) must eject pA and pick a standing neighbor wall <= 32 m
  for (let n = 1; n <= 12; n++) netA.step(1 / 120, { tick: 372 + n, time: 4.0 + n / 120, events: [] })
  assert.equal(pA.inside, false, 'breaking sheltered wall must immediately eject townsperson')
  assert.equal(pA.state, 1, 'ejected townsperson must run to new shelter')
  assert.ok(netA.state.ejected >= 1, `expected ejected >= 1, got ${netA.state.ejected}`)
  assert.ok(netA.state.retargeted >= 1, `expected retargeted >= 1, got ${netA.state.retargeted}`)
  assert.ok(pA.wallGx !== origWall[0] || pA.wallGz !== origWall[1], 'retargeted wall must differ from broken wall')
  assert.ok(gridA.get(pA.wallGx, 1, pA.wallGz) > 0, 'retargeted wall cell must be standing')
  assert.ok(Math.hypot(pA.cx - origCx, pA.cz - origCz) <= 33, 'neighbor shelter must be within <= 32 m')

  // Step 5 s so pA reaches the standing neighbor wall
  for (let n = 13; n <= 612; n++) netA.step(1 / 120, { tick: 372 + n, time: 4.0 + n / 120, events: [] })
  assert.equal(pA.state, 2, 'retargeted townsperson must reach standing neighbor shelter')
  assert.equal(pA.inside, true)

  const afterRetarget = {
    x: pA.x, z: pA.z, cx: pA.cx, cz: pA.cz,
    wallGx: pA.wallGx, wallGz: pA.wallGz,
    state: pA.state, inside: pA.inside, fleeing: pA.fleeing,
    ejected: netA.state.ejected, retargeted: netA.state.retargeted, fled: netA.state.fled
  }

  // Rewind to before break -> state restores bit-for-bit, replaying break reproduces identical retarget!
  back(snapBeforeBreak)
  assert.equal(pA.wallGx, origWall[0], 'rewind must restore original wallGx')
  assert.equal(pA.wallGz, origWall[1], 'rewind must restore original wallGz')
  assert.equal(pA.cx, origCx, 'rewind must restore original cx')
  assert.equal(pA.cz, origCz, 'rewind must restore original cz')
  assert.equal(pA.inside, true, 'rewind must restore inside=true')
  assert.equal(netA.state.ejected, 0, 'rewind must restore ejected=0')
  for (let n = 1; n <= 612; n++) netA.step(1 / 120, { tick: 372 + n, time: 4.0 + n / 120, events: [] })
  assert.deepEqual({
    x: pA.x, z: pA.z, cx: pA.cx, cz: pA.cz,
    wallGx: pA.wallGx, wallGz: pA.wallGz,
    state: pA.state, inside: pA.inside, fleeing: pA.fleeing,
    ejected: netA.state.ejected, retargeted: netA.state.retargeted, fled: netA.state.fled
  }, afterRetarget, 'replaying wall break after kept.mjs rewind must be bit-identical')

  // (c) All walls within 32 m fall (including near shoreline): flee radially past 40 m on solid street, NEVER entering sea
  const gridB = makeBreakableGrid()
  const netB = makeTownfolk({ s: {}, grid: gridB, seed: 3 })
  // Pick a townsperson near the city edge (closest to sea) to exercise solid-floor clamping
  let pB = netB.state.people[0]
  let bestEdgeDist = 1e9
  for (const p of netB.state.people) {
    const gx0 = Math.floor(p.x / cell) + gridB.X / 2
    const gz0 = Math.floor(p.z / cell) + gridB.Z / 2
    for (let r = 1; r <= 12; r++) {
      let sawSea = false
      for (let dz = -r; dz <= r && !sawSea; dz++) {
        for (let dx = -r; dx <= r && !sawSea; dx++) {
          const x = gx0 + dx, z = gz0 + dz
          if (x >= 0 && x < gridB.X && z >= 0 && z < gridB.Z && gridB.get(x, 0, z) <= 0) sawSea = true
        }
      }
      if (sawSea) {
        if (r < bestEdgeDist) { bestEdgeDist = r; pB = p }
        break
      }
    }
  }
  const loudPt = [pB.x + 6, pB.y, pB.z + 4]
  gridB.clearRadius(pB.x, pB.z, 36) // demolish every wall within 36 m around pB

  netB.step(1 / 120, { tick: 12, time: 1.0, events: [{ type: 'collapse', energy: 9e6, at: loudPt }] })
  let sawFleeing = false
  let minFloorSeen = 999
  for (let n = 1; n <= 1080; n++) {
    netB.step(1 / 120, { tick: 12 + n, time: 1.0 + n / 120, events: [] })
    if (pB.fleeing) sawFleeing = true
    const gx = Math.floor(pB.x / cell) + gridB.X / 2
    const gz = Math.floor(pB.z / cell) + gridB.Z / 2
    const floorVal = (gx >= 0 && gx < gridB.X && gz >= 0 && gz < gridB.Z) ? gridB.get(gx, 0, gz) : 0
    if (floorVal < minFloorSeen) minFloorSeen = floorVal
    assert.ok(floorVal > 0, `fleeing townsperson stepped into sea at (${pB.x.toFixed(1)}, ${pB.z.toFixed(1)}) cell (${gx},${gz})`)
  }
  assert.ok(sawFleeing, 'when no standing wall exists within 32 m, townsperson must enter open-street flee')
  assert.ok(netB.state.fled >= 1, `expected fled >= 1, got ${netB.state.fled}`)
  assert.equal(pB.inside, false, 'open-street fleeing townsperson must NOT be marked inside=true')
  assert.equal(pB.fleeing, true, 'at 9.0 s quiet open-street fleer must still hold safe spot')
  const fledDist = Math.hypot(pB.x - loudPt[0], pB.z - loudPt[2])
  assert.ok(fledDist > SHELTER_RADIUS_M, `expected fleeing townsperson to get past 40 m from loud impact, got ${fledDist.toFixed(2)} m`)
  assert.ok(minFloorSeen > 0, 'every flee step must stay on solid street floor')
  assert.equal(netB.state.harmed, 0)
  assert.equal(netB.state.screams, 0)

  // After 10 s quiet (tick 12 + 1224 = time 11.2 s -> 10.2 s quiet), returns to calm walk
  for (let n = 1081; n <= 1224; n++) {
    netB.step(1 / 120, { tick: 12 + n, time: 1.0 + n / 120, events: [] })
  }
  assert.equal(pB.state, 0, 'after 10 s quiet, open-street fleer must return to calm street state')
  assert.equal(pB.fleeing, false)

  // (d) Wall breaks mid-run (state === 1) -> retargets cleanly to standing neighbor wall
  const gridC = makeBreakableGrid()
  const netC = makeTownfolk({ s: {}, grid: gridC, seed: 3 })
  const pC = netC.state.people.find(p => Number.isInteger(p.wallGx) && p.wallGx >= 0 && gridC.get(p.wallGx, 1, p.wallGz) > 0)
  const wallC0 = [pC.wallGx, pC.wallGz]
  netC.step(1 / 120, { tick: 12, time: 1.0, events: [{ type: 'hit', energy: 8e6, at: [pC.x + 15, pC.y, pC.z] }] })
  assert.equal(pC.state, 1, 'pC should be running to initial wall')
  gridC.breakCell(wallC0[0], wallC0[1])
  for (let n = 1; n <= 12; n++) netC.step(1 / 120, { tick: 12 + n, time: 1.0 + n / 120, events: [] })
  assert.ok(pC.wallGx !== wallC0[0] || pC.wallGz !== wallC0[1], 'mid-run wall break must retarget wallGx/wallGz')
  assert.ok(gridC.get(pC.wallGx, 1, pC.wallGz) > 0, 'mid-run retargeted wall must be standing')

  // (e) Repeated 120 Hz loud hits while fleeing (state === 1 && fleeing) must NOT replan-storm or inflate state.fled, and malformed NaN event must not throw
  const gridD = makeBreakableGrid()
  const netD = makeTownfolk({ s: {}, grid: gridD, seed: 3 })
  const pD = netD.state.people[0]
  gridD.clearRadius(pD.x, pD.z, 36)
  netD.step(1 / 120, { tick: 12, time: 1.0, events: [{ type: 'hit', energy: 9e6, at: [pD.x + 5, pD.y, pD.z] }] })
  const fledAfterFirst = netD.state.fled
  assert.equal(pD.state, 1)
  assert.equal(pD.fleeing, true)
  for (let n = 1; n <= 24; n++) {
    netD.step(1 / 120, {
      tick: 12 + n,
      time: 1.0 + n / 120,
      events: [
        { type: 'hit', energy: 9e6, at: [pD.cx, pD.y, pD.cz] },
        { type: 'hit', energy: 9e6, at: [10, 8, Number.NaN] }
      ]
    })
  }
  assert.equal(netD.state.fled, fledAfterFirst, '24 consecutive 120 Hz loud hits in 0.2 s (< 0.5 s cooldown) must NOT trigger replan storm or inflate state.fled')

  // (f) Wave Z3: non-finite sNow.time during loud hit + sheltered quiet check must NOT throw Rattle RangeError or poison lastLoud
  const gridE = makeBreakableGrid()
  const netE = makeTownfolk({ s: {}, grid: gridE, seed: 3 })
  const pE = netE.state.people[0]
  netE.step(1 / 120, { tick: 12, time: Number.NaN, events: [{ type: 'hit', energy: 9e6, at: [pE.x + 5, pE.y, pE.z] }] })
  assert.ok(Number.isFinite(pE.lastLoud), 'non-finite sNow.time must not poison p.lastLoud with NaN')
  pE.state = 2
  pE.inside = true
  netE.step(1 / 120, { tick: 24, time: Number.NaN, events: [] })
  assert.ok(Number.isFinite(pE.x) && Number.isFinite(pE.z), 'sheltered townfolk step with NaN time must not throw Rattle RangeError or poison coords')

  // (g) Wave Z5: sNow.tick === NaN must NOT poison state.lastStep or freeze moveStep(), and NaN coordinates must NEVER reach grid.get(NaN, ...)
  const rawGridF = makeBreakableGrid()
  let nanGridRead = 0
  const gridF = {
    X: rawGridF.X, Y: rawGridF.Y, Z: rawGridF.Z, cell: rawGridF.cell,
    get(x, y, z) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) nanGridRead++
      return rawGridF.get(x, y, z)
    }
  }
  const netF = makeTownfolk({ s: {}, grid: gridF, seed: 3 })
  netF.step(1 / 120, { tick: Number.NaN, time: 0.1, events: [] })
  assert.equal(netF.state.lastStep, 1, 'sNow.tick === NaN must fall back to state.ticks (1) without poisoning lastStep')
  for (let n = 1; n <= 49; n++) netF.step(1 / 120, { tick: n, time: 0.1 + n / 120, events: [] })
  assert.equal(netF.state.lastStep, 49, 'after NaN tick, subsequent finite ticks must continue advancing moveStep() every 12 ticks (1->13->25->37->49)')
  const pF = netF.state.people[0]
  pF.state = 1; pF.cx = Number.NaN; pF.cz = Number.NaN
  netF.step(1 / 120, { tick: 61, time: 1.0, events: [] })
  assert.equal(nanGridRead, 0, 'isSolidFloor/isOpenStreetPos must reject NaN before calling grid.get(NaN, ...)')
})
