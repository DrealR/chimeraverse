import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const at = n => new URL('./' + n, import.meta.url), skip = !existsSync(at('run.land.mjs'))
test('a hand that holds, pulls, pushes or presses keeps you up, empty hands do not', {skip}, async () => {
  const {busyIn} = await import('./run.land.mjs'), f = {guard: -1}
  assert.equal(busyIn(f, {}), false); assert.equal(busyIn({...f, grip: {piece: {}}}, {}), true)
  for (const k of ['pull', 'push', 'bear']) assert.equal(busyIn(f, {[k]: true}), true, k)
})
