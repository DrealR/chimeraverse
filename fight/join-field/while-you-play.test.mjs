import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

test('you can invite a friend while you play: the same fight goes on and your hand is back on the same fighter',async t=>{
  const a=await windowAt(t)
  await a('run',1)
  await a('key',1,'KeyW')
  const alone=await a('frame',30)
  const own=alone.seat
  assert.ok(own>=0,'you are playing before the friend comes')
  const link=await a('share')
  assert.match(link,/#field=/)
  const b=await windowAt(t,link)
  let mine,friend
  for(let j=0;j<90;j++){mine=await a('frame',2);friend=await b('frame',2);if(mine.seat===own&&friend.shared?.painted)break}
  assert.equal(mine.seat,own,'your hand is back without another press')
  assert.ok(mine.tick===undefined||mine.tick>alone.tick,'the fight went on, it did not begin again')
  assert.equal(friend.seat,-1,'the friend arrives as a watcher')
  for(let j=0;j<8;j++){await a('frame',2);await b('frame',2)}
  assert.equal((await a()).seat,own)
  assert.equal(await a('read'),await b('read'),'both windows hold the same fight')
})
