import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'

const page=openPage({search:'?open',audio:false})
await import('../play.mjs')
const C=globalThis.chimera
const turn=(n=1)=>{for(let k=0;k<n;k++)C.one(1/60)}
const submit=text=>{
  page.get('line').value=text
  page.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))
}
test('the ordinary street chat launches one breath and still knows its old moves',()=>{
  turn(6)
  const s=C.arena.s,f=s.f[C.me]
  const before=f.charge
  submit('wind push')
  turn(2)
  assert.ok(s.say?.air.length===1,'a paid word on the street')
  assert.ok(f.charge<before)
  assert.match(page.say().at(-1),/wind push/i)
  turn(8)
  assert.equal(s.say.air.length,1)
  submit('why did that push so hard?')
  assert.match(page.say().at(-1),/both fighters/i)
})
test.after(()=>page.close())
test('the first suggestions in the existing chat can speak and open a discovery without typing',()=>{
  const [wind,book]=page.get('tries').children
  assert.equal(wind.dataset.say,'Wind push')
  assert.equal(book.dataset.say,'My words')
  C.run(.52)
  const s=C.arena.s,paid=s.say.paid
  page.click(wind);turn(1)
  assert.ok(s.say.paid>paid)
  const after=s.say.paid
  page.click(book)
  assert.match(page.say().at(-1),/my words.*wind push/i)
  assert.doesNotMatch(page.say().at(-1),/water|stone|seed/)
  assert.equal(s.say.paid,after)
})
test('Oro can answer at the last moment, right as the first wind passes his lips',()=>{
  const s=C.arena.s,before=s.f[1].charge
  submit('/oro water push')
  turn(1)
  assert.equal(s.say.voices[1].last.key,'water push')
  assert.ok(s.say.traces.some(t=>t.kind==='cross'))
  assert.ok(s.f[1].charge<before)
})
test('Oro can be asked for one answer, with the same charge and the same mouth',()=>{
  C.run(2.5) // leave room beyond the last wind to see the answer in flight
  const s=C.arena.s,before=s.f[1].charge
  submit('/oro water push')
  turn(2)
  assert.ok(s.say.air.some(q=>q.form.key==='water push'&&q.by===1))
  assert.ok(s.f[1].charge<before)
})
test('an unknown sound can be taught by chat, and never becomes a page until used',()=>{
  C.run(.5)
  submit('velora');turn(1)
  assert.match(page.say().at(-1),/Oro.*velora/i)
  submit('velora means seed grow')
  assert.match(page.say().at(-1),/Oro.*seed grow/i)
  submit('my words')
  assert.doesNotMatch(page.say().at(-1),/seed grow/)
  C.run(.5)
  submit('velora');turn(1)
  assert.equal(C.arena.s.say.air.at(-1).form.key,'seed grow')
  submit('my words')
  assert.match(page.say().at(-1),/seed grow/)
})
