// Street townfolk for a match of thirty (switch: townfolk = 0 | 1; default 0 = same digits).
// Read-only for fighters, grid, arena energy and people/law.mjs: never changes any fighter
// momentum, hit, charge, or block. Loud impacts within 40 m send nearby townfolk running
// indoors or behind an adjacent wall; after 10 s of quiet they return to the street.
// Nobody is hurt, nobody screams. Rewind-safe via kept.mjs.
import { marketRoutes } from './market.mjs'
import { keep } from '../../kept.mjs'
import { townfolk_react, townfolk_return, townfolk_draw_cap, townfolk_harm, townfolk_shelter_pick } from './laws.mjs'

const { hypot, min, max, floor, ceil, atan2, cos, sin, PI } = Math

export const SHELTER_RADIUS_M = 40
export const ALT_SHELTER_RADIUS_M = 32
export const FLEE_TARGET_M = 44
export const QUIET_RETURN_S = 10
export const DEFAULT_DRAW_CAP = 12
export const MAX_DRAW_CAP = 24
export const TOWNFOLK_COUNT = 60

const EVERY = 12 // 10 Hz movement update (at 120 Hz law step)
const STEP_DT = 0.1
const RUN_SPEED = 6.5 // m/s toward doorway / wall shelter
const WALK_SPEED = 1.25 // m/s calm stroll
const COVER_STOP_M = 0.75

const LOUD_TYPES = new Set([
  'hit', 'burn', 'slam', 'crash', 'dive', 'fall', 'break', 'topple',
  'collapse', 'blast', 'sonic', 'crumble', 'tremor', 'real-break',
  'clash', 'fling', 'will-push', 'spring', 'bump', 'soak', 'beam',
  'well', 'knockout', 'pelt', 'hurl', 'land'
])

const ALWAYS_LOUD = new Set([
  'break', 'real-break', 'knockout', 'clash', 'sonic', 'collapse',
  'topple', 'blast', 'slam', 'crash', 'crumble', 'tremor', 'dive', 'well'
])

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

function hash(i, k) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function findSites(grid, count, seed) {
  if (!grid || !grid.get) return []
  const { X, Z } = grid
  const cell = grid.cell || 8
  const stride = cell >= 4 ? 1 : 2
  const docks = grid.docks || null
  const primary = []
  const fallback = []

  for (let gz = 2; gz < Z - 2; gz += stride) {
    for (let gx = 2; gx < X - 2; gx += stride) {
      if (grid.get(gx, 0, gz) <= 0) continue
      if (grid.get(gx, 1, gz) !== 0 || grid.get(gx, 2, gz) !== 0) continue
      const wx = (gx - X / 2 + 0.5) * cell
      const wz = (gz - Z / 2 + 0.5) * cell
      const r = hypot(wx, wz)
      if (r > 430) continue

      let wallDir = null
      let walkDir = null
      for (const d of DIRS) {
        if (!wallDir && grid.get(gx + d[0], 1, gz + d[1]) > 0) wallDir = d
      }
      if (!wallDir) {
        if (fallback.length < count * 3) {
          fallback.push({
            gx, gz, wallGx: -1, wallGz: -1, hx: wx, hz: wz,
            cx: wx + cell * 0.35, cz: wz,
            wx: wx - cell * 0.35, wz,
            r
          })
        }
        continue
      }
      // Prefer a calm stroll waypoint along the open street perpendicular or away from the wall.
      for (const d of DIRS) {
        if (d[0] === wallDir[0] && d[1] === wallDir[1]) continue
        const nx = gx + d[0], nz = gz + d[1]
        if (grid.get(nx, 0, nz) > 0 && grid.get(nx, 1, nz) === 0 && grid.get(nx, 2, nz) === 0) {
          walkDir = d
          if (d[0] !== -wallDir[0] || d[1] !== -wallDir[1]) break
        }
      }
      const isDock = docks ? docks[gx + gz * X] === 1 : false
      const entry = {
        gx, gz,
        wallGx: gx + wallDir[0],
        wallGz: gz + wallDir[1],
        hx: wx, hz: wz,
        cx: wx + wallDir[0] * cell * 0.44,
        cz: wz + wallDir[1] * cell * 0.44,
        wx: walkDir ? wx + walkDir[0] * cell * 0.65 : wx - wallDir[0] * cell * 0.35,
        wz: walkDir ? wz + walkDir[1] * cell * 0.65 : wz - wallDir[1] * cell * 0.35,
        r,
        score: r + hash(gx * 131 + gz, seed ^ 0x51a7) * 90 + (isDock ? 600 : 0)
      }
      primary.push(entry)
    }
  }

  const market = marketRoutes(grid, primary, count, seed, hash)
  if (market) return market
  const pool = primary.length >= 12 ? primary : primary.concat(fallback)
  if (!pool.length) return []

  // Stratify across 16 radial sectors around town center so every street has real neighbors.
  const buckets = Array.from({ length: 16 }, () => [])
  for (const c of pool) {
    const ang = atan2(c.hz, c.hx)
    const b = Math.min(15, Math.max(0, floor(((ang + PI) / (2 * PI)) * 16)))
    buckets[b].push(c)
  }
  for (const b of buckets) b.sort((a, q) => a.score - q.score)

  const chosen = []
  const minSep = max(cell * 1.4, 9)
  let round = 0
  let progressed = true
  while (chosen.length < count && progressed) {
    progressed = false
    for (let sIdx = 0; sIdx < 16 && chosen.length < count; sIdx++) {
      const b = buckets[(sIdx + (seed & 15)) & 15]
      while (round < b.length) {
        const cand = b[round++]
        let tooClose = false
        for (let j = 0; j < chosen.length; j++) {
          if (hypot(cand.hx - chosen[j].hx, cand.hz - chosen[j].hz) < minSep) {
            tooClose = true
            break
          }
        }
        if (!tooClose) {
          chosen.push(cand)
          progressed = true
          break
        }
      }
    }
    if (!progressed && chosen.length < min(count, pool.length)) {
      for (const cand of pool) {
        if (chosen.length >= count) break
        if (!chosen.includes(cand)) chosen.push(cand)
      }
      break
    }
  }

  return chosen
}

function eventPoint(e, s) {
  if (Array.isArray(e.at) && e.at.length >= 3 &&
      Number.isFinite(e.at[0]) && Number.isFinite(e.at[1]) && Number.isFinite(e.at[2])) return e.at
  const fx = e.to >= 0 ? s.f?.[e.to]?.x : null
  if (fx && Number.isFinite(fx[0]) && Number.isFinite(fx[1]) && Number.isFinite(fx[2])) return fx
  const bx = e.by >= 0 ? s.f?.[e.by]?.x : null
  if (bx && Number.isFinite(bx[0]) && Number.isFinite(bx[1]) && Number.isFinite(bx[2])) return bx
  return null
}

function isLoudEvent(e) {
  if (!e || !LOUD_TYPES.has(e.type)) return false
  if (ALWAYS_LOUD.has(e.type)) return true
  if (e.energy === undefined) return true
  return e.energy >= 1e5
}

function isSolidFloor(grid, wx, wz) {
  if (!grid || !grid.get) return true
  const cell = grid.cell || 8
  if (!(cell > 0)) return false
  const gx = floor(wx / cell) + grid.X / 2
  const gz = floor(wz / cell) + grid.Z / 2
  if (!(gx >= 0 && gx < grid.X && gz >= 0 && gz < grid.Z)) return false
  return grid.get(gx, 0, gz) > 0
}

function isOpenStreetPos(grid, wx, wz) {
  if (!grid || !grid.get) return true
  const cell = grid.cell || 8
  if (!(cell > 0)) return false
  const gx = floor(wx / cell) + grid.X / 2
  const gz = floor(wz / cell) + grid.Z / 2
  if (!(gx >= 0 && gx < grid.X && gz >= 0 && gz < grid.Z)) return false
  return grid.get(gx, 0, gz) > 0 && grid.get(gx, 1, gz) === 0
}

function wallStanding(grid, wgx, wgz) {
  if (!grid || !grid.get) return true
  if (wgx < 0 || wgz < 0 || wgx >= grid.X || wgz >= grid.Z) return false
  return grid.get(wgx, 1, wgz) > 0
}

function dryFloorPath(grid, x0, z0, x1, z1) {
  const cell = grid.cell || 8
  const dist = hypot(x1 - x0, z1 - z0)
  const steps = max(2, ceil(dist / (cell * 0.45)))
  for (let k = 1; k <= steps; k++) {
    const u = k / steps
    if (!isOpenStreetPos(grid, x0 + (x1 - x0) * u, z0 + (z1 - z0) * u)) return false
  }
  return true
}

function findAltShelter(grid, p) {
  if (!grid || !grid.get) return null
  const { X, Z } = grid
  const cell = grid.cell || 8
  const cgx = floor(p.x / cell) + X / 2
  const cgz = floor(p.z / cell) + Z / 2
  const rad = ceil(ALT_SHELTER_RADIUS_M / cell) + 1
  const minX = max(1, cgx - rad)
  const maxX = min(X - 2, cgx + rad)
  const minZ = max(1, cgz - rad)
  const maxZ = min(Z - 2, cgz + rad)

  let best = null
  let bestDist = ALT_SHELTER_RADIUS_M + 1e-6
  for (let gz = minZ; gz <= maxZ; gz++) {
    for (let gx = minX; gx <= maxX; gx++) {
      if (grid.get(gx, 0, gz) <= 0) continue
      if (grid.get(gx, 1, gz) !== 0 || grid.get(gx, 2, gz) !== 0) continue
      const wx = (gx - X / 2 + 0.5) * cell
      const wz = (gz - Z / 2 + 0.5) * cell
      for (let di = 0; di < 4; di++) {
        const d = DIRS[di]
        const wgx = gx + d[0]
        const wgz = gz + d[1]
        if (grid.get(wgx, 1, wgz) <= 0) continue
        const cx = wx + d[0] * cell * 0.44
        const cz = wz + d[1] * cell * 0.44
        const dM = hypot(cx - p.x, cz - p.z)
        if (dM > ALT_SHELTER_RADIUS_M || dM >= bestDist) continue
        if (!dryFloorPath(grid, p.x, p.z, cx, cz)) continue
        bestDist = dM
        best = { cx, cz, wallGx: wgx, wallGz: wgz, distM: min(ALT_SHELTER_RADIUS_M, ceil(dM)) }
      }
    }
  }
  return best
}

function findOpenStreetFlee(grid, p) {
  let dx = p.x - p.lastLoudX
  let dz = p.z - p.lastLoudZ
  let len = hypot(dx, dz)
  if (len < 1e-3) {
    const ang = p.seed * 2 * PI
    dx = cos(ang)
    dz = sin(ang)
    len = 1
  }
  const ux = dx / len
  const uz = dz / len
  const idealX = p.lastLoudX + ux * FLEE_TARGET_M
  const idealZ = p.lastLoudZ + uz * FLEE_TARGET_M

  if (!grid || !grid.get) return { x: idealX, z: idealZ }
  const { X, Z } = grid
  const cell = grid.cell || 8
  const cgx = floor(p.x / cell) + X / 2
  const cgz = floor(p.z / cell) + Z / 2
  const rad = ceil(72 / cell)
  const minX = max(1, cgx - rad)
  const maxX = min(X - 2, cgx + rad)
  const minZ = max(1, cgz - rad)
  const maxZ = min(Z - 2, cgz + rad)

  let bestSafe = null
  let bestSafeScore = Infinity
  let bestDry = null
  let bestDryDist = -1

  for (let gz = minZ; gz <= maxZ; gz++) {
    for (let gx = minX; gx <= maxX; gx++) {
      if (grid.get(gx, 0, gz) <= 0) continue
      if (grid.get(gx, 1, gz) !== 0 || grid.get(gx, 2, gz) !== 0) continue
      const wx = (gx - X / 2 + 0.5) * cell
      const wz = (gz - Z / 2 + 0.5) * cell
      const distLoud = hypot(wx - p.lastLoudX, wz - p.lastLoudZ)
      const runDist = hypot(wx - p.x, wz - p.z)
      if (distLoud > SHELTER_RADIUS_M + 1.5) {
        const score = hypot(wx - idealX, wz - idealZ) + 0.35 * runDist
        if (score < bestSafeScore && dryFloorPath(grid, p.x, p.z, wx, wz)) {
          bestSafeScore = score
          bestSafe = { x: wx, z: wz }
        }
      } else if (distLoud > bestDryDist && dryFloorPath(grid, p.x, p.z, wx, wz)) {
        bestDryDist = distLoud
        bestDry = { x: wx, z: wz }
      }
    }
  }
  return bestSafe || bestDry || { x: p.x, z: p.z }
}

export function makeTownfolk({ s, grid, seed = 1, options = null }) {
  const cell = grid?.cell || 8
  const rawMax = options?.townfolkMax ?? 0
  const maxDraw = townfolk_draw_cap(max(0, min(255, rawMax | 0)), MAX_DRAW_CAP)
  const sites = findSites(grid, TOWNFOLK_COUNT, seed)

  const people = sites.map((site, i) => {
    const r0 = hash(i, seed ^ 17)
    const r1 = hash(i, seed ^ 53)
    const r2 = hash(i, seed ^ 91)
    const small = r0 < 0.14
    const old = !small && r0 > 0.82
    const tall = small ? 0.68 + r1 * 0.12 : old ? 0.88 + r1 * 0.08 : 0.90 + r1 * 0.16
    const trade = small ? 0 : old ? 3 : r2 < 0.25 ? 4 : r2 < 0.45 ? 5 : 0
    const face = atan2(site.wx - site.hx, site.wz - site.hz)
    return {
      i,
      gx: site.gx,
      gz: site.gz,
      wallGx: site.wallGx,
      wallGz: site.wallGz,
      x: site.tx ?? site.hx,
      y: cell,
      z: site.tz ?? site.hz,
      ox: site.tx ?? site.hx,
      oy: cell,
      oz: site.tz ?? site.hz,
      hx: site.hx,
      hz: site.hz,
      cx: site.cx,
      cz: site.cz,
      wx: site.wx,
      wz: site.wz,
      face,
      gait: r1 * 12,
      speed: 0,
      act: 'stand',
      state: 0, // 0 calm street, 1 running to shelter/flee, 2 sheltered indoors/safe open street
      inside: false,
      fleeing: false,
      needsReplan: false,
      lastReplan: -999,
      lastLoud: -999,
      lastLoudX: site.hx,
      lastLoudZ: site.hz,
      tall,
      small,
      old,
      trade,
      seed: hash(i, seed ^ 137),
      wait: site.tx === undefined ? r2 * 4.5 : 0,
      toWay: true
    }
  })

  // At the alarm, take the closest reachable wall. Leave the walking
  // route and the home's coordinates alone so the trip can resume.
  function nearDoor(p) {
    const distance = hypot(p.cx - p.x, p.cz - p.z)
    if (distance <= cell && wallStanding(grid,p.wallGx,p.wallGz) && dryFloorPath(grid,p.x,p.z,p.cx,p.cz)) return
    const door = findAltShelter(grid,p)
    if (!door) return
    p.cx = door.cx
    p.cz = door.cz
    p.wallGx = door.wallGx
    p.wallGz = door.wallGz
  }
  for (const p of people) if (sites[p.i].tx !== undefined) nearDoor(p)

  const state = {
    people,
    ticks: 0,
    lastStep: -1,
    accDt: 0,
    noticed: 0,
    sheltered: 0,
    returned: 0,
    ejected: 0,
    retargeted: 0,
    fled: 0,
    harmed: 0,
    screams: 0,
    maxDraw: rawMax > 0 ? maxDraw : 0
  }

  if (s) s.townfolk = state

  function resolveShelter(p, nowT = 0) {
    const ok = wallStanding(grid, p.wallGx, p.wallGz) ? 1 : 0
    const alt = ok === 1 ? null : findAltShelter(grid, p)
    const pick = townfolk_shelter_pick(ok, alt ? alt.distM : 255)
    p.lastReplan = nowT
    p.needsReplan = false
    if (pick === 0) {
      p.fleeing = false
    } else if (pick === 1 && alt) {
      const changed = alt.wallGx !== p.wallGx || alt.wallGz !== p.wallGz
      p.cx = alt.cx
      p.cz = alt.cz
      p.wallGx = alt.wallGx
      p.wallGz = alt.wallGz
      p.fleeing = false
      if (changed) state.retargeted++
    } else {
      const wasFleeing = p.fleeing
      const prevCx = p.cx
      const prevCz = p.cz
      const flee = findOpenStreetFlee(grid, p)
      p.cx = flee.x
      p.cz = flee.z
      p.wallGx = -1
      p.wallGz = -1
      p.fleeing = true
      if (!wasFleeing || hypot(flee.x - prevCx, flee.z - prevCz) > 0.5) {
        state.fled++
      }
    }
  }

  function advanceRun(p, stepDt) {
    const dx = p.cx - p.x
    const dz = p.cz - p.z
    const dist = hypot(dx, dz)
    if (!Number.isFinite(dist) || dist <= COVER_STOP_M) {
      const dryTarget = isOpenStreetPos(grid, p.cx, p.cz)
      if (dryTarget) {
        p.x = p.cx
        p.z = p.cz
      }
      p.speed = 0
      p.state = 2
      if (p.fleeing || !dryTarget) {
        p.inside = false
        p.act = 'stand'
      } else {
        p.inside = true
        p.act = 'inside'
        state.sheltered++
      }
      return
    }
    const step = min(dist, RUN_SPEED * stepDt)
    const nx = p.x + (dx / dist) * step
    const nz = p.z + (dz / dist) * step
    let moved = 0
    if (isOpenStreetPos(grid, nx, nz)) {
      p.x = nx
      p.z = nz
      moved = step
    } else if (isOpenStreetPos(grid, nx, p.z)) {
      moved = Math.abs(nx - p.x)
      p.x = nx
    } else if (isOpenStreetPos(grid, p.x, nz)) {
      moved = Math.abs(nz - p.z)
      p.z = nz
    } else {
      // Blocked by water or solid wall on all sides: stop safely on solid street.
      p.speed = 0
      p.state = 2
      p.inside = false
      p.act = 'stand'
      return
    }
    p.face = atan2(dx, dz)
    p.gait += moved
    p.speed = moved / stepDt
    p.act = 'run'
  }

  function scanLoud(sNow) {
    const evs = sNow?.events
    if (!evs || !evs.length) return
    let loudPts = null
    for (let k = 0; k < evs.length; k++) {
      const e = evs[k]
      if (!isLoudEvent(e)) continue
      const pt = eventPoint(e, sNow)
      if (!pt) continue
      if (!loudPts) loudPts = []
      loudPts.push(pt)
    }
    if (!loudPts) return

    const nowT = Number.isFinite(sNow?.time) ? sNow.time : 0
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      let closest = 999
      let closestPt = null
      for (let k = 0; k < loudPts.length; k++) {
        const pt = loudPts[k]
        const d = hypot(p.x - pt[0], p.y - pt[1], p.z - pt[2])
        if (Number.isFinite(d) && d < closest) {
          closest = d
          closestPt = pt
        }
      }
      if (!closestPt) continue
      const distM = min(255, ceil(closest))
      if (townfolk_react(distM, 1) === 1) {
        state.harmed += townfolk_harm(1, p.inside ? 1 : 0)
        p.lastLoud = nowT
        p.lastLoudX = closestPt[0]
        p.lastLoudZ = closestPt[2]
        if (p.state === 0) {
          if (wallStanding(grid,p.wallGx,p.wallGz)) nearDoor(p)
          p.state = 1
          p.act = 'run'
          p.speed = RUN_SPEED
          state.noticed++
          resolveShelter(p, nowT)
        } else if (p.state === 2 && p.fleeing) {
          p.state = 1
          p.act = 'run'
          p.speed = RUN_SPEED
          resolveShelter(p, nowT)
        } else if (p.state === 1 && p.fleeing && hypot(p.cx - closestPt[0], p.cz - closestPt[2]) <= SHELTER_RADIUS_M) {
          p.needsReplan = true
        }
      }
    }
  }

  function moveStep(sNow, stepDt) {
    const nowT = Number.isFinite(sNow?.time) ? sNow.time : 0
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      p.ox = p.x
      p.oy = p.y
      p.oz = p.z

      if (p.state === 1) {
        if (!p.fleeing && !wallStanding(grid, p.wallGx, p.wallGz)) {
          resolveShelter(p, nowT)
        } else if (p.fleeing && p.needsReplan && nowT - p.lastReplan >= 0.5) {
          resolveShelter(p, nowT)
        }
        advanceRun(p, stepDt)
      } else if (p.state === 2) {
        if (!p.fleeing && p.inside && !wallStanding(grid, p.wallGx, p.wallGz)) {
          p.inside = false
          p.state = 1
          p.act = 'run'
          p.speed = RUN_SPEED
          p.lastLoud = nowT
          state.ejected++
          resolveShelter(p, nowT)
          advanceRun(p, stepDt)
        } else {
          p.speed = 0
          p.act = p.fleeing ? 'stand' : 'inside'
          const rawQuiet = nowT - p.lastLoud
          const quietS = Number.isFinite(rawQuiet) ? max(0, floor(rawQuiet)) : 0
          if (townfolk_return(min(255, quietS), 1) === 1) {
            p.state = 0
            p.inside = false
            p.fleeing = false
            p.needsReplan = false
            p.act = 'walk'
            p.wait = 0
            p.toWay = false
            state.returned++
          }
        }
      } else {
        if (p.wait > 0) {
          p.wait = max(0, p.wait - stepDt)
          p.speed = 0
          p.act = 'stand'
        } else {
          const tx = p.toWay ? p.wx : p.hx
          const tz = p.toWay ? p.wz : p.hz
          const dx = tx - p.x
          const dz = tz - p.z
          const dist = hypot(dx, dz)
          if (!Number.isFinite(dist) || dist <= 0.35) {
            if (Number.isFinite(tx) && Number.isFinite(tz)) {
              p.x = tx
              p.z = tz
            }
            p.speed = 0
            p.act = 'stand'
            p.toWay = !p.toWay
            p.wait = 1.6 + hash(p.i + state.ticks, seed ^ 31) * 3.2
          } else {
            const step = min(dist, WALK_SPEED * stepDt)
            const nx = p.x + (dx / dist) * step
            const nz = p.z + (dz / dist) * step
            if (isOpenStreetPos(grid, nx, nz)) {
              p.x = nx
              p.z = nz
              p.face = atan2(dx, dz)
              p.gait += step
              p.speed = step / stepDt
              p.act = 'walk'
            } else if (isOpenStreetPos(grid, nx, p.z)) {
              const moved = Math.abs(nx - p.x)
              p.x = nx
              p.face = atan2(dx, 0)
              p.gait += moved
              p.speed = moved / stepDt
              p.act = 'walk'
            } else if (isOpenStreetPos(grid, p.x, nz)) {
              const moved = Math.abs(nz - p.z)
              p.z = nz
              p.face = atan2(0, dz)
              p.gait += moved
              p.speed = moved / stepDt
              p.act = 'walk'
            } else {
              p.speed = 0
              p.act = 'stand'
              p.toWay = !p.toWay
              p.wait = 1.6
            }
          }
        }
      }
    }
  }

  function step(dt, sNow) {
    state.ticks++
    const pace = Number.isFinite(sNow?.pace) ? max(0.05, min(2, sNow.pace)) : 1
    const tickDt = Number.isFinite(dt) && dt > 0 ? dt * pace : STEP_DT / EVERY
    state.accDt += tickDt
    scanLoud(sNow)
    const tick = Number.isFinite(sNow?.tick) ? sNow.tick : state.ticks
    if (state.lastStep < 0 || tick - state.lastStep >= EVERY || tick < state.lastStep) {
      const elapsed = state.lastStep < 0 ? STEP_DT : min(0.25, max(0.005, state.accDt))
      state.lastStep = tick
      state.accDt = 0
      moveStep(sNow, elapsed)
    }
  }

  const net = {
    state,
    step
  }

  keep(net, () => ({ set: [], held: [state] }), () => {})
  return net
}
