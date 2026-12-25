import test from 'node:test'
import assert from 'node:assert/strict'
import {pushOf, pullOf, stillOf, makeShow, WIND, LONGEST, STEP} from './will.show.mjs'
const len = a => Math.hypot(...a), sub = (a, b) => a.map((v, k) => v - b[k])
// Two bodies D metres apart. The law has thrown the second one at the instant of the press.
function stage(D, {calm = false, type = 'will-push', dv = 80, down = .34} = {}) {
  const f = [{i: 0, x: [0, 10, 0], v: [0, 0, 0], down: 0, guard: -1, act: null}, {i: 1, x: [D, 10, 0], v: [0, 0, 0], down: 0, guard: -1, act: null}], s = {time: 1, pace: 1, events: [], f}
  const log = {flash: [], feel: [], sound: [], spark: 0, reach: []}, prev = f.map(g => g.x)
  const show = makeShow({calm, before: () => prev, reach: (i, at) => log.reach.push([s.time, i, at]), flash: (...a) => log.flash.push(s.time), feel: (...a) => log.feel.push(a), sound: (w, at) => log.sound.push([w, s.time, at]), spark: () => log.spark++, puff() {}, ring() {}})
  const go = type === 'will-push' ? 1 : -1, seen = [], pose = []
  const step = (events = []) => { s.time += STEP; s.events = events; f.forEach((g, i) => { prev[i] = g.x; g.x = g.x.map((v, k) => v + g.v[k] * STEP); g.down = Math.max(0, g.down - STEP) }); pose.push(show.wear(s)) }
  const picture = () => { show.tick(1 / 60, s, 1); seen.push(show.put(prev[1], [...f[1].x])) }
  step(); picture()
  const press = () => { const e = {type, by: 0, to: 1, at: f[1].x, energy: 3e6}; f[1].v = [go * dv, 0, 0]; f[1].down = down; step([e]); return e }
  return {s, f, prev, show, log, seen, pose, step, picture, press, run(n) { for (let i = 0; i < n; i++) { step(); step(); picture() } }}
}
test('the hand goes out before the air does, and the dome is with them within .2 s', () => {
  for (const D of [2, 8, 20, 45, 90, 135]) { const p = pushOf(D); assert.equal(p.at(WIND * .9), 0); assert.ok(p.still <= LONGEST + 1e-9 && p.still >= .08, 'still ' + p.still); assert.ok(Math.abs(p.at(p.still) - D) < 1e-6)
    let was = 0; for (let t = 0; t < p.end; t += .005) { const R = p.at(t); assert.ok(R >= was - 1e-9); was = R } assert.ok(was > D + 15, 'it runs on past them')
    assert.ok((p.at(p.still + .1) - p.at(p.still)) / .1 <= 150, 'and slow enough to follow') }
})
test('in a pull what is light leaves first, what is heavy last, and nothing turns back', () => {
  const p = pullOf(40); let was = -1; for (let h = 0; h <= 1; h += .1) { assert.ok(p.leave(h) > was); was = p.leave(h) } assert.ok(p.leave(0) < .03 && p.leave(1) > .3)
  for (const h of [0, .5, 1]) { let u = 0; for (let t = 0; t < 1; t += .01) { const v = p.way(h, t); assert.ok(v >= u); u = v } assert.equal(u, 1) }
})
test('the picture stands still for .08 to .2 s and only for the one who is hit; then it catches up with the fight', () => {
  const g = stage(40); g.press(); g.picture(); g.run(4); assert.ok(len(sub(g.seen.at(-1), [40, 10, 0])) < .01, 'still there'); assert.deepEqual(g.show.put(g.prev[0], [1, 2, 3]), [1, 2, 3])
  g.run(9); const at = g.seen.findIndex(x => x[0] > 40.5) - 1; assert.ok(at / 60 >= .08 && at / 60 <= .22, 'left after ' + at / 60); g.run(50); assert.ok(len(sub(g.seen.at(-1), g.f[1].x)) < .02); assert.equal(g.show.held.size, 0)
})
test('the body folds when the dome is there, not before, and gets up at once when its owner acts', () => {
  const g = stage(40); g.press(); assert.equal(g.pose.at(-1).f[1].down, 0); assert.deepEqual([...g.pose.at(-1).f[1].v], [0, 0, 0]); g.picture(); g.run(14); assert.ok(g.pose.at(-1).f[1].down > .3); assert.equal(g.pose.at(-1).f[1].v[0], 80)
  g.f[1].act = {kind: 'cut'}; g.step(); assert.equal(g.pose.at(-1), g.s, 'the fight as it is')
})
test('nothing in the fight is written to', () => {
  const g = stage(30); g.press(); const real = JSON.stringify(g.s.f), F = g.s.f; for (const f of F) { Object.freeze(f); Object.freeze(f.x); Object.freeze(f.v) } Object.freeze(F); Object.freeze(g.s)
  g.show.wear(g.s); for (let i = 0; i < 90; i++) { g.show.tick(1 / 60, g.s, 1); g.show.put(g.prev[1], g.s.f[1].x); g.show.wear(g.s) } assert.equal(JSON.stringify(g.s.f), real)
})
test('held on for four seconds: one flash, one blow, and the rest is soft', () => {
  const g = stage(40); g.press(); g.picture(); for (let k = 0; k < 9; k++) { g.run(24); g.step([{type: 'will-push', by: 0, to: 1, at: g.f[1].x, energy: 5e4}]) } assert.equal(g.log.flash.length, 1); assert.equal(g.log.feel.length, 1); assert.equal(g.log.sound.filter(q => q[0] === 'hit').length, 1)
})
test('pressed again and again it never flashes more than three times in a second', () => {
  const g = stage(12, {type: 'will-pull', dv: 60}); for (let k = 0; k < 12; k++) { g.f[1].x = [12, 10, 0]; g.press(); g.picture(); g.run(39) } for (const t of g.log.flash) assert.ok(g.log.flash.filter(u => u >= t && u < t + 1).length <= 3)
})
test('a pull ends in a jolt when they are close, once, and it holds both for .08 s', () => {
  const g = stage(30, {type: 'will-pull', dv: 70}); g.press(); g.picture(); let both = 0; for (let i = 0; i < 60; i++) { g.run(1); if (len(sub(g.f[1].x, g.f[0].x)) < 5) g.f[1].v = [0, 0, 0]; if (g.show.still === 2) both++ } assert.equal(g.log.sound.filter(q => q[0] === 'jolt').length, 1); assert.ok(both >= 4 && both <= 6, 'pictures: ' + both)
})
test('with less motion nothing stands still, nothing shakes and nothing flashes', () => {
  assert.equal(stillOf('push', 40, true), 0); for (const type of ['will-push', 'will-pull']) { const g = stage(30, {calm: true, type}); g.press(); g.picture(); g.run(60); assert.equal(g.log.flash.length + g.log.feel.length, 0); assert.ok(g.log.spark < 40); assert.ok(g.seen.every(x => Number.isFinite(x[0]))) }
})
test('a push at nobody still runs out', () => {
  const g = stage(40); g.step([{type: 'will-push', by: 0, to: -1, at: [14, 10, 0], energy: 5e4}]); g.picture(); g.run(20); const list = []; g.show.draw({}, {glow() {}, cube() {}}, {}); list.push(...g.show.shapes); assert.equal(list.length, 1); assert.ok(list[0].go[0] > 14 && list[0].go.every(Number.isFinite))
})
