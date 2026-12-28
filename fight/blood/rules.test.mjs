import test from 'node:test'
import assert from 'node:assert/strict'
import {arena, still} from '../arena.mjs'
import {ready} from './bridge.mjs'

function crowdOf(n, sides = 5) {
  return Array.from({length: n}, (_, i) => ({
    name: 'Fighter ' + (i + 1),
    side: 'Side ' + (i % sides),
    mind: true,
  }))
}

function assertExactCells(a, b, tag) {
  const ca = a.s.grid.cells, cb = b.s.grid.cells
  assert.equal(ca.length, cb.length, `${tag}: cells.length`)
  const ba = Buffer.from(ca.buffer, ca.byteOffset, ca.byteLength)
  const bb = Buffer.from(cb.buffer, cb.byteOffset, cb.byteLength)
  if (Buffer.compare(ba, bb) !== 0) {
    for (let i = 0; i < ca.length; i++) {
      if (ca[i] !== cb[i]) assert.equal(ca[i], cb[i], `${tag}: cells[${i}]`)
    }
  }
}

// Compare every observable number on a single step, bit for bit (Object.is catches -0 vs +0 and NaN).
// Uses SIMD Buffer.compare on the entire 1.66M-cell grid every step so every cell is checked bit-exact
// without scanning 1.66M elements 6 times in JS per step.
function assertSameStep(a, b, tag) {
  const sa = a.s, sb = b.s
  assert.equal(sa.tick, sb.tick, `${tag}: tick`)
  assert.ok(Object.is(sa.time, sb.time), `${tag}: time ${sa.time} vs ${sb.time}`)
  assert.ok(Object.is(sa.pace, sb.pace), `${tag}: pace ${sa.pace} vs ${sb.pace}`)
  assert.equal(sa.phase, sb.phase, `${tag}: phase`)
  assert.equal(sa.round, sb.round, `${tag}: round`)

  // Loose rubble arrays (L).
  const La = sa.loose, Lb = sb.loose
  assert.equal(La.n, Lb.n, `${tag}: L.n ${La.n} vs ${Lb.n}`)
  for (let n = 0; n < La.n; n++) {
    const j = n * 3
    for (let k = 0; k < 3; k++) {
      assert.ok(Object.is(La.x[j + k], Lb.x[j + k]), `${tag}: L.x[${j + k}] ${La.x[j + k]} vs ${Lb.x[j + k]}`)
      assert.ok(Object.is(La.v[j + k], Lb.v[j + k]), `${tag}: L.v[${j + k}] ${La.v[j + k]} vs ${Lb.v[j + k]}`)
    }
    assert.equal(La.id[n], Lb.id[n], `${tag}: L.id[${n}]`)
    assert.equal(La.home[n], Lb.home[n], `${tag}: L.home[${n}]`)
    assert.ok(Object.is(La.age[n], Lb.age[n]), `${tag}: L.age[${n}] ${La.age[n]} vs ${Lb.age[n]}`)
    assert.equal(La.mode[n], Lb.mode[n], `${tag}: L.mode[${n}]`)
    assert.equal(La.by[n], Lb.by[n], `${tag}: L.by[${n}]`)
  }

  // Fighters.
  assert.equal(sa.f.length, sb.f.length, `${tag}: fighters.length`)
  for (let i = 0; i < sa.f.length; i++) {
    const fa = sa.f[i], fb = sb.f[i]
    for (let k = 0; k < 3; k++) {
      assert.ok(Object.is(fa.x[k], fb.x[k]), `${tag}: f[${i}].x[${k}] ${fa.x[k]} vs ${fb.x[k]}`)
      assert.ok(Object.is(fa.p[k], fb.p[k]), `${tag}: f[${i}].p[${k}] ${fa.p[k]} vs ${fb.p[k]}`)
      assert.ok(Object.is(fa.v[k], fb.v[k]), `${tag}: f[${i}].v[${k}] ${fa.v[k]} vs ${fb.v[k]}`)
    }
    assert.ok(Object.is(fa.charge, fb.charge), `${tag}: f[${i}].charge`)
    assert.ok(Object.is(fa.down, fb.down), `${tag}: f[${i}].down`)
    assert.ok(Object.is(fa.sore, fb.sore), `${tag}: f[${i}].sore`)
    assert.ok(Object.is(fa.guard, fb.guard), `${tag}: f[${i}].guard`)
    assert.equal(fa.chips.length, fb.chips.length, `${tag}: f[${i}].chips.length`)
    assert.equal(fa.out, fb.out, `${tag}: f[${i}].out`)
  }

  // City structure, slabs, falling queue, cracks, totals, events, and every grid cell.
  assert.equal(sa.slabs.length, sb.slabs.length, `${tag}: slabs.length`)
  for (let i = 0; i < sa.slabs.length; i++) {
    const qa = sa.slabs[i], qb = sb.slabs[i]
    assert.equal(qa.blocks.length, qb.blocks.length, `${tag}: slab[${i}].blocks`)
    assert.ok(Object.is(qa.angle, qb.angle), `${tag}: slab[${i}].angle`)
    assert.ok(Object.is(qa.spin, qb.spin), `${tag}: slab[${i}].spin`)
    for (let k = 0; k < 3; k++) {
      assert.ok(Object.is(qa.at[k], qb.at[k]), `${tag}: slab[${i}].at[${k}]`)
      assert.ok(Object.is(qa.v[k], qb.v[k]), `${tag}: slab[${i}].v[${k}]`)
      assert.ok(Object.is(qa.way[k], qb.way[k]), `${tag}: slab[${i}].way[${k}]`)
    }
  }
  assert.equal(sa.falling.length, sb.falling.length, `${tag}: falling.length`)
  assert.equal(sa.cracks.length, sb.cracks.length, `${tag}: cracks.length`)
  assert.equal(sa.dirty.size, sb.dirty.size, `${tag}: dirty.size`)
  assert.equal(sa.events.length, sb.events.length, `${tag}: events.length`)
  for (let i = 0; i < sa.events.length; i++) {
    const ea = sa.events[i], eb = sb.events[i]
    assert.equal(ea.type, eb.type, `${tag}: event[${i}].type`)
    for (let k = 0; k < 3; k++) {
      assert.ok(Object.is(ea.at[k], eb.at[k]), `${tag}: event[${i}].at[${k}]`)
    }
  }
  assertExactCells(a, b, tag)
}

function assertSameEnd(a, b, tag) {
  assertExactCells(a, b, `${tag} cells`)
  assert.equal(a.city(), b.city(), `${tag}: city hash`)
  assert.equal(a.blocks(), b.blocks(), `${tag}: block conservation`)
  assert.equal(a.print(), b.print(), `${tag}: print hash`)
}

function assertViewsLiveInWasm(a, tag) {
  const info = a.blood()
  assert.ok(info && info.active, `${tag}: Blood Wasm must be active`)
  const buf = info.buffer
  assert.ok(buf instanceof ArrayBuffer, `${tag}: Wasm memory buffer`)
  assert.equal(a.s.loose.x.buffer, buf, `${tag}: L.x is a view onto Wasm memory`)
  assert.equal(a.s.loose.v.buffer, buf, `${tag}: L.v is a view onto Wasm memory`)
  assert.equal(a.s.loose.mode.buffer, buf, `${tag}: L.mode is a view onto Wasm memory`)
  assert.equal(a.s.loose.age.buffer, buf, `${tag}: L.age is a view onto Wasm memory`)
  assert.equal(a.s.grid.cells.buffer, buf, `${tag}: grid.cells is a view onto Wasm memory`)
  assert.equal(info.views.seen.buffer, buf, `${tag}: seen is a view onto Wasm memory`)
}

test('40 fights of 2: old JS vs new Blood Wasm match every number of every step', async () => {
  const mod = await ready()
  assert.ok(mod instanceof WebAssembly.Module, 'game/fight/blood/rules.wasm must build and load')

  for (let k = 0; k < 40; k++) {
    const seed = k + 1
    const opts = {
      seed,
      minds: [true, true],
      whole: k % 4 === 1,
      force: k % 8 === 1,
      seas: k % 5 === 2,
      tempo: k % 6 === 3,
      sizes: k % 7 === 4,
      city: k % 10 === 9 ? 'wall' : 'four',
    }
    const js = arena({...opts, blood: false})
    const bl = arena({...opts, blood: mod})
    // Trigger immediate rubble + structural cracks on every fourth duel so hang/rest/drift run hard from tick 1.
    if (k % 4 === 0) { js.fell(2); bl.fell(2) }

    const steps = 180
    for (let t = 0; t < steps; t++) {
      js.step()
      bl.step()
      if (t === 0) assertViewsLiveInWasm(bl, `duel#${k + 1}`)
      assertSameStep(js, bl, `duel#${k + 1} seed=${seed} step=${t + 1}`)
    }
    assertSameEnd(js, bl, `duel#${k + 1} end`)
  }
})

test('6 fights of 30: old JS vs new Blood Wasm match every number of every step', async () => {
  const mod = await ready()
  assert.ok(mod instanceof WebAssembly.Module, 'game/fight/blood/rules.wasm must build and load')

  for (let k = 0; k < 6; k++) {
    const seed = 101 + k
    const opts = {
      seed,
      fighters: crowdOf(30, 3 + (k % 4)),
      gentle: k % 2 === 1,
      seas: k === 2,
      whole: k === 3,
    }
    const js = arena({...opts, blood: false})
    const bl = arena({...opts, blood: mod})
    if (k === 0 || k === 4) { js.fell(3); bl.fell(3) }

    const steps = 160
    for (let t = 0; t < steps; t++) {
      js.step()
      bl.step()
      if (t === 0) assertViewsLiveInWasm(bl, `crowd30#${k + 1}`)
      assertSameStep(js, bl, `crowd30#${k + 1} seed=${seed} step=${t + 1}`)
    }
    assertSameEnd(js, bl, `crowd30#${k + 1} end`)
  }
})

test('module missing: JavaScript takes over cleanly with identical results', async () => {
  const missingUrl = new URL('./does-not-exist-rules.wasm', import.meta.url)
  const js = arena({seed: 17, minds: [true, true], blood: false})
  const fallback = arena({seed: 17, minds: [true, true], blood: missingUrl})
  // Allow the failed load promise to settle.
  await new Promise(r => setTimeout(r, 20))

  js.fell(2); fallback.fell(2)
  for (let t = 0; t < 120; t++) {
    js.step()
    fallback.step()
    assertSameStep(js, fallback, `missing step=${t + 1}`)
  }
  assertSameEnd(js, fallback, 'missing end')
  assert.equal(fallback.blood().active, false)
  assert.equal(fallback.blood().trapCount, 0)
})

test('handoff between two steps: starts in JS, switches to Blood Wasm mid-fight bit-for-bit', async () => {
  const mod = await ready()
  assert.ok(mod instanceof WebAssembly.Module, 'rules.wasm must exist')

  let resolveMod
  const deferred = new Promise(r => { resolveMod = r })
  const js = arena({seed: 23, minds: [true, true], blood: false})
  const bl = arena({seed: 23, minds: [true, true], blood: deferred})
  js.fell(2); bl.fell(2)

  for (let t = 0; t < 60; t++) {
    js.step()
    bl.step()
    assert.equal(bl.blood().active, false, 'stays in JS while loading')
    assertSameStep(js, bl, `pre-handoff step=${t + 1}`)
  }

  resolveMod(mod)
  await deferred
  await Promise.resolve()

  for (let t = 60; t < 180; t++) {
    js.step()
    bl.step()
    assertViewsLiveInWasm(bl, `post-handoff step=${t + 1}`)
    assertSameStep(js, bl, `post-handoff step=${t + 1}`)
  }
  assertSameEnd(js, bl, 'handoff end')
})

test('module broken halfway (drift and hang traps): caught once, named in console, JS continues from last whole step', async () => {
  const mod = await ready()
  assert.ok(mod instanceof WebAssembly.Module, 'rules.wasm must exist')

  // Case 1: trap mid-drift after partially mutating L.x.
  {
    const logged = []
    const origError = console.error
    console.error = (...args) => logged.push(args.map(String).join(' '))
    try {
      let calls = 0
      const js = arena({seed: 31, minds: [true, true], blood: false})
      const bl = arena({
        seed: 31,
        minds: [true, true],
        blood: {
          module: mod,
          wrap(raw, mem) {
            return {
              ...raw,
              drift(...args) {
                calls++
                if (calls === 40) {
                  // Simulate partial mutation of L.x before a Wasm trap!
                  // drift(dt, cell, lx_ptr, lx_len, ...) -> args[2] is lx_ptr.
                  const lxPtr = args[2]
                  const view = new Float64Array(mem.buffer, lxPtr, 6)
                  view[0] = 999999.0
                  view[1] = -999999.0
                  throw new WebAssembly.RuntimeError('unreachable')
                }
                return raw.drift(...args)
              },
            }
          },
        },
      })
      js.fell(2); bl.fell(2)
      const totalBlocks = js.blocks()

      for (let t = 0; t < 160; t++) {
        js.step()
        bl.step()
        assertSameStep(js, bl, `drift-trap step=${t + 1}`)
      }
      assertSameEnd(js, bl, 'drift-trap end')
      assert.equal(bl.blocks(), totalBlocks, 'drift-trap block conservation')
      assert.equal(bl.blood().active, false, 'fell back to JS after drift trap')
      assert.equal(bl.blood().trapCount, 1, 'trap caught exactly once')
      assert.equal(logged.length, 1, 'named in console once')
      assert.match(logged[0], /drift/, 'console names drift trap')
    } finally {
      console.error = origError
    }
  }

  // Case 2: trap mid-hang after partial BFS marks.
  {
    const logged = []
    const origError = console.error
    console.error = (...args) => logged.push(args.map(String).join(' '))
    try {
      let hangCalls = 0
      const js = arena({seed: 37, minds: [true, true], city: 'wall', blood: false})
      const bl = arena({
        seed: 37,
        minds: [true, true],
        city: 'wall',
        blood: {
          module: mod,
          wrap(raw, mem) {
            return {
              ...raw,
              hang(...args) {
                hangCalls++
                if (hangCalls === 2) {
                  // Simulate partial seen[] writes before trapping!
                  // hang(cells_ptr, cells_len, seen_ptr, seen_len, ...) -> args[2] is seen_ptr.
                  const seenPtr = args[2]
                  const seenView = new Uint32Array(mem.buffer, seenPtr, 100)
                  seenView.fill(999)
                  throw new WebAssembly.RuntimeError('unreachable')
                }
                return raw.hang(...args)
              },
            }
          },
        },
      })
      js.fell(2); bl.fell(2)
      const totalBlocks = js.blocks()

      for (let t = 0; t < 180; t++) {
        js.step()
        bl.step()
        assertSameStep(js, bl, `hang-trap step=${t + 1}`)
      }
      assertSameEnd(js, bl, 'hang-trap end')
      assert.ok(hangCalls >= 2, 'the planted fault really happened')
      assert.equal(bl.blocks(), totalBlocks, 'hang-trap block conservation')
      assert.equal(bl.blood().active, false, 'fell back to JS after hang trap')
      assert.equal(bl.blood().trapCount, 1, 'hang trap caught exactly once')
      assert.equal(logged.length, 1, 'named in console once')
      assert.match(logged[0], /hang/, 'console names hang trap')
    } finally {
      console.error = origError
    }
  }
})

test('a town half destroyed: heavy demolition, buckling, toppling, resting and mending stay bit-exact', async () => {
  const mod = await ready()
  assert.ok(mod instanceof WebAssembly.Module, 'rules.wasm must exist')

  const js = arena({seed: 42, minds: [false, false], blood: false})
  const bl = arena({seed: 42, minds: [false, false], blood: mod})
  const totalBlocks = js.blocks()

  // Slice through half the city at multiple heights to stress hang, weigh, buckle, topple, drift, and rest.
  for (const y of [2, 8, 16]) {
    for (let z = 0; z < 72; z++) {
      for (let x = 0; x < 144; x++) {
        if (js.s.grid.get(x, y, z)) {
          js.pull(x, y, z)
          bl.pull(x, y, z)
        }
      }
    }
  }

  let peakLoose = 0, topples = 0, groans = 0, falls = 0
  for (let t = 0; t < 480; t++) {
    js.step([still, still])
    bl.step([still, still])
    if (t === 0) assertViewsLiveInWasm(bl, 'half-destroyed')
    peakLoose = Math.max(peakLoose, bl.s.loose.n)
    for (const e of bl.s.events) {
      if (e.type === 'topple') topples++
      if (e.type === 'groan') groans++
      if (e.type === 'fall') falls++
    }
    assertSameStep(js, bl, `half-destroyed step=${t + 1}`)
  }
  assert.ok(peakLoose > 500, `expected heavy rubble, got peak ${peakLoose}`)
  assert.ok(topples + falls + groans > 0, `expected collapse events (topples=${topples}, falls=${falls}, groans=${groans})`)
  assertSameEnd(js, bl, 'half-destroyed end')
  assert.equal(bl.blocks(), totalBlocks, 'half-destroyed block conservation')
})

test('memory growth happens in one place and remakes every view cleanly', async () => {
  const mod = await ready()
  assert.ok(mod instanceof WebAssembly.Module, 'rules.wasm must exist')

  const js = arena({seed: 55, minds: [true, true], blood: false})
  const bl = arena({seed: 55, minds: [true, true], blood: mod})
  js.fell(2); bl.fell(2)

  for (let t = 0; t < 20; t++) { js.step(); bl.step() }
  const before = bl.blood()
  const oldBuf = before.buffer
  const oldLx = bl.s.loose.x
  const oldLv = bl.s.loose.v
  const oldMode = bl.s.loose.mode
  const oldAge = bl.s.loose.age
  const oldCells = bl.s.grid.cells
  const oldSeen = before.views.seen

  // Force dynamic buffer growth large enough to trigger linear memory growth.
  assert.equal(bl.bloodGrow('cracks', 300000), true)

  const after = bl.blood()
  assert.ok(after.growCount > before.growCount, `memory grew (${before.growCount} -> ${after.growCount})`)
  assert.ok(after.viewGen > before.viewGen, 'views rebuilt after growth')
  assert.notEqual(after.buffer, oldBuf, 'new ArrayBuffer after memory.grow')
  assert.notEqual(bl.s.loose.x, oldLx, 'L.x view recreated')
  assert.notEqual(bl.s.loose.v, oldLv, 'L.v view recreated')
  assert.notEqual(bl.s.loose.mode, oldMode, 'L.mode view recreated')
  assert.notEqual(bl.s.loose.age, oldAge, 'L.age view recreated')
  assert.notEqual(bl.s.grid.cells, oldCells, 'grid.cells view recreated')
  assert.notEqual(after.views.seen, oldSeen, 'seen view recreated')
  assertViewsLiveInWasm(bl, 'post-grow')

  // Continue running and verify bit-exact parity after memory growth.
  for (let t = 20; t < 120; t++) {
    js.step()
    bl.step()
    assertSameStep(js, bl, `post-grow step=${t + 1}`)
  }
  assertSameEnd(js, bl, 'post-grow end')
})
