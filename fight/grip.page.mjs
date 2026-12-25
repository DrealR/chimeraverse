// What the springy hand looks like. The page's side: it reads f.grip (grip.mjs) and never writes to the fight.
//   digs   a ring of light on the wall, as wide as what would come loose now. It grows while you hold, then runs down to the foot: all of it.
//   holds  strands of your own light from the palm to places all over the piece. They hang back when it swings, and burn brighter the harder it pulls.
// Rule: ring = comes(age), strand = a curve that lags by the piece's own speed. Mass: the glints that run up the strands, chosen for the eye.
import {GRIP, comes} from './grip.law.mjs'
const {hypot, min, max, sin, cos, PI, round, floor} = Math, CELL = 2
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), len = a => hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], clamp = (v, a = 0, b = 1) => max(a, min(b, v))
export const holdsOn = (blocks, n) => { // the farthest from all the ones before, so that they are spread
  if (blocks.length <= n) return blocks.map((_, i) => i)
  const step = max(1, floor(blocks.length / 400)), pick = [0]; while (pick.length < n) { let best = -1, far = -1; for (let i = 0; i < blocks.length; i += step) { let d = 1e9; for (const j of pick) d = min(d, hypot(...sub(blocks[i].o, blocks[j].o))); if (d > far) { far = d; best = i } } if (far <= 0) break; pick.push(best) } return pick }
export const ropeOf = (a, b, v, n = 10) => { const L = len(sub(b, a)), lag = min(L * .28, len(v) * .10), way = len(v) > 1e-6 ? unit(v).map(x => -x * lag) : [0, 0, 0]; return Array.from({length: n + 1}, (_, i) => { const t = i / n; return i === 0 ? [...a] : i === n ? [...b] : add(add(a, sub(b, a), t), way, sin(PI * t) * (.6 + .4 * t)) }) }
export const drawnAt = (q, o, back) => { const t = q.angle + q.spin * back, c = cos(t), d = sin(t), out = o[0] * q.way[0] + o[2] * q.way[2], side = o[0] * q.axis[0] + o[2] * q.axis[2], flat = out * c + o[1] * d; return [q.at[0] + q.v[0] * back + q.way[0] * flat + q.axis[0] * side, q.at[1] + q.v[1] * back + o[1] * c - out * d, q.at[2] + q.v[2] * back + q.way[2] * flat + q.axis[2] * side] }
export function makeGripShow({calm = false, phone = false, tint = () => [1, 1, 1], palm = () => null, reach = () => {}, feel = () => {}, step = 1 / 120} = {}) {
  const kept = new Map(), seen = {} // which blocks a hand holds on to, and how hard it pulled last time
  return {seen, draw(view, {s, at, eye, time = 0, dt = 1 / 60, lag = 1, me = 0}) {
    for (const f of s.f) {
      const g = f.grip; if (!g || g.state !== 1 && g.state !== 2) { kept.delete(f.i); continue }
      const hue = tint(f.i), x = at(f.i), hand = palm(f.i) ?? x, back = (lag - 1) * step * (s.pace ?? 1)
      if (g.state === 1) {
        const G = s.grid, c = [(g.at[0] + .5 - G.X / 2) * CELL, (g.at[1] + .5) * CELL, (g.at[2] + .5 - G.Z / 2) * CELL], r0 = comes(g.age) * CELL, u = clamp(g.age / GRIP.whole), all = u >= .999, R = Number.isFinite(r0) ? r0 : comes(GRIP.whole * .99) * CELL, n = unit(sub(x, c)), e = unit(cross(n, [0, 1, 0])), h = cross(e, n), z = max(.07, len(sub(c, eye)) * .0016)
        const shy = calm ? 0 : .12 * u * sin(time * 71), p0 = add(c, n, 2.4 + shy); let was = null; for (let i = 0; i <= 48; i++) { const t = i / 48 * 2 * PI, p = add(add(p0, e, cos(t) * R), h, sin(t) * R); if (was) view.glow(was, p, z, 9, ...hue.map(v => v * (.8 + .9 * u)), .55 + .4 * u); was = p }
        if (u > .55) { const w = (u - .55) / .45, foot = max(1, p0[1] - (p0[1] - 1) * w); for (const k of [-1, 1]) view.glow(add(p0, e, R * k), [p0[0] + e[0] * R * k, foot, p0[2] + e[2] * R * k], z * 1.3, 9, ...hue, .9 * w) } // it runs to the foot: now it is all of it
        const m = phone ? 4 : 7; for (let i = 0; i < m; i++) { const t = i / m * 2 * PI + .4, rope = ropeOf(hand, add(add(p0, e, cos(t) * R), h, sin(t) * R), [0, calm ? 0 : sin(time * 40 + i * 2) * 3 * u, 0], phone ? 5 : 8); for (let k = 1; k < rope.length; k++) view.glow(rope[k - 1], rope[k], max(.03, len(sub(rope[k], eye)) * .0011), 5, ...hue.map(v => v * (.35 + .9 * u)), .7) }
        reach(f.i, c, .06); if (f.i === me && !calm) feel(.05 + .16 * u); seen.r = R; seen.all = all; continue
      }
      const q = g.piece; if (!q?.blocks?.length) continue
      let k = kept.get(f.i); if (!k || k.q !== q || k.n !== q.blocks.length) kept.set(f.i, k = {q, n: q.blocks.length, on: holdsOn(q.blocks, phone ? 4 : 7), v: k?.v ?? [...q.v], pull: k?.pull ?? 0})
      const force = len(sub(q.v, k.v)) / max(dt, 1e-3); k.v = [...q.v]; k.pull += (clamp(force / 160) - k.pull) * (1 - Math.exp(-dt * 12)); const hot = .45 + (calm ? .3 : .9) * k.pull
      for (const [i, j] of k.on.entries()) {
        const rope = ropeOf(hand, drawnAt(q, q.blocks[j].o, back), q.v, phone ? 6 : 10)
        for (let m = 1; m < rope.length; m++) { const t = m / rope.length; view.glow(rope[m - 1], rope[m], max(.035, len(sub(rope[m], eye)) * .0013) * (1.5 - .7 * t), 5, ...hue.map(v => v * hot * (1.2 - .5 * t))) }
        const at_ = rope.at(-1); view.glow(at_, at_, .5 + .5 * k.pull, 0, ...hue.map(v => v * hot * .8))
        if (!calm) for (let m = 0; m < (phone ? 1 : 2); m++) { const t = 1 - (time * 1.5 + i * .37 + m * .5) % 1, a = t * (rope.length - 1), b = min(rope.length - 2, floor(a)), p = add(rope[b], sub(rope[b + 1], rope[b]), a - b); view.glow(p, add(p, unit(sub(rope[b + 1], rope[b])), 1.2), max(.05, len(sub(p, eye)) * .0018), 7, ...hue.map(v => .4 + v)) }
      }
      view.glow(hand, hand, .35 + .5 * k.pull, 0, ...hue.map(v => v * hot)); reach(f.i, drawnAt(q, g.c, back), .10); if (f.i === me && !calm && k.pull > .35) feel(.12 * k.pull); seen.pull = k.pull
    }
  }}
}
