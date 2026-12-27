// Mend you can feel: pure physics, exact joule accounting, and looked-at building selection.
// Pure, deterministic, zero DOM, zero Math.random, zero wall clock.
//
// Rules:
// - Every stone, squatter clear, or armour plate is paid in light from the mender's own charge by its
//   exact mass, velocity change, braced carrier reaction, and height lifted (m * G * dy).
// - Zero free energy: if a step or pop requires more light than remains, it refuses cleanly (`dry: true`).
// - No stone is ever fabricated: only real broken stones (loose L, settled home, or fallen slabs) fly home.
// - Priority: building in your look cone -> ground up (lowest standing home y) -> last broken first -> closest to gaze ray.
// - Holding longer widens reach (36..120 m), carry cap (12..48 stones), and look cone (+0.45..-1.0) via compiled mend-rattle.
import {energyOf, velocity, body as moving} from './clash.mjs'
import {materialOf} from './law.mjs'
import {mend_reach, mend_cap, mend_cone} from './mend-rattle/laws.mjs'

const {min, max, hypot, floor} = Math
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = a => hypot(a[0], a[1], a[2])
const unit = a => { const l = len(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1] }
const ok3 = v => Array.isArray(v) && v.length === 3 && Number.isFinite(v[0]) && Number.isFinite(v[1]) && Number.isFinite(v[2])
const SIX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]

export const MEND_G = 9.8 * 1.7         // m/s^2: world gravity matching arena.mjs & share.mjs
export const MEND_HEAL = 0.35           // fraction of fracture toughness returned to Super Atom on snap-home
export const MEND_MIN = 2e3             // J: least light needed to move a stone or armour chip
export const MEND_REACH_MAX = 120       // m: widest reach when Mend is held continuously
export const MEND_TAP_WINDOW = 1.6      // s: brief recall tail after tapping Mend on your own hurt plates
export const MEND_CLOSE_ANY = 18        // m: stones right beside you mend even before cone widens
export const MEND_FOCUS_COS = 0.45      // cosine threshold for "directly in the building you look at"
export const MEND_BRACE = 4.5           // braced momentum factor matching will.mjs laws.brace(0)
const SPEED_MAX = 24                    // m/s: smooth, watchable flight speed for returning stones
const ACCEL = 140                       // m/s^2: steering acceleration into exact home slot
const SNAP = 0.35                       // m: snap-home tolerance
const PIECE_EXTRA_REACH = 54            // m: extra distance from mender allowed for rubble blasted across the street

// Read compiled Rattle bounds for the current hold duration and mode.
export function mendWindow({held = 0, active = false, charge = 0, tap = false} = {}) {
  const holdSec = max(0, min(255, floor(Number.isFinite(held) ? held : 0)))
  const hasLight = Number.isFinite(charge) && charge >= MEND_MIN
  const mode = !active && !tap ? 0 : !hasLight ? 1 : active ? 3 : 2
  const reach = mend_reach(holdSec, mode)
  const cap = mend_cap(holdSec, mode)
  const coneRaw = mend_cone(holdSec, mode)
  const minCos = coneRaw >= 200 ? 2 : coneRaw / 100 - 1
  return {reach, cap, minCos, hasLight, mode}
}

// Pure exact-energy cost to impart velocity `targetV` to a stone (used for clearing a squatter out of a home cell).
// Conserves energy and braced momentum: d(who.charge) + d(KE_piece) + d(KE_carrier) + back === 0.
export function mendPopCost(who, piece, targetV, {brace = MEND_BRACE} = {}) {
  const same = {ok: false, dry: false, who, paid: 0, back: 0, healed: 0}
  if (!who || !piece || typeof who !== 'object' || typeof piece !== 'object') return same
  if (!Number.isFinite(who.charge) || who.charge < 0 || !Number.isFinite(who.mass) || who.mass <= 0) return same
  if (!Number.isFinite(piece.kilos) || piece.kilos <= 0 || !ok3(who.p) || !ok3(piece.v) || !ok3(targetV)) return same
  const b = Number.isFinite(brace) && brace >= 1 ? brace : 1
  const wasPiece = moving({mass: piece.kilos, v: piece.v})
  const nowPiece = moving({mass: piece.kilos, v: targetV})
  const dp = sub(nowPiece.p, wasPiece.p)
  const nextP = [who.p[0] - dp[0] / b, who.p[1] - dp[1] / b, who.p[2] - dp[2] / b]
  const dKEPiece = energyOf(nowPiece) - energyOf(wasPiece)
  const dKECarrier = energyOf({mass: who.mass, p: nextP}) - energyOf({mass: who.mass, p: who.p})
  const work = dKEPiece + dKECarrier
  if (!Number.isFinite(work)) return same
  if (work > who.charge) return {...same, dry: true}
  const paid = max(0, work)
  const back = max(0, -work)
  return {
    ok: true,
    dry: false,
    who: {...who, p: nextP, v: velocity({mass: who.mass, p: nextP}), charge: max(0, who.charge - paid)},
    paid,
    back,
    healed: 0,
  }
}

// Pure exact-energy step for moving one stone or armour chip toward its own home.
// Conserves energy to floating-point precision:
//   d(who.charge) + d(KE_piece) + d(KE_carrier) + d(PE_piece) + (back - healed) === 0
// Never mutates its inputs. Refuses cleanly with `dry: true` when light is insufficient.
export function mendStep(who, piece, dt, {brace = MEND_BRACE, reach = MEND_REACH_MAX, heal = true, snap = SNAP} = {}) {
  const same = {ok: false, dry: false, who, piece, set: false, paid: 0, back: 0, healed: 0}
  if (!who || !piece || typeof who !== 'object' || typeof piece !== 'object') return same
  if (!Number.isFinite(dt) || dt <= 1e-7 || dt > 0.1) return same
  if (!Number.isFinite(who.charge) || who.charge < 0 || !Number.isFinite(who.mass) || who.mass <= 0) return same
  if (!Number.isFinite(piece.kilos) || piece.kilos <= 0 || !Number.isFinite(piece.cell) || piece.cell <= 0) return same
  if (!ok3(who.x) || !ok3(who.p) || !ok3(piece.x) || !ok3(piece.v) || !ok3(piece.home)) return same
  const b = Number.isFinite(brace) && brace >= 1 ? brace : 1
  const r = Number.isFinite(reach) && reach > 0 ? reach : MEND_REACH_MAX
  const distHome = len(sub(piece.home, who.x))
  const distPiece = len(sub(piece.x, who.x))
  if (distHome > r + 4 && distPiece > r + PIECE_EXTRA_REACH) return same

  const d = sub(piece.home, piece.x)
  const far = len(d)
  const wantSpeed = min(SPEED_MAX, max(6, far * 4.5))
  const want = far > 1e-9 ? [d[0] * (wantSpeed / far), d[1] * (wantSpeed / far), d[2] * (wantSpeed / far)] : [0, 0, 0]
  const turn = sub(want, piece.v)
  const tl = len(turn)
  const maxTurn = ACCEL * dt
  const v = add(piece.v, turn, tl > maxTurn ? maxTurn / tl : 1)
  const x = add(piece.x, v, dt)
  const rem = sub(piece.home, x)
  const set = len(rem) < snap || (far <= len(v) * dt * 1.25 && dot(rem, d) <= 0)

  const endPos = set ? piece.home : x
  const wasPiece = moving({mass: piece.kilos, v: piece.v})
  const nowPiece = moving({mass: piece.kilos, v: set ? [0, 0, 0] : v})
  const dp = sub(nowPiece.p, wasPiece.p)
  const nextP = [who.p[0] - dp[0] / b, who.p[1] - dp[1] / b, who.p[2] - dp[2] / b]
  const carrierWas = {mass: who.mass, p: who.p}
  const carrierNow = {mass: who.mass, p: nextP}

  const dKEPiece = energyOf(nowPiece) - energyOf(wasPiece)
  const dKECarrier = energyOf(carrierNow) - energyOf(carrierWas)
  const dPE = piece.kilos * MEND_G * (endPos[1] - piece.x[1])
  const work = dKEPiece + dKECarrier + dPE
  if (!Number.isFinite(work)) return same
  if (work > who.charge) return {...same, dry: true}

  const paid = max(0, work)
  const mat = materialOf(piece.mat)
  const healed = set && heal ? MEND_HEAL * 6 * piece.cell * piece.cell * mat.toughness : 0
  const back = max(0, -work) + healed
  const nextWho = {
    ...who,
    p: nextP,
    v: velocity(carrierNow),
    charge: max(0, who.charge - paid),
  }
  return {
    ok: true,
    dry: false,
    who: nextWho,
    piece: set ? null : {...piece, x, v},
    set,
    paid,
    back,
    healed,
  }
}

// Strict deterministic priority comparison:
//   1. Building directly in your look cone before peripheral stones
//   2. Ground up: lowest home y coordinate first
//   3. Squatter clearing a needed lower cell before normal fills on the same layer
//   4. Last that broke first: higher break sequence first, then younger loose age
//   5. Closest to look ray (smaller perpendicular distance squared)
//   6. Home grid index ascending (deterministic tie-break across replays / players)
export function betterMend(a, b) {
  if (a.inCone !== b.inCone) return a.inCone < b.inCone
  if (a.hy !== b.hy) return a.hy < b.hy
  if (a.squatter !== b.squatter) return a.squatter > b.squatter
  if (a.seq !== b.seq) return a.seq > b.seq
  if (a.age !== b.age) return a.age < b.age
  if (a.perpSq !== b.perpSq) return a.perpSq < b.perpSq
  return a.homeIdx < b.homeIdx
}

// Score one candidate broken stone against the mender's position, look ray, and current Rattle window.
function scoreCandidate(fx, fy, fz, lx, ly, lz, reach, minCos, px, py, pz, hx, hy, hz, homeIdx, seq, age, squatter) {
  const dhx = hx - fx, dhy = hy - fy, dhz = hz - fz
  const distH = hypot(dhx, dhy, dhz)
  if (distH > reach) return null
  const distP = hypot(px - fx, py - fy, pz - fz)
  if (distP > reach + PIECE_EXTRA_REACH) return null
  const cosH = distH > 1e-6 ? (dhx * lx + dhy * ly + dhz * lz) / distH : 1
  if (distH > MEND_CLOSE_ANY && cosH < minCos) return null
  const inCone = cosH >= MEND_FOCUS_COS ? 0 : 1
  const proj = max(0, dhx * lx + dhy * ly + dhz * lz)
  const rx = dhx - lx * proj, ry = dhy - ly * proj, rz = dhz - lz * proj
  const perpSq = rx * rx + ry * ry + rz * rz
  return {inCone, hy: floor(hy), squatter: squatter ? 1 : 0, seq, age, perpSq, homeIdx}
}

// Insert candidate into small sorted top-K list (K <= 6) with zero sorting overhead.
function keepBest(best, item, k) {
  let pos = best.length
  while (pos > 0 && betterMend(item, best[pos - 1])) pos--
  if (pos >= k) return
  best.splice(pos, 0, item)
  if (best.length > k) best.pop()
}

// Pick up to `want` best broken stones across loose L, settled home rubble, and fallen unbroken slabs.
// Only picks real broken stones whose home stands on ground or an already-in-place block (ground-up).
// If a standing needed home is occupied by a misplaced squatter (`home.has(h)`), or an orphan squatter
// borders an empty broken cell (`brokeAt`), selects the squatter to clear it.
export function pickMendBatch({
  f, look, reach, minCos, want,
  grid, home, L, slabs, brokeAt,
  placeOf, middle, stands, spot,
  canLiftMore,
}) {
  if (!(want > 0) || !(reach > 0)) return []
  const dir = unit(look ?? f.face ?? [0, 0, 1])
  const [fx, fy, fz] = f.x
  const [lx, ly, lz] = dir
  const best = []
  const seenHome = new Set()

  const addSquatter = (curIdx, seq) => {
    if (seenHome.has(curIdx) || !canLiftMore || !home.has(curIdx) || !grid.cells[curIdx] || !stands(curIdx)) return
    const [hx, hy, hz] = placeOf(curIdx)
    const H = middle(hx, hy, hz)
    const s = scoreCandidate(fx, fy, fz, lx, ly, lz, reach, minCos, H[0], H[1], H[2], H[0], H[1], H[2], curIdx, seq, 0, true)
    if (!s) return
    s.hy = hy
    s.kind = 'squatter'
    s.curIdx = curIdx
    seenHome.add(curIdx)
    keepBest(best, s, want)
  }

  const consider = (kind, ref, extra, px, py, pz, homeIdx, age) => {
    if (seenHome.has(homeIdx)) return
    if (grid.cells[homeIdx] !== 0) {
      addSquatter(homeIdx, brokeAt?.get(homeIdx) ?? 0)
      return
    }
    if (!stands(homeIdx)) return
    const [hx, hy, hz] = placeOf(homeIdx)
    const H = middle(hx, hy, hz)
    const s = scoreCandidate(fx, fy, fz, lx, ly, lz, reach, minCos, px, py, pz, H[0], H[1], H[2], homeIdx, brokeAt?.get(homeIdx) ?? 0, age, false)
    if (!s) return
    s.hy = hy
    s.kind = kind
    s.ref = ref
    s.extra = extra
    seenHome.add(homeIdx)
    keepBest(best, s, want)
  }

  // 1. Loose stones already in the air (L.mode === 0)
  for (let n = 0; n < L.n; n++) {
    if (L.mode[n] !== 0 || L.age[n] < 0.15) continue
    const j = n * 3
    consider('loose', n, 0, L.x[j], L.x[j + 1], L.x[j + 2], L.home[n], L.age[n])
  }

  // 2. Settled misplaced stones sitting on the street or roofs (home Map: curIdx -> homeIdx)
  if (canLiftMore && home.size > 0) {
    const X = grid.X, Y = grid.Y, Z = grid.Z
    for (const [curIdx, homeIdx] of home) {
      if (!grid.cells[curIdx]) continue
      const [cx, cy, cz] = placeOf(curIdx)
      const P = middle(cx, cy, cz)
      consider('home', curIdx, 0, P[0], P[1], P[2], homeIdx, 100)
      // Orphan squatter check: if curIdx sits directly beside/below an empty broken cell, clear it so stands() can build upward.
      if (!seenHome.has(curIdx) && brokeAt && brokeAt.size > 0) {
        let blockingSeq = -1
        for (const [dx, dy, dz] of SIX) {
          const nx = cx + dx, ny = cy + dy, nz = cz + dz
          if (nx < 0 || ny < 0 || nz < 0 || nx >= X || ny >= Y || nz >= Z) continue
          const nb = nx + X * (nz + Z * ny)
          if (grid.cells[nb] === 0 && brokeAt.has(nb)) {
            const q = brokeAt.get(nb)
            if (q > blockingSeq) blockingSeq = q
          }
        }
        if (blockingSeq >= 0) addSquatter(curIdx, blockingSeq)
      }
    }
  }

  // 3. Fallen unbroken building slabs (only non-held slabs, never snatched out of a fighter's hands)
  if (canLiftMore && slabs && slabs.length > 0 && spot) {
    for (let si = 0; si < slabs.length; si++) {
      const q = slabs[si]
      if (!q || q.hands?.length || !q.blocks?.length) continue
      const stride = q.blocks.length > 160 ? 2 : 1
      for (let bi = q.blocks.length - 1; bi >= 0; bi -= stride) {
        const b = q.blocks[bi]
        const P = spot(q, b.o)
        consider('slab', si, bi, P[0], P[1], P[2], b.home, 120)
      }
    }
  }

  return best
}
