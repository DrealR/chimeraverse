// up-always: X takes you up at any speed, free of light.
// Gravity makes climbing heavier, never dead; when something truly stops you, one plain line says what.
import {up_state} from './up-always-rattle/laws.mjs'

export const UP_STOP_WHY = Object.freeze({1: 'drained', 2: 'held', 3: 'down', 4: 'frozen', 5: 'roof'})

export function upBlockMask({drained = false, held = false, down = false, frozen = false, roof = false} = {}) {
  return (drained ? 128 : 0) | (held ? 64 : 0) | (down ? 32 : 0) | (frozen ? 16 : 0) | (roof ? 8 : 0)
}

export function upMode({fly = false, boost = false, swim = false, on = false, moving = false} = {}) {
  if (swim) return 4
  if (fly) return boost ? 2 : 3
  if (on) return moving ? 1 : 0
  return 5
}

export function upDecision(info = {}) {
  return up_state(upBlockMask(info), upMode(info))
}

// Gravity makes climbing heavier, never dead: 1 in thick air (k=0), 0.5 at 1g, 0.33 at 2g, always > 0.
export function heavyFactor(k, g) {
  const kk = k > 0 ? k : 0
  const gg = g > 0 ? g : 0
  return 1 / (1 + kk * gg / 90)
}

export function upStopLine(e) {
  if (!e || !e.why) return ''
  if (e.why === 'drained') return 'Drained from the big beam. Wait for your light to come back.'
  if (e.why === 'held') return e.who ? `${e.who} has hold of you. Break out first.` : 'Somebody has hold of you. Break out first.'
  if (e.why === 'down') return 'Still down. Press again to get up.'
  if (e.why === 'frozen') return 'Held still in time.'
  if (e.why === 'roof') return e.sky ? 'The air runs out up here.' : 'A roof is right above you.'
  return ''
}
