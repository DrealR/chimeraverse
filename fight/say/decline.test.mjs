import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {street} from './road.mjs'
import {listen} from '../talk.mjs'
import {makeVoice} from './voice.mjs'
const buttons=e=>[...(e.tag==='button'?[e]:[]),...e.children.flatMap(buttons)]
function beside(fn){
  const p=openPage({search:'?open',audio:false}),log=p.get('log')
  const s=street().s,posted=[],orders=[]
  s.minds[1]=true
  const v=makeVoice({put:e=>log.append(e),note:t=>posted.push(t),queued:()=>orders.some(o=>o.say),ask:a=>v.queue(orders,a)})
  const say=t=>v.send(t,listen(t),{s,me:0})
  const ask=()=>{
    say('velora')
    assert.equal(orders.shift().say,'breath')
    v.hear({part:'speak',by:0,key:'breath',tiny:true,energy:8000},0,s)
    return log.lastChild
  }
  v.welcome(say)
  try{fn({s,p,v,say,orders,ask,posted})}finally{p.close()}
}
test('declining one lesson leaves another word in the queue, but a direct no still recalls it',()=>beside(({ask,orders,say,p})=>{
  const q=ask()
  say('stone hold')
  p.click(buttons(q).find(b=>b.textContent==='No thanks'))
  assert.equal(buttons(q).length,0)
  assert.deepEqual(orders,[{say:'stone hold',seconds:0}])
  say('no')
  assert.deepEqual(orders,[{say:'no',seconds:0}])
}))
test('a stale choice retires without teaching when the learner walks away or the question expires',()=>beside(({ask,say,p,s,orders})=>{
  for(const mode of ['time','distance']){
    const old=s.f[1].x
    const q=ask(),b=buttons(q).find(k=>k.textContent==='Seed grow')
    if(mode==='time')s.time+=31
    else s.f[1].x=[800,70,0]
    p.click(b)
    assert.equal(buttons(q).length,0)
    s.f[1].x=old
    p.click(b)
    say('velora')
    assert.equal(orders.shift()?.say,'breath')
    say('no');orders.length=0
  }
}))
test('a seat refilled by a different person cannot finish the last speaker’s lesson',()=>beside(({ask,p,s,v})=>{
  const q=ask()
  s.f[0]={...s.f[0],name:'Somebody else'}
  p.click(buttons(q).find(k=>k.textContent==='Seed grow'))
  assert.equal(v.order('velora',listen('velora'),true,'Oro'),null)
  assert.equal(buttons(q).length,0)
}))
