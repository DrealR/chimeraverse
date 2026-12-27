import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {street,advance} from './road.mjs'
import {makeBook} from './book.mjs'
import {makeVoice} from './voice.mjs'
import {listen} from '../talk.mjs'

function visit(light,check){
  const p=openPage({search:'?open',audio:false}),a=street(),s=a.s,f=s.f[0]
  const entries=new Map(),notes=[],orders=[]
  const store={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)}
  const v=makeVoice({note:x=>notes.push(x),ask:o=>v.queue(orders,o),store,speaker:()=>f})
  f.charge=light
  const send=t=>v.send(t,listen(t),{s,me:0})
  try{
    v.welcome(send)
    const b=p.get('tries').children[0]
    assert.equal(b.textContent,'Wind push')
    assert.equal(s.say,undefined)
    assert.equal(f.charge,light)
    assert.equal(s.total.paid,0)
    assert.deepEqual([orders.length,entries.size,notes.length],[0,0,0])
    const take=()=>{
      p.click(b)
      assert.equal(orders.length,1)
      const events=advance(a,1,()=>[orders.shift(),{}])
      for(const e of events)v.hear(e,0,s)
      return events[0]
    }
    check({b,take,s,f,notes,store})
  }finally{p.close()}
}
test('the first cue tells me what it will cost and how to answer it before I pay',()=>{
  for(const light of [8e6,45e6])visit(light,({b,take,s,store})=>{
    const words=b.getAttribute('aria-description')
    assert.match(words,/aim.*16%.*6 MJ.*Guard/i)
    assert.equal(b.title,words)
    const first=take()
    assert.equal(first.key,'wind push')
    assert.equal(first.fresh,true)
    assert.equal(first.echo,false)
    assert.equal(s.say.serial,1)
    assert.equal(s.say.paid,Math.min(light*.16,6e6))
    assert.equal(makeBook(store).found,1)
  })
})
test('opening the street with empty hands can neither find a saying nor put a word in the air',()=>{
  visit(0,({take,s,store,notes})=>{
    assert.equal(take().why,'empty')
    assert.equal(s.say.air.length,0)
    assert.equal(makeBook(store).found,0)
    assert.match(notes.at(-1),/Gather/)
  })
})
