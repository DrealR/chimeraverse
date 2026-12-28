import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {birth,openField} from './play.mjs'
import {counts} from '../one-world/whole.mjs'

test('a guest with matching arithmetic but only the earlier field rules cannot get a place or a copy',t=>{
  const sent=[]
  let hear
  const keeper=openField({id:'keeper1',owner:true,now:()=>0,
    way:{on:f=>{hear=f},send:m=>sent.push(m),close(){}}})
  t.after(()=>keeper.close())
  const ask={k:'ask',w:'wkeeper1',id:'guest01'}
  hear({...ask,birth:'field.1~'+counts()})
  keeper.flush()
  assert.equal(sent[0]?.k,'no')
  assert.equal(sent[0].why,'other')
  assert.equal(sent[0].to,ask.id)
  keeper.tick()
  assert.deepEqual(keeper.peer.line(),[['keeper1',0]])
  hear({...ask,birth:birth()})
  keeper.flush()
  assert.equal(sent.filter(q=>q.k==='copy').length,1)
  keeper.tick()
  assert.deepEqual(keeper.peer.line(),[['keeper1',0],['guest01',1]])
})
