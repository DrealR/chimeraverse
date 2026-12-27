// Follow a named order into a real guard, then steer the same captured
// word through each of the three control paths on the open street.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {pad} from '../twohands.mjs'
import {AT} from '../padmap.mjs'
import {gap} from './paths.mjs'
import {ledger} from './road.mjs'

const dt=1/60
function move(page,action,x){
  const event=new Event(action,{cancelable:true})
  Object.assign(event,{pointerId:2,clientX:x,clientY:520,pointerType:'touch',button:0,buttons:1})
  page.get('sky').dispatchEvent(event)
}
for(const method of ['pad','keys','touch'])test(method+' release follows the lean shown in a live guard',async t=>{
  const p=openPage({search:'?open',touch:method==='touch',wide:390,tall:844,audio:false})
  const guard=p.doc.querySelectorAll('[data-do]').find(b=>b.dataset.do==='guard')
  let x=0,holding=true
  if(method==='pad')globalThis.navigator.getGamepads=()=>[{...pad(holding?[AT.l1]:[],0),axes:[x,0,0,0]}]
  try{
    await import('../play.mjs?aim='+method)
    const g=globalThis.chimera,s=g.arena.s
    const frame=()=>{if(method==='pad')g.pad();g.run(dt)}
    if(method==='keys')p.down('KeyF')
    if(method==='touch')p.press(guard)
    for(let i=0;i<5;i++)frame()
    assert.ok(s.f[g.me].guard>=0,'guard raised')
    p.get('line').value='/oro water push'
    p.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))
    for(let i=0;i<100&&!s.say?.air.some(q=>q.heldBy===g.me);i++)frame()
    const q=s.say?.air.find(q=>q.heldBy===g.me)
    assert.ok(q,'water in the guard')
    const paid=s.say.paid
    for(let i=0;i<15;i++)frame()
    const still=q.intent
    if(method==='pad')x=1
    if(method==='keys')p.down('KeyD')
    if(method==='touch'){move(p,'pointerdown',60);move(p,'pointermove',118)}
    for(let i=0;i<4;i++)frame()
    const lean=q.intent
    assert.ok(gap(still,lean)>.31,'a visible change of aim')
    if(method==='pad')holding=false
    if(method==='keys')p.up('KeyF')
    if(method==='touch')p.press(guard,'pointerup')
    frame();frame()
    assert.equal(q.by,g.me)
    assert.equal(q.turns,1)
    assert.equal(q.heldBy,-1)
    assert.ok(gap(q.dir,lean)<.12)
    assert.equal(s.say.paid,paid)
    ledger(s)
    t.diagnostic(JSON.stringify({method,still,lean,returned:q.dir,paid}))
    if(method==='keys')p.up('KeyD')
    if(method==='touch')move(p,'pointercancel',118)
  }finally{p.close()}
})
