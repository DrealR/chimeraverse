// Plain, short captions for the far powers and every refusal.
// Rule: no press is dropped in silence; every refusal tells you why in plain words, matching what is in your hands.
const gatherKey = ({touch, pad}) => pad ? pad.gather : touch ? 'Gather' : 'G'
const grabKey = ({touch, pad}) => pad ? pad.grab : touch ? 'Grab' : 'J'

import {lostLine} from './lost.mjs'
import {missing} from './answer-rattle/laws.mjs'
// Whole units of light still missing. What it takes is rounded up, what you hold is rounded down. Nothing known, nothing said.
export const shortOf=(takes,holds)=>Number.isFinite(takes)&&Number.isFinite(holds)?missing(Math.min(255,Math.max(0,Math.ceil(takes/1e6))),Math.min(255,Math.max(0,Math.floor(holds/1e6)))):0
const MOVE_NAME = Object.freeze({pull: 'Pull', push: 'Push', grab: 'Grab', bear: 'Bear', mend: 'Mend', hurl: 'Hurl'})

// Translate compiled Rattle refusal code (1..12) into one plain sentence with true distance and reason.
export function reasonText(code, opts = {}) {
  switch (code) {
    case 1: return 'Wait for the next round.'
    case 2: return 'You are down. Press a button to get up.'
    case 3: return `Your hand is gone. Hold ${grabKey(opts)} to call it back.`
    case 4: return `Too little light${opts.short>0?`, ${opts.short} short`:''}. Stand still and hold ${gatherKey(opts)}.`
    case 5: return opts.move === 'grab' ? 'Your hand is busy.' : 'Finish this move first.'
    case 6: {
      if (Number.isFinite(opts.far) && Number.isFinite(opts.reach)) {
        const act = MOVE_NAME[opts.move] ?? 'Move'
        const reach = Math.round(opts.reach), far = Math.max(reach + 1, Math.round(opts.far))
        return opts.who ? `${opts.who} is ${far} m away. ${act} reaches ${reach} m.` : `Too far (${far} m). ${act} reaches ${reach} m.`
      }
      return 'Too far. Fly closer first.'
    }
    case 7: return 'Nothing near to lift here.'
    case 8: return 'Nothing broken near you to mend.'
    case 9: return 'No room to grow here.'
    case 10: return 'Nobody there.'
    case 11: return opts.who ? `${opts.who} is inside something.` : 'They are inside something.'
    case 12: return opts.who ? `${opts.who} dodged.` : 'They dodged.'
    default: return ''
  }
}

// Convert arena events into an immediate plain caption when appropriate.
export function forceWords(e, me, opts = {}) {
  if (!e || e.by !== me) return null
  if (e.type === 'force-no') {
    if (e.code === 5 && e.move === 'grab-both') return ['Both hands hold a blade. Drop one to grab.', 2.2]
    if (e.code === 5 && e.move === 'grab-full') return ['Your grabbing hand is full.', 2.2]
    const rawWho = Number.isInteger(e.to) && e.to >= 0 ? opts.name?.(e.to) : null
    const who = (typeof rawWho === 'string' && rawWho.length > 0 ? rawWho : null) ?? e.who
    const t = reasonText(e.code, {...opts, short: typeof opts.short === 'function' ? opts.short(e.move) : opts.short, move: e.move, who, far: e.far, reach: e.reach})
    return t ? [t, 2.2] : null
  }
  if (e.type === 'size-lost') return lostLine(e) ? [lostLine(e), 2.2] : null
  if (e.type === 'bare') return [reasonText(7, opts), 2.2]
  if (e.type === 'mend-dry') return ['Out of light for mending. What is back stays back.', 2.4]
  if (e.type === 'ask') return ['Calling light. Let go to send it.', 2.0]
  return null
}

// Page-side refusal check when play.mjs drops a press before it reaches arena.mjs.
// why bitmask from play.mjs: 1 down, 2 busy, 4 round over, 8 low light.
export function forceFail(kind, move, why, s, {touch = false, pad = null, say, short} = {}) {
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
  const text = reasonText(code, {touch, pad, short: typeof short === 'function' ? short(move) : short, move: kind === 'grab' ? 'grab' : move})
  if (!text) return false
  say(text, 2.0)
  return true
}
