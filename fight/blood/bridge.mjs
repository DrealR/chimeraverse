// Bridge between game/fight/arena.mjs and the compiled Blood WebAssembly module (bytes.mjs).
//
// Design:
// - The compiled rules travel inside bytes.mjs, so a packed page needs no second file and nothing is fetched.
// - JavaScript plays until the module is ready; handoff happens strictly between two steps.
// - L.x, L.v, L.id, L.home, L.age, L.mode, L.by, grid.cells, seen, tower, flood and due become
//   direct TypedArray views onto Wasm linear memory so nothing is copied back and forth each step.
// - Zero extern service imports: sin, cos, exp, hypot and rare cold-path callbacks run in JS
//   via precomputed distances or yield opcodes, keeping native `blood test` and wasm32 builds clean.
// - Memory grows in ONE place (allocBytes), and every view is recreated immediately after growth.
// - Any trap in the Wasm module is caught once, named in console.error, rolled back to the
//   last whole step, and JavaScript takes over cleanly for the rest of the fight.
import {told, writers} from '../kept.mjs'
import {BYTES} from './bytes.mjs'

const HELD_CAP = 4096 // places with somebody in them
const unpack = text => Uint8Array.from(atob(text), c => c.charCodeAt(0))
const GIVE_CAP = 131072
const GROAN_CAP = 2048
const INITIAL_CRACKS = 4096 * 3
const INITIAL_WELLS = 64 * 3
const INITIAL_WELL_DIST = 6000 * 4

let defaultPromise = null
let defaultModule = undefined // undefined = pending, null = unavailable, WebAssembly.Module = ready

async function compileUrl(url) {
  try {
    if (typeof process !== 'undefined' && process.versions?.node) {
      const {readFile} = await import('node:fs/promises')
      const bytes = await readFile(url)
      return await WebAssembly.compile(bytes)
    }
    if (typeof fetch === 'function') {
      const res = await fetch(url)
      if (!res.ok) return null
      return await WebAssembly.compile(await res.arrayBuffer())
    }
    return null
  } catch {
    return null
  }
}

export function loadDefault() {
  if (!defaultPromise) {
    defaultPromise = WebAssembly.compile(unpack(BYTES)).catch(() => null).then(mod => {
      defaultModule = mod
      return mod
    })
  }
  return defaultPromise
}

export function ready() {
  return loadDefault()
}

export function cachedModule() {
  return defaultModule
}

// Kick off background compilation immediately so the browser/Node warms rules.wasm
// while JavaScript runs the opening steps.
loadDefault()

const align8 = n => (n + 7) & ~7

// One switch for everybody: off, and every new fight counts its stones in JavaScript.
export const use={blood:true}

function resolveSource(opt) {
  if (opt === false || opt === undefined && !use.blood) return {sync: null, promise: null}
  if (opt === undefined || opt === true) {
    if (defaultModule !== undefined) return {sync: defaultModule, promise: null}
    return {sync: undefined, promise: loadDefault()}
  }
  if (opt instanceof WebAssembly.Module) return {sync: opt, promise: null}
  if (opt === null) return {sync: null, promise: null}
  if (opt instanceof URL || typeof opt === 'string') {
    const url = opt instanceof URL ? opt : new URL(opt, import.meta.url)
    return {sync: undefined, promise: compileUrl(url)}
  }
  if (opt && typeof opt.then === 'function') {
    return {sync: undefined, promise: opt.then(v => (v instanceof WebAssembly.Module ? v : null), () => null)}
  }
  if (opt && typeof opt === 'object' && ('module' in opt || 'url' in opt || 'wrap' in opt || 'timing' in opt)) {
    const base = opt.module !== undefined ? resolveSource(opt.module) : opt.url !== undefined ? resolveSource(opt.url) : resolveSource(undefined)
    return {...base, wrap: typeof opt.wrap === 'function' ? opt.wrap : null, timing: opt.timing === true}
  }
  return {sync: null, promise: null}
}

export function makeBlood(ctx) {
  const {
    option,
    s, L, grid, origin, home, brokeAt, leans, r,
    X, Y, Z, CELL, ROOM, duel, gentle, whole,
    sea, star, clock, fri,
    foe, target, pane, materialOf, chip, say, touch, drop, free, mid, topple,
    getEpoch, setEpoch, getWalk, setWalk, getBreakSeq, setBreakSeq,
    getArrays, bindViews,
    occupied = null, stoneG = () => 9.8 * 1.7,
  } = ctx

  const gridLen = grid.cells.length
  const XZ = X * Z
  const src = resolveSource(option)
  const wrapExports = src.wrap ?? null
  const timingOn = src.timing === true
  let driftMs = 0, hangMs = 0, driftCalls = 0, hangCalls = 0

  // Cache kept.mjs handle for the arena's dice to avoid per-step wrapper allocations.
  const diceKeep = writers(r)[0]
  const dicePair = [0, 0]
  const seaSunkArr = sea ? told(sea)?.[0]?.held?.[3] ?? null : null

  let pendingMod = src.sync // undefined = loading, null = unavailable, WebAssembly.Module = ready to attach
  let active = false
  let failed = false
  let trapCount = 0
  let lastTrap = null

  let instance = null
  let ex = null
  let memory = null
  let lastBuf = null
  let bump = 0
  let growCount = 0
  let viewGen = 0

  // Fixed slab offsets (all 8-byte aligned) and dynamic buffer descriptors.
  let slabPtr = 0
  let off = null
  let cracksPtr = 0, cracksCap = INITIAL_CRACKS // in i32 elements
  let cutsPtr = 0, cutsTmpPtr = 0
  let wellsPtr = 0, wellsCap = INITIAL_WELLS // in f64 elements
  let wellDistPtr = 0, wellDistCap = INITIAL_WELL_DIST // in f64 elements

  // Live TypedArray views onto Wasm linear memory.
  let lx, lv, lhome, lage, lid, lmode, lby
  let cells, seen, tower, flood, due, origin0
  let heldI32
  let rows, cutY, restOut, giveOut, groanF64, groanI32, yieldF64, state
  let cracksBuf, cutsBuf, cutsTmpBuf, wellsBuf, wellDistBuf

  // Rollback snapshot buffers for L (active slice 0..L.n only, used solely to recover
  // cleanly to the last whole step if Wasm traps mid-drift).
  const rbX = new Float64Array(ROOM * 3)
  const rbV = new Float64Array(ROOM * 3)
  const rbId = new Uint8Array(ROOM)
  const rbHome = new Int32Array(ROOM)
  const rbAge = new Float32Array(ROOM)
  const rbMode = new Uint8Array(ROOM)
  const rbBy = new Uint8Array(ROOM)

  // Per-call rollback logs.
  let driftDiceSeed = 0
  const driftUndo = []
  const hangUndo = []

  if (src.promise) {
    src.promise.then(mod => {
      if (!failed && !active) pendingMod = mod
    })
  }

  // ONE place where Wasm linear memory grows. Every view is recreated immediately after.
  // Rules functions perform zero heap allocations, so growing above initial byteLength via
  // memory.grow is O(1), collision-free, and immune to runtime allocator limits.
  function allocBytes(bytes, align = 16, doRefresh = true) {
    const prev = memory.buffer
    const start = ((bump + (align - 1)) & ~(align - 1)) >>> 0
    const end = start + bytes
    if (end > memory.buffer.byteLength) {
      const pages = Math.ceil((end - memory.buffer.byteLength) / 65536)
      const oldPages = memory.grow(pages)
      if (oldPages === -1) throw new RangeError('memory.grow failed for ' + bytes + ' bytes')
    }
    bump = end
    if (memory.buffer !== prev) {
      growCount++
      if (doRefresh) refreshViews(true)
    }
    return start
  }

  function refreshViews(bind = true) {
    const buf = memory.buffer
    lastBuf = buf
    viewGen++

    lx = new Float64Array(buf, slabPtr + off.lx, ROOM * 3)
    lv = new Float64Array(buf, slabPtr + off.lv, ROOM * 3)
    lhome = new Int32Array(buf, slabPtr + off.lhome, ROOM)
    lage = new Float32Array(buf, slabPtr + off.lage, ROOM)
    lid = new Uint8Array(buf, slabPtr + off.lid, ROOM)
    lmode = new Uint8Array(buf, slabPtr + off.lmode, ROOM)
    lby = new Uint8Array(buf, slabPtr + off.lby, ROOM)

    cells = new Uint8Array(buf, slabPtr + off.cells, gridLen)
    seen = new Uint32Array(buf, slabPtr + off.seen, gridLen)
    tower = new Uint32Array(buf, slabPtr + off.tower, gridLen)
    flood = new Int32Array(buf, slabPtr + off.flood, gridLen)
    due = new Uint8Array(buf, slabPtr + off.due, gridLen)
    origin0 = new Uint8Array(buf, slabPtr + off.origin0, XZ)

    rows = new Uint32Array(buf, slabPtr + off.rows, Y)
    cutY = new Uint8Array(buf, slabPtr + off.cutY, Y)
    restOut = new Int32Array(buf, slabPtr + off.restOut, ROOM * 2)
    heldI32 = new Int32Array(buf, slabPtr + off.held, HELD_CAP)
    giveOut = new Int32Array(buf, slabPtr + off.giveOut, GIVE_CAP * 3)
    groanF64 = new Float64Array(buf, slabPtr + off.groanF64, GROAN_CAP * 4)
    groanI32 = new Int32Array(buf, slabPtr + off.groanI32, GROAN_CAP * 3)
    yieldF64 = new Float64Array(buf, slabPtr + off.yieldF64, 10)
    state = new Int32Array(buf, slabPtr + off.state, 32)

    cracksBuf = new Int32Array(buf, cracksPtr, cracksCap)
    cutsBuf = new Int32Array(buf, cutsPtr, cracksCap)
    cutsTmpBuf = new Int32Array(buf, cutsTmpPtr, cracksCap)
    wellsBuf = new Float64Array(buf, wellsPtr, wellsCap)
    wellDistBuf = new Float64Array(buf, wellDistPtr, wellDistCap)

    if (bind) {
      bindViews({lx, lv, lhome, lage, lid, lmode, lby, cells, seen, tower, flood, due})
    }
  }

  function ensureCracksCap(need) {
    if (need <= cracksCap) return
    let next = cracksCap
    while (next < need) next *= 2
    const span = align8(next * 4)
    const base = allocBytes(span * 3, 16, false)
    cracksCap = next
    cracksPtr = base
    cutsPtr = base + span
    cutsTmpPtr = base + span * 2
    refreshViews(true)
  }

  function ensureWellsCap(need) {
    if (need <= wellsCap) return
    let next = wellsCap
    while (next < need) next *= 2
    const ptr = allocBytes(next * 8, 16, false)
    wellsCap = next
    wellsPtr = ptr
    refreshViews(true)
  }

  function ensureWellDistCap(need) {
    if (need <= wellDistCap) return
    let next = wellDistCap
    while (next < need) next *= 2
    const ptr = allocBytes(next * 8, 16, false)
    wellDistCap = next
    wellDistPtr = ptr
    refreshViews(true)
  }

  function flushRestIntoHome(recordUndo) {
    const rc = state[2]
    for (let k = 0; k < rc; k++) {
      const i = restOut[k * 2], h = restOut[k * 2 + 1]
      if (recordUndo) {
        driftUndo.push({
          kind: 'rest_settled',
          i,
          hadHome: home.has(i),
          prevHome: home.get(i),
          hadDirty: s.dirty.has(i),
        })
      }
      if (h !== i) home.set(i, h)
      touch(i)
    }
    state[2] = 0
  }

  const pals = (by, i) => gentle && by >= 0 && by !== i && s.f[by]?.side === s.f[i].side

  function jsPelt(n, nx, ny, nz, sp) {
    const j = n * 3, N = s.f.length, by = lby[n]
    for (let oi = 0; oi < N; oi++) {
      const o = s.f[oi]
      const tr = target(o, 3.2)
      if (
        Math.abs(o.x[0] - nx) < tr &&
        Math.abs(o.x[2] - nz) < tr &&
        Math.hypot(o.x[0] - nx, o.x[1] - ny, o.x[2] - nz) < tr &&
        o.stung !== s.tick &&
        o.guard < 0 &&
        (duel || by !== o.i) &&
        !pals(by, o.i)
      ) {
        driftUndo.push({
          kind: 'pelt',
          o,
          stung: o.stung,
          p: [...o.p],
          hurtBy: o.hurtBy,
          bitten: o.bitten,
          sore: o.sore,
          chipsLen: o.chips.length,
          armour: o.armour.cells.slice(),
          twin: s.twins?.[oi] ? {hitBy: s.twins[oi].hitBy, hitFor: s.twins[oi].hitFor} : null,
        })
        o.stung = s.tick
        const m = pane(materialOf(lid[n] & 7))
        for (let q = 0; q < 3; q++) {
          const dv = (lv[j + q] - o.v[q]) * .7
          const g = dv * m * o.mass / (m + o.mass)
          o.p[q] += g
          lv[j + q] -= g / m
        }
        chip(o, Math.min(3e4, m * sp * sp * .004), [nx, ny, nz], by < N ? by : -1)
        lage[n] = 1.2
        say('pelt', o.x, duel ? {by: 1 - o.i, mat: lid[n] & 7} : {by: by < N ? by : -1, to: o.i, mat: lid[n] & 7})
      }
    }
  }

  function jsDriftOneBlock(n, dtIn) {
    const j = n * 3, mode = lmode[n]
    const dt = clock?.on() ? dtIn * clock.place([lx[j], lx[j + 1], lx[j + 2]]) : dtIn
    lage[n] += dt
    if (mode === 1) {
      flushRestIntoHome(true)
      const h = lhome[n], hx = h % X, hz = Math.floor(h / X) % Z, hy = Math.floor(h / XZ)
      const m = mid(hx, hy, hz)
      const k = 1 - Math.exp(-dt * (1.4 + (whole && s.phase === 'mend' ? Math.max(lage[n], s.time - s.phaseAt) : lage[n]) * 3.2))
      for (let q = 0; q < 3; q++) {
        const was = lx[j + q]
        lx[j + q] += (m[q] - lx[j + q]) * k
        lv[j + q] = (lx[j + q] - was) / dt
      }
      if (Math.hypot(lx[j] - m[0], lx[j + 1] - m[1], lx[j + 2] - m[2]) < .12) {
        if (occupied && occupied(s.f, h)) return
        if (!cells[h]) {
          driftUndo.push({kind: 'rest_settled', i: h, hadHome: home.has(h), prevHome: home.get(h), hadDirty: s.dirty.has(h)})
          cells[h] = lid[n]
          touch(h)
          drop(n)
        } else if ((home.get(h) ?? h) !== h) {
          const id = cells[h], own = home.get(h)
          driftUndo.push({kind: 'home_trade', h, oldId: id, own, hadDirty: s.dirty.has(h)})
          cells[h] = lid[n]
          home.delete(h)
          touch(h)
          lid[n] = id
          lhome[n] = own
          lage[n] = 0
        }
      }
      return
    }
    if (mode > 1) {
      const f = s.f[mode - 2], o = foe(f), a = lage[n] * 5 + n * 2.4, R = 5 + n % 4
      if (lage[n] < .42) {
        const tx = f.x[0] + Math.cos(a) * R, ty = f.x[1] + Math.sin(a * .7 + n) * 3, tz = f.x[2] + Math.sin(a) * R
        const k = 1 - Math.exp(-dt * 12)
        const was0 = lx[j], was1 = lx[j + 1], was2 = lx[j + 2]
        lx[j] += (tx - was0) * k; lv[j] = (lx[j] - was0) / dt
        lx[j + 1] += (ty - was1) * k; lv[j + 1] = (lx[j + 1] - was1) / dt
        lx[j + 2] += (tz - was2) * k; lv[j + 2] = (lx[j + 2] - was2) / dt
        return
      }
      const p = [lx[j], lx[j + 1], lx[j + 2]]
      const d0 = o.x[0] - p[0], d1 = o.x[1] - p[1], d2 = o.x[2] - p[2]
      const dl = Math.hypot(d0, d1, d2) / 330
      const a0 = d0 + o.v[0] * dl, a1 = d1 + o.v[1] * dl, a2 = d2 + o.v[2] * dl
      const al = Math.hypot(a0, a1, a2)
      const aim0 = al > 1e-9 ? a0 / al : 0, aim1 = al > 1e-9 ? a1 / al : 0, aim2 = al > 1e-9 ? a2 / al : 1
      lv[j] = aim0 * 330 + (r() - .5) * 24
      lv[j + 1] = aim1 * 330 + (r() - .5) * 24
      lv[j + 2] = aim2 * 330 + (r() - .5) * 24
      driftUndo.push({kind: 'fighter_p', f, p: [...f.p]})
      const rec = -pane(materialOf(lid[n] & 7)) * .9
      f.p = [f.p[0] + aim0 * rec, f.p[1] + aim1 * rec, f.p[2] + aim2 * rec]
      lmode[n] = 0
      lage[n] = 0
      if (n % 5 === 0) say('throw', p, {by: f.i})
    }
    lv[j + 1] -= stoneG() * dt
    if (star) {
      if (s.wells.length) star.stone(j, dt)
    } else if (s.wells.length) {
      for (let wi = 0; wi < s.wells.length; wi++) {
        const at = s.wells[wi].at
        const g0 = at[0] - lx[j], g1 = at[1] - lx[j + 1], g2 = at[2] - lx[j + 2]
        const l = Math.hypot(g0, g1, g2)
        const k = (3e5 / (l * l + 144)) * dt * 1.5 / Math.max(1, l)
        const damp = l < 14 ? 2.2 : 0
        lv[j] += g0 * k - lv[j] * dt * damp
        lv[j + 1] += g1 * k - lv[j + 1] * dt * damp
        lv[j + 2] += g2 * k - lv[j + 2] * dt * damp
      }
    }
    const nx = lx[j] + lv[j] * dt, ny = lx[j + 1] + lv[j + 1] * dt, nz = lx[j + 2] + lv[j + 2] * dt
    const sp = Math.hypot(lv[j], lv[j + 1], lv[j + 2])
    if (sp > 90 && lage[n] < 1.2 && lage[n] > .02) jsPelt(n, nx, ny, nz, sp)
    const X1 = Math.floor(nx / CELL + X / 2), Y1 = Math.floor(ny / CELL), Z1 = Math.floor(nz / CELL + Z / 2)
    if (X1 < 0 || X1 >= X || Z1 < 0 || Z1 >= Z) {
      lv[j] *= -.4; lv[j + 2] *= -.4
      lx[j] = Math.min((X / 2 - .6) * CELL, Math.max((-X / 2 + .6) * CELL, lx[j]))
      lx[j + 2] = Math.min((Z / 2 - .6) * CELL, Math.max((-Z / 2 + .6) * CELL, lx[j + 2]))
      return
    }
    if (sea?.sink(L, n, nx, ny, nz, dt, drop)) return
    const under = ny <= CELL * .5 || grid.get(X1, Y1, Z1)
    if (!under) { lx[j] = nx; lx[j + 1] = ny; lx[j + 2] = nz; return }
    if (Math.abs(lv[j + 1]) > 9 && lage[n] < 9) {
      if (sp > 26 && n % 7 === 0) say('land', [nx, ny, nz], {mat: lid[n] & 7, speed: sp})
      const b = materialOf(lid[n] & 7).bounce * .55
      lv[j + 1] = Math.abs(lv[j + 1]) * b * (ny < lx[j + 1] ? 1 : -1)
      lv[j] = lv[j] * .55 + (r() - .5) * 5
      lv[j + 2] = lv[j + 2] * .55 + (r() - .5) * 5
      if (ny < CELL * .5) lx[j + 1] = CELL * .5
      return
    }
    state[0] = L.n
    state[1] = diceKeep.read().set[1] | 0
    ex.rest_one(
      n, CELL,
      slabPtr + off.lx, ROOM * 3,
      slabPtr + off.lv, ROOM * 3,
      slabPtr + off.lid, ROOM,
      slabPtr + off.lhome, ROOM,
      slabPtr + off.lage, ROOM,
      slabPtr + off.lmode, ROOM,
      slabPtr + off.lby, ROOM,
      slabPtr + off.cells, gridLen,
      slabPtr + off.origin0, XZ,
      slabPtr + off.restOut, ROOM * 2,
      slabPtr + off.state, 32,
      slabPtr + off.held, HELD_CAP
    )
    L.n = state[0]
    dicePair[0] = driftDiceSeed
    dicePair[1] = state[1] | 0
    diceKeep.write(dicePair)
  }

  function flushGroans() {
    const gc = state[21]
    for (let g = 0; g < gc; g++) {
      const gf = g * 4, gi = g * 3
      const x = groanF64[gf], z = groanF64[gf + 1], fx = groanF64[gf + 2], fz = groanF64[gf + 3]
      const y = groanI32[gi], up = groanI32[gi + 1], mat = groanI32[gi + 2]
      const ox = x - fx, oz = z - fz
      const ol = Math.hypot(ox, 0, oz)
      const rx = Math.round(x), rz = Math.round(z)
      if (ol > .3) {
        const way = ol > 1e-9 ? [ox / ol, 0, oz / ol] : [0, 0, 1]
        leans.push({at: mid(rx, y, rz), way, until: s.time + 1.5})
      }
      say('groan', mid(rx, y, rz), {blocks: up, mat})
    }
    state[21] = 0
  }

  let lastStderr = ''
  function buildImports(mod) {
    const imp = {}
    const ENOSYS = 52
    const EBADF = 8
    const dec = typeof TextDecoder === 'function' ? new TextDecoder() : null
    for (const entry of WebAssembly.Module.imports(mod)) {
      const modObj = (imp[entry.module] ??= {})
      const name = entry.name
      if (name === 'proc_exit') {
        modObj[name] = code => {
          const tail = lastStderr ? ': ' + lastStderr.trim() : ''
          throw new WebAssembly.RuntimeError(`wasm proc_exit(${code})${tail}`)
        }
      } else if (name === 'fd_write') {
        modObj[name] = (fd, iovs, iovsLen, nwrittenPtr) => {
          if (!memory) return ENOSYS
          const buf = memory.buffer
          const dv = new DataView(buf)
          const bytes = new Uint8Array(buf)
          let total = 0
          for (let i = 0; i < iovsLen; i++) {
            const base = (iovs >>> 0) + i * 8
            if (base + 8 > buf.byteLength) return EBADF
            const ptr = dv.getUint32(base, true)
            const len = dv.getUint32(base + 4, true)
            if (ptr + len <= buf.byteLength && lastStderr.length < 512 && dec && (fd === 1 || fd === 2)) {
              lastStderr += dec.decode(bytes.subarray(ptr, ptr + Math.min(len, 512 - lastStderr.length)))
            }
            total += len
          }
          if ((nwrittenPtr >>> 0) + 4 <= buf.byteLength) {
            dv.setUint32(nwrittenPtr >>> 0, total >>> 0, true)
          }
          return 0
        }
      } else if (name === 'fd_read') {
        modObj[name] = (_fd, _iovs, _iovsLen, nreadPtr) => {
          if (!memory) return ENOSYS
          const dv = new DataView(memory.buffer)
          if ((nreadPtr >>> 0) + 4 <= memory.buffer.byteLength) dv.setUint32(nreadPtr >>> 0, 0, true)
          return 0
        }
      } else if (name === 'fd_close' || name === 'sched_yield' || name === 'random_get') {
        modObj[name] = () => 0
      } else if (name === 'fd_seek') {
        modObj[name] = (_fd, _offset, _whence, newoffsetPtr) => {
          if (!memory) return ENOSYS
          const dv = new DataView(memory.buffer)
          if ((newoffsetPtr >>> 0) + 8 <= memory.buffer.byteLength) dv.setBigUint64(newoffsetPtr >>> 0, 0n, true)
          return 0
        }
      } else if (name === 'clock_time_get') {
        modObj[name] = (_id, _precision, timePtr) => {
          if (!memory) return ENOSYS
          const dv = new DataView(memory.buffer)
          if ((timePtr >>> 0) + 8 <= memory.buffer.byteLength) dv.setBigUint64(timePtr >>> 0, 0n, true)
          return 0
        }
      } else if (name === 'clock_res_get') {
        modObj[name] = (_id, resPtr) => {
          if (!memory) return ENOSYS
          const dv = new DataView(memory.buffer)
          if ((resPtr >>> 0) + 8 <= memory.buffer.byteLength) dv.setBigUint64(resPtr >>> 0, 1n, true)
          return 0
        }
      } else if (name === 'environ_sizes_get' || name === 'args_sizes_get') {
        modObj[name] = (countPtr, bufSizePtr) => {
          if (!memory) return ENOSYS
          const dv = new DataView(memory.buffer)
          if ((countPtr >>> 0) + 4 <= memory.buffer.byteLength) dv.setUint32(countPtr >>> 0, 0, true)
          if ((bufSizePtr >>> 0) + 4 <= memory.buffer.byteLength) dv.setUint32(bufSizePtr >>> 0, 0, true)
          return 0
        }
      } else if (name === 'environ_get' || name === 'args_get') {
        modObj[name] = () => 0
      } else if (name === 'fd_fdstat_get' || name === 'fd_prestat_get' || name === 'fd_prestat_dir_name') {
        modObj[name] = () => EBADF
      } else if (entry.module.startsWith('wasi_')) {
        modObj[name] = () => ENOSYS
      } else {
        modObj[name] = () => 0
      }
    }
    return imp
  }

  function detachToJs() {
    // Copy current state out of Wasm linear memory into clean JS TypedArrays so
    // JavaScript owns its arrays again and Wasm memory is never touched further.
    const next = {
      lx: new Float64Array(lx),
      lv: new Float64Array(lv),
      lhome: new Int32Array(lhome),
      lage: new Float32Array(lage),
      lid: new Uint8Array(lid),
      lmode: new Uint8Array(lmode),
      lby: new Uint8Array(lby),
      cells: new Uint8Array(cells),
      seen: new Uint32Array(seen),
      tower: new Uint32Array(tower),
      flood: new Int32Array(flood),
      due: new Uint8Array(due),
    }
    bindViews(next)
    active = false
    failed = true
    pendingMod = null
    ex = null
    instance = null
    memory = null
    lastBuf = null
  }

  function tripTrap(where, err) {
    trapCount++
    lastTrap = {where, message: err?.message ?? String(err)}
    console.error(`[rubble] trap in ${where}; falling back to JavaScript: ${lastTrap.message}`, err)
    if (active && memory) detachToJs()
    else { active = false; failed = true; pendingMod = null; ex = null; instance = null; memory = null; lastBuf = null }
  }

  function attach(mod) {
    lastStderr = ''
    try {
      const imp = buildImports(mod)
      instance = new WebAssembly.Instance(mod, imp)
      const raw = instance.exports
      ex = wrapExports ? wrapExports(raw, raw.memory) : raw
      memory = raw.memory
      if (!memory || typeof ex.drift !== 'function' || typeof ex.hang !== 'function' || typeof ex.rest_one !== 'function') {
        throw new Error('rules.wasm missing expected exports (memory, rest_one, drift, hang)')
      }
      // Do not invoke __wasm_call_ctors: like blood-first/run.mjs, our exported rules
      // are pure linear-memory kernels with zero libc/WASI/allocator globals, and calling
      // WASI libc ctors under minimal stubs can spin inside preopen/runtime init.
      bump = memory.buffer.byteLength

      // Compute 8-byte aligned offsets inside one contiguous initial allocation so
      // attach performs a single memory.grow via allocBytes.
      let p = 0
      const place = bytes => { const at = p; p = align8(p + bytes); return at }
      off = {
        lx: place(ROOM * 3 * 8),
        lv: place(ROOM * 3 * 8),
        lhome: place(ROOM * 4),
        lage: place(ROOM * 4),
        lid: place(ROOM),
        lmode: place(ROOM),
        lby: place(ROOM),
        cells: place(gridLen),
        seen: place(gridLen * 4),
        tower: place(gridLen * 4),
        flood: place(gridLen * 4),
        due: place(gridLen),
        origin0: place(XZ),
        rows: place(Y * 4),
        cutY: place(Y),
        restOut: place(ROOM * 2 * 4),
        held: place(HELD_CAP * 4),
        giveOut: place(GIVE_CAP * 3 * 4),
        groanF64: place(GROAN_CAP * 4 * 8),
        groanI32: place(GROAN_CAP * 3 * 4),
        yieldF64: place(10 * 8),
        state: place(32 * 4),
      }
      const cracksOff = place(cracksCap * 4)
      const cutsOff = place(cracksCap * 4)
      const cutsTmpOff = place(cracksCap * 4)
      const wellsOff = place(wellsCap * 8)
      const wellDistOff = place(wellDistCap * 8)

      slabPtr = allocBytes(p, 16, false)
      cracksPtr = slabPtr + cracksOff
      cutsPtr = slabPtr + cutsOff
      cutsTmpPtr = slabPtr + cutsTmpOff
      wellsPtr = slabPtr + wellsOff
      wellDistPtr = slabPtr + wellDistOff

      refreshViews(false)

      // One-time copy of existing JS arrays into Wasm linear memory between two steps.
      // Fresh Wasm pages from memory.grow are already zero-filled by spec, so skip empty regions.
      const cur = getArrays()
      // A late guest has a complete loose-stone ledger, including slots
      // vacated by earlier falls. Its whole reading must survive attachment.
      lby.fill(255)
      if (s.tick > 0 || L.n > 0) {
        lx.set(cur.lx); lv.set(cur.lv); lhome.set(cur.lhome); lage.set(cur.lage)
        lid.set(cur.lid); lmode.set(cur.lmode); lby.set(cur.lby)
      }
      cells.set(cur.cells)
      if (getEpoch() !== 0) seen.set(cur.seen)
      if (getWalk() !== 0) tower.set(cur.tower)
      if (s.falling.length > 0 || s.tick > 0) due.set(cur.due)
      origin0.set(origin.subarray(0, XZ))

      state[7] = X; state[8] = Y; state[9] = Z
      state[11] = fri ? fri.CARRIED : 99
      state[14] = ROOM

      bindViews({lx, lv, lhome, lage, lid, lmode, lby, cells, seen, tower, flood, due})
      active = true
      pendingMod = null
    } catch (err) {
      tripTrap('attach', err)
    }
  }

  function betweenSteps() {
    if (failed) return
    if (!active) {
      if (pendingMod) attach(pendingMod)
      return
    }
    if (memory.buffer !== lastBuf) refreshViews(true)
    // If kept.mjs back() restored pre-attach JS arrays onto L or grid, re-sync into Wasm views.
    const cur = getArrays()
    if (cur.lx.buffer !== memory.buffer || cur.cells.buffer !== memory.buffer) {
      lx.set(cur.lx); lv.set(cur.lv); lhome.set(cur.lhome); lage.set(cur.lage)
      lid.set(cur.lid); lmode.set(cur.lmode); lby.set(cur.lby)
      cells.set(cur.cells); seen.set(cur.seen); tower.set(cur.tower); flood.set(cur.flood); due.set(cur.due)
      bindViews({lx, lv, lhome, lage, lid, lmode, lby, cells, seen, tower, flood, due})
    }
  }

  function onGround(newOrigin) {
    if (!active) return
    if (memory.buffer !== lastBuf) refreshViews(true)
    origin0.set(newOrigin.subarray(0, XZ))
  }

  // Every place a body stands in, asked with the very rule JavaScript uses. Bodies do not move while stones do,
  // so one list holds for the whole step. Too many places for the list: JavaScript takes this step.
  function holdPlaces() {
    if (!occupied || s.phase !== 'fight') return 0
    let count = 0
    for (const f of s.f) {
      if (f.out || f.within >= 0 || f.joined) continue
      const one = [f], reach = occupied.reach(f), lo = [0, 0, 0], hi = [0, 0, 0], half = [X / 2, 0, Z / 2], top = [X, Y, Z]
      for (let q = 0; q < 3; q++) {
        lo[q] = Math.max(0, Math.floor((f.x[q] - reach) / CELL + half[q] - 1e-6))
        hi[q] = Math.min(top[q] - 1, Math.floor((f.x[q] + reach) / CELL + half[q] + 1e-6))
      }
      for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) {
        const i = x + X * (z + Z * y)
        if (!occupied(one, i)) continue
        if (count === HELD_CAP) return -1
        heldI32[count++] = i
      }
    }
    return count
  }

  function runDrift(dt) {
    if (!active) return false
    const savedN = L.n
    if (savedN === 0) return true
    const heldN = holdPlaces()
    if (heldN < 0) return false
    if (memory.buffer !== lastBuf) refreshViews(true)

    const clockOn = !!clock?.on()
    const wellsLen = s.wells.length
    const passWells = !star && !clockOn && wellsLen > 0 ? wellsLen : 0
    if (passWells > 0) {
      try {
        ensureWellsCap(passWells * 3)
        ensureWellDistCap(passWells * savedN)
      } catch (err) {
        tripTrap('grow', err)
        return false
      }
      for (let wi = 0; wi < passWells; wi++) {
        const at = s.wells[wi].at
        const wx = at[0], wy = at[1], wz = at[2]
        wellsBuf[wi * 3] = wx
        wellsBuf[wi * 3 + 1] = wy
        wellsBuf[wi * 3 + 2] = wz
        const base = wi * savedN
        for (let n = 0; n < savedN; n++) {
          if (lmode[n] === 0) {
            const j = n * 3
            wellDistBuf[base + n] = Math.hypot(wx - lx[j], wy - lx[j + 1], wz - lx[j + 2])
          }
        }
      }
    }

    const diceSet = diceKeep.read().set
    driftDiceSeed = diceSet[0]
    const diceBefore = diceSet[1] | 0
    const eventsLen = s.events.length
    const sunkBefore = seaSunkArr ? seaSunkArr.length : 0
    driftUndo.length = 0

    // Save active loose-block slice for exact rollback if Wasm traps mid-step.
    rbX.set(lx.subarray(0, savedN * 3))
    rbV.set(lv.subarray(0, savedN * 3))
    rbId.set(lid.subarray(0, savedN))
    rbHome.set(lhome.subarray(0, savedN))
    rbAge.set(lage.subarray(0, savedN))
    rbMode.set(lmode.subarray(0, savedN))
    rbBy.set(lby.subarray(0, savedN))

    state[0] = savedN
    state[1] = diceBefore
    state[2] = 0
    state[10] = (duel ? 1 : 0) | (sea ? 2 : 0) | (fri ? 4 : 0) | (clockOn ? 8 : 0) | (star ? 16 : 0) | (gentle ? 64 : 0)
    state[12] = savedN
    state[13] = wellsLen
    state[16] = savedN
    state[17] = 0
    state[22] = heldN
    yieldF64[9] = stoneG()

    try {
      for (;;) {
        const op = ex.drift(
          dt, CELL,
          slabPtr + off.lx, ROOM * 3,
          slabPtr + off.lv, ROOM * 3,
          slabPtr + off.lid, ROOM,
          slabPtr + off.lhome, ROOM,
          slabPtr + off.lage, ROOM,
          slabPtr + off.lmode, ROOM,
          slabPtr + off.lby, ROOM,
          slabPtr + off.cells, gridLen,
          slabPtr + off.origin0, XZ,
          wellsPtr, passWells * 3,
          wellDistPtr, passWells * savedN,
          slabPtr + off.restOut, ROOM * 2,
          slabPtr + off.state, 32,
          slabPtr + off.yieldF64, 10,
          slabPtr + off.held, HELD_CAP
        )
        if (op === 0) break
        if (memory.buffer !== lastBuf) refreshViews(true)
        const n = state[16]
        if (op === 1) {
          // Whole block in JS (has_clock, mode === 1, or mode > 1).
          L.n = state[0]
          dicePair[0] = driftDiceSeed; dicePair[1] = state[1] | 0
          diceKeep.write(dicePair)
          jsDriftOneBlock(n, dt)
          state[0] = L.n
          state[1] = diceKeep.read().set[1] | 0
          state[17] = 0
        } else if (op === 2) {
          // star.stone(n * 3, dt)
          star.stone(n * 3, yieldF64[0])
        } else if (op === 3) {
          // Fast-stone pelt check using JS Math.hypot.
          const sp = Math.hypot(yieldF64[4], yieldF64[5], yieldF64[6])
          yieldF64[8] = sp
          if (sp > 90) {
            dicePair[0] = driftDiceSeed; dicePair[1] = state[1] | 0
            diceKeep.write(dicePair)
            jsPelt(n, yieldF64[1], yieldF64[2], yieldF64[3], sp)
            yieldF64[7] = lage[n]
            state[1] = diceKeep.read().set[1] | 0
          }
        } else if (op === 4) {
          // sea.sink(L, n, nx, ny, nz, dt, drop)
          L.n = state[0]
          const handled = sea.sink(L, n, yieldF64[1], yieldF64[2], yieldF64[3], yieldF64[0], drop)
          state[0] = L.n
          if (handled) state[17] = 0
        } else if (op === 5) {
          // say('land', ...) check using JS Math.hypot.
          const sp = yieldF64[8] >= 0 ? yieldF64[8] : Math.hypot(yieldF64[4], yieldF64[5], yieldF64[6])
          if (sp > 26) say('land', [yieldF64[1], yieldF64[2], yieldF64[3]], {mat: lid[n] & 7, speed: sp})
        } else {
          throw new Error('unexpected drift yield opcode: ' + op)
        }
      }
    } catch (err) {
      if (memory.buffer !== lastBuf) refreshViews(true)
      const rc = Math.min(Math.max(0, state[2] | 0), ROOM)
      for (let k = 0; k < rc; k++) {
        const idx = restOut[k * 2]
        if (idx >= 0 && idx < gridLen) cells[idx] = 0
      }
      for (let k = driftUndo.length - 1; k >= 0; k--) {
        const u = driftUndo[k]
        if (u.kind === 'rest_settled') {
          cells[u.i] = 0
          if (u.hadHome) home.set(u.i, u.prevHome); else home.delete(u.i)
          if (!u.hadDirty) s.dirty.delete(u.i)
        } else if (u.kind === 'home_trade') {
          cells[u.h] = u.oldId
          home.set(u.h, u.own)
          if (!u.hadDirty) s.dirty.delete(u.h)
        } else if (u.kind === 'fighter_p') {
          u.f.p = u.p
        } else if (u.kind === 'pelt') {
          const o = u.o
          o.stung = u.stung; o.p = u.p; o.hurtBy = u.hurtBy; o.bitten = u.bitten; o.sore = u.sore
          o.chips.length = u.chipsLen
          o.armour.cells.set(u.armour)
          if (u.twin && s.twins?.[o.i]) { s.twins[o.i].hitBy = u.twin.hitBy; s.twins[o.i].hitFor = u.twin.hitFor }
        }
      }
      if (seaSunkArr) seaSunkArr.length = sunkBefore
      L.n = savedN
      lx.set(rbX.subarray(0, savedN * 3))
      lv.set(rbV.subarray(0, savedN * 3))
      lid.set(rbId.subarray(0, savedN))
      lhome.set(rbHome.subarray(0, savedN))
      lage.set(rbAge.subarray(0, savedN))
      lmode.set(rbMode.subarray(0, savedN))
      lby.set(rbBy.subarray(0, savedN))
      s.events.length = eventsLen
      dicePair[0] = driftDiceSeed; dicePair[1] = diceBefore
      diceKeep.write(dicePair)
      tripTrap('drift', err)
      return false
    }

    if (memory.buffer !== lastBuf) refreshViews(true)
    L.n = state[0]
    dicePair[0] = driftDiceSeed; dicePair[1] = state[1] | 0
    diceKeep.write(dicePair)
    flushRestIntoHome(false)
    return true
  }

  function runHang() {
    if (!active) return false
    const cracksLen = s.cracks.length
    if (!cracksLen) return true
    if (memory.buffer !== lastBuf) refreshViews(true)

    try {
      ensureCracksCap(cracksLen)
    } catch (err) {
      tripTrap('grow', err)
      return false
    }
    for (let i = 0; i < cracksLen; i++) cracksBuf[i] = s.cracks[i]

    const epochBefore = getEpoch() >>> 0
    const walkBefore = getWalk() >>> 0
    const slabsLen = s.slabs.length
    const fallingLen = s.falling.length
    const eventsLen = s.events.length
    const savedLeans = leans.slice()
    const breakSeqBefore = getBreakSeq()
    const diceSet = diceKeep.read().set
    const diceSeed = diceSet[0], diceBefore = diceSet[1] | 0
    hangUndo.length = 0

    state[3] = epochBefore | 0
    state[4] = walkBefore | 0
    state[5] = 0
    state[6] = slabsLen
    state[15] = cracksLen
    state[16] = 0
    state[17] = 0
    state[18] = (epochBefore + 1) | 0
    state[19] = 0
    state[20] = 0
    state[21] = 0

    try {
      for (;;) {
        const op = ex.hang(
          slabPtr + off.cells, gridLen,
          slabPtr + off.seen, gridLen,
          slabPtr + off.tower, gridLen,
          slabPtr + off.flood, gridLen,
          cracksPtr, cracksLen,
          cutsPtr, cracksCap,
          cutsTmpPtr, cracksCap,
          slabPtr + off.rows, Y,
          slabPtr + off.cutY, Y,
          slabPtr + off.giveOut, GIVE_CAP * 3,
          slabPtr + off.groanF64, GROAN_CAP * 4,
          slabPtr + off.groanI32, GROAN_CAP * 3,
          slabPtr + off.state, 32
        )
        if (memory.buffer !== lastBuf) refreshViews(true)
        if (state[21] > 0) flushGroans()
        if (op === 0) break
        const n = state[19]
        if (op === 1) {
          // topple(Q)
          const Q = new Array(n * 3)
          const savedCells = new Array(n)
          for (let h = 0; h < n; h++) {
            const i = flood[h], y = (i / XZ) | 0, q = i - y * XZ, z = (q / X) | 0, x = q - z * X
            Q[h * 3] = x; Q[h * 3 + 1] = y; Q[h * 3 + 2] = z
            const h_ = home.get(i) ?? i
            savedCells[h] = {i, id: cells[i], hadHome: home.has(i), homeVal: home.get(i), hadBroke: brokeAt.has(h_), hadDirty: s.dirty.has(i)}
          }
          hangUndo.push({kind: 'topple', savedCells, savedLeans: leans.slice()})
          topple(Q)
          state[6] = s.slabs.length
        } else if (op === 2) {
          // fall(n, low)
          const low = state[20]
          let more = 0
          const firstIdx = flood[0]
          const fy = (firstIdx / XZ) | 0, fq = firstIdx - fy * XZ, fz = (fq / X) | 0, fx = fq - fz * X
          const addedDue = []
          for (let h = 0; h < n; h++) {
            const i = flood[h]
            if (due[i]) continue
            due[i] = 1
            addedDue.push(i)
            more++
            const y = (i / XZ) | 0, q = i - y * XZ, z = (q / X) | 0, x = q - z * X
            s.falling.push({x, y, z, when: s.time + (y - low) * .035})
          }
          if (addedDue.length) hangUndo.push({kind: 'fall', addedDue})
          if (more) say('fall', mid(fx, low, fz), {blocks: n, mat: cells[firstIdx] & 7})
        } else {
          throw new Error('unexpected hang yield opcode: ' + op)
        }
      }
    } catch (err) {
      if (memory.buffer !== lastBuf) refreshViews(true)
      for (let k = hangUndo.length - 1; k >= 0; k--) {
        const u = hangUndo[k]
        if (u.kind === 'topple') {
          for (const c of u.savedCells) {
            cells[c.i] = c.id
            if (c.hadHome) home.set(c.i, c.homeVal); else home.delete(c.i)
            const h_ = c.hadHome ? c.homeVal : c.i
            if (!c.hadBroke) brokeAt.delete(h_)
            if (!c.hadDirty) s.dirty.delete(c.i)
          }
          leans.length = 0
          leans.push(...u.savedLeans)
        } else if (u.kind === 'fall') {
          for (const i of u.addedDue) due[i] = 0
        }
      }
      s.slabs.length = slabsLen
      s.falling.length = fallingLen
      s.events.length = eventsLen
      leans.length = 0
      leans.push(...savedLeans)
      setBreakSeq(breakSeqBefore)
      dicePair[0] = diceSeed; dicePair[1] = diceBefore
      diceKeep.write(dicePair)
      // Reset monotonic scratch mark tables so partial or corrupted BFS marks cannot pollute JS hang().
      seen.fill(0)
      tower.fill(0)
      setEpoch(0)
      setWalk(0)
      tripTrap('hang', err)
      return false
    }

    setEpoch(state[3] >>> 0)
    setWalk(state[4] >>> 0)
    const giveCount = state[5]
    s.cracks.length = 0
    for (let k = 0; k < giveCount; k++) {
      free(giveOut[k * 3], giveOut[k * 3 + 1], giveOut[k * 3 + 2], [(r() - .5) * 6, 1, (r() - .5) * 6])
    }
    return true
  }

  return {
    betweenSteps,
    onGround,
    drift(dt, jsFallback) {
      if (!timingOn) return runDrift(dt) ? true : null
      const t0 = performance.now()
      const ok = runDrift(dt)
      if (!ok && jsFallback) jsFallback(dt)
      driftMs += performance.now() - t0
      driftCalls++
      return ok || jsFallback ? true : null
    },
    hang(jsFallback) {
      if (!timingOn) return runHang() ? true : null
      const t0 = performance.now()
      const ok = runHang()
      if (!ok && jsFallback) jsFallback()
      hangMs += performance.now() - t0
      hangCalls++
      return ok || jsFallback ? true : null
    },
    grow(kind, minCap) {
      if (!active) return false
      if (kind === 'cracks') ensureCracksCap(minCap)
      else if (kind === 'wells') ensureWellsCap(minCap)
      else if (kind === 'wellDist') ensureWellDistCap(minCap)
      else return false
      return true
    },
    info() {
      return {
        active,
        failed,
        trapCount,
        lastTrap,
        growCount,
        viewGen,
        driftMs,
        hangMs,
        driftCalls,
        hangCalls,
        resetTiming() { driftMs = 0; hangMs = 0; driftCalls = 0; hangCalls = 0 },
        memoryBytes: memory?.buffer.byteLength ?? 0,
        buffer: memory?.buffer ?? null,
        views: active ? {lx, lv, lmode, lage, cells, seen} : null,
      }
    },
  }
}
