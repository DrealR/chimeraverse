import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {FIRST, WAIT, fills, makeWish} from './dry.mjs'
const at = n => new URL('./' + n, import.meta.url)

test('light comes in while you reach, until there is enough for a throw', () => {
  assert.equal(fills(1.33e6, true), true); assert.equal(fills(FIRST - 1, true), true)
  assert.equal(fills(FIRST, true), false); assert.equal(fills(1e6, false), false)
})
const run = (o = {}) => { const w = makeWish(); let light = o.light ?? 1.3e6; const went = [], said = []
  for (let n = 0; n < 60 * 5; n++) { const t = n / 60, filling = o.filling?.(t) ?? true; if (filling) light += (o.rate ?? 6e6) / 60
    const r = w.step({press: o.press(t, n), dim: k => light < (k === 'hurl' ? 7e6 : 14e6), filling, free: o.free?.(t) ?? true, time: t})
    if (r.say) said.push(t); if (r.power) went.push([r.power, t, light]) } return {went, said, waits: w.waits} }

test('one press on an empty light goes by itself when the light is there, once', () => {
  const {went, said} = run({press: (t, n) => n === 1 ? 'hurl' : null})
  assert.equal(went.length, 1); assert.equal(went[0][0], 'hurl'); assert.ok(went[0][2] >= 7e6); assert.equal(said.length, 1)
})
test('hammering the button gives throws, and says it only once', () => {
  const {went, said} = run({press: (t, n) => n % 12 === 1 && t < .9 ? 'hurl' : null})
  assert.equal(went.length, 1); assert.equal(said.length, 1)
})
test('letting go forgets it, falling forgets it, and it does not wait for ever', () => {
  assert.equal(run({press: (t, n) => n === 1 ? 'hurl' : null, filling: t => t < .3}).went.length, 0)
  assert.equal(run({press: (t, n) => n === 1 ? 'hurl' : null, free: t => t < .3}).went.length, 0)
  const slow = run({press: (t, n) => n === 1 ? 'hurl' : null, rate: 1.2e6}); assert.equal(slow.went.length, 0); assert.equal(slow.waits, null); assert.ok(WAIT === 3)
})
test('with nothing coming in, the press goes through as it was, so the page can say why', () => {
  assert.equal(run({press: (t, n) => n === 1 ? 'hurl' : null, filling: () => false}).went.length, 1)
})
test('in the fight: L2 and R2 on an empty light fill you, and with somebody there the hand pulls again and again', {skip: !existsSync(at('arena.mjs'))}, async () => {
  const {arena, still} = await import('./arena.mjs'), q = () => ({...still, jobs: [], on: []})
  const go = (gather, pull, far) => { const a = arena({seed: 7, tempo: true, pours: true, force: true, whole: true, might: true, grabs: true}), b = a.s.f[0], o = a.s.f[1]; let top = 0, pulls = 0
    for (let n = 0; n < 60; n++) a.step([q(), q()]); b.charge = 1.33e6; if (far) { o.x = [b.x[0] + 400, b.x[1], b.x[2]] }
    for (let n = 0; n < 300; n++) { a.step([{...q(), gather, pull}, q()]); top = Math.max(top, b.charge); for (const e of a.s.events ?? []) if (e.type === 'will-pull' && e.by === 0) pulls++ } return {top, pulls} }
  const alone = go(true, true, true), near = go(true, true, false), hand = go(false, true, true)
  assert.ok(alone.top > 7e6, `nobody near: enough for a throw within two and a half seconds: ${alone.top}`)
  assert.ok(near.top >= 5e6 && near.pulls >= 1, `somebody near: it gathers, then pulls: ${near.top} ${near.pulls}`); assert.ok(hand.top < 2e6)
})
test('nothing on the way to the pad says otherwise', {skip: !existsSync(at('padroom.mjs'))}, () => {
  assert.match(readFileSync(at('padroom.mjs'), 'utf8'), /g\.reach&&fills\(/); assert.match(readFileSync(at('play.mjs'), 'utf8'), /wish_\.step/)
})
