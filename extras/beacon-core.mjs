// Pure ESM runtime for the beacon inside Chimeraverse: a topic becomes a small world.
// Someone lights a beacon with a topic / post; the post becomes a local, playable world with two
// opposing sides, a bounded story seed, and word-weight physics. Composes the compiled Rattle laws
// (`beacon_cost_gate`, `word_weight`, `world_tempo`) with `technique-laws.mjs` (`drop`, `kept`).
// No network, no DOM, no external libs. Text screening is injected via `createBeaconEngine(screen)`.
import { drop, kept } from './technique-laws.mjs'
import { beacon_cost_gate, word_weight, world_tempo } from './beacon-laws.mjs'

export const ACTIONS = Object.freeze({
  FREE_LOCAL: 0,
  PAID_EXTERNAL_READ: 1,
  PAYMENT_STEP: 2,
})

export const KEEPER = 'Chai'
export const GIRLS_JOINED = Object.freeze(['Chai', 'Mei', 'Ra'])
export const DEFAULT_SIDES = Object.freeze(['Side A', 'Side B'])
export const ANONYMOUS = 'Anonymous'
export const LIGHT_ONLY_BELOW = 16 // mirrors `word_weight`: relevance < 16 is a light-only spark
export const MAX_LINES = 256 // retained line history; older lines fall off, counters keep going
export const MAX_TOPIC_TOKENS = 32

const MAX_NAME_CHARS = 40
const MAX_POST_CHARS = 280
const MAX_LINE_CHARS = 500

const STOP_WORDS = new Set(`
the and for are but not you your yours with this that these those they them their theirs there here
have has had was were will would should could can just from what when where which who whom whose why how
all any its our ours out about into than then been being also more most very really some such only over too
like get got does did doing done she her hers him his one yes yeah okay lol etc let lets dont cant wont isnt
arent wasnt werent didnt doesnt havent hasnt shouldnt wouldnt couldnt thats whats youre theyre were ive
youve weve theyve ill youll well because each other much many own same off again once both few nor now
via per upon onto unto say says said make makes made thing things stuff gonna wanna gotta
`.trim().split(/\s+/))

// ---------------------------------------------------------------------------------------------
// Byte helpers: the compiled Rattle tables accept only integers 0..255.
// ---------------------------------------------------------------------------------------------
function clampByte(v) {
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return 0
  return n < 0 ? 0 : n > 255 ? 255 : n
}

// Angles wrap around the byte circle (0 = fully aligned, 128 = opposite) for `kept`.
function angleByte(v) {
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return 0
  return ((n % 256) + 256) % 256
}

function actionByte(action) {
  if (typeof action === 'string' && Object.hasOwn(ACTIONS, action)) return ACTIONS[action]
  return Number.isInteger(action) && action >= 0 && action <= 255 ? action : 255
}

// Explicit owner approval is `true` or `1` only. Silence is "no". Anything else is invalid (never a yes).
function ownerByte(ownerYes) {
  if (ownerYes === true || ownerYes === 1) return 1
  if (ownerYes === false || ownerYes === 0 || ownerYes === undefined || ownerYes === null) return 0
  return 255
}

function capChars(text, max) {
  const chars = Array.from(text)
  return chars.length > max ? chars.slice(0, max).join('') : text
}

function fnv1a(text) {
  let h = 0x811c9dc5
  for (const ch of text) {
    h ^= ch.codePointAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) deepFreeze(v)
    Object.freeze(value)
  }
  return value
}

const identity = (t) => t

function toVisual(text, visualTextFn) {
  const fn = typeof visualTextFn === 'function' ? visualTextFn : identity
  const out = fn(String(text))
  return typeof out === 'string' ? out : ''
}

function words(text, visualTextFn) {
  return toVisual(text, visualTextFn)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

function isMeaningful(word) {
  return Array.from(word).length >= 3 && !STOP_WORDS.has(word)
}

// Light stem so "train" / "trains" / "cities" / "city" meet; never shown to players.
function stem(word) {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

// ---------------------------------------------------------------------------------------------
// Free-first cost gate
// ---------------------------------------------------------------------------------------------
export function checkBeaconCost({ action, ownerYes = false } = {}) {
  const a = actionByte(action)
  const code = beacon_cost_gate(a, ownerByte(ownerYes))
  const allowed = code === 1
  const paid = a === ACTIONS.PAID_EXTERNAL_READ || a === ACTIONS.PAYMENT_STEP
  return Object.freeze({
    allowed,
    requiresOwnerYes: !allowed && paid,
    invalid: code === 255,
    code,
  })
}

// ---------------------------------------------------------------------------------------------
// Topic + relevance
// ---------------------------------------------------------------------------------------------
export function tokenizeTopic(text, visualTextFn = identity) {
  if (typeof text !== 'string') return Object.freeze([])
  const seen = new Set()
  const out = []
  for (const w of words(text, visualTextFn)) {
    if (!isMeaningful(w) || seen.has(w)) continue
    seen.add(w)
    out.push(w)
    if (out.length >= MAX_TOPIC_TOKENS) break
  }
  return Object.freeze(out)
}

// Relevance counts DISTINCT topic tokens a line touches, so repeating a word never farms weight.
// Repetitive filler ("ice cream, ice cream") is capped below the light-only threshold.
export function measureRelevance(topicTokens, lineText, visualTextFn = identity) {
  const all = typeof lineText === 'string' ? words(lineText, visualTextFn) : []
  const total = all.length
  const counts = new Map()
  for (const w of all) counts.set(w, (counts.get(w) || 0) + 1)
  const uniqueRatio = total === 0 ? 0 : Number((counts.size / total).toFixed(3))
  const maxShare = total === 0 ? 0 : Math.max(...counts.values()) / total
  const isFiller = total >= 2 && (uniqueRatio <= 0.5 || (total >= 4 && maxShare >= 0.5))

  const topicStems = new Map()
  for (const t of Array.isArray(topicTokens) ? topicTokens : []) {
    if (typeof t === 'string' && t) topicStems.set(stem(t), t)
  }
  const meaningful = [...new Set(all.filter(isMeaningful))]
  const matched = new Set()
  for (const w of meaningful) {
    const hit = topicStems.get(stem(w))
    if (hit) matched.add(hit)
  }
  const matchedTokens = Object.freeze([...matched])

  let relevance = 0
  if (topicStems.size > 0 && matched.size > 0) {
    const coverage = Math.min(1, matched.size / Math.min(3, topicStems.size))
    const substance = Math.min(1, meaningful.length / 4)
    relevance = Math.round(255 * coverage * (0.5 + 0.5 * substance))
  }
  if (isFiller) relevance = Math.min(relevance, LIGHT_ONLY_BELOW - 1)
  relevance = clampByte(relevance)

  return Object.freeze({ relevance, matchedTokens, uniqueRatio, isFiller })
}

// ---------------------------------------------------------------------------------------------
// Engine (screen adapter injected so core stays standalone and testable)
// ---------------------------------------------------------------------------------------------
export function createBeaconEngine(screen) {
  const { scanLocalPrivacy, scanTrickCard, visualText } = screen || {}
  for (const [name, fn] of [['scanLocalPrivacy', scanLocalPrivacy], ['scanTrickCard', scanTrickCard], ['visualText', visualText]]) {
    if (typeof fn !== 'function') throw new TypeError(`createBeaconEngine requires screen.${name}(text)`)
  }

  // Fail closed: a malformed privacy result blocks; a malformed trick result flags.
  function privacy(text) {
    const r = scanLocalPrivacy(text)
    if (!r || typeof r !== 'object' || typeof r.blocked !== 'boolean') {
      return { blocked: true, reasons: ['screen-contract'] }
    }
    const reasons = Array.isArray(r.reasons) ? r.reasons.filter((x) => typeof x === 'string') : []
    return { blocked: r.blocked, reasons: r.blocked && reasons.length === 0 ? ['private'] : reasons }
  }
  function trick(text) {
    const r = scanTrickCard(text)
    if (!r || typeof r !== 'object' || typeof r.suspicious !== 'boolean') {
      return { suspicious: true, flags: ['screen-contract'] }
    }
    const flags = Array.isArray(r.flags) ? r.flags.filter((x) => typeof x === 'string') : []
    return { suspicious: r.suspicious, flags: r.suspicious && flags.length === 0 ? ['suspicious'] : flags }
  }

  // Screens both the raw text and its visual form (catches look-alike / hidden-character tricks).
  function screenText(raw) {
    const visual = toVisual(raw, visualText).trim()
    const targets = visual === raw ? [raw] : [raw, visual]
    const reasons = new Set()
    const flags = new Set()
    let blocked = false
    let suspicious = false
    for (const t of targets) {
      const p = privacy(t)
      if (p.blocked) blocked = true
      for (const x of p.reasons) if (p.blocked) reasons.add(x)
      const k = trick(t)
      if (k.suspicious) suspicious = true
      for (const x of k.flags) if (k.suspicious) flags.add(x)
    }
    return { visual, blocked, reasons: [...reasons], suspicious, flags: [...flags] }
  }

  // A name is shown only when it is a clean, non-empty string. Returns null otherwise.
  function screenName(name, trickSink) {
    if (typeof name !== 'string' || name.trim() === '') return null
    const s = screenText(name)
    if (s.suspicious) for (const f of s.flags) trickSink?.add(f)
    if (s.blocked || s.suspicious || s.visual === '') return null
    return capChars(s.visual, MAX_NAME_CHARS)
  }

  function createBeaconWorld({
    postText,
    callerName = null,
    callerTagged = false,
    sides = DEFAULT_SIDES,
    roomBudget = 240,
    calm = false,
  } = {}) {
    if (typeof postText !== 'string' || postText.trim() === '') {
      return Object.freeze({ ok: false, blocked: false, invalid: true, reasons: Object.freeze(['post-text-required']) })
    }
    const post = screenText(postText)
    const trickFlags = new Set(post.flags)
    const cleanCaller = screenName(callerName, trickFlags)
    if (post.blocked) {
      return Object.freeze({ ok: false, blocked: true, reasons: Object.freeze([...post.reasons]) })
    }

    const sideList = Array.isArray(sides) ? sides : DEFAULT_SIDES
    const sideNames = [0, 1].map((i) => screenName(sideList[i], trickFlags) ?? DEFAULT_SIDES[i])
    // Two opposing sides must be distinct; a duplicate pair falls back to the defaults.
    if (sideNames[0].toLowerCase() === sideNames[1].toLowerCase()) {
      sideNames[0] = DEFAULT_SIDES[0]
      sideNames[1] = DEFAULT_SIDES[1]
    }
    const sideFallback = [0, 1].map((i) => sideNames[i] === DEFAULT_SIDES[i] && sideList[i] !== DEFAULT_SIDES[i])

    const showCaller = callerTagged === true && cleanCaller !== null
    const topicTokens = tokenizeTopic(post.visual, visualText)
    const calmOn = Boolean(calm)
    const free = checkBeaconCost({ action: ACTIONS.FREE_LOCAL })
    if (!free.allowed) throw new Error('Free local beacon world must always be allowed')

    const topicLabel = topicTokens.slice(0, 4).join(' ') || 'an open question'
    const premise = capChars(
      `A beacon rises over "${topicLabel}". ${sideNames[0]} and ${sideNames[1]} gather on opposite banks while ${KEEPER} keeps the light.`,
      240,
    )

    const world = {
      id: `beacon-${fnv1a([post.visual, sideNames[0], sideNames[1], calmOn ? 'calm' : 'normal'].join('\u0000'))}`,
      post: capChars(post.visual, MAX_POST_CHARS),
      postFlagged: post.suspicious,
      topicTokens: [...topicTokens],
      sides: sideNames,
      sideFallback,
      callerDisplay: showCaller ? cleanCaller : ANONYMOUS,
      callerAnonymous: !showCaller,
      trickFlags: [...trickFlags],
      storySeed: {
        keeper: KEEPER,
        premise,
        beats: [
          'Spark: the beacon is lit and both sides answer.',
          'Clash: real points push the fight; noise only glows.',
          'Turn: the room budget runs thin and the stronger argument holds the light.',
        ],
        maxBeats: 3,
      },
      roomBudget: clampByte(roomBudget),
      roomBudgetLeft: clampByte(roomBudget),
      activity: 0,
      tempo: world_tempo(0, calmOn ? 1 : 0) / 10,
      calm: calmOn,
      girlsJoined: [...GIRLS_JOINED],
      lines: [],
      linesSeen: 0,
      sideScore: [0, 0],
      cost: { mode: 'free-local', costCents: 0, requiresOwnerYes: free.requiresOwnerYes },
    }
    return Object.freeze({ ok: true, world: deepFreeze(world) })
  }

  function rejected(reasons, extra = {}) {
    return deepFreeze({
      accepted: false,
      ...extra,
      reasons: [...reasons],
      weight: 0,
      emitsLight: false,
      lightOnly: false,
      anonymous: true,
      authorDisplay: ANONYMOUS,
    })
  }

  function assertWorld(world) {
    const ok = world && typeof world === 'object' && Array.isArray(world.sides) && world.sides.length === 2 &&
      Array.isArray(world.lines) && Array.isArray(world.sideScore) && Number.isInteger(world.roomBudgetLeft) &&
      Number.isInteger(world.activity)
    if (!ok) throw new TypeError('feedBeaconLine requires a world from createBeaconWorld')
  }

  function commit(world, entry, { activity, roomBudgetLeft, sideScore }) {
    const lines = [...world.lines, entry]
    const next = {
      ...world,
      activity,
      tempo: world_tempo(activity, world.calm ? 1 : 0) / 10,
      roomBudgetLeft,
      sideScore,
      lines: lines.length > MAX_LINES ? lines.slice(lines.length - MAX_LINES) : lines,
      linesSeen: world.linesSeen + 1,
    }
    return deepFreeze(next)
  }

  function feedBeaconLine(world, { text, side = 0, authorName = null, authorJoined = false, alignmentAngle = 0 } = {}) {
    assertWorld(world)
    if (side !== 0 && side !== 1) {
      return Object.freeze({ world, entry: rejected(['side-must-be-0-or-1'], { invalid: true }) })
    }
    if (typeof text !== 'string' || text.trim() === '') {
      return Object.freeze({ world, entry: rejected(['text-required'], { invalid: true }) })
    }

    const line = screenText(text)
    const trickSink = new Set()
    const cleanAuthor = screenName(authorName, trickSink)
    if (line.blocked) {
      return Object.freeze({ world, entry: rejected(line.reasons, { blocked: true }) })
    }

    const named = authorJoined === true && cleanAuthor !== null
    const base = {
      accepted: true,
      blocked: false,
      index: world.linesSeen,
      side,
      sideName: world.sides[side],
      text: capChars(line.visual, MAX_LINE_CHARS),
      authorDisplay: named ? cleanAuthor : ANONYMOUS,
      anonymous: !named,
    }

    if (line.suspicious) {
      // Inert read-only data: recorded, never obeyed, zero push, zero activity, zero budget spent.
      const entry = deepFreeze({
        ...base,
        flagged: true,
        trickFlags: [...line.flags],
        relevance: 0,
        matchedTokens: [],
        isFiller: false,
        rawWeight: word_weight(0, 1),
        dropped: 0,
        weight: 0,
        alignmentAngle: angleByte(alignmentAngle),
        emitsLight: false,
        lightOnly: false,
      })
      const next = commit(world, entry, {
        activity: world.activity,
        roomBudgetLeft: world.roomBudgetLeft,
        sideScore: [...world.sideScore],
      })
      return Object.freeze({ world: next, entry })
    }

    const m = measureRelevance(world.topicTokens, line.visual, visualText)
    const rawWeight = word_weight(m.relevance, 0)
    const dropped = drop(rawWeight, world.roomBudgetLeft)
    const angle = angleByte(alignmentAngle)
    const weight = kept(dropped, angle)
    const entry = deepFreeze({
      ...base,
      flagged: false,
      trickFlags: [],
      relevance: m.relevance,
      matchedTokens: [...m.matchedTokens],
      isFiller: m.isFiller,
      uniqueRatio: m.uniqueRatio,
      rawWeight,
      dropped,
      weight,
      alignmentAngle: angle,
      emitsLight: true,
      lightOnly: m.relevance < LIGHT_ONLY_BELOW,
    })
    const sideScore = [...world.sideScore]
    sideScore[side] += weight
    const next = commit(world, entry, {
      activity: Math.min(255, world.activity + 1),
      roomBudgetLeft: world.roomBudgetLeft - dropped,
      sideScore,
    })
    return Object.freeze({ world: next, entry })
  }

  return Object.freeze({ createBeaconWorld, feedBeaconLine })
}
