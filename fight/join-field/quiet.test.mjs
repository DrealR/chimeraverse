import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {windowAt} from './page.rig.mjs'

test('a silent keeper is visible, and W on a frozen fight cannot take somebody when pictures return',async t=>{
  const a=await windowAt(t)
  await a('run',1)
  const b=await windowAt(t,await a('share'))
  const both=async n=>{
    let v
    while(n--){
      await a('frame',2)
      v=await b('frame',2)
    }
    return v
  }
  for(let j=0;j<60;j++)if((await both(1)).shared?.painted)break
  assert.ok((await both(5)).shared.painted)
  await b('pick',13)
  await wait(820)
  const frozen=await b('key',1,'KeyW')
  const hint=(await b('words')).how
  const thaw=await both(7)
  assert.equal(thaw.seat,-1,'an old view cannot consent to a new choice')
  assert.match(frozen.caption,/quiet|waiting/i)
  assert.doesNotMatch(frozen.caption,/place|held|away|asking/i,'a spectator has no place reserved')
  assert.doesNotMatch(hint,/join|fly/i)
  assert.equal(thaw.shared.warning,'')
  await b('key',1,'KeyW')
  const mine=await both(7)
  assert.equal(mine.seat,13)
  await wait(800)
  const pause=await b('frame',1)
  assert.match(pause.caption,/quiet|waiting/i)
  assert.ok(pause.caption.includes(mine.name))
  const letGo=await b('key',1,'Comma')
  assert.ok(letGo.active)
  assert.equal((await both(8)).seat,-1)
  assert.deepEqual((await a()).shared.names,[])
  assert.equal(await a('read'),await b('read'))
})
