// Use the actual local form so named orders, public lines and private
// memories really take their separate routes through the page.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
const p=openPage({search:'?open',audio:false})
await import('../play.mjs')
const C=globalThis.chimera,s=C.arena.s
test.after(()=>p.close())
function local(text){
  p.get('line').value=text
  p.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))
  return p.say().at(-1)
}
const last=()=>p.say().at(-1)
test('I teach Oro a word, ask for it and see it leave his mouth on his own light',()=>{
  C.run(.25)
  local('velora')
  C.one(1/60)
  assert.match(last(),/Oro.*velora.*mean/i)
  assert.match(local('it means water split'),/Oro.*velora.*water split/)
  const paid=s.say.paid,his=s.f[1].charge
  assert.match(local('/oro velora'),/Oro heard you/)
  C.one(1/60)
  assert.equal(s.say.voices[1]?.last.key,'water split')
  assert.ok(s.say.air.some(w=>w.by===1&&w.form.key==='water split'))
  assert.ok(s.f[1].charge<his&&s.say.paid>paid)
  assert.doesNotMatch(JSON.stringify(s.say),/velora/i)
  assert.doesNotMatch(local('my words'),/velora|water split/i,'his crossing does not write my page')
})
test('a private lesson does not leak to the outside line and forget closes both mouths',()=>{
  C.run(.6)
  const paid=s.say.paid
  C.send('/oro velora')
  C.one(1/60)
  assert.equal(s.say.paid,paid)
  local('forget my words')
  local('/oro velora')
  C.one(1/60)
  assert.equal(s.say.paid,paid)
})
