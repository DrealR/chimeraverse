// The real padroom, chat, keyboard route and fight with a test DualSense.
// Fakepage has no layout and a flat DOM. Give its actual chat buttons the
// row geometry and focus events that padwalk reads in a browser.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {AT} from '../padmap.mjs'
import {visit} from '../twohands.mjs'

test('touchpad, Cross, right, Cross, Circle. Speak, read the page, then guard',()=>visit('?open',p=>{
  const doc=globalThis.document,chat=doc.getElementById('chat'),line=doc.getElementById('line')
  const row=[...doc.getElementById('tries').children],buttons=[...row,line]
  const was=globalThis.getComputedStyle
  globalThis.getComputedStyle=()=>({visibility:'visible',display:'block',opacity:'1'})
  chat.querySelectorAll=()=>buttons
  chat.contains=e=>buttons.includes(e)
  for(const [i,b] of buttons.entries()){
    const left=b===line?16:16+114*i,top=b===line?452:398,width=b===line?236:104
    b.getBoundingClientRect=()=>({left,top,width,right:left+width,height:44,bottom:top+44})
    b.isConnected=true
    b.focus=()=>{doc.activeElement=b}
    b.blur=()=>{if(doc.activeElement===b)doc.activeElement=doc.body}
    b.click=()=>b.dispatchEvent(new Event('click'))
  }
  const tap=k=>{p.hold(4,[k]);p.hold(4)}
  const s=p.g.arena.s
  try{
    tap(AT.touch)
    assert.ok(doc.body.classList.contains('talk'))
    assert.equal(doc.activeElement?.dataset.say,'Wind push')
    tap(AT.cross)
    assert.equal(s.say.air[0]?.form.key,'wind push')
    const paid=s.say.paid
    tap(AT.right)
    assert.equal(doc.activeElement?.dataset.say,'My words')
    tap(AT.cross)
    assert.match(doc.getElementById('log').lastChild.textContent,/My words.*wind push/)
    assert.equal(s.say.paid,paid)
    tap(AT.circle)
    assert.ok(!doc.body.classList.contains('talk'))
    p.hold(6,[AT.l1])
    assert.ok(s.f[p.g.me].guard>=0)
  }finally{if(was)globalThis.getComputedStyle=was;else delete globalThis.getComputedStyle}
},{at:[0,-1],pages:true,wait:10}))
