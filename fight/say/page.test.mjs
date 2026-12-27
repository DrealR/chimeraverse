import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {welcome,lesson,showLeaf} from './page.mjs'
import {makeBook} from './book.mjs'
import {ROOTS} from './words.mjs'

const all=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(q=>all(q,tag))]
const get=(e,label)=>all(e,'button').find(q=>q.textContent===label)
function read(fn){
  const p=openPage({wide:390,tall:844,search:'?open',touch:true,audio:false})
  try{
    // The page stand-in has no style root or SVG factory. Supply the
    // browser entry points so both branches run, without faking a layout.
    const doc=p.doc,make=doc.createElement
    doc.head=make('head')
    doc.createElement=tag=>{
      const e=make(tag)
      e.focus=()=>{doc.activeElement=e}
      return e
    }
    doc.createElementNS=(space,tag)=>{
      assert.equal(space,'http://www.w3.org/2000/svg')
      return make(tag)
    }
    const log=p.get('log'),orders=[],chat={send:t=>orders.push(t),put:e=>log.append(e)}
    const book=makeBook(null),speak=key=>book.hear({part:'speak',key,energy:96000})
    welcome(chat.send)
    fn({p,doc,chat,book,speak,log,orders})
  }finally{p.close()}
}
test('a blank book has no marks. The examples and the three suggestions spend only when chosen',()=>read(({p,doc,chat,book,log,orders})=>{
  assert.equal(doc.head.children.length,1)
  showLeaf(book,0,chat)
  const empty=log.lastChild
  assert.equal(all(empty,'svg').length,0)
  assert.equal(all(empty,'button').length,0)
  assert.doesNotMatch(empty.textContent,/water|wind|seed/)
  lesson(chat)
  assert.equal(book.found,0)
  assert.equal(orders.length,0)
  for(const b of [...p.get('tries').children,...all(log.lastChild,'button')]){
    assert.equal(b.type,'button')
    p.click(b)
  }
  assert.deepEqual(orders,['Wind push','My words','Word help','Water split wide','Seed grow','Fire hold'])
}))
test('a thumb can turn an older leaf in place and keep its place on the next button',()=>read(({p,doc,chat,book,speak,log,orders})=>{
  for(const root of ROOTS)speak(root+' push')
  speak('seed grow')
  showLeaf(book,0,chat)
  const page=log.lastChild
  assert.match(page.textContent,/1 \/ 3.*seed grow/)
  p.click(get(page,'Older words'))
  assert.equal(log.children.length,1)
  assert.match(page.textContent,/2 \/ 3/)
  assert.equal(doc.activeElement,get(page,'Older words'))
  p.click(doc.activeElement)
  assert.match(page.textContent,/3 \/ 3.*fire push/)
  assert.equal(doc.activeElement,get(page,'Newer words'))
  assert.equal(orders.length,0)
  p.click(get(page,'Speak'))
  assert.deepEqual(orders,['say fire push'])
  p.click(get(page,'Newer words'))
  assert.match(page.textContent,/2 \/ 3/)
  assert.equal(doc.activeElement,get(page,'Newer words'))
}))
test('each root gets its own ink and a labelled, reachable Speak button',()=>read(({chat,book,speak,log})=>{
  const paths=new Set(),hues=new Set()
  for(const root of ROOTS){
    const word=root+' grow soft sharp slow wide many last'
    speak(word);showLeaf(book,0,chat)
    const page=log.lastChild,icon=all(page,'svg')[0]
    assert.equal(icon.getAttribute('aria-hidden'),'true')
    assert.equal(icon.getAttribute('viewBox'),'0 0 28 32')
    const path=icon.firstChild.getAttribute('d')
    assert.match(path,/^M[0-9., MLQCZ-]+$/)
    paths.add(path);hues.add(icon.style.color)
    assert.equal(get(page,'Speak').getAttribute('aria-label'),'Speak '+word)
  }
  assert.equal(paths.size,10)
  assert.equal(hues.size,10)
}))
