import test from 'node:test'
import assert from 'node:assert/strict'
import {makeVoice} from './voice.mjs'
import {openPage} from '../fakepage.mjs'
import {street} from './road.mjs'
import {makeAskPage} from '../people/ask.page.mjs'

function turn(fn){
  const p=openPage({search:'?open',audio:false})
  const orders=[],shown=[]
  let routes=0
  const s=street().s
  s.minds[1]=true
  const voice=makeVoice({note:t=>shown.push(t),ask:x=>orders.push(x),put:n=>shown.push(n)})
  const send=text=>voice.send(text,{kind:'none'},{s,me:0})
  voice.welcome(send,()=>routes++)
  try{fn({voice,s,send,orders,shown,count:()=>routes})}finally{p.close()}
}
test('the exact line in my first caption must reach the book, even with a worker listening',()=>turn(({voice,send,orders,shown,count})=>{
  const titles=['my words',' My Words! ','word help','word book','Newer words','older words','forget my words','/say','/say sorami']
  for(const k of titles)assert.equal(voice.direct(k),true,k)
  assert.equal(count(),titles.length)
  assert.equal(orders.length,0)
  send('my words')
  assert.match(shown.at(-1).textContent,/first word you shape/i)
}))
test('Wick still gets his choices, plans, wishes, questions and ordinary conversation',()=>turn(({voice,count,orders})=>{
  for(const text of ['1','go on','yes','no','who is here','stop','let’s fight','goodbye',
    'make the beam blue','tell me my words','book a boat','what does it mean','it means seed grow',
    'a gust of wind is nice','sorami','wind','my words are yours','/oro beam','/sayings']){
    assert.equal(voice.direct(text),false,text)
  }
  assert.equal(count(),0)
  assert.equal(orders.length,0)
}))
test('only an unanswered name can reserve its definition. A stranger cannot look it up',()=>turn(({voice,s,orders,send,count})=>{
  send('sorami')
  voice.hear({by:0,part:'speak',tiny:true,key:'breath',energy:8000},0,s)
  assert.equal(voice.direct('sorami means seed grow'),true)
  assert.equal(voice.direct('another means water push'),false)
  send('sorami means seed grow')
  assert.equal(voice.direct('sorami means seed grow'),false)
  assert.equal(voice.send('/say',{kind:'none'},{s,me:0,outside:true}),true)
  assert.equal(count(),1)
  assert.equal(orders.length,1)
}))

test('a first reader can find the lesson, get near enough and ask the learner by name',()=>turn(({voice,s,send,orders,shown})=>{
  send('word help')
  assert.match(shown.at(-1).textContent,/\/say velora/)
  const near=s.f[1].x
  s.f[1].x=[200,80,0]
  const tryIt=()=>{
    send('/say sorami')
    voice.hear({by:0,part:'speak',tiny:true,key:'breath',energy:8000},0,s)
  }
  tryIt()
  assert.match(shown.at(-1),/40 m/)
  s.f[1].x=near
  tryIt()
  send('it means wind hold')
  assert.match(shown.at(-1),/\/oro sorami/i)
  assert.equal(orders.length,2,'finding out how to ask must never order another word')
  send('my words')
  assert.doesNotMatch(shown.at(-1).textContent,/sorami|wind hold/)
}))

test('a whole saying from the line reaches the air, a wish or a quote about one stays in the conversation',()=>turn(({voice,orders})=>{
  for(const text of ['Wind push','water split wide!','stone  seed hold soft wide','wind hold','say novara','speak water']){
    assert.equal(voice.direct(text),true,text)
  }
  for(const text of ['Wind','a bigger wind push','change water split wide','your wind push was weak',
    'wind pushes me around','“Wind push”',"'wind push'",'no wind push','does wind push?','fight','go','two against two']){
    assert.equal(voice.direct(text),false,text)
  }
  assert.equal(orders.length,0,'matching an address alone spends nothing')
}))
test('the line names the listener and restores its earlier hint on the way back',()=>{
  const p=openPage({audio:false}),input=p.get('line'),S={people:[{name:'Wick'}],chats:[]}
  const ask={know(){},open:i=>S.chats[i]={k:'p',i:0},close:i=>{S.chats[i]=null},name:c=>S.people[c.i].name}
  const game={on:()=>true,me:()=>0,time:()=>1,shared:()=>false,who:['Me','Oro'],players:()=>[0],
    world:()=>0,apart:()=>false,pad:()=>'',touch:false}
  try{
    input.placeholder='My usual line'
    const q=makeAskPage({folks:{on:true,life:{S,ask}},game,glass:{talk(){}},log(){}})
    assert.equal(q.takes(true),true)
    assert.match(input.placeholder,/Wick/)
    q.toLine()
    assert.equal(input.placeholder,'My usual line')
    assert.equal(S.chats[0],null)
  }finally{p.close()}
})
