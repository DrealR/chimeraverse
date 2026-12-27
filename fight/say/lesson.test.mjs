import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {listen} from '../talk.mjs'
import {makeVoice} from './voice.mjs'
import {street} from './road.mjs'
import {makeBook} from './book.mjs'

const buttons=e=>[...(e.tag==='button'?[e]:[]),...e.children.flatMap(buttons)]
const button=(e,label)=>buttons(e).find(b=>b.textContent===label)
const paid=(key,tiny=false)=>({part:'speak',by:0,key,energy:tiny?8000:1300000,tiny})
function walk(fn){
  const p=openPage({search:'?open',touch:true,audio:false}),log=p.get('log')
  const s=street().s,orders=[],posted=[]
  s.minds[1]=true
  const put=e=>log.append(e),note=t=>{const e=p.doc.createElement('article');e.textContent=t;put(e)}
  const v=makeVoice({ask:a=>orders.push(a),note,put})
  const say=(text,args={})=>v.send(text,listen(text),{s,me:0,...args})
  const ask=word=>{
    say(word)
    v.hear(paid('breath',true),0,s)
    return log.lastChild
  }
  v.welcome(t=>{posted.push(t);say(t)})
  try{fn({p,log,s,ask,say,v,orders,posted})}finally{p.close()}
}
test('an answer and a refusal are under the thumb, with no charge for teaching',()=>walk(({p,ask,log,say,orders})=>{
  const q=ask('velora')
  const answer=button(q,'Seed grow')
  assert.ok(answer&&button(q,'No thanks'))
  p.click(answer)
  assert.match(log.lastChild.textContent,/Oro.*velora.*seed grow/i)
  assert.equal(orders.length,1)
  say('my words')
  assert.doesNotMatch(log.lastChild.textContent,/velora|seed grow/)
  say('velora')
  assert.equal(orders.at(-1).say,'seed grow')
}))
test('a button on an earlier question can neither answer a later one nor recall a new word',()=>walk(({p,ask,orders,say,posted})=>{
  const a=ask('vela'),old=button(a,'Seed grow'),decline=button(a,'No thanks')
  assert.ok(old&&decline)
  const b=ask('bela')
  p.click(old);p.click(decline)
  assert.equal(posted.length,0)
  p.click(button(b,'No thanks'))
  say('bela')
  assert.equal(orders.at(-1).say,'breath')
  const before=posted.length
  p.click(old);p.click(decline)
  assert.equal(posted.length,before)
}))
test('an earned name in the book can be asked of its teacher until it is forgotten',()=>walk(({p,ask,log,say,v,s,posted})=>{
  ask('velora')
  say('it means water split')
  say('velora')
  v.hear(paid('water split'),0,s)
  say('my words')
  const leaf=log.lastChild
  assert.match(leaf.textContent,/velora/)
  const again=button(leaf,'Ask Oro')
  assert.ok(again)
  p.click(again)
  assert.match(posted.at(-1),/^\/oro velora$/i)
  say('forget my words')
  const n=posted.length
  p.click(again)
  assert.equal(posted.length,n)
}))
test('a lesson can start with a shape I made myself and stays silent until I choose',()=>walk(({ask,v,s,orders})=>{
  v.hear(paid('stone hold soft'),0,s)
  const q=ask('velora')
  assert.ok(button(q,'Stone hold soft'))
  assert.ok(button(q,'No thanks'))
  assert.deepEqual(orders,[{say:'breath',seconds:0}])
}))
test('a polite no in every language ends the question, including the comma',()=>walk(({ask,say,orders})=>{
  for(const line of ['no, thanks!','No, thank you.','no, gracias','não, obrigado','non, merci','nein, danke','いいえ。','不要了。']){
    ask('velora')
    say(line)
    say('it means fire hold')
    say('velora')
    assert.equal(orders.at(-1).say,'breath',line)
  }
}))
test('a reply that only describes the weather cannot teach a power',()=>walk(({ask,say,orders})=>{
  ask('velora')
  say('it means the fire is nice')
  say('velora')
  assert.equal(orders.at(-1).say,'breath')
}))
test('a page remembers only the taught names for its own paid shape, including after a new walk',()=>{
  const data=new Map(),store={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
  const b=makeBook(store)
  b.teach('velora','seed grow','Oro')
  b.teach('nebri','stone push','Another')
  assert.deepEqual(b.leaf().rows,[])
  b.hear(paid('seed grow'))
  const seen=makeBook(store).leaf().rows
  assert.equal(seen.length,1)
  assert.deepEqual(seen[0].names,[{word:'velora',who:'Oro'}])
  assert.doesNotMatch(JSON.stringify(seen),/stone|nebri/)
})
