// Visible light and air for Pull, Push, and Bear pressure.
// Rule: zero flashes under calm (prefers-reduced-motion: reduce), and respects keylight flash budget.
const {max, hypot, cos, sin, PI} = Math
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = a => { const l = hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1] }

export function willMoment(e, {s, tint, r, flash, spark, puff, ring, any, few = 1, calm = false, feel}) {
  if (!e || (e.type !== 'will-pull' && e.type !== 'will-push' && e.type !== 'will-bear')) return false
  const f = s.f[e.by], hue = tint(e.by), at = e.at
  if (e.type === 'will-pull') {
    const from = e.to >= 0 && s.f[e.to] ? s.f[e.to].x : at
    const to = f ? f.x : at, dir = unit(sub(to, from))
    if (!calm && !e.quiet) flash(from, 160, hue.map(v => v * 1.3), .24)
    const count = Math.round((calm ? 10 : 24) * few)
    for (let i = 0; i < count; i++) {
      const t = i / max(1, count), pos = add(from, sub(to, from), t * 0.75)
      spark(add(pos, any(1.6)), add(dir.map(v => v * (26 + 38 * r())), any(5)), .32 + .22 * r(), .055, hue.map(v => v * 2.4), .8, 0)
    }
    if (!calm) feel(.12, .16)
    return true
  }
  if (e.type === 'will-push') {
    const origin = f ? f.x : at
    const dir = unit(e.to >= 0 && s.f[e.to] ? sub(s.f[e.to].x, origin) : (f?.face ?? [0, 0, 1]))
    if (!calm && !e.quiet) flash(add(origin, dir, 2.2), 280, hue.map(v => v * 1.6), .26)
    ring(add(origin, dir, 3), dir, Math.round((calm ? 8 : 16) * few), 1.1)
    const count = Math.round((calm ? 12 : 34) * few)
    for (let i = 0; i < count; i++) {
      const spread = any(12)
      spark(add(origin, dir, 2 + 8 * r()), add(dir.map(v => v * (55 + 70 * r())), spread), .28 + .25 * r(), .06, hue.map(v => v * 2.5), .9, 2)
    }
    if (!calm) feel(.30, .34)
    return true
  }
  if (e.type === 'will-bear') {
    if (!calm) flash(at, 140, [1.4, 1.2, .62], .24)
    const count = Math.round((calm ? 8 : 18) * few)
    for (let i = 0; i < count; i++) {
      const a = (i / max(1, count)) * 2 * PI
      const rad = [cos(a), -.35, sin(a)]
      puff(add(at, rad, 4), rad.map(v => v * 16), 1.4, 7, .7, [.95, .86, .62], .24)
      spark(add(at, rad, 3), rad.map(v => v * (22 + 18 * r())), .35, .05, [2.2, 1.8, .85], 1.1, 10)
    }
    if (!calm) feel(.14, .18)
    return true
  }
  return false
}
