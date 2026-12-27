// Padwalk sees actual chat buttons. Only geometry, focus and clicks are
// supplied here since the page stand-in has no browser layout.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {AT} from '../padmap.mjs'
import {visit} from '../twohands.mjs'

const buttons=e=>[...(e.tag==='button'?[e]:[]),...e.children.flatMap(buttons)]
test('Up from Word help reaches a safe way out. Make and recall wind hold wide without typing',()=>visit('?open',p=>{
  const doc=globalThis.document,get=id=>doc.getElementById(id),chat=get('chat'),line=get('line')
  const row=[...get('tries').children],choices=[...row,line]
  const was=globalThis.getComputedStyle
  globalThis.getComputedStyle=()=>({visibility:'visible',display:'block',opacity:'1'})
  chat.querySelectorAll=()=>choices
  chat.contains=e=>choices.includes(e)
  function place(b,left,top,width){
    b.getBoundingClientRect=()=>({left,top,width,right:left+width,height:44,bottom:top+44})
    b.isConnected=true
    b.focus=()=>{doc.activeElement=b}
    b.blur=()=>{if(doc.activeElement===b)doc.activeElement=doc.body}
    b.click=()=>b.dispatchEvent(new Event('click'))
  }
  for(const [i,b] of row.entries())place(b,18+108*i,561,100)
  place(line,18,620,236)
  const tap=k=>{p.hold(3,[k]);p.hold(4)}
  const active=()=>doc.activeElement.textContent
  const s=p.g.arena.s
  try{
    tap(AT.touch);tap(AT.right);tap(AT.right)
    assert.equal(active(),'Word help')
    tap(AT.cross)
    const art=get('log').lastChild,nodes=buttons(art)
    choices.unshift(...nodes)
    // The line and the three old examples in the order they occur.
    const after=nodes.findIndex(b=>b.textContent==='Fire hold')>nodes.findIndex(b=>b.dataset.part==='root')
    const y=after?179:279
    let i=0,j=0
    for(const b of nodes){
      if(b.dataset.part||b.getAttribute('aria-pressed')!==null){
        place(b,18+(i%3)*112,y+50*Math.floor(i/3),106);i++
      }else if(b.textContent==='Speak')place(b,18,y+205,218)
      else if(b.textContent==='Let it fade')place(b,242,y+205,106)
      else{place(b,18+j*112,after?484:142,106);j++}
    }
    tap(AT.up)
    assert.equal(active(),'Let it fade')
    tap(AT.up);tap(AT.up);tap(AT.up)
    assert.equal(active(),'Push')
    tap(AT.cross)
    assert.equal(active(),'Hold')
    tap(AT.down);tap(AT.down);tap(AT.left);tap(AT.left)
    assert.equal(active(),'Wide')
    tap(AT.cross)
    assert.equal(doc.activeElement.getAttribute('aria-pressed'),'true')
    assert.match(art.textContent,/wind hold wide.*MJ/)
    assert.equal(s.say?.paid??0,0)
    tap(AT.down)
    assert.equal(active(),'Speak')
    tap(AT.cross)
    assert.equal(s.say.voices[p.g.me].last.key,'wind hold wide')
    const paid=s.say.paid
    assert.ok(paid>0&&s.say.air.length===1)
    tap(AT.right)
    assert.equal(active(),'Let it fade')
    tap(AT.cross)
    assert.equal(s.say.air.length,0)
    assert.equal(s.say.paid,paid)
    tap(AT.circle)
    assert.ok(!doc.body.classList.contains('talk'))
    p.hold(6,[AT.l1])
    assert.ok(s.f[p.g.me].guard>=0)
  }finally{if(was)globalThis.getComputedStyle=was;else delete globalThis.getComputedStyle}
},{at:[0,-1],pages:true,wait:10}))
