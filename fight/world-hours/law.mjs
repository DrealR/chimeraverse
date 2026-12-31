// Each of the four worlds keeps its own hour via sky_.turn (fight/turnback.mjs) and outdoors sunForWorld.
//   spark      (0): golden evening  (+12.4 deg, turn  0.00 rad — untouched Harbor baseline)
//   lantern    (1): starry night    (-9.1 deg,  turn +0.21 rad — sun set, stars & lantern glow)
//   bell       (2): crisp high noon (+62.1 deg, turn -0.75 rad — overhead white-gold sun & blue sky)
//   breakwater (3): fiery red dawn  (+1.5 deg,  turn -2.55 rad — opposite horizon sunrise & long shadows)
//
// Pass ?worldHours=0 in the URL (or { enabled: false }) to return all four towns to the unturned baseline.
import { world_hour, turn_compose } from './laws.mjs'
import { heartTurned, sky } from '../turnback.mjs'
import { heart } from '../voyage.mjs'

export const WORLD_IDS = Object.freeze({ spark: 0, lantern: 1, bell: 2, breakwater: 3 })
export const HOUR_TURNS = Object.freeze([0, 0.21, -0.75, -2.55])
export const HOUR_NAMES = Object.freeze(['evening', 'night', 'noon', 'red dawn'])

const clamp01 = (x) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0)
const smooth = (t) => { const k = clamp01(t); return k * k * (3 - 2 * k) }

export function worldHoursEnabled(search = globalThis.location?.search ?? '') {
  return !/[?&]worldHours=0\b/.test(String(search))
}

export function worldIdFor(key) {
  if (typeof key === 'string') {
    const id = WORLD_IDS[key.toLowerCase()]
    return id === undefined ? 0 : id
  }
  if (Number.isInteger(key) && key >= 0 && key <= 3) return key
  return 0
}

export function hourSlot(key, { enabled = worldHoursEnabled(), inSpace = false } = {}) {
  const flags = (enabled ? 1 : 0) | (inSpace ? 2 : 0)
  return world_hour(worldIdFor(key), flags)
}

export function hourTurn(key, opts) {
  return HOUR_TURNS[hourSlot(key, opts)]
}

export function hourName(key, opts) {
  return HOUR_NAMES[hourSlot(key, opts)]
}

// Where the star stands over this world for its fixed hour, matching fight/view.mjs:heartTurned.
export function sunForWorld(world, key, opts = {}) {
  const { heartRef = heart, turnFn = heartTurned, ...rest } = opts
  const top = world?.top
  if (!top) return [0, 1, 0]
  const a = hourTurn(key ?? world?.key, rest)
  if (!a) return [heartRef.at[0] - top[0], heartRef.at[1] - top[1], heartRef.at[2] - top[2]]
  const turned = turnFn(heartRef, top, world.at, a)
  return [turned.at[0] - top[0], turned.at[1] - top[1], turned.at[2] - top[2]]
}

// Smooth C1 blend between two world hours during an interplanetary voyage (u in [0, 1]):
// eases to 0 in deep space so the Super Atom never snaps mid-flight.
export function blendTurn(fromKey, toKey, u, opts = {}) {
  const enabled = opts.enabled ?? worldHoursEnabled()
  if (!enabled) return 0
  const a0 = hourTurn(fromKey, { enabled: true, inSpace: false })
  const a1 = hourTurn(toKey, { enabled: true, inSpace: false })
  const t = clamp01(u)
  if (t <= 0.35) return a0 * (1 - smooth(t / 0.35))
  if (t >= 0.65) return a1 * smooth((t - 0.65) / 0.35)
  return 0
}

export function applyWorldHour(key, { inSpace = false, turning = false, voyage = null, enabled = worldHoursEnabled(), skyRef = sky } = {}) {
  if (!skyRef) return 0
  if (voyage) {
    const code = hourSlot(voyage.to, { enabled, inSpace: false })
    const action = turn_compose(code, turning ? 1 : 2)
    const base = enabled ? blendTurn(voyage.from, voyage.to, voyage.u, { enabled }) : 0
    skyRef.base = base
    if (action !== 2) skyRef.turn = base
    return base
  }
  const code = hourSlot(key, { enabled, inSpace })
  const action = turn_compose(code, turning ? 1 : 0)
  const base = action === 0 ? 0 : HOUR_TURNS[code]
  skyRef.base = base
  if (action !== 2) skyRef.turn = base
  return base
}

export function restoreWorldHour(skyRef = sky) {
  if (!skyRef) return 0
  const action = turn_compose(0, 3)
  skyRef.base = action
  skyRef.turn = action
  return action
}
