import test from 'node:test'
import assert from 'node:assert/strict'
import {putBack,returning} from './tab.mjs'
import {newKey} from '../one-world/door.mjs'

const href='http://127.0.0.1:9483/fight/?open&field=30&watch'
const who='0123456789abcdefabcd',ticket=newKey(),link=href+'#field=127.0.0.1:9484.'+newKey()
function tab(){
  const shelf=new Map()
  const w={shelf,location:{href},history:{state:{fieldVisit:who}},
    performance:{getEntriesByType:()=>[{type:'reload'}]},
    sessionStorage:{setItem:(k,v)=>shelf.set(k,v),getItem:k=>shelf.get(k),removeItem:k=>shelf.delete(k)}}
  return w
}
test('only the marked tab on a genuine reload can spend the short return, and only once',()=>{
  const w=tab()
  assert.ok(putBack(w,{link,who,ticket},10))
  const pass=returning(w,60009)
  assert.ok(pass&&pass.who===who&&pass.ticket===ticket&&pass.link===link)
  assert.equal(w.shelf.size,0)
  assert.equal(returning(w,60009),null)
  for(const change of ['expired','clock','different','visit','manual','elsewhere','bad']){
    const w=tab()
    assert.ok(putBack(w,{link,who,ticket},10))
    if(change==='different')w.history.state.fieldVisit='another'
    if(change==='visit')w.performance.getEntriesByType=()=>[{type:'navigate'}]
    if(change==='manual')w.location.href=link
    if(change==='elsewhere')w.location.href=href.replace('9483','9600')
    if(change==='bad')w.shelf.set([...w.shelf.keys()][0],'{')
    const at=change==='expired'?60010:change==='clock'?5:104
    assert.ok(returning(w,at)===null,change)
  }
})
test('a tab with no private shelf, an ordinary watch or an unnumbered door keeps no return',()=>{
  const w=tab()
  assert.ok(!putBack(w,{link:href+'#field='+newKey(),who,ticket},10))
  assert.ok(!putBack(w,{link:link.replace('9484','80'),who,ticket},10))
  assert.ok(!putBack(w,{link,who,ticket:'bad'},10))
  assert.equal(w.shelf.size,0)
  Object.defineProperty(w,'sessionStorage',{get(){throw Error('No shelf')}})
  assert.ok(!putBack(w,{link,who,ticket},10))
  assert.equal(returning(w,100),null)
  let read=0
  const plain=tab()
  plain.history.state=null
  Object.defineProperty(plain,'sessionStorage',{get(){read++;throw Error('No shelf')}})
  assert.equal(returning(plain,100),null)
  assert.equal(read,0)
})
