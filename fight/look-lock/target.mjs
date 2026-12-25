// Snappy targeting lock: nearest person to where you look, at once, stays until you leave.
// Measures exact time from look to lock so swarms and playtests can hold targeting crisp.
//
// Rules:
//   1. snap() locks immediately to the highest cone_score candidate inside the 60 deg snap cone (<= 1000 m).
//   2. Ties break deterministically: higher score -> smaller exact angle -> smaller exact distance -> id order.
//   3. step() holds the lock through wider motion (up to 105 deg) and brief occlusion (up to 24 ticks = 200 ms)
//      via compiled lock_hold, breaking cleanly only when you release, target drops out, or leaves range/hold.
//   4. switchTarget() cycles cleanly through all lockable targets ('next') or by true camera azimuth ('left'/'right')
//      with wrap-around at the edges and zero 3D-elevation inversion.
//
// Pure law: no DOM, no clock, no I/O. Every tick is deterministic and replayable.

import { cone_score, lock_hold } from './rattle/laws.mjs'

export const DEFAULT_RATE = 120
export const SNAP_BAND_METERS = 5 // 200 bands * 5 m = 1000 m max snap distance
export const MAX_SNAP_RANGE = 1000
export const MAX_TRACK_RANGE = 1200
export const MAX_CANDIDATES = 512

const RAD_TO_DEG = 180 / Math.PI
const MAX_COORD = 1e9
const MIN_RATE = 1e-3
const MAX_RATE = 1e6
const UNSAFE_LABEL_RE = /[\x00-\x1f\x7f-\x9f\u2028\u2029]|\p{Cf}/u

const hasOwn = (obj, key) => obj != null && Object.prototype.hasOwnProperty.call(obj, key)
const own = (obj, key, fallback) => {
  if (!hasOwn(obj, key)) return fallback
  const val = obj[key]
  return val === undefined ? fallback : val
}

function assertObject(val, name) {
  if (val === null || typeof val !== 'object' || Array.isArray(val)) {
    throw new TypeError(`${name} must be a plain object`)
  }
}

function assertNonNegInt(val, name) {
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer`)
  }
  return val
}

function assertRate(val, name) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < MIN_RATE || val > MAX_RATE) {
    throw new RangeError(`${name} must be a finite number in [${MIN_RATE}, ${MAX_RATE}]`)
  }
  return val
}

function cleanId(val, name) {
  if (typeof val !== 'string') throw new TypeError(`${name} must be a string`)
  if (UNSAFE_LABEL_RE.test(val)) {
    throw new RangeError(`${name} must not contain control or format characters`)
  }
  const trimmed = val.trim()
  if (trimmed.length === 0 || trimmed.length > 64) {
    throw new TypeError(`${name} must be a non-empty string up to 64 chars`)
  }
  return trimmed
}

function cleanOptionalId(val, name) {
  if (val === null || val === undefined) return null
  return cleanId(val, name)
}

function readVec3(val, name) {
  if (!Array.isArray(val) || val.length !== 3) {
    throw new TypeError(`${name} must be a 3-element number array`)
  }
  if (!hasOwn(val, 0) || !hasOwn(val, 1) || !hasOwn(val, 2)) {
    throw new TypeError(`${name} must not have sparse holes`)
  }
  const x = val[0]
  const y = val[1]
  const z = val[2]
  if (
    typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x) > MAX_COORD ||
    typeof y !== 'number' || !Number.isFinite(y) || Math.abs(y) > MAX_COORD ||
    typeof z !== 'number' || !Number.isFinite(z) || Math.abs(z) > MAX_COORD
  ) {
    throw new RangeError(`${name} components must be finite numbers within [-1e9, 1e9]`)
  }
  return [x, y, z]
}

function normalizeDir(val, name) {
  const [x, y, z] = readVec3(val, name)
  const len = Math.hypot(x, y, z)
  if (!Number.isFinite(len) || len < 1e-6) {
    throw new RangeError(`${name} must be a non-zero direction vector`)
  }
  return Object.freeze([x / len, y / len, z / len])
}

function cameraRight(lookDir) {
  // Right = normalize(cross(lookDir, [0, 1, 0])) = normalize([-lookDir[2], 0, lookDir[0]]).
  // Keep +X continuous across pitching straight up or down from -Z.
  const rx = -lookDir[2]
  const rz = lookDir[0]
  const len = Math.hypot(rx, rz)
  if (len < 1e-5) {
    return [1, 0, 0]
  }
  return [rx / len, 0, rz / len]
}

function screenAzimuth(aimDir, lookDir, right) {
  const x = aimDir[0] * right[0] + aimDir[1] * right[1] + aimDir[2] * right[2]
  const fwd = aimDir[0] * lookDir[0] + aimDir[1] * lookDir[1] + aimDir[2] * lookDir[2]
  return Math.atan2(x, fwd)
}

function readCandidates(rawList, selfId) {
  if (!Array.isArray(rawList)) {
    throw new TypeError('candidates must be an array')
  }
  if (rawList.length > MAX_CANDIDATES) {
    throw new RangeError(`candidates count exceeds ${MAX_CANDIDATES}`)
  }
  const seen = new Set()
  const out = []
  for (let i = 0; i < rawList.length; i++) {
    if (!hasOwn(rawList, i)) throw new TypeError('candidates must not have sparse holes')
    const item = rawList[i]
    assertObject(item, `candidates[${i}]`)
    const id = cleanId(own(item, 'id', undefined), `candidates[${i}].id`)
    if (seen.has(id)) throw new RangeError(`duplicate candidate id: ${id}`)
    seen.add(id)
    const pos = readVec3(own(item, 'pos', undefined), `candidates[${i}].pos`)
    const outFlag = Boolean(own(item, 'out', false))
    const hidden = Boolean(own(item, 'hidden', false))
    const occluded = Boolean(own(item, 'occluded', false))
    if (id === selfId) continue
    out.push({ id, pos, out: outFlag, hidden, occluded })
  }
  return out
}

function measureTarget(eye, lookDir, cand) {
  const dx = cand.pos[0] - eye[0]
  const dy = cand.pos[1] - eye[1]
  const dz = cand.pos[2] - eye[2]
  const distance = Math.hypot(dx, dy, dz)
  if (!Number.isFinite(distance) || distance < 1e-6) {
    return null
  }
  const ux = dx / distance
  const uy = dy / distance
  const uz = dz / distance
  const dot = Math.max(-1, Math.min(1, ux * lookDir[0] + uy * lookDir[1] + uz * lookDir[2]))
  const angleDeg = Math.acos(dot) * RAD_TO_DEG
  const angleByte = angleDeg <= 1e-12 ? 0 : Math.min(180, Math.ceil(angleDeg - 1e-12))
  const distBand = distance > MAX_SNAP_RANGE
    ? 255
    : Math.min(200, Math.ceil(distance / SNAP_BAND_METERS - 1e-12))
  const score = cone_score(angleByte, distBand)
  return {
    id: cand.id,
    distance,
    angleDeg,
    angleByte,
    distBand,
    score,
    aimDir: Object.freeze([ux, uy, uz]),
    out: cand.out,
    hidden: cand.hidden,
    occluded: cand.occluded,
  }
}

function compareCandidates(a, b) {
  if (b.score !== a.score) return b.score - a.score
  if (a.angleDeg !== b.angleDeg) return a.angleDeg - b.angleDeg
  if (a.distance !== b.distance) return a.distance - b.distance
  return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0)
}

export function makeTargetLock(options = {}) {
  assertObject(options, 'options')
  const rate = assertRate(own(options, 'rate', DEFAULT_RATE), 'options.rate')

  let targetId = null
  let lostTicks = 0
  let lockedAtTick = null
  let lookStartTick = null
  let lookAfterRewind = false
  let lastClockTick = null
  let lastStepTick = null
  let lastLookToLockMs = null

  let lockCount = 0
  let breakCount = 0
  let switchCount = 0
  let totalLookToLockMs = 0
  let maxLookToLockMs = 0

  const syncRewind = (tick) => {
    if (lastClockTick !== null && tick < lastClockTick) {
      if (!(lookAfterRewind && lookStartTick !== null && lookStartTick <= tick)) {
        lookStartTick = null
      }
      lookAfterRewind = false
      lockedAtTick = targetId ? tick : null
      lostTicks = 0
      lastStepTick = tick
    }
    lastClockTick = tick
  }

  const recordLock = (id, tick) => {
    const startTick = lookStartTick !== null && lookStartTick <= tick ? lookStartTick : tick
    const ms = ((tick - startTick) / rate) * 1000
    targetId = id
    lostTicks = 0
    lockedAtTick = tick
    lastStepTick = tick
    lookStartTick = null
    lookAfterRewind = false
    lastLookToLockMs = ms
    lockCount += 1
    totalLookToLockMs += ms
    if (ms > maxLookToLockMs) maxLookToLockMs = ms
    return ms
  }

  // Hook when the player begins turning toward a target; never perturbs active step occlusion tracking.
  function beginLook(tick) {
    const t = assertNonNegInt(tick, 'tick')
    if (lastClockTick !== null && t < lastClockTick) {
      if (!lookAfterRewind || lookStartTick === null || t < lookStartTick) {
        lookStartTick = t
      }
      lookAfterRewind = true
    } else if (lookStartTick === null || t < lookStartTick) {
      lookStartTick = t
      lookAfterRewind = false
    }
  }

  function snap(input) {
    assertObject(input, 'input')
    const eye = readVec3(own(input, 'eye', undefined), 'input.eye')
    const lookDir = normalizeDir(own(input, 'lookDir', undefined), 'input.lookDir')
    const selfId = cleanOptionalId(own(input, 'selfId', null), 'input.selfId')
    const rawTick = own(input, 'tick', undefined)
    const tick = rawTick === undefined
      ? (lastClockTick ?? 0)
      : assertNonNegInt(rawTick, 'input.tick')
    const candidates = readCandidates(own(input, 'candidates', undefined), selfId)

    syncRewind(tick)

    const valid = []
    for (const c of candidates) {
      if (c.out || c.hidden || c.occluded) continue
      const m = measureTarget(eye, lookDir, c)
      if (m && m.score > 0) valid.push(m)
    }
    valid.sort(compareCandidates)

    if (valid.length === 0) {
      return Object.freeze({
        ok: false,
        locked: targetId !== null,
        targetId,
        reason: 'no-target-in-cone',
      })
    }

    const best = valid[0]
    // Idempotent: re-snapping onto the exact visible target already locked refreshes visibility without inflating metrics.
    if (best.id === targetId) {
      lookStartTick = null
      lookAfterRewind = false
      lostTicks = 0
      lastStepTick = tick
      return Object.freeze({
        ok: true,
        alreadyLocked: true,
        locked: true,
        targetId: best.id,
        score: best.score,
        angleDeg: best.angleDeg,
        distance: best.distance,
        aimDir: best.aimDir,
        lookToLockMs: lastLookToLockMs ?? 0,
        lostTicks: 0,
      })
    }

    const lookToLockMs = recordLock(best.id, tick)
    return Object.freeze({
      ok: true,
      alreadyLocked: false,
      locked: true,
      targetId: best.id,
      score: best.score,
      angleDeg: best.angleDeg,
      distance: best.distance,
      aimDir: best.aimDir,
      lookToLockMs,
      lostTicks: 0,
    })
  }

  function switchTarget(input) {
    assertObject(input, 'input')
    const eye = readVec3(own(input, 'eye', undefined), 'input.eye')
    const lookDir = normalizeDir(own(input, 'lookDir', undefined), 'input.lookDir')
    const direction = own(input, 'direction', 'next')
    if (direction !== 'left' && direction !== 'right' && direction !== 'next') {
      throw new RangeError('direction must be "left", "right", or "next"')
    }
    const selfId = cleanOptionalId(own(input, 'selfId', null), 'input.selfId')
    const rawTick = own(input, 'tick', undefined)
    const tick = rawTick === undefined
      ? (lastClockTick ?? 0)
      : assertNonNegInt(rawTick, 'input.tick')
    const candidates = readCandidates(own(input, 'candidates', undefined), selfId)

    syncRewind(tick)

    const valid = []
    let current = null
    for (const c of candidates) {
      if (c.out || c.hidden) continue
      const m = measureTarget(eye, lookDir, c)
      if (!m) continue
      if (m.id === targetId) current = m
      if (!c.occluded && m.score > 0) valid.push(m)
    }

    const others = valid.filter((m) => m.id !== targetId)
    if (others.length === 0) {
      return Object.freeze({
        ok: false,
        locked: targetId !== null,
        targetId,
        reason: 'no-other-target',
      })
    }

    let picked
    if (direction === 'next' || !current) {
      const ring = valid.slice().sort(compareCandidates)
      const curIdx = ring.findIndex((m) => m.id === targetId)
      if (curIdx >= 0) {
        picked = ring[(curIdx + 1) % ring.length]
      } else {
        others.sort(compareCandidates)
        picked = others[0]
      }
    } else {
      const right = cameraRight(lookDir)
      const curAz = screenAzimuth(current.aimDir, lookDir, right)
      const withAz = others.map((m) => ({ m, az: screenAzimuth(m.aimDir, lookDir, right) }))
      if (direction === 'right') {
        const onRight = withAz.filter((x) => x.az > curAz + 1e-6)
        const pool = onRight.length > 0 ? onRight : withAz
        // Nearest to the right (smallest az > curAz), or wrap to leftmost (smallest az overall).
        pool.sort((a, b) => (Math.abs(a.az - b.az) > 1e-6 ? a.az - b.az : compareCandidates(a.m, b.m)))
        picked = pool[0].m
      } else {
        const onLeft = withAz.filter((x) => x.az < curAz - 1e-6)
        const pool = onLeft.length > 0 ? onLeft : withAz
        // Nearest to the left (largest az < curAz), or wrap to rightmost (largest az overall).
        pool.sort((a, b) => (Math.abs(a.az - b.az) > 1e-6 ? b.az - a.az : compareCandidates(a.m, b.m)))
        picked = pool[0].m
      }
    }

    const lookToLockMs = recordLock(picked.id, tick)
    switchCount += 1
    return Object.freeze({
      ok: true,
      locked: true,
      targetId: picked.id,
      score: picked.score,
      angleDeg: picked.angleDeg,
      distance: picked.distance,
      aimDir: picked.aimDir,
      lookToLockMs,
      lostTicks: 0,
    })
  }

  function step(input) {
    assertObject(input, 'input')
    const eye = readVec3(own(input, 'eye', undefined), 'input.eye')
    const lookDir = normalizeDir(own(input, 'lookDir', undefined), 'input.lookDir')
    const selfId = cleanOptionalId(own(input, 'selfId', null), 'input.selfId')
    const rawTick = own(input, 'tick', undefined)
    const tick = assertNonNegInt(
      rawTick === undefined
        ? (lastStepTick !== null ? lastStepTick + 1 : (lastClockTick !== null ? lastClockTick + 1 : 0))
        : rawTick,
      'input.tick',
    )
    const candidates = readCandidates(own(input, 'candidates', undefined), selfId)

    const prevStep = lastStepTick
    const rewound = prevStep !== null && tick < prevStep
    syncRewind(tick)
    const tickStep = rewound || prevStep === null ? 0 : tick - prevStep
    lastStepTick = tick

    if (targetId === null) {
      return Object.freeze({
        locked: false,
        targetId: null,
        angleDeg: null,
        distance: null,
        score: 0,
        aimDir: null,
        lostTicks: 0,
        lookToLockMs: lastLookToLockMs,
        reason: 'unlocked',
      })
    }

    const cand = candidates.find((c) => c.id === targetId)
    if (!cand || cand.out || cand.hidden) {
      const reason = !cand ? 'target-missing' : (cand.out ? 'target-out' : 'target-hidden')
      targetId = null
      lostTicks = 0
      lockedAtTick = null
      breakCount += 1
      return Object.freeze({
        locked: false,
        targetId: null,
        angleDeg: null,
        distance: null,
        score: 0,
        aimDir: null,
        lostTicks: 0,
        lookToLockMs: lastLookToLockMs,
        reason,
      })
    }

    const measured = measureTarget(eye, lookDir, cand)
    if (!measured || measured.distance > MAX_TRACK_RANGE) {
      targetId = null
      lostTicks = 0
      lockedAtTick = null
      breakCount += 1
      return Object.freeze({
        locked: false,
        targetId: null,
        angleDeg: null,
        distance: null,
        score: 0,
        aimDir: null,
        lostTicks: 0,
        lookToLockMs: lastLookToLockMs,
        reason: !measured ? 'target-overlap' : 'out-of-range',
      })
    }

    if (cand.occluded) {
      lostTicks = Math.min(255, lostTicks + tickStep)
    } else {
      lostTicks = 0
    }

    const holds = lock_hold(measured.angleByte, lostTicks) === 1
    if (!holds) {
      const reason = measured.angleByte > 105 ? 'left-cone' : 'occluded-timeout'
      targetId = null
      lostTicks = 0
      lockedAtTick = null
      breakCount += 1
      return Object.freeze({
        locked: false,
        targetId: null,
        angleDeg: measured.angleDeg,
        distance: measured.distance,
        score: 0,
        aimDir: null,
        lostTicks: 0,
        lookToLockMs: lastLookToLockMs,
        reason,
      })
    }

    return Object.freeze({
      locked: true,
      targetId,
      angleDeg: measured.angleDeg,
      distance: measured.distance,
      score: measured.score,
      aimDir: measured.aimDir,
      lostTicks,
      lookToLockMs: lastLookToLockMs,
      reason: 'holding',
    })
  }

  function release() {
    const had = targetId !== null
    targetId = null
    lostTicks = 0
    lockedAtTick = null
    lookStartTick = null
    lookAfterRewind = false
    return had
  }

  function state() {
    return Object.freeze({
      locked: targetId !== null,
      targetId,
      lostTicks,
      lockedAtTick,
      lastTick: lastClockTick,
      lastStepTick,
      lastLookToLockMs,
    })
  }

  function metrics() {
    return Object.freeze({
      locks: lockCount,
      breaks: breakCount,
      switches: switchCount,
      lastLookToLockMs,
      avgLookToLockMs: lockCount > 0 ? totalLookToLockMs / lockCount : 0,
      maxLookToLockMs,
    })
  }

  return Object.freeze({
    beginLook,
    snap,
    switchTarget,
    step,
    release,
    state,
    metrics,
    get targetId() {
      return targetId
    },
    get locked() {
      return targetId !== null
    },
  })
}
