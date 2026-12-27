import {keep as keep_} from './kept.mjs'
// Powers that reach across the city: Pull, Push, heavy Bear pressure, reliable Hurl/Grab/Mend/Call,
// human-ready opening light reserve, and zero silent refusals.
//
// Pure, deterministic, no DOM, no Math.random, no wall clock.
// Rule: every joule of force push, pull, bear pressure, step wake, debris sweep, or extended mend comes out
// of the caster's own charge, accounting for existing target speed, with exact braced Newton 3rd law recoil.
import {refusal, reserve_ok} from './force-rattle/laws.mjs'
import {reach_reason} from './true-reach-rattle/laws.mjs'
import {MEND_MIN, MEND_REACH_MAX} from './mend.mjs'

const {hypot, min, max, abs, floor, ceil, round, sin, cos, sqrt} = Math
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = a => hypot(a[0], a[1], a[2])
const unit = a => { const l = len(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1] }

export const START_LIGHT = 18e6  // J: each round starts with enough light for Beam (14), Well (11), Hurl (7) or Step (5)
export const RESERVE_MJ = 16     // MJ: floor Aster's auto-pilot preserves before a human steps in
export const WILL_REACH = 135    // m: distance across which Pull and Push reach
export const GRAB_REACH = 135    // m: distance across which Grab from afar reaches
import {fills, AGAIN} from './dry.mjs'
export const WILL_MIN = 1.5e6    // J: least light needed to start Pull or Push
export const PULL_PULSE = 2.8e6  // J: opening burst on Pull press
export const PUSH_PULSE = 3.4e6  // J: opening burst on Push press
export const WILL_FLOW = 6.4e6   // J/s: continuous draw while Pull or Push is held
export const BEAR_REACH = 56     // m: distance across which Bear presses nearby foes down and back
export const BEAR_MIN = 1.0e6    // J: least light needed for Bear pressure
export const BEAR_FLOW = 5.4e6   // J/s: draw while Bear presses on nearby foes
export const HURL_LOOSE = 85     // m: radius for loose debris gathered by Hurl
export const MEND_REACH = 62     // m: radius across which Mend pulls broken pieces and armour home
export const STEP_WAKE = 18      // m: slipstream radius when Step arrives behind a rival
export const CONE_DOT = 0.25     // shared forward-cone cosine for both refusal check and debris sweep
export const FLASH_GAP = 0.42    // s: >= 0.42 s between visual flash events per fighter (< 2.4/s, WCAG 2.3.1 safe)

export const NEED = Object.freeze({
  beam: 0, well: 0, step: 0,
  hurl: 1,
  pull: 2, push: 2,
  grab: 3,
  mend: 4,
  bear: 5,
  call: 6, ask: 6,
})

// Compiled Rattle check: may an auto-pilot seat spend costJ without starving the human's first press?
export function canAutoSpend(chargeJ, costJ) {
  const c = max(0, min(40, floor((Number.isFinite(chargeJ) ? chargeJ : 0) / 1e6)))
  const k = max(0, min(40, ceil((Number.isFinite(costJ) ? costJ : 0) / 1e6)))
  return reserve_ok(c, k) === 1
}

// Compiled Rattle check: exact refusal code 0..8 for a move attempt.
export function refusalFor({over = false, down = false, busy = false, dim = false, far = false, noHand = false, need = 0} = {}) {
  const state = (over ? 1 : 0) | (down ? 2 : 0) | (busy ? 4 : 0) | (dim ? 8 : 0) | (far ? 16 : 0) | (noHand ? 32 : 0)
  return refusal(state, max(0, min(6, need | 0)))
}

// Compiled Rattle check (Order R): exact refusal code for Pull/Push/Grab without false "too far".
export function reachReason({over = false, down = false, noHand = false, lowLight = false, busy = false, dodged = false, situation = 0} = {}) {
  const flags = (over ? 32 : 0) | (down ? 16 : 0) | (noHand ? 8 : 0) | (lowLight ? 4 : 0) | (busy ? 2 : 0) | (dodged ? 1 : 0)
  return reach_reason(flags, max(0, min(3, situation | 0)))
}

// Exact kinetic energy delta for impulse J along dir when target already has relative speed vRel along dir:
//   dKE = J^2 / (2 * mu) + J * vRel.
// Solve for largest J >= 0 such that max(0, dKE) <= E:
//   J = max(0, -mu * vRel + sqrt((mu * vRel)^2 + 2 * mu * E))  when vRel >= 0.
function maxImpulseForEnergy(mu, E, vRel) {
  if (!(E > 0) || !(mu > 0)) return 0
  const vr = max(0, Number.isFinite(vRel) ? vRel : 0)
  return max(0, -mu * vr + sqrt(mu * mu * vr * vr + 2 * mu * E))
}

// Pure impulse law for Pull / Push: accounts for existing relative speed vRel along push/pull direction so
// kinetic energy delivered NEVER exceeds paid light (zero free energy at any speed).
export function willImpulse({mode, dist, charge, brace = 4.5, massA = 400, massB = 400, dt = 1 / 120, pulse = false, vRel = 0}) {
  if ((mode !== 'pull' && mode !== 'push') || !(dist >= 0) || dist > WILL_REACH) return {ok: false, impulse: 0, dvB: 0, dvA: 0, paid: 0, heat: 0}
  const avail = max(0, Number.isFinite(charge) ? charge : 0)
  const want = pulse ? (mode === 'push' ? PUSH_PULSE : PULL_PULSE) : WILL_FLOW * max(0, dt)
  const budget = min(avail, want)
  if (budget <= 0 || (pulse && avail < WILL_MIN)) return {ok: false, impulse: 0, dvB: 0, dvA: 0, paid: 0, heat: 0}
  const bClamped = max(1, Number.isFinite(brace) ? brace : 1)
  const falloff = 1 / (1 + (dist / 58) * (dist / 58))
  const effA = max(40, massA * bClamped), mB = max(40, massB)
  const mu = (effA * mB) / (effA + mB)
  const eff = (mode === 'push' ? 0.68 : 0.64) * (0.48 + 0.52 * falloff)
  const rawJ = maxImpulseForEnergy(mu, budget * eff, vRel)
  const capDv = pulse ? (mode === 'push' ? 96 : 74) : (mode === 'push' ? 160 : 140) * max(0, dt)
  const impulse = min(rawJ, mB * capDv)
  const vr = max(0, Number.isFinite(vRel) ? vRel : 0)
  const ke = (impulse * impulse) / (2 * mu) + impulse * vr
  const paid = min(avail, max(ke, budget))
  const heat = max(0, paid - ke)
  return {ok: impulse > 0, impulse, dvB: impulse / mB, dvA: impulse / effA, paid, heat}
}

// Pure impulse law for Bear pressure: presses nearby foes downward and outward, accounting for vRel and costing real light.
export function bearPressure({dist, charge, brace = 4.5, massA = 400, massB = 400, dt = 1 / 120, vRel = 0}) {
  if (!(dist >= 0) || dist > BEAR_REACH || !(dt > 0)) return {ok: false, impulseDown: 0, impulseOut: 0, paid: 0, heat: 0}
  const avail = max(0, Number.isFinite(charge) ? charge : 0)
  if (avail < BEAR_MIN) return {ok: false, impulseDown: 0, impulseOut: 0, paid: 0, heat: 0}
  const bClamped = max(1, Number.isFinite(brace) ? brace : 1)
  const budget = min(avail, BEAR_FLOW * dt)
  const falloff = 1 / (1 + (dist / 28) * (dist / 28))
  const effA = max(40, massA * bClamped), mB = max(40, massB)
  const mu = (effA * mB) / (effA + mB)
  const rawJ = maxImpulseForEnergy(mu, budget * 0.52 * (0.4 + 0.6 * falloff), vRel)
  const totalJ = min(rawJ, mB * 120 * dt)
  const impulseDown = totalJ * 0.78
  const impulseOut = totalJ * 0.62
  const vr = max(0, Number.isFinite(vRel) ? vRel : 0)
  const ke = (totalJ * totalJ) / (2 * mu) + totalJ * vr
  const paid = min(avail, max(ke, budget))
  return {ok: totalJ > 0, impulseDown, impulseOut, paid, heat: max(0, paid - ke)}
}

export function makeForce(w) {
  const {s, price, FULL, CELL, X, Y, Z, grid, home, L, solid, mid, free, say, velocity, brace, pals, foe, arms} = w
  const cx = v => floor(v / CELL + X / 2), cy = v => floor(v / CELL), cz = v => floor(v / CELL + Z / 2)
  const XZ = X * Z
  const placeOf = i => { const y = (i / XZ) | 0, q = i - y * XZ; return mid(q % X, y, (q / X) | 0) }
  const held = f => f.heldBy.some(i => s.f[i].side !== f.side)

  const mem = s.f.map(() => ({
    wasPull: false, wasPush: false, wasStep: false, mended: false, dry: false,
    askPull: false, askPush: false, askGrab: false, askBear: false, askAsk: false, askMend: false,
    flashAt: -9, bearStunAt: -9, noAt: -9, lastNo: '', look: null,
  }))

  // Start fighters with enough light to use any far power on second 1.
  function reset() {
    for (const f of s.f) f.charge = max(f.charge, min(f.cap ?? FULL, START_LIGHT))
  }
  reset()

  // Look direction first (gaze / free aim / ahead / face), shared by humans and machines alike.
  function lookDir(f, x) {
    const raw = x?.gaze ?? (Array.isArray(x?.aim) ? x.aim : null) ?? f.ahead ?? mem[f.i]?.look ?? f.face
    return unit(raw ?? f.face)
  }

  function insideSomething(o) {
    return !!(o && (o.within >= 0 || solid(o.x)))
  }

  function stoneAlong(f, dir, reach = WILL_REACH) {
    let best = 1e9
    for (let n = 0; n < L.n; n++) {
      if (L.mode[n] !== 0) continue
      const dx = L.x[n * 3] - f.x[0], dy = L.x[n * 3 + 1] - f.x[1], dz = L.x[n * 3 + 2] - f.x[2]
      const d = hypot(dx, dy, dz)
      if (d > 2 && d <= reach && (dx * dir[0] + dy * dir[1] + dz * dir[2]) / d > CONE_DOT && d < best) best = d
    }
    for (const q of s.slabs) {
      if (q.hands?.length) continue
      const d = sub(q.at, f.x), l = len(d)
      if (l > 2 && l <= reach && dot(d, dir) / l > CONE_DOT && l < best) best = l
    }
    return best < 1e9 ? {dist: best} : null
  }

  // What you look at first, then the foe. Same law for humans and machines.
  function resolveTarget(f, dir, reach = WILL_REACH) {
    const d0 = unit(dir ?? f.ahead ?? f.face)
    const liveFoes = []
    for (const e of s.f) {
      if (e === f || e.out || e.side === f.side || pals(f.i, e.i)) continue
      liveFoes.push(e)
    }
    const accessible = [], insideList = []
    for (const e of liveFoes) {
      if (insideSomething(e)) insideList.push(e)
      else accessible.push({e, dist: len(sub(e.x, f.x))})
    }
    accessible.sort((a, b) => a.dist - b.dist || a.e.i - b.e.i)

    let lookFoe = null
    for (const item of accessible) {
      if (item.dist > reach) continue
      const toE = unit(sub(item.e.x, f.x))
      const align = item.dist <= 4 ? 1 : dot(toE, d0)
      if (align > CONE_DOT && (!lookFoe || align > lookFoe.dot + 0.1 || (abs(align - lookFoe.dot) <= 0.1 && item.dist < lookFoe.dist))) {
        lookFoe = {...item, dot: align}
      }
    }
    const stone = stoneAlong(f, d0, reach)

    const rawFoe = foe(f)
    const baseCandidate = (rawFoe && rawFoe.i >= 0 && !rawFoe.out && rawFoe.side !== f.side && !pals(f.i, rawFoe.i))
      ? rawFoe
      : (f.target >= 0 && s.f[f.target] && !s.f[f.target].out && s.f[f.target].side !== f.side && !pals(f.i, s.f[f.target].i) ? s.f[f.target] : null)

    if (lookFoe && (!stone || lookFoe.dot > 0.85 || lookFoe.dist <= stone.dist)) return {kind: 'foe', foe: lookFoe.e, dist: lookFoe.dist, dir: d0, situation: 0}
    if (baseCandidate && !insideSomething(baseCandidate)) {
      const closeDist = len(sub(baseCandidate.x, f.x))
      if (closeDist <= 12) return {kind: 'foe', foe: baseCandidate, dist: closeDist, dir: unit(sub(baseCandidate.x, f.x)), situation: 0}
    }
    if (stone) return {kind: 'stone', foe: null, dist: stone.dist, dir: d0, situation: 0}
    if (baseCandidate && !insideSomething(baseCandidate)) {
      const dist = len(sub(baseCandidate.x, f.x))
      if (dist <= reach) return {kind: 'foe', foe: baseCandidate, dist, dir: unit(sub(baseCandidate.x, f.x)), situation: 0}
    }
    if (accessible.length && accessible[0].dist <= reach) {
      const best = accessible[0]
      return {kind: 'foe', foe: best.e, dist: best.dist, dir: unit(sub(best.e.x, f.x)), situation: 0}
    }
    if (baseCandidate && !insideSomething(baseCandidate)) {
      return {kind: 'far', foe: baseCandidate, dist: len(sub(baseCandidate.x, f.x)), reach, dir: d0, situation: 1}
    }
    if (accessible.length) {
      return {kind: 'far', foe: accessible[0].e, dist: accessible[0].dist, reach, dir: d0, situation: 1}
    }
    if (baseCandidate && insideSomething(baseCandidate)) {
      return {kind: 'inside', foe: baseCandidate, dist: 0, dir: d0, situation: 3}
    }
    if (insideList.length) {
      return {kind: 'inside', foe: insideList[0], dist: 0, dir: d0, situation: 3}
    }
    return {kind: 'nobody', foe: null, dist: 1e9, dir: d0, situation: 2}
  }

  function coneDir(f) {
    return lookDir(f, null)
  }

  function hasBrokenNear(f) {
    const reach = MEND_REACH_MAX
    for (let n = 0; n < L.n; n++) {
      if (L.mode[n] !== 0) continue
      if (hypot(L.x[n * 3] - f.x[0], L.x[n * 3 + 1] - f.x[1], L.x[n * 3 + 2] - f.x[2]) <= reach) return true
    }
    for (const [i, h] of home) {
      if (len(sub(placeOf(i), f.x)) <= reach || len(sub(placeOf(h), f.x)) <= reach) return true
    }
    for (const q of s.slabs) {
      if (q.hands?.length || !q.blocks?.length) continue
      if (len(sub(q.at, f.x)) <= reach) return true
    }
    for (const o of s.f) {
      if (o.side !== f.side || o.out || o.within >= 0) continue
      for (const c of o.chips) if (len(sub(c.x, f.x)) <= reach) return true
    }
    return false
  }

  function hasLooseInCone(f, dir = coneDir(f)) {
    return !!stoneAlong(f, dir, WILL_REACH)
  }

  function emitNo(f, code, move, extra = null) {
    if (!code) return
    const m = mem[f.i]
    if (s.time - m.noAt < 0.25 && m.lastNo === code + ':' + move) return
    m.noAt = s.time
    m.lastNo = code + ':' + move
    say('force-no', f.x, {by: f.i, code, move, ...(extra ?? null)})
  }

  // Keep at least RESERVE_MJ on seat 0 while Aster is on auto-pilot before the player takes control.
  function reserve(u) {
    const f0 = s.f[0], u0 = u[0]
    if (!f0 || !u0 || !s.minds[0] || s.flown[0]) return
    let next = u0
    const change = patch => { next = next === u0 ? {...u0, ...patch} : Object.assign(next, patch) }
    if (next.power && price[next.power] && !canAutoSpend(f0.charge, price[next.power])) change({power: null})
    if (next.throw && !canAutoSpend(f0.charge, 12e6)) change({throw: null, grab: false})
    if (next.grab === true && !canAutoSpend(f0.charge, 8e6)) change({grab: null})
    if (next.will && !canAutoSpend(f0.charge, 8e6)) change({will: false})
    if (next.bear && !canAutoSpend(f0.charge, 4e6)) change({bear: false})
    if (next.call && !canAutoSpend(f0.charge, 4e6)) change({call: null})
    if (next.act === 'mend' && !canAutoSpend(f0.charge, 3e6)) change({act: null})
    if (next !== u0) u[0] = next
  }

  function hands(u) {
    for (const f of s.f) {
      const x = u[f.i], m = mem[f.i], over = s.phase !== 'fight', down = f.down > 0, human = !!s.flown[f.i]
      const joinedIn = f.within >= 0
      const pull = x.pull === true, push = x.push === true
      m.dry = (pull || push) && x.gather === true && (f.charge < WILL_MIN || m.dry === true && f.charge < AGAIN)
      f.pull = pull && !m.dry; f.push = push && !m.dry
      const dir = lookDir(f, x)
      m.look = dir
      if (pull && !m.askPull) {
        const t = resolveTarget(f, dir, WILL_REACH)
        const code = reachReason({over, down, lowLight: f.charge < WILL_MIN, busy: joinedIn, situation: t.situation})
        if (code) {
          const extra = code === 6 && t.foe ? {to: t.foe.i, who: t.foe.name, far: max(WILL_REACH + 1, round(t.dist)), reach: WILL_REACH}
            : code === 11 && t.foe ? {to: t.foe.i, who: t.foe.name} : null
          emitNo(f, code, 'pull', extra)
        }
      }
      if (push && !m.askPush) {
        const t = resolveTarget(f, dir, WILL_REACH)
        const code = reachReason({over, down, lowLight: f.charge < WILL_MIN, busy: joinedIn, situation: t.situation})
        if (code) {
          const extra = code === 6 && t.foe ? {to: t.foe.i, who: t.foe.name, far: max(WILL_REACH + 1, round(t.dist)), reach: WILL_REACH}
            : code === 11 && t.foe ? {to: t.foe.i, who: t.foe.name} : null
          emitNo(f, code, 'push', extra)
        }
      }
      if (x.grab === true && !m.askGrab && !f.hold) {
        const busy = !!(joinedIn || f.act || f.step || f.handWait > 0)
        const lostHand = !!f.arms?.lost?.[1]
        const bothBlades = !lostHand && f.arms?.holds?.[0] >= 0 && f.arms?.holds?.[1] >= 0
        const offFull = !lostHand && !bothBlades && f.arms?.holds?.[1] >= 0
        const code = reachReason({over, down, noHand: lostHand, busy: busy || bothBlades || offFull, situation: 0})
        if (code) emitNo(f, code, bothBlades ? 'grab-both' : offFull ? 'grab-full' : 'grab')
      }
      if (human) {
        if (x.bear && !m.askBear) {
          const code = joinedIn ? 5 : refusalFor({over, down, dim: f.charge < BEAR_MIN, need: NEED.bear})
          if (code) emitNo(f, code, 'bear')
        }
        if (x.act === 'ask' && !m.askAsk) {
          const busy = !!(joinedIn || f.seam || f.draw || f.act || f.step || held(f))
          const code = refusalFor({over, down, busy, need: NEED.call})
          if (code) emitNo(f, code, 'call')
        }
        if (x.act === 'mend' && !m.askMend) {
          const busy = !!(joinedIn || f.seam || f.draw || f.act || f.step || held(f))
          const code = refusalFor({over, down, busy, far: !hasBrokenNear(f), need: NEED.mend})
          if (code) emitNo(f, code, 'mend')
          else if (f.charge < MEND_MIN) emitNo(f, 4, 'mend')
        }
      }
      // Pull and Push take the light for themselves, once there is some (dry.mjs). Until then it goes on coming in.
      if ((pull || push) && !over && !down && !joinedIn && !fills(f.charge, x.gather)) {
        if (x.gather) u[f.i] = {...x, gather: false}
      }
      m.askPull = pull
      m.askPush = push
      m.askGrab = x.grab === true
      m.askBear = x.bear === true
      m.askAsk = x.act === 'ask'
      m.askMend = x.act === 'mend' || (f.mending === true && !x.act && !x.power && !x.stroke && !x.guard && !x.gather && !x.grab && !x.throw && !x.pull && !x.push && !x.placing)
    }
  }

  function noPower(f, kind) {
    const code = refusalFor({
      over: s.phase !== 'fight',
      down: f.down > 0,
      dim: f.charge < (price[kind] ?? 0),
      far: !!(s.aloft && kind === 'hurl'),
      need: NEED[kind] ?? 0,
    })
    emitNo(f, code, kind)
  }

  function noGrab(f, o, why, far = null, reach = GRAB_REACH) {
    const lostHand = why === 'hand' && !!f.arms?.lost?.[1]
    const bothBlades = why === 'hand' && !lostHand && f.arms?.holds?.[0] >= 0 && f.arms?.holds?.[1] >= 0
    const offFull = why === 'hand' && !lostHand && !bothBlades && f.arms?.holds?.[1] >= 0
    const situation = why === 'far' ? 1 : why === 'nobody' ? 2 : why === 'inside' ? 3 : 0
    const code = reachReason({
      over: s.phase !== 'fight',
      down: f.down > 0,
      noHand: lostHand,
      busy: why === 'busy' || bothBlades || offFull,
      dodged: why === 'dodged',
      situation,
    })
    const r_ = round(reach)
    const extra = code === 6 && o ? {to: o.i, who: o.name, far: max(r_ + 1, round(far ?? len(sub(o.x, f.x)))), reach: r_}
      : (code === 11 || code === 12) && o ? {to: o.i, who: o.name} : null
    emitNo(f, code, bothBlades ? 'grab-both' : offFull ? 'grab-full' : 'grab', extra)
  }

  // Improved Hurl block scan: wider loose radius + downward-biased tower reach so flying above roofs lifts city chunks.
  function hurl(f) {
    let got = 0
    const near = []
    for (let n = 0; n < L.n; n++) {
      if (!L.mode[n] && hypot(L.x[n * 3] - f.x[0], L.x[n * 3 + 1] - f.x[1], L.x[n * 3 + 2] - f.x[2]) < HURL_LOOSE) near.push(n)
    }
    for (const n of near.slice(0, 46)) {
      L.mode[n] = 2 + f.i; L.age[n] = 0; L.by[n] = f.i; got++
    }
    const bx = cx(f.x[0]), by = cy(f.x[1]), bz = cz(f.x[2])
    for (let R = 1; R < 36 && got < 46; R++) {
      const yMin = max(1, by - R - 14), yMax = min(Y - 1, by + R)
      for (let q = yMax; q >= yMin && got < 46; q -= (R > 20 ? 2 : 1)) {
        for (let k = 0; k < 14 && got < 46; k++) {
          const a = k / 14 * 6.283 + q
          const x = bx + round(cos(a) * R), z = bz + round(sin(a) * R)
          if (grid.get(x, q, z) && free(x, q, z, [0, 8, 0], 2 + f.i)) {
            got++
            L.by[L.n - 1] = f.i
          }
        }
      }
    }
    return got
  }

  // Sweep loose blocks and slabs in the shared forward cone, charging real light every tick anything moves
  // and multiplying every continuous term by dt (zero frame-rate dependence, zero free energy).
  function sweepDebris(f, mode, dt, pulse, dirOverride = null) {
    if (f.charge <= 0) return 0
    const targetDir = unit(dirOverride ?? coneDir(f))
    const sign = mode === 'push' ? 1 : -1
    const kick = (pulse ? 58 : 110 * dt) * sign
    const lift = (pulse ? (mode === 'push' ? 6 : 4) : (mode === 'push' ? 12 : 8) * dt)
    const blockCost = pulse ? 3.5e4 : 2.2e5 * dt
    const slabCost = pulse ? 1.8e5 : 9.0e5 * dt
    let touched = 0, paid = 0
    for (let n = 0; n < L.n; n++) {
      if (L.mode[n] !== 0 || f.charge - paid < blockCost) continue
      const j = n * 3, dx = L.x[j] - f.x[0], dy = L.x[j + 1] - f.x[1], dz = L.x[j + 2] - f.x[2]
      const d = hypot(dx, dy, dz)
      if (d < 2 || d > WILL_REACH) continue
      if ((dx * targetDir[0] + dy * targetDir[1] + dz * targetDir[2]) / d <= CONE_DOT) continue
      const scale = 1 / (1 + d / 35)
      L.v[j] += targetDir[0] * kick * scale
      L.v[j + 1] += (targetDir[1] * kick + lift) * scale
      L.v[j + 2] += targetDir[2] * kick * scale
      L.by[n] = f.i
      L.age[n] = min(L.age[n], 0.1)
      paid += blockCost
      touched++
    }
    for (const q of s.slabs) {
      if (q.hands?.length || f.charge - paid < slabCost) continue
      const d = sub(q.at, f.x), l = len(d)
      if (l < 2 || l > WILL_REACH || dot(d, targetDir) / l <= CONE_DOT) continue
      const scale = 0.55 / (1 + l / 35)
      q.v = add(q.v, targetDir, kick * scale)
      q.v[1] += lift
      q.by = f.i
      paid += slabCost
      touched++
    }
    if (paid > 0) {
      const spend = min(f.charge, paid)
      f.charge = max(0, f.charge - spend)
      s.total.paid += spend
      s.total.heat += spend * 0.4
    }
    return touched
  }

  function step(dt) {
    const bVal = max(1, Number.isFinite(brace()) ? brace() : 1)
    for (const f of s.f) {
      const m = mem[f.i]
      // 1. Faster first Call-for-light beat so short presses draw visible lights immediately.
      if (f.call && f.call.k === 0 && f.call.next - s.time > 0.12) {
        f.call.next = s.time + 0.06
      }
      // 2. Step arrival slipstream wake: paid from caster's charge with exact braced recoil.
      if (m.wasStep && !f.step && s.phase === 'fight' && f.down <= 0 && !f.out && f.charge > 2e5) {
        const o = foe(f)
        if (o.i >= 0 && !o.out && o.within < 0 && !pals(f.i, o.i)) {
          const d = sub(o.x, f.x), l = len(d)
          if (l > 0.5 && l <= STEP_WAKE) {
            const dir = unit(d), effA = max(40, f.mass * bVal), mu = (effA * o.mass) / (effA + o.mass)
            const vRel = dot(sub(o.v, f.v), dir)
            const budget = min(f.charge, 1.2e6)
            const J = min(o.mass * 24 * (1 - l / (STEP_WAKE * 1.3)), maxImpulseForEnergy(mu, budget * 0.65, vRel))
            if (J > 0) {
              const ke = (J * J) / (2 * mu) + J * max(0, vRel), paid = min(f.charge, max(ke, budget * 0.5))
              o.p = add(o.p, dir, J); o.v = velocity(o)
              f.p = add(f.p, dir, -J / bVal); f.v = velocity(f)
              f.charge = max(0, f.charge - paid); s.total.paid += paid; s.total.heat += max(0, paid - ke)
            }
          }
        }
      }
      m.wasStep = !!f.step

      // 3. Pull & Push (x.pull / x.push).
      const live = s.phase === 'fight' && f.down <= 0 && !f.out && f.within < 0
      for (const mode of ['pull', 'push']) {
        const active = live && f[mode] === true && f.charge >= WILL_MIN
        const wasKey = mode === 'pull' ? 'wasPull' : 'wasPush'
        const pulse = active && !m[wasKey]
        m[wasKey] = active
        if (!active) continue
        const target = resolveTarget(f, m.look ?? f.ahead ?? f.face, WILL_REACH)
        const o = target.kind === 'foe' ? target.foe : null
        const d = o ? sub(o.x, f.x) : [0, 0, 0], dist = o ? len(d) : 1e9
        const movedDebris = sweepDebris(f, mode, dt, pulse, target.dir)
        if (o && dist <= WILL_REACH) {
          const line = unit(d)
          const dir = mode === 'push'
            ? unit([line[0], line[1] + 0.14, line[2]])
            : unit([-line[0], -line[1] + (o.x[1] < f.x[1] ? 0.16 : 0.04), -line[2]])
          const vRel = dot(sub(o.v, f.v), dir)
          const res = willImpulse({mode, dist, charge: f.charge, brace: bVal, massA: f.mass, massB: o.mass, dt, pulse, vRel})
          if (res.ok) {
            o.p = add(o.p, dir, res.impulse); o.v = velocity(o)
            f.p = add(f.p, dir, -res.impulse / bVal); f.v = velocity(f)
            f.charge = max(0, f.charge - res.paid)
            s.total.paid += res.paid; s.total.heat += res.heat
            if (mode === 'push') {
              o.flung = {by: f.i, until: s.time + 1.15}
              if (pulse && dist < 85 && o.guard < 0) o.down = max(o.down, 0.34)
            } else if (pulse && dist < 115 && o.guard < 0) {
              o.down = max(o.down, 0.28)
            }
            if (s.time - m.flashAt >= FLASH_GAP) {
              m.flashAt = s.time
              say(mode === 'push' ? 'will-push' : 'will-pull', o.x, {by: f.i, to: o.i, energy: res.paid, far: dist})
            }
          }
        } else if (movedDebris > 0 && s.time - m.flashAt >= FLASH_GAP) {
          m.flashAt = s.time
          say(mode === 'push' ? 'will-push' : 'will-pull', add(f.x, target.dir, min(20, target.dist || 14)), {by: f.i, to: -1, energy: WILL_FLOW * dt, far: min(WILL_REACH, target.dist || 14)})
        }
      }

      // 4. Bear pressure: physically presses nearby foes downward and outward, paying real light,
      // with cooldown-bounded brief off-balance stagger (never perma-stunning).
      if (live && f.bear && f.charge >= BEAR_MIN) {
        let pressed = false, totalPaid = 0
        for (const o of s.f) {
          if (o === f || o.side === f.side || o.out || o.within >= 0 || pals(f.i, o.i)) continue
          const d = sub(o.x, f.x), dist = len(d)
          if (dist > BEAR_REACH) continue
          const horiz = unit([d[0], 0, d[2]])
          const pushDir = unit([horiz[0] * 0.62, -0.78, horiz[2] * 0.62])
          const vRel = dot(sub(o.v, f.v), pushDir)
          const bp = bearPressure({dist, charge: f.charge, brace: bVal, massA: f.mass, massB: o.mass, dt, vRel})
          if (!bp.ok) continue
          const pushVec = [horiz[0] * bp.impulseOut, -bp.impulseDown, horiz[2] * bp.impulseOut]
          o.p = add(o.p, pushVec); o.v = velocity(o)
          if (o.guard < 0 && dist < 34 && s.time - m.bearStunAt >= 2.4) {
            m.bearStunAt = s.time
            o.down = max(o.down, 0.22)
          }
          f.p = add(f.p, pushVec, -1 / bVal); f.v = velocity(f)
          f.charge = max(0, f.charge - bp.paid); s.total.paid += bp.paid; s.total.heat += bp.heat
          totalPaid += bp.paid; pressed = true
        }
        if (pressed && s.time - m.flashAt >= FLASH_GAP) {
          m.flashAt = s.time
          say('will-bear', f.x, {by: f.i, energy: totalPaid})
        }
      }

      // 5. Mend start announcement (friends.mjs + mend.mjs handle exact flight, reach, and joule accounting).
      if (live && f.mending && f.charge >= MEND_MIN) {
        if (!m.mended && (hasBrokenNear(f) || f.carries > 0)) {
          m.mended = true
          say('mend', f.x, {by: f.i})
        }
      } else {
        m.mended = false
      }
    }
  }

  function print(mix, h) {
    for (const m of mem) {
      h = mix(h, (m.wasPull ? 1 : 0) | (m.wasPush ? 2 : 0) | (m.wasStep ? 4 : 0) | (m.mended ? 8 : 0) | (m.dry ? 16 : 0))
    }
    return h
  }

  return  keep_({
    reach: GRAB_REACH,
    reset, reserve, hands, step, hurl, noPower, noGrab, print,
    pickTarget: (f, x, reach = GRAB_REACH) => resolveTarget(f, lookDir(f, x), reach),
    look: () => ({reach: WILL_REACH, startLight: START_LIGHT, reserveMj: RESERVE_MJ}),
  },()=>({set:[w],held:[s,price,FULL,CELL,X,Y,Z,grid,home,L,solid,mid,free,say,velocity,brace,pals,foe,arms,XZ,mem]}),v_=>{[w]=v_})
}
