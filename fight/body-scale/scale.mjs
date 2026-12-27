// Conserved-matter body scaling: grow giant or shrink tiny while keeping the same matter.
//
// Rules:
//   1. Scale spans 0.05x (byte 1, tiny) through 1.00x (byte 20, natural) to 10.00x (byte 200, giant).
//   2. Matter is conserved: total body mass stays constant across scales.
//      - Tiny: feather-light footsteps, fast agility/turn, tight hitbox, dense high-pressure punches.
//      - Giant: wide reach and sweeping knockback, deliberate turn/gait, heavy street-shaking steps.
//   3. Ceilings always hold: growing stops cleanly at ceiling clearance, moving ceilings compress safely
//      (including sealed spaces < 0.05x down to 0.05x), and desired scale persists across temporary doorways.
//   4. Light cost is conservative & path-independent (scale_light_cost): relaxing toward 1.0x is always free,
//      pushing away from 1.0x uses strictly additive distortion watermarks that never drop from external ceiling squishing.
//   5. Downed or knocked-out bodies settle passively toward 1.0x within clearance with 0 combat outwardPush.
//
// Pure law: no DOM, no clock, no I/O. Every step is deterministic and replayable.

import { scale_clearance_cap, scale_light_cost, scale_strike_factor } from './rattle/laws.mjs'

export const MIN_SCALE_BYTE = 1
export const NATURAL_SCALE_BYTE = 20
export const MAX_SCALE_BYTE = 200
export const SCALE_STEP = 0.05
export const MIN_SCALE = MIN_SCALE_BYTE * SCALE_STEP // 0.05
export const NATURAL_SCALE = NATURAL_SCALE_BYTE * SCALE_STEP // 1.00
export const MAX_SCALE = MAX_SCALE_BYTE * SCALE_STEP // 10.00

export const DEFAULT_BASE = Object.freeze({
  height: 1.8, // m
  radius: 0.35, // m
  reach: 1.1, // m
  mass: 75, // kg (conserved across all scales)
  speed: 12, // m/s
  turnRate: 6.0, // rad/s
})

export const DEFAULT_TRANSITION_RATE = 4.0 // scale-units per second (smooth, no zero-frame teleport clipping)
export const MAX_FORCE_INPUT = 1e100
const MIN_BASE_METRIC = 1e-6
const MAX_BASE_METRIC = 1e100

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

function assertNonNegFinite(val, name) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
    throw new RangeError(`${name} must be a finite non-negative number`)
  }
  return val
}

function assertPosFinite(val, name, max = Number.POSITIVE_INFINITY, min = 0) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0 || val < min || val > max) {
    throw new RangeError(`${name} must be a finite positive number`)
  }
  return val
}

function normalizeBase(rawBase) {
  if (rawBase === undefined) return DEFAULT_BASE
  assertObject(rawBase, 'base')
  return Object.freeze({
    height: assertPosFinite(own(rawBase, 'height', DEFAULT_BASE.height), 'base.height', MAX_BASE_METRIC, MIN_BASE_METRIC),
    radius: assertPosFinite(own(rawBase, 'radius', DEFAULT_BASE.radius), 'base.radius', MAX_BASE_METRIC, MIN_BASE_METRIC),
    reach: assertPosFinite(own(rawBase, 'reach', DEFAULT_BASE.reach), 'base.reach', MAX_BASE_METRIC, MIN_BASE_METRIC),
    mass: assertPosFinite(own(rawBase, 'mass', DEFAULT_BASE.mass), 'base.mass', MAX_BASE_METRIC, MIN_BASE_METRIC),
    speed: assertPosFinite(own(rawBase, 'speed', DEFAULT_BASE.speed), 'base.speed', MAX_BASE_METRIC, MIN_BASE_METRIC),
    turnRate: assertPosFinite(own(rawBase, 'turnRate', DEFAULT_BASE.turnRate), 'base.turnRate', MAX_BASE_METRIC, MIN_BASE_METRIC),
  })
}

// Exact decimal-scaled dimension for quantized bytes (`bh * (byte * 5) / 100`) to avoid binary 0.05 rounding overshoot.
function exactScaledDim(baseDim, scale, byte) {
  if (Math.abs(scale - byteToScale(byte)) <= 1e-12) {
    return (baseDim * (byte * 5)) / 100
  }
  return baseDim * scale
}

// Quantizes a continuous scale in [0.05, 10.00] to the nearest Rattle byte in 1..200.
export function scaleToByte(scale) {
  const s = assertPosFinite(scale, 'scale')
  if (s < MIN_SCALE || s > MAX_SCALE) {
    throw new RangeError(`scale must be within [${MIN_SCALE}, ${MAX_SCALE}]`)
  }
  return Math.max(MIN_SCALE_BYTE, Math.min(MAX_SCALE_BYTE, Math.round(s / SCALE_STEP)))
}

export function byteToScale(byte) {
  if (typeof byte !== 'number' || !Number.isInteger(byte) || byte < MIN_SCALE_BYTE || byte > MAX_SCALE_BYTE) {
    throw new RangeError(`scale byte must be an integer in ${MIN_SCALE_BYTE}..${MAX_SCALE_BYTE}`)
  }
  return Number((byte * SCALE_STEP).toFixed(2))
}

// Converts ceiling clearance in meters into the Rattle ceiling byte (0 = sealed, 1..200 = capped, 255 = open sky).
// Strictly guarantees exactScaledDim(baseHeight, byteToScale(b), b) <= ceilingHeight for every b in 1..200.
export function clearanceToByte(ceilingHeight, baseHeight = DEFAULT_BASE.height) {
  const bh = assertPosFinite(baseHeight, 'baseHeight', MAX_BASE_METRIC, MIN_BASE_METRIC)
  if (ceilingHeight === undefined || ceilingHeight === null || ceilingHeight === Infinity) {
    return 255
  }
  const ch = assertNonNegFinite(ceilingHeight, 'ceilingHeight')
  const exactMax = (bh * (MAX_SCALE_BYTE * 5)) / 100
  if (ch > exactMax) return 255
  let rawByte = Math.min(MAX_SCALE_BYTE, Math.floor((ch / bh) / SCALE_STEP))
  while (rawByte < MAX_SCALE_BYTE && (bh * ((rawByte + 1) * 5)) / 100 <= ch) {
    rawByte += 1
  }
  while (rawByte > 0 && (bh * (rawByte * 5)) / 100 > ch) {
    rawByte -= 1
  }
  return rawByte
}

// Conservative baseline byte rounding TOWARD natural 20 (floor above 20, ceil below 20)
// so sub-0.05 continuous jitter can never bypass light cost.
function conservativeFromByte(currentScale, sideByte) {
  if (sideByte > NATURAL_SCALE_BYTE) {
    return Math.max(MIN_SCALE_BYTE, Math.min(MAX_SCALE_BYTE, Math.floor(currentScale / SCALE_STEP + 1e-12)))
  }
  if (sideByte < NATURAL_SCALE_BYTE) {
    return Math.max(MIN_SCALE_BYTE, Math.min(MAX_SCALE_BYTE, Math.ceil(currentScale / SCALE_STEP - 1e-12)))
  }
  return scaleToByte(currentScale)
}

// Pure physical profile for a body at continuous `scale`, conserving total mass `base.mass`.
export function bodyProfile(scale, rawBase) {
  const base = normalizeBase(rawBase)
  const byte = scaleToByte(scale)
  const s = scale

  const height = exactScaledDim(base.height, s, byte)
  const radius = exactScaledDim(base.radius, s, byte)
  const reach = exactScaledDim(base.reach, s, byte)
  const mass = base.mass // conserved across all scales
  const volumeRatio = s * s * s
  const relativeDensity = 1 / volumeRatio

  const densePunchFactor = scale_strike_factor(byte, 0) / 100
  const sweepWeightFactor = scale_strike_factor(byte, 1) / 100

  // Small bodies are agile and quick to turn; giant bodies are deliberate with long strides.
  const agility = Math.min(2.5, Math.max(0.35, 1 / Math.sqrt(s)))
  const turnRate = base.turnRate * agility
  const speedScale = Math.min(1.6, Math.max(0.65, Math.pow(s, 0.18)))
  const speed = base.speed * speedScale

  // Giant steps (strictly above natural scale byte 20) send a tremor into the street; natural & small leave it intact.
  const stepTremor = byte > NATURAL_SCALE_BYTE
    ? Math.min(1, Math.max(0, (s - 1) / (MAX_SCALE - 1))) * sweepWeightFactor
    : 0
  const footWeightRatio = sweepWeightFactor

  return Object.freeze({
    scale: s,
    scaleByte: byte,
    height,
    radius,
    reach,
    mass,
    relativeDensity,
    agility,
    turnRate,
    speedScale,
    speed,
    densePunchFactor,
    sweepWeightFactor,
    footWeightRatio,
    stepTremor,
  })
}

export function makeBodyScale(options = {}) {
  assertObject(options, 'options')
  const base = normalizeBase(own(options, 'base', undefined))
  const transitionRate = assertPosFinite(own(options, 'transitionRate', DEFAULT_TRANSITION_RATE), 'options.transitionRate', MAX_BASE_METRIC, MIN_BASE_METRIC)
  const initialScale = own(options, 'initialScale', NATURAL_SCALE)
  const initialByte = scaleToByte(initialScale)

  let currentScale = byteToScale(initialByte)
  let desiredByte = initialByte
  let effectiveTargetByte = initialByte
  let lightSpentTotal = 0
  let shiftCount = 0

  // Conservative distortion watermarks: relax ONLY with voluntary relaxation, NEVER from external ceiling squishing.
  let fundedTinyByte = Math.min(NATURAL_SCALE_BYTE, initialByte)
  let fundedGiantByte = Math.max(NATURAL_SCALE_BYTE, initialByte)
  let growPushFrontier = Math.max(NATURAL_SCALE, currentScale)

  const relaxWatermarks = () => {
    const voluntaryTinyFloor = Math.min(NATURAL_SCALE_BYTE, desiredByte)
    const curTinyByte = Math.min(NATURAL_SCALE_BYTE, conservativeFromByte(currentScale, MIN_SCALE_BYTE))
    fundedTinyByte = Math.min(NATURAL_SCALE_BYTE, Math.max(fundedTinyByte, Math.min(voluntaryTinyFloor, curTinyByte)))

    const voluntaryGiantCeil = Math.max(NATURAL_SCALE_BYTE, desiredByte)
    const curGiantByte = Math.max(NATURAL_SCALE_BYTE, conservativeFromByte(currentScale, MAX_SCALE_BYTE))
    fundedGiantByte = Math.max(NATURAL_SCALE_BYTE, Math.min(fundedGiantByte, Math.max(voluntaryGiantCeil, curGiantByte)))

    const voluntaryGrowScale = Math.max(NATURAL_SCALE, currentScale, byteToScale(desiredByte))
    growPushFrontier = Math.max(NATURAL_SCALE, Math.min(growPushFrontier, voluntaryGrowScale))
  }

  function requestScale(opts) {
    assertObject(opts, 'opts')
    const rawTarget = own(opts, 'targetScale', undefined)
    const reqByte = scaleToByte(rawTarget)
    const availableLight = assertNonNegFinite(own(opts, 'availableLight', 0), 'opts.availableLight')
    const ceilingHeight = own(opts, 'ceilingHeight', undefined)
    const out = Boolean(own(opts, 'out', false))
    const down = assertNonNegFinite(own(opts, 'down', 0), 'opts.down')

    if (out || down > 0) {
      return Object.freeze({ ok: false, reason: 'downed' })
    }

    const ceilingByte = clearanceToByte(ceilingHeight, base.height)
    const cappedByte = scale_clearance_cap(reqByte, ceilingByte)
    if (cappedByte === 0) {
      return Object.freeze({ ok: false, reason: 'no-clearance', ceilingByte })
    }

    relaxWatermarks()

    // Separate intended desiredByte from transient ceiling clearance:
    // - Natural 1.0x (20) is always desired as 20 and always costs 0 light.
    // - Giant requests (>20) preserve already-funded desiredByte across doorways while capping new growth to clearance.
    // - Tiny requests (<20) keep desiredByte = reqByte (never overcharged by a low ceiling).
    let nextDesiredByte
    if (reqByte === NATURAL_SCALE_BYTE) {
      nextDesiredByte = NATURAL_SCALE_BYTE
    } else if (reqByte > NATURAL_SCALE_BYTE) {
      nextDesiredByte = Math.max(NATURAL_SCALE_BYTE, cappedByte, Math.min(desiredByte, reqByte))
    } else {
      nextDesiredByte = reqByte
    }

    const nextEffectiveByte = scale_clearance_cap(nextDesiredByte, ceilingByte)
    const clippedByCeiling = nextEffectiveByte < reqByte

    // Idempotent: re-requesting the same desiredByte spends 0 additional light while updating effective clearance target.
    if (nextDesiredByte === desiredByte) {
      effectiveTargetByte = nextEffectiveByte
      return Object.freeze({
        ok: true,
        fromScale: currentScale,
        requestedScale: byteToScale(reqByte),
        targetScale: byteToScale(nextEffectiveByte),
        targetByte: nextEffectiveByte,
        desiredScale: byteToScale(nextDesiredByte),
        desiredByte: nextDesiredByte,
        clippedByCeiling,
        costLight: 0,
        remainingLight: availableLight === 0 ? 0 : availableLight,
      })
    }

    let chargeFromByte
    if (nextDesiredByte > NATURAL_SCALE_BYTE) {
      chargeFromByte = fundedGiantByte
    } else if (nextDesiredByte < NATURAL_SCALE_BYTE) {
      chargeFromByte = fundedTinyByte
    } else {
      chargeFromByte = scaleToByte(currentScale)
    }

    const costLight = scale_light_cost(chargeFromByte, nextDesiredByte)
    if (availableLight < costLight) {
      return Object.freeze({
        ok: false,
        reason: 'insufficient-light',
        costLight,
        cappedScale: byteToScale(nextEffectiveByte),
      })
    }

    desiredByte = nextDesiredByte
    effectiveTargetByte = nextEffectiveByte

    if (nextDesiredByte > fundedGiantByte) fundedGiantByte = nextDesiredByte
    if (nextDesiredByte < fundedTinyByte) fundedTinyByte = nextDesiredByte
    relaxWatermarks()

    lightSpentTotal += costLight
    shiftCount += 1

    const remaining = availableLight - costLight
    return Object.freeze({
      ok: true,
      fromScale: currentScale,
      requestedScale: byteToScale(reqByte),
      targetScale: byteToScale(nextEffectiveByte),
      targetByte: nextEffectiveByte,
      desiredScale: byteToScale(nextDesiredByte),
      desiredByte: nextDesiredByte,
      clippedByCeiling,
      costLight,
      remainingLight: remaining === 0 ? 0 : remaining,
    })
  }

  function step(input) {
    assertObject(input, 'input')
    const dt = assertNonNegFinite(own(input, 'dt', 0), 'input.dt')
    const ceilingHeight = own(input, 'ceilingHeight', undefined)
    const out = Boolean(own(input, 'out', false))
    const down = assertNonNegFinite(own(input, 'down', 0), 'input.down')
    const walking = Boolean(own(input, 'walking', false))

    const passiveDown = out || down > 0
    if (passiveDown) {
      desiredByte = NATURAL_SCALE_BYTE
    }

    const ceilingByte = clearanceToByte(ceilingHeight, base.height)
    const sealedCeiling = ceilingByte === 0

    // Compute the transient clearance-safe goal without erasing the player's desiredByte.
    const goalByte = sealedCeiling ? MIN_SCALE_BYTE : scale_clearance_cap(desiredByte, ceilingByte)
    effectiveTargetByte = goalByte
    const goalScale = byteToScale(goalByte)

    const prevScale = currentScale
    if (dt > 0 && currentScale !== goalScale) {
      const maxDelta = transitionRate * dt
      const diff = goalScale - currentScale
      if (Math.abs(diff) <= maxDelta) {
        currentScale = goalScale
      } else {
        currentScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, currentScale + Math.sign(diff) * maxDelta))
      }
    }

    // Immediate ceiling safety clamp: never leave a body taller than a lowered or sealed ceiling.
    if (sealedCeiling) {
      currentScale = MIN_SCALE
    } else if (ceilingByte <= MAX_SCALE_BYTE) {
      const ceilingScale = byteToScale(ceilingByte)
      if (currentScale > ceilingScale) {
        currentScale = ceilingScale
      }
    }

    const profile = bodyProfile(currentScale, base)
    const growing = currentScale > prevScale
    const shrinking = currentScale < prevScale

    // Frame-rate invariant trapezoid outwardPush ONLY on active growth past growPushFrontier (>= 1.0x).
    let outwardPush = 0
    if (!passiveDown && growing && currentScale > growPushFrontier) {
      const pushFrom = Math.max(prevScale, growPushFrontier)
      const pushDelta = currentScale - pushFrom
      const sweepStart = scale_strike_factor(scaleToByte(pushFrom), 1) / 100
      const sweepEnd = profile.sweepWeightFactor
      outwardPush = pushDelta * ((sweepStart + sweepEnd) / 2)
      growPushFrontier = currentScale
    }

    relaxWatermarks()

    // Frame-rate invariant street impulse: strictly 0 when dt === 0 or not walking.
    const streetStepImpulse = walking && dt > 0
      ? profile.stepTremor * base.mass * profile.speedScale * dt
      : 0

    return Object.freeze({
      profile,
      targetScale: goalScale,
      targetByte: goalByte,
      desiredScale: byteToScale(desiredByte),
      desiredByte,
      sealedCeiling,
      shifting: Math.abs(currentScale - goalScale) > 1e-9,
      growing,
      shrinking,
      outwardPush,
      streetStepImpulse,
    })
  }

  function strikeImpact(baseForce, mode = 'punch') {
    const baseVal = assertPosFinite(baseForce, 'baseForce', MAX_FORCE_INPUT)
    if (mode !== 'punch' && mode !== 'sweep' && mode !== 'stomp') {
      throw new RangeError('mode must be "punch", "sweep", or "stomp"')
    }
    const byte = scaleToByte(currentScale)
    const kind = mode === 'punch' ? 0 : 1
    const factor = scale_strike_factor(byte, kind) / 100
    const totalForce = baseVal * factor
    if (!Number.isFinite(totalForce)) {
      throw new RangeError('strike impact overflowed finite force')
    }
    const profile = bodyProfile(currentScale, base)
    return Object.freeze({
      mode,
      scale: profile.scale,
      scaleByte: byte,
      baseForce: baseVal,
      factor,
      totalForce,
      reach: profile.reach,
      radius: mode === 'punch' ? profile.radius : profile.reach,
      craterPulse: mode === 'stomp' ? profile.stepTremor : 0,
    })
  }

  function state() {
    const profile = bodyProfile(currentScale, base)
    const targetScale = byteToScale(effectiveTargetByte)
    return Object.freeze({
      profile,
      targetScale,
      targetByte: effectiveTargetByte,
      desiredScale: byteToScale(desiredByte),
      desiredByte,
      shifting: Math.abs(currentScale - targetScale) > 1e-9,
      lightSpentTotal,
      shiftCount,
    })
  }

  function reset() {
    currentScale = byteToScale(initialByte)
    desiredByte = initialByte
    effectiveTargetByte = initialByte
    lightSpentTotal = 0
    shiftCount = 0
    fundedTinyByte = Math.min(NATURAL_SCALE_BYTE, initialByte)
    fundedGiantByte = Math.max(NATURAL_SCALE_BYTE, initialByte)
    growPushFrontier = Math.max(NATURAL_SCALE, currentScale)
  }

  return Object.freeze({
    requestScale,
    step,
    strikeImpact,
    state,
    reset,
    get scale() {
      return currentScale
    },
    get targetScale() {
      return byteToScale(effectiveTargetByte)
    },
    get desiredScale() {
      return byteToScale(desiredByte)
    },
  })
}
