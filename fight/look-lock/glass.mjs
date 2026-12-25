// One-button Looking Glass: zoom in and read who is there, how strong, where they are going,
// and what is happening — strictly from visible world state, never altering fight physics or reading hidden inputs.
//
// Rules:
//   1. Zoom spans integer levels 1..8 (field of view narrows from 60 deg at 1x down to 7.5 deg at 8x).
//   2. Compiled glass_detail(zoom, dist_band) governs visibility tiers cleanly (10 m per band):
//      - Tier 1 (<= zoom * 300 m): who, kind, position, heading, speed, distance, bearing.
//      - Tier 2 (<= zoom * 200 m): + strength (power), live activity, approach direction.
//      - Tier 3 (<= zoom * 100 m): + close-up visible world state (light, scale, active target, gathering move).
//   3. Never reveals private button inputs or hidden/off-world secrets; purely observational.
//   4. Detects activity hotspots strictly across in-lens active entities within HOTSPOT_RADIUS (80 m).
//
// Pure law: no DOM, no clock, no I/O. Every scan is deterministic and replayable.

import { glass_detail } from './rattle/laws.mjs'

export const MIN_ZOOM = 1
export const MAX_ZOOM = 8
export const BASE_FOV_DEG = 60
export const GLASS_BAND_METERS = 10 // 10 m per band -> 1x sees 300 m, 8x sees 2400 m
export const HOTSPOT_RADIUS = 80
export const MAX_ENTITIES = 512

const RAD_TO_DEG = 180 / Math.PI
const MAX_COORD = 1e9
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

function assertZoom(val, name) {
  if (typeof val !== 'number' || !Number.isInteger(val) || val < MIN_ZOOM || val > MAX_ZOOM) {
    throw new RangeError(`${name} must be an integer in ${MIN_ZOOM}..${MAX_ZOOM}`)
  }
  return val
}

function assertNonNegFinite(val, name) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
    throw new RangeError(`${name} must be a finite non-negative number`)
  }
  return val
}

function readVec3(val, name, fallback) {
  if (val === undefined && fallback !== undefined) return [fallback[0], fallback[1], fallback[2]]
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

function cleanLabel(val, fallback, maxLen, name) {
  if (val === undefined || val === null) {
    return typeof fallback === 'string' && fallback.length > maxLen ? fallback.slice(0, maxLen) : fallback
  }
  if (typeof val !== 'string') throw new TypeError(`${name} must be a string`)
  if (UNSAFE_LABEL_RE.test(val)) {
    throw new RangeError(`${name} must not contain control or format characters`)
  }
  const trimmed = val.trim()
  if (trimmed.length === 0) {
    return typeof fallback === 'string' && fallback.length > maxLen ? fallback.slice(0, maxLen) : fallback
  }
  if (trimmed.length > maxLen) throw new RangeError(`${name} exceeds ${maxLen} characters`)
  return trimmed
}

function cleanOptionalId(val, name) {
  if (val === null || val === undefined) return null
  const id = cleanLabel(val, '', 64, name)
  if (!id) throw new TypeError(`${name} must be a non-empty string`)
  return id
}

function readEntities(rawList, selfId) {
  if (!Array.isArray(rawList)) {
    throw new TypeError('entities must be an array')
  }
  if (rawList.length > MAX_ENTITIES) {
    throw new RangeError(`entities count exceeds ${MAX_ENTITIES}`)
  }
  const seen = new Set()
  const out = []
  for (let i = 0; i < rawList.length; i++) {
    if (!hasOwn(rawList, i)) throw new TypeError('entities must not have sparse holes')
    const e = rawList[i]
    assertObject(e, `entities[${i}]`)
    const id = cleanLabel(own(e, 'id', undefined), '', 64, `entities[${i}].id`)
    if (!id) throw new TypeError(`entities[${i}].id must be a non-empty string`)
    if (seen.has(id)) throw new RangeError(`duplicate entity id: ${id}`)
    seen.add(id)

    const pos = readVec3(own(e, 'pos', undefined), `entities[${i}].pos`)
    const vel = readVec3(own(e, 'vel', undefined), `entities[${i}].vel`, [0, 0, 0])
    const name = cleanLabel(own(e, 'name', id), id, 64, `entities[${i}].name`)
    const kind = cleanLabel(own(e, 'kind', 'fighter'), 'fighter', 24, `entities[${i}].kind`)
    const activity = cleanLabel(own(e, 'activity', 'idle'), 'idle', 32, `entities[${i}].activity`)
    const power = assertNonNegFinite(own(e, 'power', 0), `entities[${i}].power`)
    const light = assertNonNegFinite(own(e, 'light', 0), `entities[${i}].light`)
    const scaleRaw = own(e, 'scale', 1)
    if (typeof scaleRaw !== 'number' || !Number.isFinite(scaleRaw) || scaleRaw <= 0) {
      throw new RangeError(`entities[${i}].scale must be a finite positive number`)
    }
    const targetRaw = own(e, 'targetId', null)
    const targetId = targetRaw === null ? null : cleanLabel(targetRaw, null, 64, `entities[${i}].targetId`)
    const gatheringMove = cleanLabel(own(e, 'gatheringMove', null), null, 48, `entities[${i}].gatheringMove`)
    const hidden = Boolean(own(e, 'hidden', false))
    const occluded = Boolean(own(e, 'occluded', false))

    if (id === selfId) continue
    out.push({
      id,
      name,
      kind,
      pos,
      vel,
      activity,
      power,
      light,
      scale: scaleRaw,
      targetId,
      gatheringMove,
      hidden,
      occluded,
    })
  }
  return out
}

function classifyMotion(toEntity, vel) {
  const speed = Math.hypot(vel[0], vel[1], vel[2])
  if (speed < 0.25) return 'still'
  const radial = (vel[0] * toEntity[0] + vel[1] * toEntity[1] + vel[2] * toEntity[2]) / speed
  if (radial < -0.35) return 'approaching'
  if (radial > 0.35) return 'receding'
  return 'crossing'
}

function findHotspots(cards) {
  const active = cards.filter((c) => c.tier >= 2 && c.activity.toLowerCase() !== 'idle')
  const visited = new Set()
  const hotspots = []
  for (let i = 0; i < active.length; i++) {
    if (visited.has(active[i].id)) continue
    const group = [active[i]]
    visited.add(active[i].id)
    for (let q = 0; q < group.length; q++) {
      const cur = group[q].pos
      for (let j = 0; j < active.length; j++) {
        if (visited.has(active[j].id)) continue
        const p = active[j].pos
        if (Math.hypot(cur[0] - p[0], cur[1] - p[1], cur[2] - p[2]) <= HOTSPOT_RADIUS) {
          visited.add(active[j].id)
          group.push(active[j])
        }
      }
    }
    if (group.length >= 2) {
      group.sort((a, b) => (a.id < b.id ? -1 : (a.id > b.id ? 1 : 0)))
      let cx = 0
      let cy = 0
      let cz = 0
      let peakPower = 0
      let lead = group[0]
      for (const m of group) {
        cx += m.pos[0]
        cy += m.pos[1]
        cz += m.pos[2]
        if (m.power > peakPower || (m.power === peakPower && m.id < lead.id)) {
          peakPower = m.power
          lead = m
        }
      }
      const n = group.length
      hotspots.push(Object.freeze({
        center: Object.freeze([cx / n, cy / n, cz / n]),
        count: n,
        ids: Object.freeze(group.map((m) => m.id)),
        peakPower,
        leadActivity: lead.activity,
      }))
    }
  }
  hotspots.sort((a, b) => b.count - a.count || b.peakPower - a.peakPower || (a.ids[0] < b.ids[0] ? -1 : 1))
  return Object.freeze(hotspots)
}

export function makeLookingGlass(options = {}) {
  assertObject(options, 'options')
  let active = Boolean(own(options, 'open', false))
  let zoom = assertZoom(own(options, 'zoom', MIN_ZOOM), 'options.zoom')
  let pinnedId = null

  function open(opts = {}) {
    assertObject(opts, 'opts')
    const reqZoom = own(opts, 'zoom', undefined)
    if (reqZoom !== undefined) zoom = assertZoom(reqZoom, 'opts.zoom')
    active = true
    return state()
  }

  function close() {
    active = false
    pinnedId = null
    return state()
  }

  function toggle() {
    return active ? close() : open()
  }

  function setZoom(nextZoom) {
    zoom = assertZoom(nextZoom, 'zoom')
    return state()
  }

  function zoomStep(delta) {
    if (typeof delta !== 'number' || !Number.isInteger(delta)) {
      throw new RangeError('delta must be an integer')
    }
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta))
    return state()
  }

  function pin(entityId) {
    if (entityId === null || entityId === undefined) {
      pinnedId = null
      return null
    }
    const nextPin = cleanLabel(entityId, '', 64, 'entityId')
    if (!nextPin) {
      throw new TypeError('entityId must be a non-empty string')
    }
    pinnedId = nextPin
    return pinnedId
  }

  function scan(input) {
    assertObject(input, 'input')
    const eye = readVec3(own(input, 'eye', undefined), 'input.eye')
    const lookDir = normalizeDir(own(input, 'lookDir', undefined), 'input.lookDir')
    const selfId = cleanOptionalId(own(input, 'selfId', null), 'input.selfId')
    const entities = readEntities(own(input, 'entities', undefined), selfId)

    const fovDeg = BASE_FOV_DEG / zoom
    if (!active) {
      return Object.freeze({
        open: false,
        zoom,
        fovDeg,
        maxRange: 0,
        detected: Object.freeze([]),
        focus: null,
        pinned: null,
        hotspots: Object.freeze([]),
      })
    }

    const halfFov = fovDeg / 2
    const wideHalfFov = BASE_FOV_DEG / 2
    const cards = []

    for (const e of entities) {
      if (e.hidden || e.occluded) continue
      const dx = e.pos[0] - eye[0]
      const dy = e.pos[1] - eye[1]
      const dz = e.pos[2] - eye[2]
      const distance = Math.hypot(dx, dy, dz)
      if (!Number.isFinite(distance) || distance < 1e-6) continue

      const ux = dx / distance
      const uy = dy / distance
      const uz = dz / distance
      const dot = Math.max(-1, Math.min(1, ux * lookDir[0] + uy * lookDir[1] + uz * lookDir[2]))
      const bearingDeg = Math.acos(dot) * RAD_TO_DEG
      const distBand = distance > MAX_ZOOM * 30 * GLASS_BAND_METERS
        ? 255
        : Math.min(255, Math.ceil(distance / GLASS_BAND_METERS - 1e-12))
      const tier = glass_detail(zoom, distBand)

      if (tier === 0) continue
      // Pinned entity stays tracked up to the wide 1x lens half-FOV (30 deg), never beyond 60 deg full cone.
      const inLens = bearingDeg <= halfFov || (e.id === pinnedId && bearingDeg <= wideHalfFov)
      if (!inLens) continue

      const speed = Math.hypot(e.vel[0], e.vel[1], e.vel[2])
      const heading = speed >= 1e-6
        ? Object.freeze([e.vel[0] / speed, e.vel[1] / speed, e.vel[2] / speed])
        : Object.freeze([0, 0, 0])

      const card = {
        id: e.id,
        name: e.name,
        kind: e.kind,
        tier,
        distance,
        bearingDeg,
        inCenterLens: bearingDeg <= halfFov,
        pos: Object.freeze([e.pos[0], e.pos[1], e.pos[2]]),
        heading,
        speed,
      }

      if (tier >= 2) {
        card.power = e.power
        card.activity = e.activity
        card.motion = classifyMotion([ux, uy, uz], e.vel)
      }

      if (tier >= 3) {
        card.light = e.light
        card.scale = e.scale
        card.targetId = e.targetId
        card.gatheringMove = e.gatheringMove
      }

      cards.push(Object.freeze(card))
    }

    cards.sort((a, b) => a.bearingDeg - b.bearingDeg || a.distance - b.distance || (a.id < b.id ? -1 : 1))
    const centerCards = cards.filter((c) => c.inCenterLens)
    const focus = centerCards.length > 0 ? centerCards[0] : null
    const pinned = pinnedId ? (cards.find((c) => c.id === pinnedId) ?? null) : null
    // Compute hotspots strictly over in-lens entities so off-lens pins never fabricate phantom hotspots.
    const hotspots = findHotspots(centerCards)

    return Object.freeze({
      open: true,
      zoom,
      fovDeg,
      maxRange: zoom * 30 * GLASS_BAND_METERS,
      detected: Object.freeze(cards),
      focus,
      pinned,
      hotspots,
    })
  }

  function state() {
    return Object.freeze({
      open: active,
      zoom,
      fovDeg: BASE_FOV_DEG / zoom,
      maxRange: active ? zoom * 30 * GLASS_BAND_METERS : 0,
      pinnedId,
    })
  }

  return Object.freeze({
    open,
    close,
    toggle,
    setZoom,
    zoomStep,
    pin,
    scan,
    state,
    get isOpen() {
      return active
    },
    get zoom() {
      return zoom
    },
    get pinnedId() {
      return pinnedId
    },
  })
}
