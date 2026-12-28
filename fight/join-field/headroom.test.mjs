import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {rail} from './rail.mjs'

function glass(t){
  const page=openPage({audio:false,byHand:true,wide:907,tall:635})
  t.after(()=>page.close())
  const {doc}=page,games=doc.createElement('div'),acts=doc.getElementById('acts')
  const get=doc.getElementById
  doc.getElementById=id=>id==='games'?games:get(id)
  games.style.removeProperty=k=>{delete games.style.props[k]}
  let top=521,height=100,report,reads=0
  const observed=new Set()
  doc.defaultView={ResizeObserver:class{
    constructor(f){report=f}
    observe(el){observed.add(el)}
    disconnect(){observed.clear()}
  }}
  games.getBoundingClientRect=()=>({bottom:635})
  acts.getBoundingClientRect=()=>{reads++;return {top,height,width:875}}
  const bar=rail({doc,folded:true})
  const show=(seat=6,owner=false)=>bar.draw({on:true,owner,seat,people:'Keel 41'})
  const css=(doc.head??doc.body).kids.find(n=>n.tag==='style'&&n.textContent.includes('#field-edge')).textContent
  const bottom=()=>parseFloat(games.style.props['--field-above-acts'])
  const resize=(y,h)=>{top=y;height=h;report?.()}
  return {bar,show,css,games,acts,observed,bottom,resize,reads:()=>reads}
}

test('the watch hint fits above the real two rows at 907 by 635 and tracks a third row',t=>{
  const g=glass(t)
  g.show()
  g.resize(521,100)
  assert.ok(635-g.bottom()<=521-12,'leave a clear line above Mend and Guard')
  assert.ok(g.observed.has(g.acts)&&g.observed.has(g.games))
  assert.match(g.css,/#games\.playing \.g-how\{bottom:[^}]*var\(--field-above-acts/)
  assert.ok(g.bottom()<=132,'stay near the buttons')
  const reads=g.reads()
  for(let i=0;i<60;i++)g.show()
  assert.equal(g.reads(),reads,'no probing the layout on each picture')
  g.resize(467,154)
  assert.ok(635-g.bottom()<=467-12)
  g.resize(575,46)
  assert.ok(g.bottom()<=92,'one row leaves the original hint alone')
  g.resize(0,0)
  assert.ok(g.bottom()<=92,'a hidden power row takes no space')
})

test('only a shared flying hand needs to watch the power rows, on either side of the door',t=>{
  const g=glass(t)
  g.bar.alone(-1)
  g.show(-1)
  assert.equal(g.observed.size,0)
  for(const owner of [true,false]){
    g.show(6,owner)
    assert.ok(g.observed.has(g.acts))
    g.resize(520.5,100)
    assert.ok(635-g.bottom()<=520.5-12)
    if(owner)g.show(-1,true)
    else g.bar.close()
    assert.equal(g.observed.size,0)
    assert.equal(g.games.style.props['--field-above-acts'],undefined)
  }
})

test('a hidden offer cannot reappear just because its group uses flex layout',t=>{
  const {css}=glass(t)
  assert.match(css,/#field-edge \[hidden\][^{]*\{display:none\s*!important/)
})
