import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {place,letters,handle} from './glass.mjs'

test('the thumb meets the invitation on the glass, in either direction, even against the rim',()=>{
  for(const [W,H] of [[390,844],[844,390],[320,568],[1280,720],[1440,1440]]){
    for(const [x,y] of [[.2,.1],[-.68,.85],[.8,-.1]]){
      const spot=place(W,H,x,y)
      const [px,py,w,h]=spot.pane,p=letters(spot)
      assert.ok(Math.abs(px)+w<=1.001&&Math.abs(py)+h<=1.001)
      assert.ok(p.w*W>=100&&p.h*H>=44)
      assert.ok(Math.abs(p.x-(.5+px*.5))*W<.1)
      assert.ok(Math.abs(p.y-(.5-.5*py+h*(632/768-.5)))*H<8)
      assert.ok(p.y+p.h/2<=1&&p.y-p.h/2>0)
    }
  }
})
test('the one real Give leaves the hidden tray only while invited, then lets go',()=>{
  const page=openPage({search:'?open',touch:true,wide:390,tall:844})
  try{
    const button=page.doc.querySelectorAll('[data-do]').find(b=>b.dataset.do==='give')
    const stage=page.get('stage'),parent=button.parentNode
    button.hidden=true
    const show=handle(page.doc,true)
    const p=place(390,844,0,.22)
    let held=false
    button.addEventListener('pointerdown',()=>held=true)
    button.addEventListener('blur',()=>held=false)
    show(null)
    assert.equal(button.hidden,true)
    show(p,true)
    assert.equal(button.parentNode===stage,true)
    assert.equal(button.hidden,false)
    assert.ok(button.style.top.endsWith('%'))
    page.press(button);assert.ok(held)
    show(p,false)
    assert.equal(held,false)
    assert.equal(button.hidden,true)
    assert.equal(button.parentNode===parent,true)
    assert.ok(stage.classList.contains('reading-wall'))
    show(null)
    assert.equal(stage.classList.contains('reading-wall'),false)
    show(p,true);show(null)
    assert.equal(button.parentNode===parent,true)
  }finally{page.close()}
})
test('a small up arrow means D-pad up, never the stick that turns the reader',async()=>{
  const {buttonName}=await import('./glass.mjs')
  assert.equal(buttonName('',true),'Give')
  assert.equal(buttonName('',false),'V')
  assert.equal(buttonName('DualSense Wireless Controller',true),'D-pad up')
})

test('on a phone, Places leaves both lines clear while I choose, before Give comes out',()=>{
  for(const touch of [true,false]){
    const page=openPage({search:'?open',touch,wide:844,tall:390})
    try{
      const button=page.doc.querySelectorAll('[data-do]').find(b=>b.dataset.do==='give')
      const stage=page.get('stage'),parent=button.parentNode
      button.hidden=true
      const show=handle(page.doc,touch)
      show(null,false,true)
      assert.equal(stage.classList.contains('reading-wall'),touch)
      assert.ok(button.hidden&&button.parentNode===parent)
      show(null)
      assert.equal(stage.classList.contains('reading-wall'),false)
    }finally{page.close()}
  }
})
