// Plain, short on-screen words for the far powers and every refusal.
// Rule: no press is dropped in silence; every refusal tells you why in plain words, matching what is in your hands.
const gatherKey = ({touch, pad}) => pad ? pad.gather : touch ? 'Gather' : 'G'
const grabKey = ({touch, pad}) => pad ? pad.grab : touch ? 'Grab' : 'J'

// Translate compiled Rattle refusal code (1..8) into one plain sentence.
export function reasonText(code, opts = {}) {
  switch (code) {
    case 1: return 'Wait for the next round.'
    case 2: return 'You are down. Press a button to get up.'
    case 3: return `Your hand is gone. Hold ${grabKey(opts)} to call it back.`
    case 4: return `Too little light. Stand still and hold ${gatherKey(opts)}.`
    case 5: return 'Finish this move first.'
    case 6: return 'Too far. Fly closer first.'
    case 7: return 'Nothing near to lift here.'
    case 8: return 'Nothing broken near you to mend.'
    default: return ''
  }
}

// Convert arena events into an immediate plain caption when appropriate.
export function forceWords(e, me, opts = {}) {
  if (!e || e.by !== me) return null
  if (e.type === 'force-no') {
    if (e.move === 'grab-both') return ['Both hands hold a blade. Drop one to grab.', 2.2]
    if (e.move === 'grab-full') return ['Your grabbing hand is full.', 2.2]
    const t = reasonText(e.code, opts)
    return t ? [t, 2.2] : null
  }
  if (e.type === 'bare') return [reasonText(7, opts), 2.2]
  if (e.type === 'ask') return ['Calling light. Let go to send it.', 2.0]
  return null
}

// Page-side refusal check when play.mjs drops a press before it reaches arena.mjs.
// why bitmask from play.mjs: 1 down, 2 busy, 4 round over, 8 low light.
export function forceFail(kind, move, why, s, {touch = false, pad = null, say} = {}) {
  if (!say || !s) return false
  let code = 0
  if ((why & 4) || s.phase !== 'fight') {
    if (s.phase === 'mend' && s.time - s.phaseAt > 1.2) return false
    code = 1
  } else if (why & 1) {
    code = 2
  } else if (kind === 'power' && move === 'hurl' && s.aloft) {
    code = 7
  } else if (why & 8) {
    code = 4
  } else if (why & 2) {
    code = 5
  } else if (kind === 'grab') {
    code = 5
  }
  const text = reasonText(code, {touch, pad})
  if (!text) return false
  say(text, 2.0)
  return true
}
