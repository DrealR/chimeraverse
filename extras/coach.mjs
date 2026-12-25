// What Settle It understands, and what a waiting order does.
// Covers:
// 1) parse() — drop-in for directions.mjs passing the 38 cases
//    ("1 run", "1 run stop flying", "2 run stop flying", "run away", refusals,
//    the question that asks about flying, and reshaping spells) + single-letter typo
//    suggestions (offered in reason only, NEVER auto-executed).
// 2) analyzePhrase() + whole() — the word-conservation check (every typed
//    word lands in exactly one typed part; 0 words dropped silently).
// 3) inspectContact(m, side) — reads ONLY real fight/arena.mjs confirmations
//    (f.seam?.it?.s active beam clash, real 'clash' event from m.s.events,
//    f.hold/f.heldBy grapple, f.act/f.draw/f.step in-flight action, f.down/f.wait
//    recovery). Proximity alone NEVER invents a clash!
// 4) controller() — drop-in for coach.mjs governed by compiled Rattle
//    seat_continuity, action_recovery, and queue_wait_gate:
//    - keeps a waiting order & readable progress alive through confirmed real
//      beam, blade or grapple contact,
//    - releases and executes on the VERY FIRST legal free tick,
//    - still times out non-contact stalls cleanly at 4.5s (wait_band >= 45),
//    - preserves the same-frame correction hint guard,
//    - covers round end, queue replacement, cancel, non-lock timeout, and
//      practice-vs-competitive seat switching with zero invented contact.
// 5) bindOuterInput() — outer-shell input hook clearing rejected text on round reset.
// 6) buildTruthfulPresence() — honest local-only presence counts (no fake crowds).
import { seat_continuity, action_recovery, queue_wait_gate } from './laws.mjs'
import { parseChatFusion, buildTruthfulPresence } from './directions.mjs'
import { supported, landing } from './terrain.mjs'
export {supported,landing}

const { abs, min, max, hypot } = Math
const REST = 2.2
const CRUISE = 58
const PROGRESS_INTERVAL = 0.8
const clamp = (x, n) => min(n, max(-n, x))
const sideName = (i) => 'Side ' + (i + 1)
const word = (k) =>
  ({ land: 'Land', walk: 'Walk', pizza: 'Pizza form', up: 'Fly up', stop: 'Stop' }[k] ?? k[0].toUpperCase() + k.slice(1))

const ABC = 'abcdefghijklmnopqrstuvwxyz'
const SMALL_WORDS = new Set([
  'a', 'an', 'the', 'and', 'then', 'so', 'now', 'please', 'just',
  'to', 'at', 'on', 'in', 'of', 'with', 'him', 'her', 'them', 'it',
  'my', 'your', 'their', 'go', 'do', 'can', 'you', 'i', 'want', 'make', 'lets', 'let', 'me',
])
const NOT_WORDS = new Set(['not', 'dont', 'never', 'no', 'without'])
const SUGGEST_CANDIDATES = Object.freeze([
  'beam', 'guard', 'strike', 'hurl', 'grab', 'spin', 'fast', 'well', 'dodge',
  'down', 'near', 'up', 'left', 'right', 'away', 'walk', 'run', 'land', 'fly', 'pizza', 'stop',
])
const COMMON_NON_TYPO = new Set(['come', 'home', 'some', 'more', 'move', 'fight', 'time', 'line', 'make', 'take'])

const BODY_LABELS = Object.freeze([
  'free',
  'in-action',
  'recovering',
  'beam-clash',
  'blade-clash',
  'grapple-lock',
  'round-over',
])

const MOVEMENT_KINDS = new Set(['land', 'walk', 'up', 'down', 'left', 'right', 'near', 'away', 'fast'])
const DEFENSIVE_KINDS = new Set(['guard', 'dodge'])

export function classifyIntent(kind) {
  if (!kind || typeof kind !== 'string') return 0
  if (kind === 'stop') return 4
  if (DEFENSIVE_KINDS.has(kind)) return 3
  if (MOVEMENT_KINDS.has(kind)) return 1
  return 2
}

/**
 * Truthful contact & legal-recovery inspector reading ONLY confirmed fight/arena.mjs
 * + two/match.mjs body state. Proximity alone NEVER invents a clash!
 */
export function inspectContact(m, side) {
  if (!m || m.phase === 'over' || side == null) {
    return Object.freeze({
      bodyState: 6,
      label: BODY_LABELS[6],
      contact: 'none',
      clashing: false,
      legalFree: false,
      detail: 'round-over',
    })
  }
  const f = m.s?.f?.[side]
  if (!f || f.out) {
    return Object.freeze({
      bodyState: 6,
      label: BODY_LABELS[6],
      contact: 'none',
      clashing: false,
      legalFree: false,
      detail: 'out',
    })
  }

  // 1. Real active beam clash seam from fight/clashes.mjs (push, strain, release)
  if (f.seam?.it?.s && !f.seam.it.s.over) {
    const seamState = f.seam.it.s
    const leaners = Array.isArray(seamState.lean) ? seamState.lean.filter((l) => l.on).length : null
    return Object.freeze({
      bodyState: 3,
      label: BODY_LABELS[3],
      contact: 'beam-clash',
      clashing: true,
      legalFree: false,
      push: Number.isFinite(f.push) ? f.push : null,
      strain: leaners,
      at: Array.isArray(seamState.at) ? [...seamState.at] : null,
      detail: 'beam-clash-active',
    })
  }

  // 2. Only fight/arena.mjs can confirm blade contact. Proximity alone is insufficient.
  const opp = m.s?.f?.[1 - side]
  const events = Array.isArray(m.s?.events) ? m.s.events : []
  const clashEvent = events.find(
    (ev) => ev?.type === 'clash' && (ev.by === side || ev.to === side || (ev.by == null && ev.to == null)),
  )
  const dist =
    Array.isArray(f.x) && Array.isArray(opp?.x)
      ? hypot(f.x[0] - opp.x[0], f.x[1] - opp.x[1], f.x[2] - opp.x[2])
      : Infinity
  if (clashEvent) {
    return Object.freeze({
      bodyState: 4,
      label: BODY_LABELS[4],
      contact: 'blade-clash',
      clashing: true,
      legalFree: false,
      distance: Number.isFinite(dist) ? Number(dist.toFixed(2)) : null,
      detail: 'blade-clash-event',
    })
  }

  // 3. Real physical grapple / hold lock
  const heldByCount = Array.isArray(f.heldBy) ? f.heldBy.length : 0
  if (f.hold || heldByCount > 0) {
    return Object.freeze({
      bodyState: 5,
      label: BODY_LABELS[5],
      contact: 'grapple-lock',
      clashing: true,
      legalFree: false,
      holding: Boolean(f.hold),
      heldBy: heldByCount,
      detail: f.hold?.piece ? 'holding-debris' : f.hold ? 'holding-opponent' : 'held-by-opponent',
    })
  }

  // 4. Real hit-stun or post-swing recovery window (f.down > 0 || f.wait > 0)
  if ((f.down ?? 0) > 0 || (f.wait ?? 0) > 0) {
    return Object.freeze({
      bodyState: 2,
      label: BODY_LABELS[2],
      contact: 'none',
      clashing: false,
      legalFree: false,
      down: Number((f.down ?? 0).toFixed(3)),
      wait: Number((f.wait ?? 0).toFixed(3)),
      detail: (f.down ?? 0) > 0 ? 'hit-stun-recovery' : 'swing-recovery',
    })
  }

  // 5. Real in-flight strike / beam draw / dodge step
  if (f.act || f.draw || f.step) {
    return Object.freeze({
      bodyState: 1,
      label: BODY_LABELS[1],
      contact: 'none',
      clashing: false,
      legalFree: false,
      actionKind: f.act ? (f.act.kind ?? 'strike') : f.draw ? 'beam-draw' : 'dodge-step',
      detail: f.act ? 'finishing-strike' : f.draw ? 'gathering-beam' : 'finishing-dodge',
    })
  }

  // 6. Free to act immediately (zero invented clash)
  return Object.freeze({
    bodyState: 0,
    label: BODY_LABELS[0],
    contact: 'none',
    clashing: false,
    legalFree: true,
    guarding: (f.guard ?? -1) >= 0,
    detail: (f.guard ?? -1) >= 0 ? 'guarding' : 'free',
  })
}

function singleEditSlips(w) {
  const out = new Set()
  for (let i = 0; i <= w.length; i++) {
    const a = w.slice(0, i)
    const b = w.slice(i)
    if (b) out.add(a + b.slice(1))
    if (b.length > 1) out.add(a + b[1] + b[0] + b.slice(2))
    for (const c of ABC) {
      out.add(a + c + b)
      if (b) out.add(a + c + b.slice(1))
    }
  }
  out.delete(w)
  return out
}

export function suggestSpelling(rawWord) {
  const w = String(rawWord || '').toLowerCase()
  if (!/^[a-z]{4,12}$/.test(w) || COMMON_NON_TYPO.has(w)) return null
  const slips = singleEditSlips(w)
  const hits = SUGGEST_CANDIDATES.filter((cand) => slips.has(cand))
  return hits.length === 1 ? hits[0] : null
}

export function analyzePhrase(line, read, sides, previous) {
  if (
    typeof line !== 'string' ||
    line.length > 220 ||
    /[\p{Cc}\p{Cf}<>{}\\/@]|https?:|www\.|[a-z0-9]\.[a-z]/iu.test(line)
  ) {
    return null
  }
  const words = line
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return { side: previous ?? null, words: [], parts: [], steps: [], suggestions: [] }

  const ask = (span) => {
    const r = parseChatFusion('1 ' + span, read, sides, 0)
    return r.ok && r.steps.length ? r.steps : null
  }

  const parts = []
  const suggestions = []
  let i = 0
  let side = previous ?? null

  if (['side', 'player', 'team', 'fighter'].includes(words[0]) && /^([12]|one|two)$/.test(words[1] ?? '')) {
    parts.push({ as: 'small', words: [words[0]] })
    i = 1
  }
  if (/^([12]|one|two)$/.test(words[i] ?? '')) {
    side = ['2', 'two'].includes(words[i]) ? 1 : 0
    parts.push({ as: 'side', words: [words[i++]] })
  }

  while (i < words.length) {
    let hit = null
    for (let n = Math.min(9, words.length - i); n > 0 && !hit; n--) {
      const spanWords = words.slice(i, i + n)
      if (spanWords.some((w) => NOT_WORDS.has(w))) continue
      const found = ask(spanWords.join(' '))
      if (found) hit = { n, steps: found }
    }
    const prevNot = parts.at(-1)?.as === 'not'
    if (hit) {
      parts.push({ as: prevNot ? 'refused' : 'move', words: words.slice(i, i + hit.n), steps: hit.steps })
      i += hit.n
      continue
    }
    const w = words[i++]
    if (NOT_WORDS.has(w)) {
      parts.push({ as: 'not', words: [w] })
      continue
    }
    const guess = suggestSpelling(w)
    if (guess) {
      parts.push({ as: prevNot ? 'refused' : 'near', words: [w], meant: guess })
      if (!prevNot) suggestions.push({ typed: w, meant: guess })
      continue
    }
    if (SMALL_WORDS.has(w)) {
      parts.push({ as: 'small', words: [w] })
      continue
    }
    parts.push({ as: 'unknown', words: [w] })
  }

  const steps = []
  for (const p of parts) {
    if (p.as !== 'move') continue
    for (const s of p.steps) {
      if (s.kind === 'land' && ['land', 'walk'].includes(steps.at(-1)?.kind)) continue
      steps.push(s.target ? { kind: s.kind, target: s.target, ...(s.run ? { run: true } : {}) } : { kind: s.kind })
    }
  }
  return { side, words, parts, steps: steps.slice(0, 8), suggestions }
}

export const whole = (result) =>
  Boolean(result) && result.parts.flatMap((p) => p.words).join(' ') === result.words.join(' ')

export function parse(line, read, sides, previous, opts = {}) {
  const res = parseChatFusion(line, read, sides, previous, opts)
  if (res.ok) {
    if (res.relinquish) return { ok: true, relinquish: true, side: undefined, steps: [] }
    const steps = res.steps.map((s) =>
      s.target ? { kind: s.kind, target: s.target, ...(s.run ? { run: true } : {}) } : { kind: s.kind },
    )
    return { ok: true, side: res.side, steps }
  }
  const analysis = analyzePhrase(line, read, sides, previous)
  const hint = analysis?.suggestions?.[0]
  const reason = hint ? `I couldn’t do "${hint.typed}". Did you mean "${hint.meant}"?` : res.reason
  return {
    ok: false,
    reason,
    ...(hint ? { suggestion: hint.meant } : {}),
  }
}

function formatPlan(list) {
  return list.map((s) => (s.run ? 'Run' : word(s.kind))).join(' → ')
}

const HUMAN_DETAIL = Object.freeze({
  'finishing-strike': 'finishing a strike',
  'finishing-dodge': 'finishing a dodge',
  'swing-recovery': 'recovering from a swing',
  'hit-stun-recovery': 'recovering from a hit',
  'gathering-beam': 'charging a beam',
})

function contactReasonText(contact, elapsedSec) {
  const sec = elapsedSec >= 0.5 ? ` ${elapsedSec.toFixed(1)}s` : ''
  if (contact.contact === 'beam-clash') {
    const pushing = contact.strain ? `${contact.strain} pushing` : 'pushing'
    return `beam clash (${pushing}${sec})`
  }
  if (contact.contact === 'blade-clash') return `blade clash${sec}`
  if (contact.contact === 'grapple-lock') return `${contact.detail.replace(/-/g, ' ')}${sec}`
  return HUMAN_DETAIL[contact.detail] ?? contact.detail.replace(/-/g, ' ')
}

export function controller(read, report = () => {}, hooks = {}) {
  const seatMode = hooks?.mode === 'competitive' ? 'competitive' : 'practice'
  let side
  let active = null
  let steps = []
  let queued = []
  let contactWait = 0
  let nonContactWait = 0
  let lastWaitAt = null
  let lastProgressAt = -Infinity
  let last = null
  let until = 0
  let message = ''
  // Keep a newer invalid-input correction
  // visible when an earlier move advances in the same frame.
  let correction = null
  let hold = null
  let slot = 0
  let count = 0
  let visitor = null
  let roundToken = 0
  let lastStatus = Object.freeze({
    phase: 'idle',
    side: undefined,
    contact: 'none',
    clashing: false,
    bodyState: 0,
    activeAction: null,
    queuedKinds: Object.freeze([]),
    contactWaitSec: 0,
    nonContactWaitSec: 0,
    detail: 'ready',
  })
  const resetListeners = new Set()
  if (typeof hooks?.onRoundReset === 'function') resetListeners.add(hooks.onRoundReset)

  const sideByte = () => (side === 0 ? 1 : side === 1 ? 2 : 0)
  const currentLine = (now) => (correction && now < correction.until ? correction.text : now < until ? message : '')

  function setLiveStatus(phase, contactInfo, detail) {
    lastStatus = Object.freeze({
      phase,
      side,
      contact: contactInfo?.contact ?? 'none',
      clashing: Boolean(contactInfo?.clashing),
      bodyState: contactInfo?.bodyState ?? 0,
      activeAction: active?.kind ?? null,
      queuedKinds: Object.freeze(queued.map((s) => s.kind)),
      contactWaitSec: Number(contactWait.toFixed(2)),
      nonContactWaitSec: Number(nonContactWait.toFixed(2)),
      detail,
    })
  }

  function tell(line, now, keep = 4) {
    message = line
    until = keep > 0 ? now + keep : 0
    report(currentLine(now))
  }

  function resetQueueClocks() {
    queued = []
    contactWait = 0
    nonContactWait = 0
    lastWaitAt = null
    lastProgressAt = -Infinity
  }

  function release() {
    if (!visitor) return
    const { id, m } = visitor
    if (m?.s?.f?.[id]) delete m.s.f[id].course
    m?.leave?.(id)
    visitor = null
  }

  function clear({ keepQueue = false } = {}) {
    release()
    steps = []
    active = null
    hold = null
    if (!keepQueue) resetQueueClocks()
    if (last?.s?.f) {
      for (const f of last.s.f) {
        delete f.course
        delete f.stride
        delete f.onFoot
        delete f.pathStep
      }
    }
  }

  function reset(m, r, now) {
    if (m === last) return false
    const prevLast = last
    clear()
    last = m
    if (m?.s?.f) {
      for (const f of m.s.f) {
        delete f.pie
        delete f.course
        delete f.stride
        delete f.onFoot
        delete f.pathStep
      }
    }
    if (!prevLast) return false

    const code = seat_continuity(sideByte(), 1)
    side = code === 1 ? 0 : code === 2 ? 1 : undefined
    message = ''
    correction = null
    until = 0
    roundToken++
    report('')
    setLiveStatus('idle', inspectContact(m, side), 'round-reset')

    if (side != null && r?.say && m?.phase !== 'over') {
      r.crowd?.selectLocal?.(side)
      r.say({ from: 'here', text: String(side + 1), at: now })
    }
    const payload = { roundToken, side, clearInput: true, clearError: true }
    for (const fn of resetListeners) fn(payload)
    return true
  }

  function selectSeat(targetSide, r, now) {
    if (targetSide !== 0 && targetSide !== 1) return false
    if (!r) return false
    reset(r.match, r, now)
    correction = null
    if (seatMode === 'competitive' && side != null && side !== targetSide && r.match.phase === 'fight') {
      tell('Seat switching in competitive mode waits for round end or "release seat".', now, 5)
      setLiveStatus('blocked', inspectContact(r.match, side), 'competitive-seat-lock')
      return false
    }
    if (side != null && side !== targetSide) r.match.leave?.(side)
    clear()
    side = targetSide
    r.crowd?.selectLocal?.(side)
    r.say({ from: 'here', text: String(side + 1), at: now })
    setLiveStatus('accepted', inspectContact(r.match, side), 'seat-selected')
    tell(sideName(side) + ' is yours. Speak or type any move without a number.', now, 6)
    return true
  }

  function releaseSeat(r, now) {
    correction = null
    const code = seat_continuity(sideByte(), 3)
    if (code === 3 && side != null) r?.match?.leave?.(side)
    clear()
    side = undefined
    r?.crowd?.selectLocal?.(undefined)
    setLiveStatus('idle', null, 'seat-released')
    tell('Computer took over both sides. Type 1 or 2 anytime.', now, 6)
    return true
  }

  function submit(text, r, now) {
    if (!r) {
      tell('The city is loading. Try again in a moment.', now)
      return false
    }
    reset(r.match, r, now)
    correction = null
    const parsed = parse(text, read, r.question.sides, side)
    if (!parsed.ok) {
      correction = { text: parsed.reason, until: now + 8 }
      setLiveStatus('blocked', inspectContact(r.match, side), 'invalid-command')
      tell(parsed.reason, now, 8)
      return false
    }
    if (parsed.relinquish) return releaseSeat(r, now)

    if (r.match.phase === 'over') {
      const code = seat_continuity(sideByte(), 2)
      side = code === 5 ? 0 : code === 6 ? 1 : undefined
      resetQueueClocks()
      setLiveStatus('blocked', inspectContact(r.match, side), 'round-over-no-replay')
      const msg =
        side != null
          ? `Round over. ${sideName(side)} stays yours when the next question appears.`
          : 'Round over. Pick a side when the next question appears.'
      tell(msg, now, 4)
      return false
    }

    if (seatMode === 'competitive' && side != null && parsed.side !== side && r.match.phase === 'fight') {
      setLiveStatus('blocked', inspectContact(r.match, side), 'competitive-seat-lock')
      tell(`You hold ${sideName(side)} this round. Say "release seat" or wait for the next round to switch.`, now, 6)
      return false
    }

    const switchingSide = side != null && parsed.side !== side
    if (switchingSide) {
      r.match.leave?.(side)
      clear()
    }
    side = parsed.side
    r.crowd?.selectLocal?.(side)
    r.say({ from: 'here', text: String(side + 1), at: now })

    if (!parsed.steps.length) {
      clear()
      setLiveStatus('accepted', inspectContact(r.match, side), 'seat-selected')
      tell(sideName(side) + ' is yours. Try “run stop flying” or “walk then beam”.', now, 7)
      return true
    }

    // Inspect REAL physics state (no teleporting mid-punch/clash/recovery!)
    const contact = inspectContact(r.match, side)
    const firstIntent = classifyIntent(parsed.steps[0].kind)
    const gate = action_recovery(contact.bodyState, firstIntent)

    if (gate === 0) {
      setLiveStatus('blocked', contact, 'action-blocked')
      tell('Cannot act right now. Wait for the next round.', now, 4)
      return false
    }

    // Explicit stop / cancel or legal release from clash/grapple
    if (parsed.steps[0].kind === 'stop' || gate === 5) {
      clear()
      steps = parsed.steps.slice()
      count = steps.length
      slot = 0
      setLiveStatus('executing', contact, gate === 5 ? 'releasing-lock' : 'stopping')
      tell(sideName(side) + (gate === 5 ? '  ·  Releasing lock…' : '  ·  Stopped (queue cleared)'), now, 4)
      return true
    }

    // Legal recovery / clash / grapple queuing (gate 2, 3, or 4):
    // Keep the current physical action or confirmed clash running naturally,
    // replace any prior queued plan cleanly, reset non-contact wait, and keep honest contact wait!
    if (gate === 2 || gate === 3 || gate === 4) {
      const replacing = queued.length > 0
      queued = parsed.steps.slice(0, 8)
      nonContactWait = 0
      if (!contact.clashing) contactWait = 0
      lastWaitAt = now
      lastProgressAt = now
      const label = formatPlan(queued)
      const why = contactReasonText(contact, contact.clashing ? contactWait : nonContactWait)
      setLiveStatus('waiting', contact, contact.detail)
      tell(
        `${sideName(side)}  ·  ${replacing ? 'Replaced queue ' : 'Queued '}${label} · waiting on ${why}`,
        now,
        5,
      )
      return true
    }

    // Free or legal defensive cancel (gate === 1): execute immediately!
    clear()
    steps = parsed.steps.slice()
    count = steps.length
    slot = 0
    setLiveStatus('accepted', contact, 'ready-to-execute')
    tell(sideName(side) + '  ·  ' + formatPlan(steps), now, 5)
    return true
  }

  function tick(m, r, now) {
    reset(m, r, now)
    if (m?.s?.f) {
      for (const body of m.s.f) {
        if (body.pie && now >= body.pie.end) delete body.pie
      }
    }
    if (m.phase === 'over') {
      if (active || steps.length || queued.length) tell('The round ended. Remaining moves stopped.', now, 4)
      clear()
      setLiveStatus('idle', inspectContact(m, side), 'round-over')
      return
    }
    if (side == null || m.phase !== 'fight') return
    if (visitor && now >= visitor.end) release()
    const f = m.s.f[side]
    const g = m.s.grid
    if (!f || f.out) {
      clear()
      setLiveStatus('idle', inspectContact(m, side), 'out')
      return
    }

    const contact = inspectContact(m, side)

    // Govern waiting queue strictly via compiled Rattle queue_wait_gate + action_recovery:
    // - Confirmed real contact (beam, blade or grapple) keeps waiting order alive & emits
    //   readable progress until the first legal tick (or 25.5s hard safety ceiling).
    // - Non-contact stalls (no confirmed lock) still time out explicitly at 4.5s.
    if (queued.length > 0) {
      const dtWait = lastWaitAt != null && now >= lastWaitAt ? now - lastWaitAt : 0
      lastWaitAt = now
      if (contact.clashing) contactWait += dtWait
      else if (contact.bodyState === 1 || contact.bodyState === 2) nonContactWait += dtWait

      const activeWaitSec = contact.clashing ? contactWait : nonContactWait
      const waitBand = min(255, max(0, Math.floor(activeWaitSec * 10)))
      const waitGate = queue_wait_gate(contact.bodyState, waitBand)
      const nextIntent = classifyIntent(queued[0].kind)
      const recGate = action_recovery(contact.bodyState, nextIntent)

      if (waitGate === 0) {
        resetQueueClocks()
        setLiveStatus('idle', contact, 'round-over')
        return
      }
      if (waitGate === 1 || recGate === 1) {
        // Release on the VERY FIRST legal tick and fall through to launch immediately!
        const ready = queued.slice()
        clear()
        steps = ready
        count = steps.length
        slot = 0
        setLiveStatus('executing', contact, 'released-first-legal-tick')
      } else if (waitGate === 3) {
        const dropped = queued[0].kind
        const reason = contact.clashing ? 'contact-safety-timeout' : 'recovery-timeout'
        resetQueueClocks()
        setLiveStatus('blocked', contact, reason)
        tell(`${sideName(side)}  ·  ${word(dropped)} timed out during ${contact.detail}.`, now, 4)
        return
      } else {
        // waitGate === 2: keep waiting & emit readable progress during confirmed contact
        setLiveStatus('waiting', contact, contact.detail)
        if (now - lastProgressAt >= PROGRESS_INTERVAL) {
          lastProgressAt = now
          const label = formatPlan(queued)
          const why = contactReasonText(contact, activeWaitSec)
          tell(`${sideName(side)}  ·  Waiting (${why}) · next: ${label}`, now, 2.5)
        }
      }
    }

    // During confirmed real clash or hit-stun, let fight/arena.mjs physics decide uninterrupted!
    if (contact.clashing || contact.bodyState === 2) {
      setLiveStatus(queued.length ? 'waiting' : 'executing', contact, contact.detail)
      return
    }

    delete f.course
    delete f.stride
    delete f.onFoot
    delete f.pathStep

    if (!active && steps.length) {
      const nextStep = steps[0]
      const gate = action_recovery(contact.bodyState, classifyIntent(nextStep.kind))
      if (gate === 2 || gate === 3 || gate === 4) {
        setLiveStatus('waiting', contact, contact.detail)
        return
      }
      const a = (active = { ...steps.shift(), since: now })
      slot++
      if (a.kind === 'land') {
        const dir = steps[0]?.target
        a.goal = landing(g, f.x, dir === 'left' ? -1 : dir === 'right' ? 1 : f.x[0] > 0 ? -1 : 1)
        if (!a.goal) {
          clear()
          setLiveStatus('blocked', contact, 'no-safe-landing')
          tell('No safe landing close by. Try moving closer to shore.', now)
          return
        }
        visitor = { id: 1 - side, m, goal: a.goal, end: now + 12 }
      } else if (a.kind === 'walk') {
        if (!hold) {
          clear()
          setLiveStatus('blocked', contact, 'lost-ground')
          tell('Lost the ground. Try landing again.', now)
          return
        }
        a.goal = { ...hold }
        a.start = [...f.x]
        a.distance = 0
      } else if (a.kind === 'pizza') {
        const target = a.target === 'self' ? side : a.target === 'one' ? 0 : a.target === 'two' ? 1 : 1 - side
        m.s.f[target].pie = { since: now, end: now + 8, by: side }
        a.targetId = target
        if (visitor && visitor.id === target) visitor.end = now + 8
      } else if (a.kind === 'stop') {
        hold = null
      } else {
        hold = null
        const vote = r.say({ from: 'here', text: String(side + 1) + ' ' + a.kind, at: now })
        if (vote?.move !== a.kind) {
          clear()
          setLiveStatus('blocked', contact, 'move-unavailable')
          tell('That move is unavailable. Try another.', now)
          return
        }
        a.deeds = { ...(m.deeds?.[side] ?? {}) }
      }
      const name =
        a.kind === 'pizza'
          ? sideName(a.targetId) + ' in pizza form'
          : a.kind === 'land'
            ? 'Landing…'
            : a.kind === 'walk'
              ? a.run
                ? 'Running…'
                : 'Walking…'
              : word(a.kind)
      setLiveStatus('executing', contact, a.kind === 'land' ? 'pathfinding' : a.kind)
      tell(sideName(side) + '  ·  ' + slot + '/' + count + '  ·  ' + name, now, a.kind === 'pizza' ? 8 : 6)
    }

    const a = active
    const k = a?.kind
    const elapsed = a ? now - a.since : 0
    const done = (line) => {
      active = null
      setLiveStatus(steps.length || queued.length ? 'executing' : 'idle', inspectContact(m, side), 'completed')
      if (line) tell(sideName(side) + '  ·  ' + slot + '/' + count + '  ·  ' + line, now, 4)
    }
    if (visitor) {
      const { goal, id } = visitor
      const other = m.s.f[id]
      const x = other.x
      m.take(id)
      const target = [goal.x + goal.ex * 13, goal.h + 8, goal.z + goal.ez * 13]
      other.course = target.map((v, i) => clamp((v - x[i]) * 3.5, 26) / CRUISE)
      if (a?.kind === 'land' || a?.kind === 'walk') visitor.end = now + 1.75
    }
    if (!a && !hold) return
    if (k === 'land' && elapsed >= 9 && elapsed <= 10 && a.goal) {
      const gap = hypot(f.x[0] - a.goal.x, f.x[1] - a.goal.h - REST, f.x[2] - a.goal.z)
      if (a.checkGap === undefined) a.checkGap = gap
      if (a.checkGap - gap > 1.5) a.progress = true
    }
    if (a && elapsed > (a.progress ? 13 : 10)) {
      clear()
      setLiveStatus('blocked', contact, 'movement-timeout')
      tell('Movement was blocked. Try the move again.', now)
      return
    }
    if (k === 'pizza' && elapsed > 0.85) done()
    if (k === 'stop') {
      f.course = [0, 0, 0]
      if (elapsed > 0.45) done('Stopped')
      return
    }
    if (k && k !== 'pizza' && k !== 'land' && k !== 'walk') {
      const deeds = m.deeds?.[side] ?? {}
      const moved = Object.keys(deeds).some((key) => deeds[key] > (a.deeds?.[key] ?? 0))
      const finishedEarly = moved && elapsed >= 0.35 && contact.legalFree
      if (finishedEarly || elapsed >= 1.25) {
        const cast = ['beam', 'well', 'hurl', 'grab', 'strike', 'dodge'].includes(k)
        if (cast && !moved && m.refused?.(side) < 1.3) done('Not enough charge for ' + k + '.')
        else if (cast && !moved) done(word(k) + ' was blocked or out of reach.')
        else done(word(k))
      }
      return
    }
    if (!hold && k !== 'land') return
    m.take(side)
    const t = k === 'land' ? a.goal : hold
    let stuck = false
    if (k === 'land' || k === 'walk') {
      const here = f.x
      if (!a.sample || now - a.sample.time > 0.85) {
        if (a.sample && hypot(...here.map((v, i) => v - a.sample.p[i])) < 0.82) stuck = true
        a.sample = { time: now, p: here.slice() }
      }
    }
    if (stuck || !supported(g, t.x, t.z, t.h)) {
      if (stuck && a && k === 'land' && !a.triedStep && f.charge > 2e6) {
        a.triedStep = true
        f.pathStep = true
        f.course = [0, 0, 0]
        a.altitude = null
        a.sample = { time: now + 0.35, p: f.x.slice() }
        tell('Stepping past the obstruction…', now)
        return
      }
      const skip = [...(a?.skip ?? []), { ...t }]
      const next = landing(g, f.x, t.ex || 1, skip)
      if (!next) {
        clear()
        setLiveStatus('blocked', contact, 'ground-gave-way')
        tell('That ground gave way. Try another landing.', now)
        return
      }
      if (k === 'walk') {
        steps.unshift({ kind: 'walk', run: a.run, skip })
        slot--
      }
      if (!a) {
        clear()
        tell('The ground gave way. Fly or land again.', now)
        return
      }
      active = { kind: 'land', since: now, goal: next, skip, retry: (a.retry ?? 0) + 1 }
      hold = null
      if (skip.length > 3) {
        clear()
        setLiveStatus('blocked', contact, 'path-blocked')
        tell('Couldn’t get through. Try another path.', now)
        return
      }
      if (visitor) visitor.goal = next
      tell('Finding a clear landing…', now)
      return
    }
    const [x, y, z] = f.x
    const feet = t.h + REST
    const dy = feet - y
    f.onFoot = abs(dy) < 0.4 && supported(g, x, z, t.h)
    if (k === 'walk') {
      const d = (x - a.goal.x) * t.ex + (z - a.goal.z) * t.ez
      a.distance = max(a.distance, d)
      const goal = min(7.8, max(0, d) + (a.run ? 1.34 : 0.76))
      t.x = a.goal.x + t.ex * goal
      t.z = a.goal.z + t.ez * goal
      if (!supported(g, t.x, t.z, t.h)) {
        const skip = [...(a?.skip ?? []), { ...t }]
        const next = landing(g, f.x, t.ex || 1, skip)
        if (!next || skip.length > 3) {
          clear()
          tell('Stopped at the edge.', now)
          return
        }
        steps.unshift({ kind: 'walk', run: a.run, skip })
        slot--
        hold = null
        active = { kind: 'land', since: now, goal: next, skip }
        if (visitor) visitor.goal = next
        tell('A tile fell. Finding a clear path…', now)
        return
      }
      if (abs(dy) < 0.36 && supported(g, x, z, t.h)) {
        f.stride = { distance: a.distance, dx: t.ex, dz: t.ez }
        if (d >= 7.35) done(a.run ? 'Ran across solid ground' : 'Walked across solid ground')
      }
    }
    const dx = t.x - x
    const dz = t.z - z
    const far = hypot(dx, dz)
    const speed = k === 'walk' ? (a.run ? 7.6 : 4.5) : 27
    const move = min(speed, 6 * far) / max(0.001, far)
    if (k === 'land' && a.altitude == null) {
      let top = feet + 2
      const n = Math.ceil(far)
      for (let i = 1; i <= n; i++) {
        const cx = Math.floor((x + (dx * i) / n) / g.cell + g.X / 2)
        const cz = Math.floor((z + (dz * i) / n) / g.cell + g.Z / 2)
        for (let u = -1; u <= 1; u++) {
          for (let v = -1; v <= 1; v++) {
            for (let j = g.Y - 1; j >= 0 && j * g.cell + 5 > top; j--) {
              if (g.get(cx + u, j, cz + v)) {
                top = (j + 1) * g.cell + 3
                break
              }
            }
          }
        }
      }
      a.altitude = t.inside ? feet : min(94, top)
    }
    const rise = k === 'land' && far > 1.8 ? max(0, a.altitude - y) : dy
    const push = k === 'land' && rise > 1.5 && far > 1.8 ? 0 : move
    f.course = [(dx * push) / CRUISE, clamp(6 * rise, 32) / CRUISE, (dz * push) / CRUISE]
    if (k === 'land' && far < 0.5 && abs(dy) < 0.23 && supported(g, x, z, t.h)) {
      hold = { ...t }
      done('Landed on solid ground')
    }
  }

  return {
    submit,
    tick,
    selectSeat,
    releaseSeat,
    onRoundReset(fn) {
      resetListeners.add(fn)
      return () => resetListeners.delete(fn)
    },
    presence(r, opts = {}) {
      return buildTruthfulPresence({
        localSide: side,
        question: r?.question?.ask ?? '',
        ...opts,
      })
    },
    get side() {
      return side
    },
    get action() {
      return active?.kind
    },
    get pending() {
      return steps.length + queued.length
    },
    get queuedCount() {
      return queued.length
    },
    get status() {
      return lastStatus
    },
    get roundToken() {
      return roundToken
    },
    line: currentLine,
    get held() {
      return hold ? { ...hold } : null
    },
  }
}

export function bindOuterInput({ input, submit, subscribeRoundReset }) {
  let selected = false
  let customValidity = ''
  const setValidity = (msg) => {
    customValidity = msg
    input.setCustomValidity?.(msg)
  }
  const unsubscribe = subscribeRoundReset?.(() => {
    input.value = ''
    selected = false
    setValidity('')
  })
  return {
    send(rawText) {
      const text = rawText !== undefined ? String(rawText) : String(input.value ?? '')
      if (!text.trim()) return false
      const ok = submit(text)
      if (ok === undefined) {
        setValidity('The match is opening. Your move is still here.')
        input.reportValidity?.()
        return false
      }
      setValidity('')
      if (ok === true) {
        input.value = ''
        selected = false
        return true
      }
      input.value = text
      selected = true
      input.select?.()
      return false
    },
    dispose() {
      unsubscribe?.()
    },
    get state() {
      return { value: input.value, selected, customValidity }
    },
  }
}

export { buildTruthfulPresence }
