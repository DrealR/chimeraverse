import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {rail} from './rail.mjs'

function edge(t,share) {
  const page=openPage({touch:true,wide:390,tall:844})
  t.after(()=>page.close())
  const log=[]
  const rail_=rail({touch:true,share,leave:()=>log.push('left room'),join:()=>log.push('borrow'),
    release:()=>log.push('let go'),follow:k=>log.push(k)})
  const node=page.doc.body.kids.find(q=>q.id==='field-edge')
  const [buttons,manual,names,fingers]=node.kids
  const [copy,exit]=buttons.kids
  const [left,right,join,leave]=fingers.kids
  const show=o=>rail_.draw({on:true,owner:false,seat:-1,people:'Mica',...o})
  show({on:false})
  return {page,log,copy,exit,manual,names,fingers,left,right,join,leave,show,rail_,node}
}
const next=()=>new Promise(f=>setImmediate(f))
test('the borrowed name and the phone buttons follow the agreed hand',t=>{
  const {page,log,copy,exit,names,fingers,left,right,join,leave,show}=edge(t)
  assert.ok(!copy.hidden&&fingers.hidden&&exit.hidden)
  show({waiting:true})
  assert.ok(fingers.hidden)
  show({})
  assert.ok(copy.hidden&&!exit.hidden&&!fingers.hidden)
  assert.equal(names.textContent,'Mica')
  assert.ok(leave.hidden)
  for(const q of [left,right,join]){assert.equal(q.hidden,false);page.click(q)}
  show({seat:10,people:'You · Mica'})
  assert.equal(names.textContent,'You · Mica')
  assert.ok(left.hidden&&right.hidden&&join.hidden&&!leave.hidden)
  page.click(leave)
  show({over:true})
  assert.ok(fingers.hidden)
  page.click(exit)
  assert.deepEqual(log,['left','right','borrow','let go','left room'])
})
test('a copy held at the door cannot open a stale invitation over a different match',async t=>{
  let answer
  const {page,copy,rail_,manual,show}=edge(t,()=>new Promise(f=>{answer=f}))
  page.click(copy)
  rail_.close()
  show({on:false})
  answer('old invitation')
  await next()
  assert.ok(manual.hidden)
  assert.equal(manual.value,'')
})
test('when copying by hand, moving back to the field tucks the key away',async t=>{
  const {page,copy,manual}=edge(t,async()=>'our field')
  page.click(copy)
  await next()
  assert.equal(manual.value,'our field')
  assert.ok(manual.readOnly&&!manual.hidden)
  manual.dispatchEvent(new Event('blur'))
  assert.ok(manual.hidden)
  assert.equal(manual.value,'')
})
test('a quiet rail makes no more changes to the page until something changes',t=>{
  const {node,show}=edge(t)
  show({})
  let writes=0
  function watch(e){
    let old=e.hidden
    Object.defineProperty(e,'hidden',{get:()=>old,set(v){old=v;writes++}})
    for(const kid of e.kids)watch(kid)
  }
  watch(node)
  for(let j=0;j<30;j++)show({})
  assert.equal(writes,0)
  show({seat:10})
  assert.ok(writes>0)
})

test('Cancel lets a watcher try Share again before the first door answers',async t=>{
  const waiting=[]
  const {page,copy,manual,exit,show}=edge(t,()=>new Promise(f=>waiting.push(f)))
  page.click(copy)
  show({on:false,waiting:true})
  assert.equal(exit.textContent,'Cancel')
  page.click(exit)
  show({on:false,waiting:false})
  page.click(copy)
  assert.equal(waiting.length,2)
  waiting[1]('new field')
  await next()
  assert.equal(manual.value,'new field')
  waiting[0]('old field')
  await next()
  assert.equal(manual.value,'new field')
})
