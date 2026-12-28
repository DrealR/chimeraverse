// One ongoing world that never resets, and speed is earned by surviving.
// Pure law: no drawing, no clock, no randomness, no mutation. Same (before, events) gives the same bytes, bit for bit.
//
// Rule: every fighter begins a new life at a quarter of today's boost (75 m/s) and on their feet.
//       Half minutes alive, fair wins and rescues add speed with diminishing returns; the slowest three gain twice as fast.
//       Dying costs a third of what this life earned, never all, and drops what you carried where you fell.
//       Strength is never carried over, and nothing is ever bought.
//       Whoever is far ahead is seen from afar: first a direction, after three wins in a row the exact place.

export const BOOST = 300            // m/s: today's full boost in arena.mjs
export const START_SPEED = 75       // m/s: a quarter of today's boost
export const MAX_SPEED = BOOST      // m/s: asymptotic speed ceiling
export const SPAN = MAX_SPEED - START_SPEED
export const DIMINISH = 1.5         // smooth diminishing returns: steady climb across minutes 1-10 without front-loading
export const HALF_MINUTE = 30       // s: each half minute alive adds speed
export const MATCH_LIMIT = 240      // s: a match may last up to four minutes
export const DEATH_LOSS = 1 / 3     // dying costs a third of what this life earned, never all
export const CATCHUP_COUNT = 3      // the slowest three gain twice as fast
export const CATCHUP_MULT = 2
export const EXACT_STREAK = 3       // wins in a row before the exact place is shown
export const LEAD_GAP = 35          // m/s above median to show a direction from afar
export const MAX_BYTES = 40960      // 40 KB cap for thirty fighters
export const MAX_FIGHTERS = 60      // hard cap on fighters so invalid joins cannot exceed 40 KB
export const COORD_LIMIT = 2000     // world coordinate clamp (covers Spark City and Breakwater districts)
export const MAX_SCARS = 8          // per fighter, bounded so 30 fighters stay well under 40 KB
export const MAX_CARRY = 2          // two real hands (matches drops.mjs)
export const MAX_CITY_SCARS = 96    // persistent broken landmarks in the city

export const GAIN = Object.freeze({
  survive: 28,                      // per half minute alive (at room = 1): 75 -> 103 -> 126 (1m) -> 186 (3m)
  win: 22,                          // per fair win
  rescue: 15                        // per genuine rescue of a mate
})

const PARTS = Object.freeze(['chest', 'head', 'left', 'right', 'back', 'legs'])
const WAYS = Object.freeze(['cut', 'ram', 'hold', 'beam', 'stone', 'push', 'step', 'well', 'fall'])
const r1 = v => Math.round((Number.isFinite(v) ? v : 0) * 10) / 10
const r2 = v => Math.round((Number.isFinite(v) ? v : 0) * 100) / 100
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
const cleanName = (s, i) => {
  const t = typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24) : ''
  return t || `Fighter ${i + 1}`
}
const cleanWay = w => (typeof w === 'string' && WAYS.includes(w) ? w : 'cut')
const cleanPart = p => (typeof p === 'string' && PARTS.includes(p) ? p : 'chest')
const cleanVec = a => Array.isArray(a) && a.length >= 3 && a.every(Number.isFinite)
  ? [r1(clamp(a[0], -COORD_LIMIT, COORD_LIMIT)), r1(clamp(a[1], -COORD_LIMIT, COORD_LIMIT)), r1(clamp(a[2], -COORD_LIMIT, COORD_LIMIT))]
  : [0, 2.0, 0]

// How much speed an event adds: strictly less the faster you already are, twice as fast for the slowest three.
export function gain(speed, base, catchup = false) {
  const s = clamp(Number.isFinite(speed) ? speed : START_SPEED, START_SPEED, MAX_SPEED)
  const frac = (MAX_SPEED - s) / SPAN
  if (frac <= 0 || !(base > 0)) return 0
  const single = r2(base * Math.pow(frac, DIMINISH))
  const mult = catchup ? CATCHUP_MULT : 1
  const d = r2(Math.min(MAX_SPEED - s, single * mult))
  return d > 0 ? d : r2(Math.min(MAX_SPEED - s, base * mult, 0.01))
}

// Dying costs a third of what THIS life earned (above lifeStart), never all.
export function applyDeath(speed, lifeStart = START_SPEED) {
  const s = clamp(Number.isFinite(speed) ? speed : START_SPEED, START_SPEED, MAX_SPEED)
  const base = clamp(Number.isFinite(lifeStart) ? lifeStart : START_SPEED, START_SPEED, s)
  const earned = r2(s - base)
  if (earned <= 0) return s
  const loss = r2(earned * DEATH_LOSS)
  const next = r2(s - loss)
  return next <= base ? r2(base + Math.min(earned, 0.01)) : next
}

function makeFighter(id, { name, way } = {}) {
  const w = cleanWay(way)
  return {
    id,
    name: cleanName(name, id),
    way: w,
    speed: START_SPEED,
    lifeStart: START_SPEED,
    wins: 0,
    streak: 0,
    matches: 0,
    rescues: 0,
    grounded: true,
    scars: [],
    carried: [{ id: `b${id}`, k: 'blade', o: id, w }],
    dropped: []
  }
}

export function fresh({ many = 30, names = null, ways = null } = {}) {
  const n = Math.max(0, Math.min(MAX_FIGHTERS, Number.isInteger(many) ? many : 30))
  const fighters = []
  for (let i = 0; i < n; i++) {
    fighters.push(makeFighter(i, {
      name: Array.isArray(names) ? names[i] : undefined,
      way: Array.isArray(ways) ? ways[i] : undefined
    }))
  }
  return { v: 1, match: 0, won: 0, scars: [], fighters }
}

function copyItem(it) {
  const o = { id: String(it.id ?? ''), k: String(it.k ?? 'blade'), o: Number.isInteger(it.o) ? it.o : 0, w: cleanWay(it.w) }
  if (Array.isArray(it.at)) o.at = cleanVec(it.at)
  if (Number.isInteger(it.m)) o.m = it.m
  return o
}

function copyScar(sc) {
  return {
    p: cleanPart(sc.p),
    by: Number.isInteger(sc.by) ? sc.by : -1,
    w: cleanWay(sc.w),
    m: Number.isInteger(sc.m) ? sc.m : 0,
    at: cleanVec(sc.at)
  }
}

function copyWorld(before) {
  if (!before || typeof before !== 'object' || !Array.isArray(before.fighters)) {
    return fresh(before && typeof before === 'object' ? before : {})
  }
  const match = Number.isInteger(before.match) && before.match >= 0 ? before.match : 0
  return {
    v: 1,
    match,
    won: Number.isInteger(before.won) && before.won >= 0 ? before.won : 0,
    scars: Array.isArray(before.scars)
      ? before.scars.slice(-MAX_CITY_SCARS).map(s => ({
          at: cleanVec(s.at),
          r: r1(clamp(Number.isFinite(s.r) ? s.r : 6, 1, 24)),
          m: Number.isInteger(s.m) ? s.m : 0
        }))
      : [],
    fighters: before.fighters.slice(0, MAX_FIGHTERS).map((f, idx) => {
      const speed = clamp(r2(Number.isFinite(f.speed) ? f.speed : START_SPEED), START_SPEED, MAX_SPEED)
      const lifeStart = clamp(r2(Number.isFinite(f.lifeStart) ? f.lifeStart : START_SPEED), START_SPEED, speed)
      return {
        id: Number.isInteger(f.id) ? f.id : idx,
        name: cleanName(f.name, idx),
        way: cleanWay(f.way),
        speed,
        lifeStart,
        wins: Number.isInteger(f.wins) && f.wins >= 0 ? f.wins : 0,
        streak: Number.isInteger(f.streak) && f.streak >= 0 ? f.streak : 0,
        matches: Number.isInteger(f.matches) && f.matches >= 0 ? f.matches : 0,
        rescues: Number.isInteger(f.rescues) && f.rescues >= 0 ? f.rescues : 0,
        grounded: f.grounded !== false,
        scars: Array.isArray(f.scars) ? f.scars.slice(-MAX_SCARS).map(copyScar) : [],
        carried: Array.isArray(f.carried) ? f.carried.slice(-MAX_CARRY).map(copyItem) : [],
        // Never truncate dropped blades: every blade stays where it fell until someone picks it up.
        dropped: Array.isArray(f.dropped) ? f.dropped.map(copyItem) : []
      }
    })
  }
}

export function medianSpeed(w) {
  const list = w?.fighters ?? []
  if (!list.length) return START_SPEED
  const s = list.map(f => f.speed).sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length & 1 ? s[mid] : r2((s[mid - 1] + s[mid]) / 2)
}

// Ids of up to `count` slowest fighters strictly behind the leader.
// Never arbitrarily breaks a speed tie by id; if 4+ fighters tie at the very bottom behind the pack median, none are locked out.
export function slowest(w, count = CATCHUP_COUNT) {
  const list = w?.fighters ?? []
  if (!list.length || count <= 0) return []
  let top = START_SPEED
  for (const f of list) if (f.speed > top) top = f.speed
  const below = list.filter(f => f.speed < top).sort((a, b) => a.speed - b.speed || a.id - b.id)
  if (!below.length) return []
  if (below.length <= count) return below.map(f => f.id)
  const cut = below[count - 1].speed
  if (below[count].speed > cut) return below.slice(0, count).map(f => f.id)
  const strict = below.filter(f => f.speed < cut)
  if (strict.length) return strict.map(f => f.id)
  if (cut < medianSpeed(w)) return below.filter(f => f.speed === cut).map(f => f.id)
  return []
}

export function speedOf(w, id) {
  const f = w?.fighters?.find(x => x.id === id)
  return f ? f.speed : START_SPEED
}

// Who is far ahead: first a direction (1-2 wins in a row or far ahead in speed), after 3 wins in a row the exact place.
export function beacons(w) {
  const list = w?.fighters ?? []
  if (list.length < 2) return []
  const med = medianSpeed(w)
  const topIds = new Set(
    [...list]
      .sort((a, b) => b.speed - a.speed || b.streak - a.streak || a.id - b.id)
      .slice(0, Math.min(3, list.length))
      .map(f => f.id)
  )
  const out = []
  for (const f of list) {
    if (f.streak >= EXACT_STREAK) {
      out.push({ id: f.id, kind: 'place', streak: f.streak, speed: f.speed })
    } else if (f.streak >= 1 || (topIds.has(f.id) && f.speed >= med + LEAD_GAP)) {
      out.push({ id: f.id, kind: 'direction', streak: f.streak, speed: f.speed })
    }
  }
  return out
}

export function beaconOf(w, id) {
  return beacons(w).find(b => b.id === id)?.kind ?? 'none'
}

export function droppedThings(w) {
  const out = []
  for (const f of w?.fighters ?? []) {
    for (const d of f.dropped) out.push({ ...d, from: f.id })
  }
  return out
}

export function serialize(w) {
  return JSON.stringify(w)
}

const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null
export function bytes(w) {
  const s = typeof w === 'string' ? w : serialize(w)
  if (enc) return enc.encode(s).length
  if (typeof Buffer === 'function') return Buffer.byteLength(s, 'utf8')
  return s.length
}

// Fast O(N) conservative upper bound on serialized UTF-8 bytes.
// Skips JSON.stringify + TextEncoder on the 120 Hz hot path whenever safely under 40 KB.
function estimateBytes(state) {
  let est = 96 + state.scars.length * 56
  for (const f of state.fighters) {
    est += 300 + f.scars.length * 80 + (f.carried.length + f.dropped.length) * 90
  }
  return est
}

function addCityScar(state, at, radius) {
  const p = cleanVec(at)
  const r = r1(clamp(Number.isFinite(radius) ? radius : 6, 1, 24))
  for (const s of state.scars) {
    const dx = s.at[0] - p[0], dy = s.at[1] - p[1], dz = s.at[2] - p[2]
    if (dx * dx + dy * dy + dz * dz < 36) {
      s.r = Math.max(s.r, r)
      s.m = state.match
      return
    }
  }
  state.scars.push({ at: p, r, m: state.match })
  while (state.scars.length > MAX_CITY_SCARS) state.scars.shift()
}

function pushScar(f, scar) {
  f.scars.push(scar)
  while (f.scars.length > MAX_SCARS) f.scars.shift()
}

// Place a dropped item without duplicating or ever silently deleting existing dropped blades.
function pushDropped(state, f, item) {
  for (const other of state.fighters) {
    const idx = other.dropped.findIndex(d => d.id === item.id)
    if (idx >= 0) {
      other.dropped.splice(idx, 1)
      break
    }
  }
  f.dropped.push(item)
}

function awardWin(state, team) {
  if (!team.length) return
  if (state.match > 0 && state.won === state.match) return
  if (state.match > 0) state.won = state.match
  const winners = new Set(team)
  const slow = new Set(slowest(state))
  for (const f of state.fighters) {
    if (winners.has(f.id)) {
      f.wins++
      f.streak++
      f.speed = r2(Math.min(MAX_SPEED, f.speed + gain(f.speed, GAIN.win, slow.has(f.id))))
    } else {
      f.streak = 0
    }
  }
}

// Keep serialized size strictly under 40 KB by trimming scars only — never deleting dropped blades.
function enforceBudget(state) {
  if (estimateBytes(state) <= MAX_BYTES) return
  let limit = 0
  while (bytes(state) > MAX_BYTES && limit++ < 160) {
    let trimmed = false
    if (state.scars.length > 48) { state.scars.shift(); trimmed = true }
    for (const f of state.fighters) {
      if (f.scars.length > 2) { f.scars.shift(); trimmed = true }
    }
    if (!trimmed) {
      if (state.scars.length > 16) { state.scars.shift(); trimmed = true }
      for (const f of state.fighters) {
        if (f.scars.length > 1) { f.scars.shift(); trimmed = true }
      }
    }
    if (!trimmed) {
      if (state.scars.length > 0) { state.scars.shift(); trimmed = true }
      for (const f of state.fighters) {
        if (f.scars.length > 0) { f.scars.shift(); trimmed = true }
      }
    }
    if (!trimmed) break
  }
}

// Pure transition: world(before, events) -> next world. Same inputs give the same bytes, bit for bit.
export function world(before, events = []) {
  const state = copyWorld(before)
  if (!Array.isArray(events) || !events.length) {
    enforceBudget(state)
    return state
  }
  const byId = new Map()
  for (const f of state.fighters) byId.set(f.id, f)

  for (const e of events) {
    if (!e || typeof e !== 'object') continue
    switch (e.type) {
      case 'match-start': {
        state.match = Number.isInteger(e.match) && e.match > state.match ? e.match : state.match + 1
        for (const f of state.fighters) {
          // Everyone begins on their feet; carried and dropped blades stay exactly where they were left (no duplication).
          f.grounded = true
        }
        break
      }

      case 'join': {
        if (state.fighters.length >= MAX_FIGHTERS) break
        const id = Number.isInteger(e.id) ? e.id : (state.fighters.length ? Math.max(...state.fighters.map(f => f.id)) + 1 : 0)
        if (!byId.has(id)) {
          const f = makeFighter(id, { name: e.name, way: e.way })
          state.fighters.push(f)
          byId.set(id, f)
        }
        break
      }

      case 'survive': {
        if (e.count === 0) break
        const ids = Array.isArray(e.ids) ? e.ids : (Number.isInteger(e.by) ? [e.by] : [])
        const slow = new Set(slowest(state))
        const multCount = Number.isFinite(e.count) && e.count > 0 ? Math.min(8, e.count) : 1
        for (const id of ids) {
          const f = byId.get(id)
          if (!f) continue
          f.speed = r2(Math.min(MAX_SPEED, f.speed + gain(f.speed, GAIN.survive * multCount, slow.has(id))))
        }
        break
      }

      case 'rescue': {
        const f = byId.get(e.by)
        if (!f || e.by === e.to) break
        const slow = new Set(slowest(state))
        f.speed = r2(Math.min(MAX_SPEED, f.speed + gain(f.speed, GAIN.rescue, slow.has(f.id))))
        f.rescues++
        break
      }

      case 'scar': {
        const f = byId.get(e.to)
        if (!f) break
        pushScar(f, {
          p: cleanPart(e.part ?? e.p),
          by: Number.isInteger(e.by) ? e.by : -1,
          w: cleanWay(e.way ?? e.w),
          m: state.match,
          at: cleanVec(e.at)
        })
        if (e.city || (Number.isFinite(e.r) && e.r > 0)) addCityScar(state, e.at, e.r ?? 6)
        break
      }

      case 'city-scar': {
        if (Array.isArray(e.at)) addCityScar(state, e.at, e.r ?? 8)
        break
      }

      case 'drop': {
        const at = cleanVec(e.at)
        if (e.item && typeof e.item === 'object') {
          const holder = Number.isInteger(e.by) ? byId.get(e.by) : byId.get(e.item.o)
          if (holder) pushDropped(state, holder, copyItem({ ...e.item, at, m: state.match }))
          break
        }
        const targetId = typeof e.item === 'string' ? e.item : null
        const holder = Number.isInteger(e.by) ? byId.get(e.by) : state.fighters.find(f => f.carried.some(it => it.id === targetId))
        if (!holder) break
        const idx = targetId ? holder.carried.findIndex(it => it.id === targetId) : 0
        if (idx < 0) break
        const [it] = holder.carried.splice(idx, 1)
        pushDropped(state, holder, { id: it.id, k: it.k, o: it.o, w: it.w, at, m: state.match })
        break
      }

      case 'rest': {
        const targetId = typeof e.item === 'string' ? e.item : null
        if (!targetId || !Array.isArray(e.at)) break
        const at = cleanVec(e.at)
        for (const f of state.fighters) {
          const d = f.dropped.find(x => x.id === targetId)
          if (d) { d.at = at; break }
        }
        break
      }

      case 'fall':
      case 'death': {
        const id = Number.isInteger(e.to) ? e.to : e.by
        const f = byId.get(id)
        if (!f) break
        const at = cleanVec(e.at)
        f.speed = applyDeath(f.speed, f.lifeStart)
        f.lifeStart = f.speed
        f.streak = 0
        f.grounded = true
        // Everything carried stays right where they fell, for whoever comes.
        if (f.carried.length) {
          for (const it of f.carried) {
            pushDropped(state, f, { id: it.id, k: it.k, o: it.o, w: it.w, at, m: state.match })
          }
          f.carried = []
        } else if (e.item && typeof e.item === 'object') {
          pushDropped(state, f, copyItem({ ...e.item, at, m: state.match }))
        }
        pushScar(f, {
          p: cleanPart(e.part ?? 'chest'),
          by: Number.isInteger(e.by) && e.by !== id ? e.by : -1,
          w: cleanWay(e.way ?? 'fall'),
          m: state.match,
          at
        })
        break
      }

      case 'pickup': {
        const f = byId.get(e.by)
        if (!f || f.carried.length >= MAX_CARRY) break
        const targetId = typeof e.item === 'string' ? e.item : null
        let found = null
        let holder = null
        let idx = -1
        for (const owner of state.fighters) {
          for (let k = 0; k < owner.dropped.length; k++) {
            const d = owner.dropped[k]
            if (targetId ? d.id === targetId : (Number.isInteger(e.from) && owner.id === e.from)) {
              found = d; holder = owner; idx = k; break
            }
          }
          if (found) break
        }
        if (found && holder) {
          holder.dropped.splice(idx, 1)
          f.carried.push({ id: found.id, k: found.k, o: found.o, w: found.w })
        }
        break
      }

      case 'win': {
        if (e.fair === false) break
        const team = Array.isArray(e.team) ? e.team : (Number.isInteger(e.by) ? [e.by] : [])
        awardWin(state, team)
        break
      }

      case 'match-end': {
        for (const f of state.fighters) f.matches++
        const fair = e.fair !== false && e.over !== 'long'
        const team = Array.isArray(e.team) ? e.team : []
        if (fair && team.length) awardWin(state, team)
        break
      }

      default:
        break
    }
  }

  enforceBudget(state)
  return state
}
