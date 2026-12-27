// An order names a listener. Out of a fight, Oro often has no focus
// and might have turned away to look at the buildings before I ask.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeOrders} from '../orders.mjs'
import {listen} from '../talk.mjs'
import {makeVoice} from './voice.mjs'
import {street,ledger} from './road.mjs'
import {makeSpeech} from './flight.mjs'
import {gap} from './paths.mjs'
import {unit,sub} from './law.mjs'

const away=[0,0,1],dt=1/120
function request({guard=true,aim,phrase='water push',fight=false,target=-1,leaving=false,person='Oro'}={}){
  const s=street().s,[me,oro]=s.f
  const start=[0,36,0]
  me.x=start.slice()
  oro.x=[0,36,24];oro.face=away;oro.target=target
  s.minds[1]=true
  me.guard=guard?0:-1
  s.climb={mood:fight?'fight':'calm'}
  const notes=[],queue=makeOrders()
  const voice=makeVoice({note:t=>notes.push(t),ask(){},speaker:()=>me})
  const say=text=>voice.send(text,listen(text),{s,me:0})
  if(phrase==='velora'){
    say('velora')
    voice.hear({part:'speak',by:0,key:'breath',energy:8000,tiny:true},0,s)
    say('it means water push')
    assert.match(notes.at(-1),/Oro.*remember/)
  }
  const asked=voice.order(phrase,listen(phrase),true,person)
  assert.ok(asked)
  queue.give(1,asked)
  me.out=leaving
  const hands=queue.step([{guard},null],s)
  if(aim)hands[1].aim=aim
  const events=[]
  const speech=makeSpeech({s,pals:()=>false,solid:()=>0,water:()=>null,say:(_,at,e)=>events.push(e)})
  const tick=u=>{s.tick++;s.time+=dt;speech.step(dt,u);ledger(s)}
  const charge=[me.charge,oro.charge]
  tick(hands)
  const q=s.say.air[0]
  assert.ok(q)
  assert.equal(me.charge,charge[0])
  assert.equal(oro.charge,charge[1]-s.say.paid)
  assert.equal(oro.target,target)
  return {s,me,oro,events,tick,q,dir:q.dir}
}

test('in a quiet street our names still meet when the listener is facing away',()=>{
  for(const phrase of ['water push','velora']){
    const {s,me,oro,q,tick,dir}=request({phrase})
    assert.ok(gap(dir,unit(sub(me.x,q.x)))<1e-7,'Oro answers the caller')
    const price=s.say.paid
    for(let i=0;i<105&&q.heldBy<0;i++)tick([{guard:true},{}])
    assert.equal(q.heldBy,me.i)
    for(let i=0;i<28;i++)tick([{guard:true},{}])
    me.guard=-1
    tick([{},{}])
    assert.equal(q.by,me.i)
    assert.equal(q.turns,1)
    assert.equal(s.say.paid,price)
    assert.equal(oro.target,-1)
  }
})
test('a named answer has no homing, and I can leave my guard down and let it pass',()=>{
  const {s,me,tick,q,dir,events}=request({guard:false})
  assert.ok(dir[2]<0)
  for(let i=0;i<105;i++)tick([{},{}])
  assert.ok(q.x[2]<me.x[2])
  assert.deepEqual(q.dir,dir)
  assert.equal(q.heldBy,-1)
  assert.ok(!events.some(e=>e.part==='hit'||e.part==='catch'))
  assert.equal(s.say.given,0)
})
test('a focus, deliberate aim, a fight or a vanished caller still belongs to the speaker',()=>{
  assert.deepEqual(request({aim:[1,0,0]}).dir,[1,0,0])
  assert.deepEqual(request({fight:true}).dir,away)
  assert.deepEqual(request({leaving:true}).dir,away)
  assert.ok(request({fight:true,target:0}).dir[2]<0)
})
