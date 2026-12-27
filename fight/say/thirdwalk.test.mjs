import test from 'node:test'
import assert from 'node:assert/strict'
import {makeVoice} from './voice.mjs'
import {listen} from '../talk.mjs'
import {makeBook} from './book.mjs'
import {MARKS,ROOTS,VERBS,readWords,spoken} from './words.mjs'
import {street,advance,ledger} from './road.mjs'
import {LIMIT} from './flight.mjs'
import {INTAKE} from '../share.mjs'

const talk=()=>{
  const a=street(),s=a.s
  s.minds[1]=true
  const words=[],orders=[]
  const v=makeVoice({note:t=>words.push(t),ask:o=>orders.push(o)})
  const say=line=>v.send(line,listen(line),{s,me:0})
  return {v,s,a,say,words,orders}
}
test('no goes first and leaves unrelated hands intact, even with a pending question',()=>{
  const {v,s,a,say,orders}=talk()
  say('zeru')
  const e=a.step([orders.shift(),{}]).events.find(x=>x.type==='word')
  s.flown[1]=false
  v.hear(e,0,s)
  say('no')
  assert.equal(orders[0]?.say,'no')
  const queue=[{gather:true,seconds:3},{say:'fire push',seconds:0}]
  v.queue(queue,orders[0])
  assert.deepEqual(queue,[{say:'no',seconds:0},{gather:true,seconds:3}])
})
test('quoted speech and questions never launch a word. A negated legacy mend cannot slip through',()=>{
  const {say,orders,v}=talk()
  for(const text of ['“fire push”','"fire push"','does water split','can I hold wind','is it safe to grow fire','I heard someone say fire push','do you want me to speak fire push','nobody should push fire','don’t let the fire spread','will fire push me']){
    assert.equal(spoken(text,listen(text)),null,text)
    say(text)
  }
  assert.equal(say('no light mend'),true)
  assert.equal(v.order('no light mend',listen('no light mend')),null)
  assert.equal(orders.length,0)
})
test('a second line cannot teach the sound of a word that never left your mouth',()=>{
  const {v,s,a,say,words,orders}=talk()
  say('simo');say('yaga')
  const e=a.step([orders.shift(),{}]).events.find(x=>x.type==='word')
  s.flown[1]=false
  v.hear(e,0,s)
  assert.match(words.at(-1),/simo/)
  assert.doesNotMatch(words.at(-1),/yaga/)
  assert.equal(orders.length,0)
})
test('the next opening goes around a full street, with no charge for a wait',()=>{
  const fighters=Array.from({length:LIMIT+4},(_,i)=>({name:'voice'+i,side:i%2,x:[i*8-70,80,0],mind:false}))
  const a=street({fighters}),s=a.s,all=()=>fighters.map(()=>({say:'seed hold',aim:[0,0,1]}))
  const e=advance(a,1,all)
  assert.equal(e.filter(x=>x.part==='speak').length,LIMIT)
  assert.equal(e.filter(x=>x.why==='full').length,4)
  assert.equal(s.f.at(-1).charge,8e6)
  advance(a,1,()=>fighters.map(()=>({say:'no'})))
  advance(a,50)
  advance(a,1,all)
  assert.ok(s.say.air.some(q=>q.by===fighters.length-1))
  assert.ok(s.f.at(-1).charge<8e6)
  ledger(s)
})
test('simultaneous gifts obey one receiving mouth and one intake',()=>{
  const fighters=[{side:'home',x:[-9,70,0]},{side:'home',x:[9,70,0]},{side:'home',x:[0,70,0]},{side:'away',x:[90,70,0]}].map(q=>({...q,mind:false}))
  const a=street({fighters,gentle:true}),s=a.s
  s.f[0].charge=s.f[1].charge=4e7
  const hands=i=>[{say:i?null:'light carry wide',aim:[1,0,0]},{say:i?null:'light carry wide',aim:[-1,0,0]},{gather:true},{}]
  const e=advance(a,55,hands,'carry')
  assert.ok(e.some(e=>e.part==='carry'&&e.to===2))
  assert.ok(s.say.given<=INTAKE/4+.001&&s.say.given>0)
})
test('replay fingerprints include the spent voice even after a word is gone',()=>{
  const a=street(),b=street()
  for(const [x,line] of [[a,'water push'],[b,'wind push']]){
    advance(x,1,()=>[{say:line}]);advance(x,1,()=>[{say:'no'}])
  }
  assert.deepEqual(a.s.f[0].p,b.s.f[0].p)
  assert.equal(a.s.f[0].charge,b.s.f[0].charge)
  assert.notEqual(a.print(),b.print())
})
test('the last page costs only a small write even when 800 shapes have been found',()=>{
  const map=new Map(),sizes=[]
  const store={getItem:k=>map.get(k),setItem:(k,v)=>{map.set(k,v);sizes.push(v.length)},removeItem:k=>map.delete(k)}
  const b=makeBook(store)
  for(let i=0;i<800;i++){
    const key=[ROOTS[i%10],VERBS[Math.floor(i/10)%8],...MARKS.filter((_,j)=>Math.floor(i/80)&(1<<j))].join(' ')
    b.hear({part:'speak',key,energy:1450000})
  }
  assert.equal(b.found,800)
  assert.ok(Math.max(...sizes)<7000)
  const again=makeBook(store)
  assert.equal(again.found,800)
  const top=again.leaf(),next=again.leaf(1)
  assert.notEqual(top.rows[0].key,next.rows[0].key)
  again.leaf(0)
  assert.equal(again.leaf(1,next.page).page,2)
  again.forget()
  assert.equal(map.size,0)
})
test('a plain order is checked again at the mouth and cannot leak an unknown name into a replay',()=>{
  const a=street(),s=a.s
  advance(a,1,()=>[{say:'I saw water yesterday'}])
  assert.equal(s.total.paid,0)
  advance(a,1,()=>[{say:'mixali'}])
  assert.equal(s.say.air.length,1)
  assert.ok(readWords('mixali').tiny)
  assert.doesNotMatch(JSON.stringify(s.say),/mixali/)
})
