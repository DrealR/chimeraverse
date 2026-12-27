import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'

const p=openPage({search:'?open',touch:true,wide:390,tall:844,audio:false})
await import('../play.mjs')
const C=globalThis.chimera,street=C.arena.s
const key=k=>{p.down(k);p.up(k)}
const text=t=>{
  p.get('line').value=t
  p.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))
}
const talking=()=>p.doc.body.classList.contains('talk')
test.after(()=>p.close())
test('T opens the line. No takes a word back before a long gather lets it leave',()=>{
  C.run(.2)
  key('KeyT')
  assert.ok(talking())
  text('charge up')
  text('water grow')
  text('no')
  C.run(.1)
  assert.ok(street.f[C.me].gather,'the other order goes on')
  C.run(3.2)
  assert.equal(street.say?.paid??0,0)
})
test('on a narrow screen the line still speaks, and F still guards after Escape',()=>{
  text('empuja el viento')
  C.run(.05)
  assert.equal(street.say?.air[0]?.form.key,'wind push')
  key('Escape')
  assert.ok(!talking())
  p.down('KeyF')
  C.run(.12)
  assert.ok(street.f[C.me].guard>=0)
  p.up('KeyF')
  C.run(.6)
  assert.ok(street.f[C.me].guard<0)
})
test('tap Chat, speak, read and return to touch Guard and Gather',()=>{
  const [wind,book]=p.get('tries').children
  p.click(p.get('talkto'))
  assert.ok(talking())
  const paid=street.say.paid
  p.click(wind)
  C.run(.05)
  assert.ok(street.say.paid>paid)
  p.click(book)
  assert.match(p.say().at(-1),/My words.*wind push/)
  p.click(p.get('talkto'))
  assert.ok(!talking())
  const button=d=>p.doc.querySelectorAll('[data-do]').find(e=>e.dataset.do===d)
  p.press(button('guard'));C.run(.12)
  assert.ok(street.f[C.me].guard>=0)
  p.press(button('guard'),'pointerup');C.run(.15)
  assert.ok(street.f[C.me].guard<0)
  p.press(button('gather'));C.run(.12)
  assert.ok(street.f[C.me].gather)
  p.press(button('gather'),'pointercancel');C.run(.15)
  assert.ok(!street.f[C.me].gather)
})

const buttons=e=>[...(e.tag==='button'?[e]:[]),...e.children.flatMap(buttons)]
test('one thumb can try a second shape and speak a discovery again from the page',()=>{
  const [,,help]=p.get('tries').children
  const before=street.say.paid
  p.click(help)
  const words=p.get('log').lastChild
  assert.match(words.textContent,/Guard/)
  const drop=buttons(words).find(b=>b.textContent.toLowerCase()==='water split wide')
  assert.ok(drop,'a working example on the voice lesson')
  assert.equal(street.say.paid,before)
  p.click(drop);C.run(.05)
  assert.equal(street.say.voices[C.me].last.key,'water split wide')
  const paid=street.say.paid
  assert.ok(paid>before)
  C.run(.5)
  text('my words')
  const book=p.get('log').lastChild
  assert.doesNotMatch(book.textContent,/seed|fire|thread/)
  const repeat=buttons(book).find(b=>b.getAttribute('aria-label')==='Speak water split wide')
  assert.ok(repeat)
  assert.equal(street.say.paid,paid)
  p.click(repeat);C.run(.05)
  assert.ok(street.say.paid>paid)
  assert.equal(street.say.voices[C.me].last.repeats,1)
  C.run(.5)
  text('forget my words')
  const spent=street.say.paid
  p.click(repeat);C.run(.05)
  assert.equal(street.say.paid,spent,'an erased page cannot speak')
  text('my words')
  assert.doesNotMatch(p.say().at(-1),/water split|wind push/)
})
