import test from 'node:test'
import assert from 'node:assert/strict'
import {listen,answer} from '../fight/talk.mjs'
import {NAMES} from '../fight/ride.mjs'
import {openPage} from '../fight/fakepage.mjs'

test('a local control can be explained without moving it',()=>{
  for(const name of [...Object.values(NAMES),'Beside me','Chat','✕']){
    const q=listen('what does the '+name+' button do?')
    assert.equal(q.kind,'how',name)
    assert.ok(answer(q,{touch:true}),name)
    for(const s of [name+'?','do not '+name,'tell me why '+name,'I can see '+name]){
      assert.ok(!['camera','dock','toggle','chat'].includes(listen(s).kind),s)
    }
  }
  assert.notEqual(listen('Lift this page').kind,'lift')
})
test('typed names move the panel and camera here only',async t=>{
  const page=openPage({wide:1280,tall:720})
  t.after(()=>page.close())
  await import('../fight/play.mjs')
  const game=globalThis.chimera
  game.open()
  const say=s=>{
    page.get('line').value=s
    page.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))
  }
  for(const next of [NAMES.runner,NAMES.wide,NAMES.shoulder]){
    const before=page.get('broad').textContent
    game.send(before)
    assert.equal(page.get('broad').textContent,before)
    say('what does '+before+' do?')
    assert.equal(page.get('broad').textContent,before)
    say(before+' please')
    assert.equal(page.get('broad').textContent,next)
  }
  for(const label of ['Chat','Beside me','✕']){
    game.send(label)
    assert.match(page.say().at(-1),/Only the person at this screen/)
    say(label)
    assert.equal(page.get('line').value,'')
  }
})
