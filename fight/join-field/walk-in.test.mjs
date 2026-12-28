import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {keep} from '../kept.mjs'
import {matchAt} from './field.mjs'
import {fieldPage} from './page.mjs'
import {beginnings} from './hands.mjs'

test('the door is usable at once, the field reading waits for the walk or the very first press',t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const page=fieldPage({game:{view(){return {}}},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{page.close();screen.close()})
  for(const early of [false,true]){
    const match=matchAt(5,1,'Home Light')
    let reads=0
    keep(match.a,()=>{reads++;return {held:[],set:[]}},()=>{})
    page.begin(match,1)
    const edge=screen.doc.body.kids.find(e=>e.id==='field-edge')
    const door=edge.kids[0].kids[0]
    assert.ok(!edge.hidden&&!door.hidden&&!door.disabled)
    assert.equal(door.textContent,'Share field')
    assert.equal(reads,0,'laying the glass should not also scan the arena')
    assert.ok(beginnings.has(match.step))
    if(early)match.step({seat:2})
    else for(let n=0;n<200&&beginnings.has(match.step);n++)page.draw(false)
    assert.equal(reads,1,'one beginning, even for the early seat')
    assert.equal(match.s.tick,early?1:0)
    assert.equal(beginnings.has(match.step),false)
  }
})

test('one private button, then the rest of the rail only when the door opens',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,touch:true,audio:false})
  Object.assign(location,{origin:'http://127.0.0.1:9483',protocol:'http:',pathname:'/fight/',
    href:'http://127.0.0.1:9483/fight/?open&field=30&watch'})
  let decline
  t.mock.method(globalThis,'fetch',()=>new Promise(done=>{decline=()=>done({ok:false})}))
  const page=fieldPage({game:{touch:true,view(){return {}}},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{page.close();screen.close()})
  const match=matchAt(2,1)
  page.begin(match,1)
  const edge=screen.doc.body.kids.find(e=>e.id==='field-edge')
  const buttons=e=>e.tag==='button'?[e]:e.kids.flatMap(buttons)
  assert.deepEqual(buttons(edge).map(b=>b.textContent),['Share field'])
  const [door]=buttons(edge)
  match.step({seat:2})
  page.draw(true)
  assert.ok(!door.hidden,'a friend can be invited while you play')
  match.step({seat:-1})
  page.draw(true)
  assert.ok(!door.hidden)
  const opening=page.share()
  const cancel=buttons(edge).find(b=>b.textContent==='Cancel')
  assert.ok(cancel&&!cancel.hidden)
  assert.equal(buttons(edge)[0],door)
  screen.click(cancel)
  decline()
  assert.equal(await opening,null)
  assert.equal(page.on,false)
  assert.ok(!door.hidden&&!door.disabled)
  assert.equal(door.textContent,'Share field')
})
