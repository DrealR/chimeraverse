// Only orders with a playable action reach the controller.
import {chat_route,seat_continuity} from './laws.mjs'

const clean = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[!?.]+$/u, '')
    .replace(/\s+/gu, ' ')
    .trim()

const NEGATION =
  /\b(?:do not|don't|dont|never|stop trying to|no\s+(?:beam|fire|fireball|pizza|grow|shrink|cage|walk|run|fly|strike|punch|kick|grab|guard|hurl|dodge))\b/u
const LAND_RE =
  /^(?:stop (?:flying|hovering)|(?:get|come|go|fly|drop) (?:back )?down(?: (?:to|on|onto) (?:the )?(?:ground|floor|street|roof|land))?|(?:get|come|go|fly|drop) (?:back )?(?:to|on|onto) (?:the )?(?:ground|floor|street|roof|land)|(?:land|touch down|descend)(?: (?:on|at) (?:the )?(?:ground|floor|street|roof))?)$/
const WALK_RE =
  /^(?:start )?(?:walk|run|jog|stroll|take (?:a few |some )?steps?)(?: (?:forwards?|ahead|around|left|right))?(?: (?:on|along|across) (?:the )?(?:ground|floor|road|street|roof|land|ground level))?$/
const FLY_RE = /^(?:start flying|take off|fly|fly up|fly again|go back up|go up|rise|hover|jump|leap|soar|lift off)$/
const FIRE_RE =
  /^(?:(?:do|cast|shoot|throw|launch|use|fire) (?:a |the )?)?(?:fire ?ball|fire ?attack|flame ?attack|flame ?burst|fire ?blast|beam ?attack|laser|energy ?blast|blast|fire|beam)(?: (?:him|her|them|opponent|rival))?$/
const FAST_RE =
  /^(?:(?:go|move|fly|run) )?(?:super ?sonic|sonic ?speed|hyper ?speed|full ?speed|speed up|boost|dash|sprint|zoom|rush|fast|faster)$/
const AWAY_RE = /^(?:run away|fly away|back up|back off|retreat|flee|pull back|get away|escape|evade)$/
const STRIKE_RE =
  /^(?:punch|kick|hit|attack|slash|swing|jab|saber(?: strike| slash)?)(?: (?:him|her|them|opponent|rival))?$/
const GUARD_RE = /^(?:block|shield|shield up|ice shield|defend|protect|parry|put up (?:a )?(?:shield|guard))$/
const NEAR_RE = /^(?:get closer|come closer|move closer|close in|charge|approach)$/
const GRAB_RE = /^(?:catch|grab)(?: (?:him|her|them|opponent|rival))?$/
const HURL_RE = /^(?:throw|toss|hurl)(?: (?:him|her|them|opponent|rival))?$/
const MOVE_LEFT_RE = /^(?:go|move|fly|step|dodge) left$/
const MOVE_RIGHT_RE = /^(?:go|move|fly|step|dodge) right$/
const STOP_RE = /^(?:cancel|stop|stop (?:moving|walking|running|everything)|stand still|wait|hold still)$/
const RELINQUISH_RE =
  /^(?:release seat|give up seat|give back seat|let (?:the )?computer play|computer take over|leave seat|step back|unclaim(?: seat)?)$/
const SIDE_SWITCH_RE = /^(?:(?:switch|change|swap|move) (?:to )?)(?:(?:side|player|team|fighter)\s*)?#?([12]|one|two)(?:\b|$)\s*[:,.-]?\s*/

const TARGET_RE =
  '(?:(?:your|their|the|my|our|other) )?(opponent|enemy|opponents?|rival|brother|other (?:fighter|player)|player [12]|them|him|her|me|myself|yourself|us|self)'

const PIZZA_RE = new RegExp(
  `^(?:turn|make|transform|change|shapeshift|morph) ${TARGET_RE} (?:(?:in ?to|to) )?(?:a |some )?(?:slice of )?pizza$`,
)
const INTENT_CODES = Object.freeze({
  unknown: 0,
  pickSide: 1,
  ambiguousMove: 2,
  land: 3,
  walk: 4,
  combat: 5,
  stop: 6,
  pizza: 7,
})

function resolveTarget(who) {
  if (!who) return 'rival'
  if (/^(?:me|myself|yourself|us|self)$/.test(who)) return 'self'
  if (who === 'player 1') return 'one'
  if (who === 'player 2') return 'two'
  return 'rival'
}

function step(kind, extra = null) {
  return extra ? { kind, ...extra } : { kind }
}

function stripPolite(s) {
  return s
    .replace(
      /^(?:(?:yo|hey|nah|alright|actually|instead|wait(?: a sec)?|ok(?:ay)?)[, ]+)*(?:please |can you |could you |i want you to |i want to |let's |lets |please make (?:her|him|them) |make (?:her|him|them) )?/u,
      '',
    )
    .replace(/(?: please| now| right now)$/u, '')
    .trim()
}

function parseSingleClause(rawClause, read, sides, opts) {
  const s = stripPolite(rawClause)
  if (!s || NEGATION.test(s)) return null

  if (AWAY_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('away')] }
  if (LAND_RE.test(s)) return { code: INTENT_CODES.land, steps: [step('land')] }
  if (WALK_RE.test(s)) {
    const target = /\bleft\b/.test(s) ? 'left' : /\bright\b/.test(s) ? 'right' : 'ahead'
    return { code: INTENT_CODES.walk, steps: [step('land'), step('walk', { target, ...(/\b(?:run|jog)\b/.test(s) ? {run:true} : {}) })] }
  }
  if (FLY_RE.test(s)) return { code: INTENT_CODES.ambiguousMove, steps: [step('up')] }
  if (FIRE_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('beam')] }
  if (FAST_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('fast')] }
  if (STRIKE_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('strike')] }
  if (GUARD_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('guard')] }
  if (NEAR_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('near')] }
  if (GRAB_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('grab')] }
  if (HURL_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('hurl')] }
  if (MOVE_LEFT_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('left')] }
  if (MOVE_RIGHT_RE.test(s)) return { code: INTENT_CODES.combat, steps: [step('right')] }

  const pizzaM = PIZZA_RE.exec(s)
  if (pizzaM || /^(?:pizza|pizza them|pizza spell)$/.test(s)) {
    return {
      code: INTENT_CODES.pizza,
      steps: [step('pizza', { target: resolveTarget(pizzaM?.[1]) })],
    }
  }
  if (STOP_RE.test(s)) return { code: INTENT_CODES.stop, steps: [step('stop')] }

  // Shared multilingual move reader (reject ambiguous side changes inside a sequence)
  const got = read(s, sides)
  if (got?.move && got.side == null) return { code: INTENT_CODES.combat, steps: [step(got.move)] }
  return null
}

// Deterministic bounded exact-word-partition for unpunctuated multi-action chunks
// like "run stop flying", "stop flying walk", or "fly fireball".
// Every token must match a valid clause; unknown trailing words fail closed.
function parseClauseOrSplit(rawClause, read, sides, opts) {
  const direct = parseSingleClause(rawClause, read, sides, opts)
  if (direct) return [direct]

  const cleaned = stripPolite(rawClause)
  if (!cleaned || NEGATION.test(cleaned)) return null
  const words = cleaned.split(' ')
  if (words.length < 2 || words.length > 18) return null

  const memo = new Map()
  const solve = (start, depth) => {
    if (start === words.length) return []
    if (depth >= 8) return null
    const key = start * 16 + depth
    if (memo.has(key)) return memo.get(key)

    const maxEnd = Math.min(words.length, start + 10)
    // Longest valid prefix first so "run away" stays [away] and "stop flying" stays [land].
    for (let end = maxEnd; end > start; end--) {
      if (start === 0 && end === words.length) continue
      const candidate = words.slice(start, end).join(' ')
      const hit = parseSingleClause(candidate, read, sides, opts)
      if (!hit) continue
      const tail = solve(end, depth + 1)
      if (tail !== null) {
        const out = [hit, ...tail]
        memo.set(key, out)
        return out
      }
    }
    memo.set(key, null)
    return null
  }
  return solve(0, 0)
}

export function parseChatFusion(line, read, sides, previous, opts = {}) {
  const miss = (reason) => ({ ok: false, reason, route: 0 })
  if (
    typeof line !== 'string' ||
    line.length > 220 ||
    /[\p{Cc}\p{Cf}<>{}\\/@]|https?:|www\.|[a-z0-9]\.[a-z]/iu.test(line)
  ) {
    return miss('Try a short game command without links.')
  }
  const text = clean(line)
  if (!text) return miss('Pick a side or type a move.')
  if (NEGATION.test(text)) return miss('I held that move. Tell me what to do instead.')

  const activeSideByte = previous === 0 ? 1 : previous === 1 ? 2 : 0

  if (RELINQUISH_RE.test(text)) {
    const stateCode = seat_continuity(activeSideByte, 3)
    return {
      ok: true,
      relinquish: true,
      side: undefined,
      steps: [],
      route: stateCode,
    }
  }

  let working = text
  let explicitSide = null
  const sw = SIDE_SWITCH_RE.exec(working)
  if (sw) {
    explicitSide = Number(['2', 'two'].includes(sw[1]))
    working = working.slice(sw[0].length)
  } else {
    const m = /^(?:(?:side|player|team|fighter)\s*)?#?([12]|one|two)(?:\b|$)\s*[:,.-]?\s*/.exec(working)
    if (m) {
      explicitSide = Number(['2', 'two'].includes(m[1]))
      working = working.slice(m[0].length)
    }
  }

  const side = explicitSide !== null ? explicitSide : previous ?? 0
  const rest = working

  if (explicitSide !== null && !rest) {
    return { ok: true, side, steps: [], route: chat_route(INTENT_CODES.pickSide, activeSideByte) }
  }

  // Handle the word that could be an answer or a move ("fly" / "fly up") cleanly via compiled Rattle chat_route!
  if (explicitSide === null && FLY_RE.test(stripPolite(text))) {
    const simpleFly = read(text, sides)
    if (simpleFly?.side != null) {
      const route = chat_route(INTENT_CODES.ambiguousMove, activeSideByte)
      if (route === 2) return { ok: true, side: simpleFly.side, steps: [], route }
      return { ok: true, side: previous ?? 0, steps: [step('up')], route }
    }
  }

  // Protect grounded "run" before falling through to read(text, sides) where
  // legacy words.mjs maps standalone "run" to `away`.
  if (explicitSide === null && !WALK_RE.test(stripPolite(text))) {
    const simple = read(text, sides)
    if (simple?.side != null && !simple.move) {
      return { ok: true, side: simple.side, steps: [], route: chat_route(INTENT_CODES.pickSide, activeSideByte) }
    }
    if (simple?.move && simple.side != null) {
      if (activeSideByte > 0 && FLY_RE.test(stripPolite(text))) {
        return {
          ok: true,
          side: previous,
          steps: [step('up')],
          route: chat_route(INTENT_CODES.ambiguousMove, activeSideByte),
        }
      }
      return {
        ok: true,
        side: simple.side,
        steps: [step(simple.move)],
        route: chat_route(INTENT_CODES.combat, activeSideByte),
      }
    }
  }

  const rawClauses = rest.split(
    /\s*(?:[,;]+\s*(?:(?:and |and then |then )?)|\b(?:and then|then|and|after that|next)\b)\s*/u,
  )
  const steps = []
  let lastRoute = 0
  for (let i = 0; i < rawClauses.length; i++) {
    const parts = parseClauseOrSplit(rawClauses[i], read, sides, opts)
    if (!parts) {
      return miss(
        'I couldn’t do ' +
          (rawClauses.length > 1 ? 'step ' + (i + 1) : 'that') +
          '. No moves sent. Try “run”, “guard” or “beam”.',
      )
    }
    for (const parsed of parts) {
      const route = chat_route(parsed.code, activeSideByte)
      if (route === 0) return miss('That command is outside the permitted moves.')
      lastRoute = route
      for (const action of parsed.steps) {
        if (action.kind === 'land' && ['land', 'walk'].includes(steps.at(-1)?.kind)) continue
        steps.push(action)
      }
      if (steps.length > 8) return miss('Use up to eight moves at a time.')
    }
  }
  return { ok: true, side, steps, route: lastRoute }
}

export function buildTruthfulPresence({
  localSide = undefined,
  roundIndex = 0,
  question = '',
  buildUrl = './',
  liveLogUrl = './',
  anonSessionId = 'anon-local',
  measuredAtIso = new Date().toISOString(),
  relayDestinationsActive = null,
} = {}) {
  const validSide = localSide === 0 || localSide === 1 ? localSide : undefined
  const safeAnon =
    typeof anonSessionId === 'string' && /^[a-z0-9_-]{4,32}$/i.test(anonSessionId)
      ? anonSessionId
      : 'anon-local'
  const seats = [
    Object.freeze({
      side: 1,
      controller: validSide === 0 ? 'local-player' : 'computer',
      label: validSide === 0 ? 'You' : 'Computer',
      verifiedHuman: validSide === 0 ? 'local-browser-only' : false,
    }),
    Object.freeze({
      side: 2,
      controller: validSide === 1 ? 'local-player' : 'computer',
      label: validSide === 1 ? 'You' : 'Computer',
      verifiedHuman: validSide === 1 ? 'local-browser-only' : false,
    }),
  ]
  return Object.freeze({
    scope: 'local-browser-match',
    anonSessionId: safeAnon,
    roundIndex: Number.isSafeInteger(roundIndex) && roundIndex >= 0 ? roundIndex : 0,
    question: typeof question === 'string' ? question.slice(0, 120) : '',
    seats: Object.freeze(seats),
    counts: Object.freeze({
      localControlledSeats: validSide == null ? 0 : 1,
      computerSeats: validSide == null ? 2 : 1,
      connectedSessions: 'unknown',
      uniqueHumans: 'unknown',
      spectators: 'unknown',
      streamViewers: 'unknown',
      relayDestinationsActive:
        Number.isSafeInteger(relayDestinationsActive) && relayDestinationsActive >= 0
          ? relayDestinationsActive
          : 'unknown',
    }),
    links: Object.freeze({
      playable: buildUrl,
      workLog: liveLogUrl,
    }),
    relationships: Object.freeze([
      Object.freeze({ from: safeAnon, edge: 'controls-local-seat', to: validSide == null ? 'none' : `side-${validSide + 1}` }),
      Object.freeze({ from: 'local-match', edge: 'published-build', to: buildUrl }),
      Object.freeze({ from: 'public-worklog', edge: 'separate-page', to: liveLogUrl }),
    ]),
    provenance: Object.freeze({
      measuredAtIso,
      basis: 'local-controller-state-only',
      fakeCrowdAllowed: false,
      personalIdentityCollected: false,
    }),
  })
}
