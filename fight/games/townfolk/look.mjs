// Appends the nearest 12..24 street townfolk into Harbor's shared fight/people/body.mjs `show` list
// behind distant fighters of each matching LOD run (fine, middle, coarse).
// Base: Harbor 63.3 + train/bodies/people-first.patch.mjs (bodies paints `show` once in view.mjs).
// Off (townfolk=0) or nobody in reach: leaves `show` completely untouched (never calls hide(),
// never touches show.frame, never overwrites or drops any fighter row).
import { sharedDistance } from './market.mjs'
import { pose, ease, wears, REST, WIDE } from '../../people/pose.mjs'
import { show, MOST } from '../../people/body.mjs'
import { townfolk_draw_cap, townfolk_fit } from './laws.mjs'

const { hypot, min, max, sin, cos, exp, round, PI } = Math
const SEEN = 240
const NEAR = 34
const FURTHER = 80
const EVERY = 12
const ROW = WIDE * 4

function hash(i, k) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function makeTownfolkLook({ phone = false, calm = false } = {}) {
  const stats = { ids: [], drawn: 0, fighters: 0, total: 0, sheltered: 0 }
  let active = false
  let heldState = null
  let skins = []
  let time = 0
  let lastFrame = -1
  let lastBase = [0, 0, 0]
  let lastAdd = [0, 0, 0]
  let lastAddN = 0
  const near = []
  const run0 = []
  const run1 = []
  const run2 = []

  // If show_() is called again on the exact same show.frame without small() running in between,
  // compact our previously appended townfolk out first so fighters keep their exact rows and never duplicate.
  function unwindSameFrame() {
    if (lastFrame !== show.frame || lastAddN <= 0) return
    const [f0, f1, f2] = lastBase
    const [p0, p1, p2] = lastAdd
    const fN = f0 + f1 + f2
    const cur = show.many
    if (
      show.on &&
      show.n === fN + lastAddN &&
      cur?.[0] === f0 + p0 &&
      cur?.[1] === f1 + p1 &&
      cur?.[2] === f2 + p2
    ) {
      const rows = show.rows
      if (f1 > 0 && p0 > 0) {
        rows.copyWithin(f0 * ROW, (f0 + p0) * ROW, (f0 + p0 + f1) * ROW)
      }
      if (f2 > 0 && p0 + p1 > 0) {
        rows.copyWithin((f0 + f1) * ROW, (f0 + p0 + f1 + p1) * ROW, (f0 + p0 + f1 + p1 + f2) * ROW)
      }
      show.many = [f0, f1, f2]
      show.from = [0, f0, f0 + f1]
      show.n = fN
      show.on = fN > 0
      show.stats.people = fN
    }
    lastAdd = [0, 0, 0]
    lastAddN = 0
  }

  function ensureSkins(state) {
    if (heldState === state && skins.length === state.people.length) return
    heldState = state
    const count = state.people.length
    skins = state.people.map((p, i) => ({
      q: [...REST],
      x: p.x,
      y: p.y,
      z: p.z,
      face: p.face,
      sh: p.inside ? 0 : 1,
      brow: 0,
      style: wears(k => hash(i * 31 + k, count + k), {
        small: p.small,
        old: p.old,
        trade: p.trade
      })
    }))
  }

  function show_(_view, g, { eye = [0, 8, 0], dt = 1 / 60, part = 1, calm: calmNow = calm, phone: phoneNow = phone, maxDraw = null, cast = null } = {}) {
    unwindSameFrame()
    stats.ids.length=0

    const hasExisting = !!(show.on && show.n > 0)
    const f0 = hasExisting ? min(MOST, max(0, show.many?.[0] | 0)) : 0
    const f1 = hasExisting ? min(MOST - f0, max(0, show.many?.[1] | 0)) : 0
    const f2 = hasExisting ? min(MOST - f0 - f1, max(0, show.many?.[2] | 0)) : 0
    const fN = f0 + f1 + f2

    if (!g || g.townfolk !== 1 || !g.s?.grid?.district || !g.s?.townfolk || g.flight || show.dead) {
      active = false
      stats.drawn = 0
      stats.fighters = fN
      stats.total = g?.s?.townfolk?.people?.length ?? 0
      stats.sheltered = 0
      return
    }

    const state = g.s.townfolk
    const people = state.people
    if (!people || !people.length) {
      active = false
      stats.drawn = 0
      stats.fighters = fN
      stats.total = 0
      stats.sheltered = 0
      return
    }

    ensureSkins(state)
    const stepDt = max(0, min(0.1, dt || 0))
    time += stepDt
    const interp = min(1, max(0, ((g.s.tick % EVERY) + (part ?? 0)) / EVERY))
    const windAmt = calmNow ? 0.12 : 0.30 + 0.15 * sin(time * 0.37)
    const wind = [windAmt * cos(time * 0.05 + 1), windAmt * sin(time * 0.05 + 1)]
    const poseTime = calmNow ? time * 0.5 : time

    const requested = maxDraw !== null ? maxDraw : (phoneNow ? 12 : (state.maxDraw || 0))
    const reach = requested > 12 && !phoneNow ? SEEN * Math.SQRT2 : SEEN
    near.length = 0
    let shelteredNow = 0
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      const q = skins[i]
      if (p.inside) {
        shelteredNow++
        q.sh = max(0, q.sh - stepDt * 6)
        if (q.sh <= 0.02) {
          q.x = p.x
          q.y = p.y
          q.z = p.z
          continue
        }
      } else {
        q.sh = min(1, q.sh + stepDt * 8)
      }

      const x = p.ox + (p.x - p.ox) * interp
      const y = p.oy + (p.y - p.oy) * interp
      const z = p.oz + (p.z - p.oz) * interp
      const far = sharedDistance(x, y + 1.2, z, eye, cast)
      if (!(far <= reach)) continue

      const vis = q.sh * min(1, (reach - far) / 20, max(0, (far - 1.1) / 1.3))
      if (!(vis >= 0.02)) continue
      near.push({ p, q, x, y, z, far, vis })
    }

    near.sort((a, b) => a.far - b.far || a.p.i - b.p.i)

    let cap = 0
    if (maxDraw === null || maxDraw > 0) {
      const wanted = townfolk_draw_cap(
        max(0, min(255, requested | 0)), min(255, near.length))
      cap = townfolk_fit(min(255, fN), wanted)
    }

    stats.drawn = cap
    stats.fighters = fN
    stats.total = people.length
    stats.sheltered = shelteredNow

    if (cap <= 0) {
      active = false
      // Leave `show` untouched so distant fighters keep their exact rows, counts, and frame.
      return
    }

    run0.length = 0
    run1.length = 0
    run2.length = 0
    for (let n = 0; n < cap; n++) {
      const it = near[n]
      stats.ids.push(it.p.i)
      const lod = it.far < NEAR && n < 12 ? 0 : it.far < FURTHER ? 1 : 2
      if (lod === 0) run0.push(it)
      else if (lod === 1) run1.push(it)
      else run2.push(it)
    }

    const p0 = run0.length
    const p1 = run1.length
    const p2 = run2.length
    const rows = show.rows

    // Move fighters' coarse then middle runs up with copyWithin so every fighter keeps its exact row & LOD.
    if (f2 > 0 && p0 + p1 > 0) {
      rows.copyWithin((f0 + p0 + f1 + p1) * ROW, (f0 + f1) * ROW, (f0 + f1 + f2) * ROW)
    }
    if (f1 > 0 && p0 > 0) {
      rows.copyWithin((f0 + p0) * ROW, f0 * ROW, (f0 + f1) * ROW)
    }

    const turnK = 1 - exp(-stepDt * 11)
    const browK = 1 - exp(-stepDt * 8)

    const writeRun = (list, startSlot) => {
      for (let k = 0; k < list.length; k++) {
        const it = list[k]
        const { p, q } = it
        const jump = hypot(it.x - q.x, it.z - q.z) > 9
        q.x = it.x
        q.y = it.y
        q.z = it.z
        let df = p.face - q.face
        df -= 2 * PI * round(df / (2 * PI))
        q.face += df * (jump ? 1 : turnK)
        ease(q.q, p.act, jump ? 9 : stepDt)
        q.brow += ((p.state === 1 ? 0.65 : 0) - q.brow) * browK

        const blinks = (time * (0.8 + 0.4 * hash(p.i, 61)) + 9 * hash(p.i, 62)) % 3.7
        pose({
          x: q.x,
          y: q.y,
          z: q.z,
          face: q.face,
          tall: p.tall,
          small: p.small,
          gait: p.gait,
          speed: p.speed,
          q: q.q,
          act: p.act,
          seed: p.seed,
          style: q.style,
          aim: [0, 0],
          warm: 0.12,
          blink: blinks < 0.13 ? sin((blinks / 0.13) * PI) : 0,
          brow: q.brow,
          wind,
          drag: [0, 0],
          shown: it.vis,
          sun: 0.92,
          mouth: 0 // nobody screams
        }, poseTime, rows, (startSlot + k) * ROW)
      }
    }

    writeRun(run0, f0)
    writeRun(run1, f0 + p0 + f1)
    writeRun(run2, f0 + p0 + f1 + p1 + f2)

    const m0 = f0 + p0
    const m1 = f1 + p1
    const m2 = f2 + p2
    show.many = [m0, m1, m2]
    show.from = [0, m0, m0 + m1]
    show.n = fN + cap
    show.on = show.n > 0
    show.stats.people = show.n
    // Never touch show.frame or show.city: bodies paints `show` once in view.mjs when city === frame.

    lastFrame = show.frame
    lastBase = [f0, f1, f2]
    lastAdd = [p0, p1, p2]
    lastAddN = cap
    active = true
  }

  function rest() {
    stats.ids.length=0
    active = false
    heldState = null
    skins = []
    lastFrame = -1
    lastBase = [0, 0, 0]
    lastAdd = [0, 0, 0]
    lastAddN = 0
    stats.drawn = 0
    stats.fighters = 0
    stats.total = 0
    stats.sheltered = 0
    // Never call hide() here: stage.rest() owns hideFolk(), and fighters may still be in `show`.
  }

  return { show: show_, rest, stats }
}
