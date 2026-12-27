// Pure deterministic camera angle presets for Breakwater matches.
// Zero Three.js dependency, zero external imports, zero input mutation,
// zero per-frame heap allocations when `out` is reused.
//
// API:
//   composeLens(out, frame, index, aspect, mode)
//     mutates and returns out = { eye: [x, y, z], target: [x, y, z], fov: 41, roll: 0 }
//
// Modes:
//   'side'     - Tracking profile with lead room and visible horizon
//   'overhead' - High establishing shot showing movement + streets
//   'front'    - Reverse-tracking low 3/4 of selected machine with escape flair
//   'lock'     - Hero + intended opponent two-shot with depth of field,
//                tighter for active beam or saber clashes involving that exact pair

export const LENS_MODES = Object.freeze(['side', 'overhead', 'front', 'lock'])

const DEG2RAD = Math.PI / 180
const BASE_FOV = 41
const ASPECT_DEFAULT = 16 / 9
const ASPECT_MIN = 0.45
const ASPECT_MAX = 2.4

const LOCK_RANGE_FULL = 60
const LOCK_RANGE_FADE = 90
const BEAM_RANGE_FULL = 92
const BEAM_RANGE_FADE = 120

// Internal scratch structs overwritten completely on each call (never returned).
const _hero = createMetrics()
const _opp = createMetrics()
const _soloEye = [0, 0, 0]
const _soloTarget = [0, 0, 0]

function createMetrics() {
  return {
    ax: 0, ay: 0, az: 0,
    cx: 0, cy: 0, cz: 0,
    yaw: 0,
    fx: 0, fz: 1,
    rx: -1, rz: 0,
    vx: 0, vy: 0, vz: 0,
    hSpeed: 0,
    feet: 0, fans: 0, road: 1,
    radH: 2.75,
    below: 0.73,
    above: 1.05,
    bank: 0,
    steer: 0,
    isBlue: false,
  }
}

function finite(v, fallback = 0) {
  return Number.isFinite(v) ? v : fallback
}

function clamp(v, lo = 0, hi = 1) {
  if (!Number.isFinite(v)) return lo
  return v < lo ? lo : v > hi ? hi : v
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function smoothStep(edge0, edge1, x) {
  const span = edge1 - edge0
  if (Math.abs(span) < 1e-12) return x >= edge1 ? 1 : 0
  const t = clamp((x - edge0) / span, 0, 1)
  return t * t * (3 - 2 * t)
}

function isActorAlive(a) {
  if (!a || typeof a !== 'object') return false
  if (a.alive === false) return false
  if (Number.isFinite(a.hp) && a.hp <= 0) return false
  return true
}

function hasActiveSaber(a) {
  if (!a || typeof a !== 'object') return false
  if (a.saberOn === true || (Number.isFinite(a.saberOn) && a.saberOn > 0)) return true
  if (Number.isFinite(a.saberLen) && a.saberLen > 0.15) return true
  if (Number.isFinite(a.saberPower) && a.saberPower > 0.15) return true
  return false
}

function isBeamOn(a) {
  if (!a || typeof a !== 'object') return false
  if (a.beamActive === true) return true
  if (Number.isFinite(a.beamActive) && a.beamActive > 0.01) return true
  if (Number.isFinite(a.beamCharge) && a.beamCharge > 0.25) return true
  return false
}

function writeOut(out, ex, ey, ez, tx, ty, tz, fov, roll) {
  const safeRoll = roll === 0 ? 0 : roll
  if (out && typeof out === 'object') {
    if (Array.isArray(out.eye) && out.eye.length >= 3) {
      out.eye[0] = ex === 0 ? 0 : ex
      out.eye[1] = ey === 0 ? 0 : ey
      out.eye[2] = ez === 0 ? 0 : ez
    } else {
      out.eye = [ex === 0 ? 0 : ex, ey === 0 ? 0 : ey, ez === 0 ? 0 : ez]
    }
    if (Array.isArray(out.target) && out.target.length >= 3) {
      out.target[0] = tx === 0 ? 0 : tx
      out.target[1] = ty === 0 ? 0 : ty
      out.target[2] = tz === 0 ? 0 : tz
    } else {
      out.target = [tx === 0 ? 0 : tx, ty === 0 ? 0 : ty, tz === 0 ? 0 : tz]
    }
    out.fov = fov
    out.roll = safeRoll
    return out
  }
  return {
    eye: [ex === 0 ? 0 : ex, ey === 0 ? 0 : ey, ez === 0 ? 0 : ez],
    target: [tx === 0 ? 0 : tx, ty === 0 ? 0 : ty, tz === 0 ? 0 : tz],
    fov,
    roll: safeRoll,
  }
}

// Exact form weights (forms.mjs) + core position (fighting.mjs) + true bounding extents.
// World +Z at yaw 0; forward = (sin(yaw), 0, cos(yaw)), starboard right = (-cos(yaw), 0, sin(yaw)).
function readActorMetrics(a, dst) {
  const ax = finite(a?.x, 0)
  const ay = finite(a?.y, 0)
  const az = finite(a?.z, 0)
  const yaw = finite(a?.yaw, 0)
  const isBlue = a?.id === 1

  const q = clamp(finite(a?.q, 0), -1, 1)
  const unfolded = clamp(finite(a?.unfolded, 0), 0, 1)
  const spread = Math.max(Math.abs(q), unfolded)
  const feet = (spread + q) * 0.5
  const fans = (spread - q) * 0.5
  const road = Math.max(0, 1 - spread)

  // fighting.mjs core(a):
  //   rise = ramp(0.11, 0.87, t + (id === BLUE ? f : 0))
  //   lift = id === BLUE ? -0.349 * f : 0.365 * f
  //   at(a, 0, 0.73 + 2.105 * rise + lift - 0.13 * brace, 0.168 + 0.254 * push)
  const rise = smoothStep(0.11, 0.87, feet + (isBlue ? fans : 0))
  const lift = isBlue ? -0.349 * fans : 0.365 * fans
  const brace = clamp(finite(a?.brace, 0), 0, 1)
  const push = clamp(finite(a?.push, 0), 0, 1)
  const localY = 0.73 + 2.105 * rise + lift - 0.13 * brace
  const localZ = 0.168 + 0.254 * push

  const cy = Math.cos(yaw)
  const sy = Math.sin(yaw)

  dst.ax = ax
  dst.ay = ay
  dst.az = az
  dst.cx = ax + localZ * sy
  dst.cy = ay + localY
  dst.cz = az + localZ * cy
  dst.yaw = yaw
  dst.isBlue = isBlue
  dst.feet = feet
  dst.fans = fans
  dst.road = road

  // Velocity & non-flipping travel heading:
  // Stay anchored to a.yaw when standing or backstepping; blend smoothly toward
  // velocity only when moving forward with positive speed.
  let vx = finite(a?.vx, 0)
  const vy = finite(a?.vy, 0)
  let vz = finite(a?.vz, 0)
  let hSpeed = Math.hypot(vx, vz)
  const rawSpeed = Number.isFinite(a?.speed) ? Math.max(0, a.speed) : hSpeed
  if (hSpeed < 1e-4 && rawSpeed > 1e-4) {
    const dir = Number.isFinite(a?.heading) ? a.heading : yaw
    vx = Math.sin(dir) * rawSpeed
    vz = Math.cos(dir) * rawSpeed
    hSpeed = rawSpeed
  }

  let fx = sy
  let fz = cy
  if (hSpeed > 0.5) {
    const ux = vx / hSpeed
    const uz = vz / hSpeed
    const align = ux * sy + uz * cy
    const blend = smoothStep(1.5, 10.0, hSpeed) * smoothStep(0.05, 0.55, align) * 0.65
    if (blend > 1e-5) {
      const bx = sy + (ux - sy) * blend
      const bz = cy + (uz - cy) * blend
      const bLen = Math.hypot(bx, bz)
      if (bLen > 1e-5) {
        fx = bx / bLen
        fz = bz / bLen
      }
    }
  }

  dst.fx = fx
  dst.fz = fz
  dst.rx = -fz
  dst.rz = fx
  dst.vx = vx
  dst.vy = vy
  dst.vz = vz
  dst.hSpeed = hSpeed

  const bank = Number.isFinite(a?.airRoll) && Math.abs(a.airRoll) > Math.abs(finite(a?.bank, 0))
    ? clamp(a.airRoll, -1.2, 1.2)
    : clamp(finite(a?.bank, 0), -1.2, 1.2)
  const steer = clamp(finite(a?.steer, 0), -1, 1)
  dst.bank = bank
  dst.steer = steer

  // True physical bounds around core (derived from fighting.mjs masses() & fore()).
  const bankLift = Math.abs(Math.sin(bank)) * (isBlue ? 1.85 : 2.55) * fans
  const strideAbove = isBlue ? 1.86 : 2.15
  const wingBelow = isBlue ? 1.85 : 1.12
  const wingAbove = isBlue ? 1.55 : 1.25

  dst.radH = 1.68 * feet + 2.75 * road + 4.15 * fans
  dst.below = localY * feet + 0.73 * road + wingBelow * fans + bankLift * 0.65
  dst.above = strideAbove * feet + 1.05 * road + wingAbove * fans + bankLift * 0.75
}

// Resolve intended opponent slot without assuming actor.id === slot index.
function resolveOpponentIndex(actors, heroIdx) {
  const n = actors.length
  if (n < 2) return -1
  const hero = actors[heroIdx]
  if (!hero || typeof hero !== 'object') return heroIdx === 0 ? 1 : 0

  const ts = hero.targetSlot
  const tsValidSlot = Number.isInteger(ts) && ts >= 0 && ts < n && ts !== heroIdx && actors[ts] && typeof actors[ts] === 'object'
  if (tsValidSlot && isActorAlive(actors[ts]) && (hero.team == null || hero.team !== actors[ts].team)) {
    return ts
  }

  if (n === 2) {
    return 1 - heroIdx
  }

  const heroHasTeam = hero.team !== undefined && hero.team !== null
  const mirrorSlot = (heroIdx + (n >> 1)) % n
  const hx = finite(hero.x, 0)
  const hy = finite(hero.y, 0)
  const hz = finite(hero.z, 0)

  const pickBest = (requireAlive, requireOtherTeam) => {
    let bestIdx = -1
    let bestDist = Infinity
    for (let i = 0; i < n; i++) {
      if (i === heroIdx) continue
      const cand = actors[i]
      if (!cand || typeof cand !== 'object') continue
      if (requireAlive && !isActorAlive(cand)) continue
      if (requireOtherTeam) {
        if (!heroHasTeam || cand.team === undefined || cand.team === null || cand.team === hero.team) continue
      }
      const d = Math.hypot(finite(cand.x, 0) - hx, finite(cand.y, 0) - hy, finite(cand.z, 0) - hz)
      if (d < bestDist - 1e-4 || (Math.abs(d - bestDist) <= 1e-4 && i === mirrorSlot)) {
        bestDist = d
        bestIdx = i
      }
    }
    return bestIdx
  }

  let oppIdx = -1
  if (heroHasTeam) oppIdx = pickBest(true, true)
  if (oppIdx < 0 && heroHasTeam) oppIdx = pickBest(false, true)
  if (oppIdx < 0) oppIdx = pickBest(true, false)
  if (oppIdx < 0 && tsValidSlot) return ts
  if (oppIdx < 0) oppIdx = pickBest(false, false)
  return oppIdx
}

function actorFacingDot(a, b) {
  const dx = finite(b?.x, 0) - finite(a?.x, 0)
  const dz = finite(b?.z, 0) - finite(a?.z, 0)
  const len = Math.hypot(dx, dz)
  if (len < 1e-4) return 1
  const yaw = finite(a?.yaw, 0)
  return (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / len
}

// Mode 'side': tracking profile with lead room, visible horizon, heroic robot size.
function composeSide(out, h, aspect) {
  const narrow = 1 - smoothStep(0.65, 1.30, aspect)
  const wide = smoothStep(1.85, 2.40, aspect)
  const speedFactor = smoothStep(1.0, 38.0, h.hSpeed)

  const fov = BASE_FOV + 4.5 * narrow - 1.5 * wide + 1.8 * speedFactor * (h.road + h.fans)
  const tanV = Math.tan(fov * 0.5 * DEG2RAD)
  const tanH = tanV * aspect

  // Subtle ~6 deg forward cant from pure starboard profile so visor/chest/headlamps read cleanly.
  const sideX = h.rx * 0.9945 + h.fx * 0.1045
  const sideZ = h.rz * 0.9945 + h.fz * 0.1045

  // Lead room into movement (scaled smoothly for narrow phone portrait so tail never clips).
  const baseLead = 0.55 + 1.85 * speedFactor * (0.65 + 0.35 * h.road + 0.25 * h.fans)
  const lead = baseLead * (1 - 0.58 * narrow)

  const ty = h.cy - 0.16 * h.feet + 0.08 * h.road + clamp(h.vy * 0.035, -0.9, 0.9) * h.fans
  const tx = h.cx + h.fx * lead
  const tz = h.cz + h.fz * lead

  // Base distance calibrated so Stride (~4.85 m) occupies ~60-62% screen height in landscape.
  const baseDist = 10.55 * h.feet + 8.6 * h.road + 12.6 * h.fans + 0.9 * speedFactor * (h.road + h.fans)

  // Analytic perspective fit accounting for near-side depth protrusion (e.g. near wingtip)
  // so full wings, car, stride + lead room stay cleanly inside frame across 0.45..2.4.
  const depthPad = 0.85 * h.feet + 1.30 * h.road + 4.15 * h.fans
  const halfH = 1.90 * h.feet + 3.05 * h.road + 3.65 * h.fans + depthPad * 0.11
  const halfV = Math.max(h.below, h.above) + 0.25 * h.road + 0.35 * h.fans
  const fitH = (halfH + lead * 0.96) / (0.82 * tanH) + depthPad
  const fitV = halfV / (0.80 * tanV) + depthPad * 0.75
  const dist = Math.max(baseDist, fitH, fitV)

  const ex = tx + sideX * dist
  const ez = tz + sideZ * dist

  // Gentle eye elevation keeps horizon clearly visible across upper-middle of frame.
  const pitchSlope = 0.06 * h.feet + 0.10 * h.road + 0.08 * h.fans
  const minEy = Math.max(0.9, h.ay + (1.25 * h.road + 1.45 * h.feet + 1.1 * h.fans))
  const ey = Math.max(minEy, ty + dist * pitchSlope)

  return writeOut(out, ex, ey, ez, tx, ty, tz, fov, 0)
}

// Mode 'overhead': high establishing shot showing movement, lead room, and streets.
function composeOverhead(out, h, aspect) {
  const narrow = 1 - smoothStep(0.65, 1.30, aspect)
  const wide = smoothStep(1.85, 2.40, aspect)
  const speedFactor = smoothStep(1.5, 42.0, h.hSpeed)

  const fov = 43 + 4.8 * narrow - 1.5 * wide + 2.5 * speedFactor

  // High diagonal angle (~26 deg rear-right of travel direction, ~52 deg down pitch):
  // avoids 90 deg gimbal lock, shows 3D building facades, movement vector, and cross streets.
  const backX = -h.fx * 0.8988 + h.rx * 0.4384
  const backZ = -h.fz * 0.8988 + h.rz * 0.4384

  const lead = (2.6 + 8.2 * speedFactor) * (1 - 0.32 * narrow)
  const tx = h.cx + h.fx * lead
  const ty = h.cy
  const tz = h.cz + h.fz * lead

  const aspectPull = 1 + 0.34 * narrow
  const hDist = (17.5 * h.feet + 19.5 * h.road + 22.5 * h.fans + 7.5 * speedFactor) * aspectPull
  const elev = (23.5 * h.feet + 25.0 * h.road + 27.5 * h.fans + 9.0 * speedFactor) * aspectPull

  const ex = tx + backX * hDist
  const ey = ty + elev
  const ez = tz + backZ * hDist

  return writeOut(out, ex, ey, ez, tx, ty, tz, fov, 0)
}

// Mode 'front': fast reverse-tracking low 3/4 of hero machine with escape flair.
function composeFront(out, h, aspect) {
  const narrow = 1 - smoothStep(0.65, 1.30, aspect)
  const wide = smoothStep(1.85, 2.40, aspect)
  const speedFactor = smoothStep(1.5, 44.0, h.hSpeed)

  const fov = BASE_FOV + 4.8 * narrow - 1.5 * wide + 3.4 * speedFactor * (0.35 + 0.65 * (h.road + h.fans))
  const tanV = Math.tan(fov * 0.5 * DEG2RAD)
  const tanH = tanV * aspect

  // Heroic 32 deg front-right 3/4 angle: shows nose/visor/headlamps AND sculpted flank.
  const frontX = h.fx * 0.848 + h.rx * 0.5299
  const frontZ = h.fz * 0.848 + h.rz * 0.5299

  // Lead room into movement toward open foreground without pushing hero deeper from lens.
  const lead = (0.45 + 1.05 * speedFactor) * (1 - 0.55 * narrow)
  const tx = h.cx + h.fx * lead
  const tz = h.cz + h.fz * lead
  const ty = h.cy - 0.14 * h.feet + 0.12 * h.road + clamp(h.vy * 0.03, -0.8, 0.8) * h.fans

  // Calibrated for ~60-63% Stride height in landscape; fits full wingspan & car at 0.45..2.4.
  const depthPad = 1.55 * h.feet + 3.00 * h.road + 4.75 * h.fans
  const baseDist = 10.45 * h.feet + 7.8 * h.road + 11.6 * h.fans + 0.6 * speedFactor * (h.road + h.fans)
  const projHalfW = 1.85 * h.feet + 2.45 * h.road + 4.45 * h.fans
  const projHalfH = Math.max(h.below, h.above) + 0.20 * h.road + 0.30 * h.fans
  const fitH = (projHalfW + lead * 0.58) / (0.82 * tanH) + depthPad * 0.85
  const fitV = projHalfH / (0.80 * tanV) + depthPad * 0.65
  const dist = Math.max(baseDist, fitH, fitV)

  // Anchor eye distance from hero core so lead pans cleanly without shrinking hero.
  const ex = h.cx + frontX * dist
  const ez = h.cz + frontZ * dist

  // Low heroic angle: looks slightly upward at Stride (horizon in lower third),
  // sleek low-bumper tracking for Car, slight upward sky framing for Wings.
  const desiredEy =
    h.feet * (ty - 0.095 * dist) +
    h.road * (h.ay + 1.08 + 0.025 * dist) +
    h.fans * (ty - 0.055 * dist)
  const floorEy = h.ay > 4.0 ? Math.max(1.0, h.ay - 1.5) : Math.max(0.95, h.ay + 1.05)
  const ey = Math.max(floorEy, desiredEy)

  // Subtle dynamic bank-matched escape flair during high-speed flight/drift; zero when standing.
  const roll = clamp(-0.040 * (h.fans * h.bank + 0.45 * h.road * h.steer) * speedFactor, -0.045, 0.045)

  return writeOut(out, ex, ey, ez, tx, ty, tz, fov, roll)
}

// Compute solo lock-on camera (hero framed heroically, looking over right shoulder toward opponent).
function computeSoloLock(h, axisX, axisZ, aspect, outEye, outTarget) {
  const narrow = 1 - smoothStep(0.65, 1.30, aspect)
  const wide = smoothStep(1.85, 2.40, aspect)
  const fov = BASE_FOV + 4.5 * narrow - 1.5 * wide
  const tanV = Math.tan(fov * 0.5 * DEG2RAD)
  const tanH = tanV * aspect

  const axisRx = -axisZ
  const axisRz = axisX

  // Over-right-shoulder oblique (~32 deg off -axis toward +axisRight)
  const sideX = axisRx * 0.5299 - axisX * 0.848
  const sideZ = axisRz * 0.5299 - axisZ * 0.848

  const baseDist = 10.6 * h.feet + 9.0 * h.road + 12.6 * h.fans
  const fitH = (h.radH + 0.55) / (0.78 * tanH)
  const fitV = Math.max(h.below, h.above) / (0.78 * tanV)
  const dist = Math.max(baseDist, fitH, fitV)

  const lead = 1.2 * (1 - 0.5 * narrow)
  const tx = h.cx + axisX * lead
  const ty = h.cy - 0.14 * h.feet + 0.1 * h.road
  const tz = h.cz + axisZ * lead

  const ex = h.cx + sideX * dist
  const ez = h.cz + sideZ * dist
  const minEy = Math.max(0.95, h.ay + 1.25)
  const ey = Math.max(minEy, ty + 0.45 + dist * 0.075)

  outEye[0] = ex
  outEye[1] = ey
  outEye[2] = ez
  outTarget[0] = tx
  outTarget[1] = ty
  outTarget[2] = tz
  return fov
}

// Mode 'lock': keep hero and intended opponent BOTH visible when in range,
// with clear depth of field, tighter for beam or saber clashes involving this pair,
// and zero unwanted yaw flips when passing or standing.
function composeLock(out, frame, actors, heroIdx, oppIdx, h, o, aspect) {
  if (oppIdx < 0) {
    const fov = computeSoloLock(h, h.fx, h.fz, aspect, _soloEye, _soloTarget)
    return writeOut(
      out,
      _soloEye[0], _soloEye[1], _soloEye[2],
      _soloTarget[0], _soloTarget[1], _soloTarget[2],
      fov, 0,
    )
  }

  const hero = actors[heroIdx]
  const opp = actors[oppIdx]
  const narrow = 1 - smoothStep(0.65, 1.30, aspect)
  const wide = smoothStep(1.85, 2.40, aspect)

  const dx = o.cx - h.cx
  const dy = o.cy - h.cy
  const dz = o.cz - h.cz
  const g = Math.hypot(dx, dz)
  const dist3D = Math.hypot(dx, dy, dz)

  // Detect beam or saber clashes strictly for our exact pair {heroIdx, oppIdx}.
  // Ignore unrelated clashes and other pairs completely.
  const clash = frame?.neural?.clash || frame?.clash || null
  let neuralPairClash = false
  if (clash && clash.active !== false && clash.phase !== 'EXPLOSION') {
    const hasA = Number.isInteger(clash.aIndex)
    const hasB = Number.isInteger(clash.bIndex)
    if (hasA && hasB) {
      neuralPairClash =
        (clash.aIndex === heroIdx && clash.bIndex === oppIdx) ||
        (clash.aIndex === oppIdx && clash.bIndex === heroIdx)
    } else if (actors.length === 2 && !hasA && !hasB) {
      neuralPairClash = true
    }
  }

  const actorBeamClash =
    isBeamOn(hero) &&
    isBeamOn(opp) &&
    dist3D >= 0.8 &&
    dist3D <= 80 &&
    actorFacingDot(hero, opp) > 0.2 &&
    actorFacingDot(opp, hero) > 0.2
  const beamClash = neuralPairClash || actorBeamClash

  const heroSaber = hasActiveSaber(hero)
  const oppSaber = hasActiveSaber(opp)
  const heroClashVal = finite(hero?.saberClash, 0)
  const oppClashVal = finite(opp?.saberClash, 0)
  const pairSaberSignal =
    dist3D <= 18 &&
    ((heroSaber && oppSaber) ||
      heroClashVal > 0.1 ||
      (oppClashVal > 0.1 && heroSaber))
  const saberClash = !beamClash && pairSaberSignal
    ? smoothStep(18, 11, dist3D) * Math.max(heroSaber && oppSaber ? 1 : 0, clamp(Math.max(heroClashVal, oppClashVal) * 2.5, 0, 1))
    : 0

  const clashWeight = beamClash ? 1 : saberClash

  // In-range factor: full two-shot within range, smooth fade to solo lock-on when very far.
  const rangeFull = beamClash ? BEAM_RANGE_FULL : LOCK_RANGE_FULL
  const rangeFade = beamClash ? BEAM_RANGE_FADE : LOCK_RANGE_FADE
  const inRange = 1 - smoothStep(rangeFull, rangeFade, dist3D)

  // ---------------------------------------------------------------------------
  // Stable non-flipping horizontal pair axis:
  //   - Normally points from hero to opponent (pairDir), smoothly regularized to
  //     hero's heading when nearly coincident (g -> 0).
  //   - During straight-line high-speed passes (head-on joust, race overtake, flyby),
  //     relative velocity v = v_hero - v_opp and impact parameter missDist = |u x v_hat|
  //     are exact constants of motion aligned with u on approach, so using v_hat keeps
  //     camera yaw rock-steady with ZERO 180 deg flip across the entire pass!
  // ---------------------------------------------------------------------------
  let pairX = h.fx
  let pairZ = h.fz
  if (g > 1e-4) {
    pairX = dx / g
    pairZ = dz / g
  }

  // Smoothly regularize near overlap (g < 2.6 m) when roughly forward-aligned,
  // avoiding noise flips when standing together without any branch cut behind hero.
  const closeOverlap = 1 - smoothStep(0.4, 2.6, g)
  if (closeOverlap > 1e-4 && g > 1e-4) {
    const dotH = pairX * h.fx + pairZ * h.fz
    const w = closeOverlap * smoothStep(-0.85, -0.25, dotH)
    if (w > 1e-4) {
      const rx = pairX + (h.fx - pairX) * w
      const rz = pairZ + (h.fz - pairZ) * w
      const rLen = Math.hypot(rx, rz)
      if (rLen > 1e-5) {
        pairX = rx / rLen
        pairZ = rz / rLen
      }
    }
  }

  let axisX = pairX
  let axisZ = pairZ
  let passWeight = 0

  if (!beamClash && saberClash < 0.5) {
    const rvx = h.vx - o.vx
    const rvz = h.vz - o.vz
    const vRel = Math.hypot(rvx, rvz)
    if (vRel > 4.0) {
      const vhx = rvx / vRel
      const vhz = rvz / vRel
      // Impact parameter (closest approach miss distance): invariant along straight passes!
      const signedMiss = dx * vhz - dz * vhx
      const missDist = Math.abs(signedMiss)
      passWeight = smoothStep(4.0, 12.0, vRel) * (1 - smoothStep(6.0, 12.0, missDist)) * clamp(1 - saberClash * 2, 0, 1)
      if (passWeight > 1e-4) {
        if (passWeight >= 0.999) {
          axisX = vhx
          axisZ = vhz
        } else {
          // Inside transition band missDist in [6, 12], pairDir is never antiparallel to v_hat,
          // so signed angle interpolation delta = pairYaw - vYaw is strictly smooth and unit length.
          const vYaw = Math.atan2(vhx, vhz)
          const sinDelta = pairX * vhz - pairZ * vhx
          const cosDelta = pairZ * vhz + pairX * vhx
          const delta = Math.atan2(sinDelta, cosDelta)
          const blendedYaw = vYaw + delta * (1 - passWeight)
          axisX = Math.sin(blendedYaw)
          axisZ = Math.cos(blendedYaw)
        }
      }
    }
  }

  // Solo fallback if far out of range
  if (inRange <= 1e-4) {
    const soloFov = computeSoloLock(h, axisX, axisZ, aspect, _soloEye, _soloTarget)
    return writeOut(
      out,
      _soloEye[0], _soloEye[1], _soloEye[2],
      _soloTarget[0], _soloTarget[1], _soloTarget[2],
      soloFov, 0,
    )
  }

  // Starboard perpendicular to axis (consistent side -> hero left, opp right during duels; no sign flips).
  const perpX = -axisZ
  const perpZ = axisX

  // Oblique depth-of-field angle alpha measured from -axis toward +perp:
  //   Normal lock: ~57 deg landscape (~36 deg portrait so subjects stack cleanly in depth!)
  //   Saber clash: ~67 deg (dramatic tight diagonal blade-to-blade two-shot)
  //   Beam clash:  ~69 deg (dramatic oblique profile spanning full twin beam with tight depth)
  //   Fast pass:   ~78 deg (clean side corridor tracking across entire overtake/joust)
  const closeSpread = 1 - smoothStep(4.5, 16.0, g)
  let alpha = lerp(0.98, 1.10, closeSpread) - 0.36 * narrow
  if (beamClash) {
    alpha = 1.20 - 0.22 * narrow
  } else if (saberClash > 0) {
    alpha = lerp(alpha, 1.16 - 0.28 * narrow, saberClash)
  }
  if (passWeight > 0) {
    alpha = lerp(alpha, 1.36 - 0.24 * narrow, passWeight)
  }

  const sinA = Math.sin(alpha)
  const cosA = Math.cos(alpha)
  const sideX = perpX * sinA - axisX * cosA
  const sideZ = perpZ * sinA - axisZ * cosA

  // FOV: 41 deg base, tighter (38.5 deg) for beam or saber clashes, slight open for wide spans or portrait.
  const wideSpan = smoothStep(34, 72, dist3D)
  let fov = BASE_FOV + 5.0 * wideSpan + 5.2 * narrow - 1.5 * wide
  if (beamClash) {
    fov = 38.5 + 4.5 * smoothStep(44, 88, dist3D) + 4.8 * narrow - 1.2 * wide
  } else if (saberClash > 0) {
    fov = lerp(fov, 38.5 + 4.2 * narrow - 1.2 * wide, saberClash)
  }
  const tanV = Math.tan(fov * 0.5 * DEG2RAD)
  const tanH = tanV * aspect

  // Target projected framing limits: tighter during clashes & portrait so robots stay large.
  const limitX = beamClash ? 0.88 : lerp(0.71 + 0.08 * narrow, 0.86, saberClash)
  const limitY = beamClash ? 0.80 : lerp(0.64 + 0.04 * narrow, 0.78, saberClash)

  // Effective actor half-widths (extra saber reach during saber clash, tighter pad during clashes).
  const padScale = beamClash ? 0.84 : lerp(1.08, 0.90, saberClash)
  const hRadH = h.radH * padScale + 0.20 * saberClash
  const oRadH = o.radH * padScale + 0.20 * saberClash
  const hBelow = h.below * (beamClash ? 0.92 : lerp(1.0, 0.95, saberClash))
  const hAbove = h.above * (beamClash ? 0.92 : lerp(1.0, 0.95, saberClash))
  const oBelow = o.below * (beamClash ? 0.92 : lerp(1.0, 0.95, saberClash))
  const oAbove = o.above * (beamClash ? 0.92 : lerp(1.0, 0.95, saberClash))

  // Optional beam clash knot nudge (strictly bounded so neither fighter nears an edge).
  let hasKnot = false
  let knotX = 0
  let knotY = 0
  let knotZ = 0
  if (neuralPairClash && clash) {
    if (Array.isArray(clash.knotPos) && clash.knotPos.length >= 3) {
      knotX = finite(clash.knotPos[0], (h.cx + o.cx) * 0.5)
      knotY = finite(clash.knotPos[1], (h.cy + o.cy) * 0.5)
      knotZ = finite(clash.knotPos[2], (h.cz + o.cz) * 0.5)
      hasKnot = true
    } else if (clash.knotPos && typeof clash.knotPos === 'object' && Number.isFinite(clash.knotPos.x)) {
      knotX = clash.knotPos.x
      knotY = finite(clash.knotPos.y, (h.cy + o.cy) * 0.5)
      knotZ = finite(clash.knotPos.z, (h.cz + o.cz) * 0.5)
      hasKnot = true
    } else if (Number.isFinite(clash.knotX) && Number.isFinite(clash.knotZ)) {
      knotX = clash.knotX
      knotY = finite(clash.knotY, (h.cy + o.cy) * 0.5)
      knotZ = clash.knotZ
      hasKnot = true
    }
  }

  // Initial analytic guess for perspective-centered two-shot.
  let oppWeightX = beamClash ? 0.49 : lerp(0.42, 0.47, Math.max(saberClash, passWeight))
  const heroAimY = h.cy - 0.16 * h.feet + 0.08 * h.road
  const oppAimY = o.cy - 0.16 * o.feet + 0.08 * o.road
  let ty = lerp(heroAimY, oppAimY, oppWeightX)
  if (hasKnot) {
    ty = lerp(ty, knotY, 0.15)
  }

  const minCenterY = Math.min(heroAimY, oppAimY) - 0.6
  const maxCenterY = Math.max(heroAimY, oppAimY) + 0.6

  const halfSpanH = g * 0.5 * sinA + Math.max(hRadH, oRadH)
  const halfSpanV = Math.abs(o.cy - h.cy) * 0.5 + Math.max(hBelow, hAbove, oBelow, oAbove)
  const depthBias = g * 0.5 * cosA
  const minDist = Math.max(
    beamClash ? 8.2 : lerp(9.4, 8.2, saberClash),
    (hRadH + 2.6) + depthBias * 0.7,
  )

  let dist = Math.max(
    minDist,
    halfSpanH / (limitX * tanH) + depthBias * 0.65,
    halfSpanV / (limitY * tanV) + depthBias * 0.65,
  )

  const elevSlope = beamClash ? 0.075 : lerp(0.085, 0.065, saberClash)
  const elevBase = beamClash ? 0.25 : lerp(0.35, 0.20, saberClash)
  const minActorAy = Math.min(h.ay, o.ay)
  const groundFloor = Math.max(0.95, minActorAy + 1.20)

  let tx = lerp(h.cx, o.cx, oppWeightX)
  let tz = lerp(h.cz, o.cz, oppWeightX)
  if (hasKnot) {
    tx = lerp(tx, knotX, 0.12)
    tz = lerp(tz, knotZ, 0.12)
  }
  let ex = tx + sideX * dist
  let ez = tz + sideZ * dist
  let ey = Math.max(groundFloor, ty + elevBase + dist * elevSlope)

  // Iterative exact 3D perspective fit & projected centering (zero allocations).
  // Minimizes distance so both robots sit as large as possible with balanced margin.
  for (let iter = 0; iter < 6; iter++) {
    tx = lerp(h.cx, o.cx, oppWeightX)
    tz = lerp(h.cz, o.cz, oppWeightX)
    if (hasKnot) {
      tx = lerp(tx, knotX, 0.06)
      tz = lerp(tz, knotZ, 0.06)
    }

    ex = tx + sideX * dist
    ez = tz + sideZ * dist
    ey = Math.max(groundFloor, ty + elevBase + dist * elevSlope)

    let cfx = tx - ex
    let cfy = ty - ey
    let cfz = tz - ez
    const cfLen = Math.hypot(cfx, cfy, cfz) || 1
    cfx /= cfLen
    cfy /= cfLen
    cfz /= cfLen

    let crx = -cfz
    let crz = cfx
    const crLen = Math.hypot(crx, crz) || 1
    crx /= crLen
    crz /= crLen

    const cux = -crz * cfy
    const cuy = crz * cfx - crx * cfz
    const cuz = crx * cfy

    // Project hero
    const hvx = h.cx - ex
    const hvy = h.cy - ey
    const hvz = h.cz - ez
    const hDepth = hvx * cfx + hvy * cfy + hvz * cfz

    // Project opponent
    const ovx = o.cx - ex
    const ovy = o.cy - ey
    const ovz = o.cz - ez
    const oDepth = ovx * cfx + ovy * cfy + ovz * cfz

    const safeMinDepthH = Math.max(3.6, hRadH + 1.8)
    const safeMinDepthO = Math.max(3.6, oRadH + 1.8)
    if (hDepth < safeMinDepthH || oDepth < safeMinDepthO) {
      const deficit = Math.max(safeMinDepthH - hDepth, safeMinDepthO - oDepth)
      dist += Math.max(deficit * 1.25, 2.5)
      continue
    }

    const hLat = hvx * crx + hvz * crz
    const oLat = ovx * crx + ovz * crz
    const hEffD = Math.max(1.8, hDepth - hRadH * 0.30)
    const oEffD = Math.max(1.8, oDepth - oRadH * 0.30)

    const hLeft = (hLat - hRadH) / (hEffD * tanH)
    const hRight = (hLat + hRadH) / (hEffD * tanH)
    const oLeft = (oLat - oRadH) / (oEffD * tanH)
    const oRight = (oLat + oRadH) / (oEffD * tanH)

    // Exact 3D projection of feet/bottom and crown/top for both actors
    const hBotD = Math.max(1.8, hvx * cfx + (hvy - hBelow) * cfy + hvz * cfz)
    const hTopD = Math.max(1.8, hvx * cfx + (hvy + hAbove) * cfy + hvz * cfz)
    const hBotY = (hvx * cux + (hvy - hBelow) * cuy + hvz * cuz) / (hBotD * tanV)
    const hTopY = (hvx * cux + (hvy + hAbove) * cuy + hvz * cuz) / (hTopD * tanV)

    const oBotD = Math.max(1.8, ovx * cfx + (ovy - oBelow) * cfy + ovz * cfz)
    const oTopD = Math.max(1.8, ovx * cfx + (ovy + oAbove) * cfy + ovz * cfz)
    const oBotY = (ovx * cux + (ovy - oBelow) * cuy + ovz * cuz) / (oBotD * tanV)
    const oTopY = (ovx * cux + (ovy + oAbove) * cuy + ovz * cuz) / (oTopD * tanV)

    const minX = Math.min(hLeft, oLeft)
    const maxX = Math.max(hRight, oRight)
    const minY = Math.min(hBotY, oBotY)
    const maxY = Math.max(hTopY, oTopY)

    // Balance screen-left and screen-right margins by shifting target along hero->opp chord
    const chordRight = (o.cx - h.cx) * crx + (o.cz - h.cz) * crz
    if (Math.abs(chordRight) > 0.3) {
      const errX = (minX + maxX) * 0.5
      const shiftWorld = errX * dist * tanH * 0.65
      oppWeightX = clamp(oppWeightX + shiftWorld / chordRight, 0.20, 0.80)
    }

    // Balance vertical headroom & foot clearance
    const errY = (minY + maxY) * 0.5
    ty = clamp(ty + errY * dist * tanV * 0.62, minCenterY, maxCenterY)

    const spanNeedX = Math.max(Math.abs(minX), Math.abs(maxX), (maxX - minX) * 0.5)
    const spanNeedY = Math.max(Math.abs(minY), Math.abs(maxY), (maxY - minY) * 0.5)
    const ratio = Math.max(spanNeedX / limitX, spanNeedY / limitY)

    if (iter >= 2 && Math.abs(ratio - 1) < 0.015 && Math.abs(minX + maxX) < 0.04 && Math.abs(minY + maxY) < 0.04) {
      break
    }

    const stepRatio = ratio > 1 ? Math.min(ratio * 1.01, 1.85) : Math.max(ratio, 0.65)
    dist = Math.max(minDist, dist * stepRatio)
  }

  // Final converged two-shot pose
  tx = lerp(h.cx, o.cx, oppWeightX)
  tz = lerp(h.cz, o.cz, oppWeightX)
  if (hasKnot) {
    tx = lerp(tx, knotX, 0.10)
    tz = lerp(tz, knotZ, 0.10)
  }
  ex = tx + sideX * dist
  ez = tz + sideZ * dist
  ey = Math.max(groundFloor, ty + elevBase + dist * elevSlope)

  // Subtle steady roll only during active beam clash (matching power balance if present)
  let roll = 0
  if (neuralPairClash && clash) {
    const bal = Number.isFinite(clash.powerBalance)
      ? clamp(clash.powerBalance, -1, 1)
      : Number.isFinite(clash.ratio)
        ? clamp((clash.ratio - 0.5) * 2, -1, 1)
        : 0
    roll = clamp(bal * 0.032, -0.04, 0.04)
  }

  // Smooth blend toward solo lock-on when opponent leaves range
  if (inRange < 0.9999) {
    const soloFov = computeSoloLock(h, axisX, axisZ, aspect, _soloEye, _soloTarget)
    ex = lerp(_soloEye[0], ex, inRange)
    ey = lerp(_soloEye[1], ey, inRange)
    ez = lerp(_soloEye[2], ez, inRange)
    tx = lerp(_soloTarget[0], tx, inRange)
    ty = lerp(_soloTarget[1], ty, inRange)
    tz = lerp(_soloTarget[2], tz, inRange)
    fov = lerp(soloFov, fov, inRange)
    roll *= inRange
  }

  return writeOut(out, ex, ey, ez, tx, ty, tz, fov, roll)
}

/**
 * Pure deterministic match camera preset composer.
 * Mutates and returns `out = { eye: [x,y,z], target: [x,y,z], fov, roll }` in metres.
 *
 * Input {object|null} out - Reusable camera output object (mutated in place when provided).
 * Input {object} frame - Current match frame (`{ actors, time, neural?, clash? }`).
 * Input {number} index - Slot index of hero actor in `frame.actors`.
 * Input {number} aspect - Viewport aspect ratio (width / height), clamped to [0.45, 2.4].
 * Input {'side'|'overhead'|'front'|'lock'} mode - Camera angle preset mode.
 */
export function composeLens(out, frame, index = 0, aspect = ASPECT_DEFAULT, mode = 'side', partner = -1) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0
    ? clamp(aspect, ASPECT_MIN, ASPECT_MAX)
    : ASPECT_DEFAULT

  const actors = Array.isArray(frame?.actors) ? frame.actors : null
  if (!actors || actors.length === 0) {
    return writeOut(out, -10.5, 3.2, 0, 0, 2.5, 0, BASE_FOV, 0)
  }

  const heroIdx = Number.isInteger(index) && index >= 0 && index < actors.length ? index : 0
  const hero = actors[heroIdx]
  if (!hero || typeof hero !== 'object') {
    return writeOut(out, -10.5, 3.2, 0, 0, 2.5, 0, BASE_FOV, 0)
  }

  readActorMetrics(hero, _hero)

  switch (mode) {
    case 'overhead':
      return composeOverhead(out, _hero, safeAspect)
    case 'front':
      return composeFront(out, _hero, safeAspect)
    case 'lock': {
      const oppIdx = Number.isInteger(partner) && partner !== heroIdx && actors[partner] &&
         (hero.team == null || hero.team !== actors[partner].team) ? partner : resolveOpponentIndex(actors, heroIdx)
      if (oppIdx >= 0) readActorMetrics(actors[oppIdx], _opp)
      return composeLock(out, frame, actors, heroIdx, oppIdx, _hero, _opp, safeAspect)
    }
    case 'side':
    default:
      return composeSide(out, _hero, safeAspect)
  }
}
