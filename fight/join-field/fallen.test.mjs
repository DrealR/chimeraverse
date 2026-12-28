import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

// Nobody touches a fighter's body, the other minds or what they do.
// The first fall in this match comes just after the tenth second.
test('a new copy after an unseen fall still tells the returning person who fell and leaves them watching',async t=>{
  const a=await windowAt(t)
  await a('run',9)
  const b=await windowAt(t,await a('share'))
  const both=async(n=1)=>{
    let v
    while(n--){
      await a('frame',2)
      v=await b('frame',2)
    }
    return v
  }
  for(let i=0;i<60;i++)if((await both()).shared?.painted)break
  assert.ok((await b()).shared.painted)
  const n=(await a()).tick
  if(n<1244)await both(Math.ceil((1244-n)/4))
  await b('pick',20)
  await b('key',1,'KeyW')
  const mine=await both(3)
  assert.equal(mine.seat,20)
  console.log('Flying as',mine.name,'at',mine.tick)
  for(let i=0;i<11;i++)await a('run',1)
  assert.ok((await a('players'))[20].out,'the fight itself took the fighter')
  const back=await both(8)
  assert.equal(back.tick,(await a()).tick,'catch up through a copy')
  assert.equal(back.seat,-1)
  assert.equal(await a('read'),await b('read'))
  const words=await b('words')
  console.log('On return at',back.tick,words)
  assert.ok(words.now.includes(mine.name),'say whose fighter fell')
  assert.match(words.now,/fell|out/i)
  assert.match(words.now,/watch/i)
  assert.doesNotMatch((await a('words')).now,/you.*watch/i,'do not tell the spectator that they fell')
  await b('pick',13)
  await b('key',1,'KeyW')
  assert.equal((await both(6)).seat,13)
  assert.ok((await b('words')).now.includes((await b()).name))
})
