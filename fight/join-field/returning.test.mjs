import '../first.mjs'
import {tick,forecast,choose} from './forecast.rig.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

for(const fell of [true,false]){
  test('visitor returns after eleven unseen seconds '+(fell?'to the stands':'to the same coat'),async t=>{
    const here=await windowAt(t)
    const opening=await here('run',9)
    const prediction=await forecast(here,opening)
    const there=await windowAt(t,await here('share'))
    async function together(count){
      let state
      for(let j=0;j<count;j++){
        await here('frame',2)
        state=await there('frame',2)
      }
      return state
    }
    for(let n=0;n<60;n++)if((await together(1)).shared?.painted)break
    const arrived=await there()
    assert.ok(arrived.shared.painted)
    assert.equal(arrived.seat,-1)
    const before=(await here()).tick
    assert.ok(before<=tick)
    if(before<tick)await together(Math.ceil((tick-before)/4))
    const {i:seat,name}=await choose(here,prediction,fell)
    await there('pick',seat)
    await there('key',1,'KeyW')
    const flying=await together(3)
    assert.equal(flying.seat,seat)
    assert.equal(flying.name,name)
    assert.ok(!(await here('players'))[seat].out)

    // An eleven-second gap exceeds the catch-up window. Neither person
    // allows the visitor a second press before the new copy comes in.
    for(let n=0;n<11;n++)await here('run',1)
    const left=await here()
    assert.ok(left.tick-flying.tick>=11*120)
    assert.equal(!!(await here('players'))[seat].out,fell,name+' (seat '+seat+') should '+(fell?'fall':'stay up')+' while away')
    const back=await together(8)
    const words=(await there('words')).now
    const sum=await here('read')
    console.log(name,flying.tick,left.tick,back.tick,back.seat,sum,words)
    assert.equal(back.tick,(await here()).tick)
    assert.equal(await there('read'),sum)
    assert.equal(back.seat,fell?-1:seat)
    assert.ok(words.includes(name))
    assert.doesNotMatch((await here('words')).now,/you.*watch/i)
    if(fell){
      assert.match(words,/fell|out/i)
      assert.match(words,/watch/i)
      const held=(await here()).shared.names
      const replacement=(await here('players')).find(f=>!f.out&&!held.includes(f.name))
      assert.ok(replacement,'a free fighter remains after the fall')
      assert.ok(!replacement.out)
      console.log('Next',replacement.name,replacement.i)
      await there('pick',replacement.i)
      await there('key',1,'KeyW')
      const next=await together(6)
      assert.equal(next.seat,replacement.i)
      assert.ok((await there('words')).now.includes(next.name))
    }else{
      assert.doesNotMatch(words,/fell|out|watch/i)
      assert.equal(back.name,name)
      await there('key',1,'Comma')
      assert.equal((await together(6)).seat,-1)
    }
    assert.equal(await there('read'),await here('read'))
  })
}
