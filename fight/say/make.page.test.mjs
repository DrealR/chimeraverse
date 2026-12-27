import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'

const p=openPage({wide:320,tall:568,touch:true,audio:false,search:'?open'})
await import('../play.mjs')
const C=globalThis.chimera,s=C.arena.s,line=p.get('line')
const get=(e,f)=>f(e)?e:e.children.map(k=>get(k,f)).find(Boolean)
const button=(e,text)=>get(e,x=>x.tag==='button'&&x.textContent===text)
const click=(e,text)=>{const b=button(e,text);assert.ok(b,text);p.click(b)}
const wordHelp=()=>{
  p.click(p.get('tries').children[2])
  const leaf=p.get('log').lastChild
  assert.match(leaf.textContent,/Make your own/)
  return leaf
}
const submit=t=>{line.value=t;p.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))}
test.after(()=>p.close())
test('two roots, a soft accent and a split travel through the local form without touching my draft',()=>{
  C.run(.24)
  p.click(p.get('talkto'))
  line.value='a thought for later'
  // The open street has more light than the two-body practice lane.
  // Check the actual reserve first, then use the same 8 MJ as that lane.
  const f=s.f[C.me],opening=wordHelp()
  assert.ok(f.charge>8e6)
  assert.ok(opening.textContent.includes((Math.min(6e6,.16*f.charge)/1e6).toFixed(2)+' MJ'))
  f.charge=8e6
  const page=wordHelp()
  for(const text of ['+ Root','Push','Hold','Grow','Soft','Many'])click(page,text)
  assert.match(page.textContent,/wind fire split soft many/)
  assert.match(page.textContent,/793\.6 kJ/)
  assert.equal(s.say?.paid??0,0)
  const paid=s.total.paid
  click(page,'Speak');C.run(.06)
  assert.equal(s.say.air[0].form.key,'wind fire split soft many')
  assert.equal(s.say.paid,793600)
  assert.ok(s.total.paid>=paid+793600)
  assert.equal(line.value,'a thought for later')
  C.run(.31)
  click(page,'Let it fade');C.run(.05)
  assert.equal(s.say.air.filter(q=>q.by===C.me).length,0)
  assert.equal(line.value,'a thought for later')
  submit('my words')
  assert.match(p.say().at(-1),/wind fire split soft many/)
})
test('I can go from a typed request for help to a tap, to Escape and back to guarding',()=>{
  C.run(.5)
  submit('word help')
  const page=p.get('log').lastChild
  click(page,'Push');click(page,'Wide');click(page,'Speak')
  C.run(.05)
  assert.equal(s.say.voices[C.me].last.key,'wind hold wide')
  p.down('Escape');p.up('Escape')
  assert.ok(!p.doc.body.classList.contains('talk'))
  p.down('KeyF');C.run(.1)
  assert.ok(s.f[C.me].guard>=0)
  p.up('KeyF')
})
