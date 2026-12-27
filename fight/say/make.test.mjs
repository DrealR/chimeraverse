import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {makeVoice} from './voice.mjs'
import {listen} from '../talk.mjs'
import {ROOTS,MARKS,VERBS} from './words.mjs'
import {street,advance,near} from './road.mjs'
import {price} from './law.mjs'
import {amount} from './book.mjs'

const all=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(x=>all(x,tag))]
const upper=s=>s[0].toUpperCase()+s.slice(1)
function withHands(fn){
  const p=openPage({wide:320,tall:568,search:'?open',touch:true,audio:false})
  const a=street(),s=a.s,log=p.get('log'),orders=[],posted=[],f=s.f[0]
  let now=f
  const v=makeVoice({note:t=>posted.push(t),ask:o=>v.queue(orders,o),put:n=>log.append(n),speaker:()=>now})
  const say=(t,opts={})=>v.send(t,listen(t),{s,me:now.i,...opts})
  v.welcome(t=>say(t))
  p.click(p.get('tries').children[2])
  const art=log.lastChild
  const find=label=>all(art,'button').find(e=>e.textContent===label)
  const click=label=>{const b=find(label);assert.ok(b,label);p.click(b)}
  const pick=part=>all(art,'button').find(b=>b.dataset.part===part)
  const preview=()=>all(art,'output')[0]?.textContent
  try{fn({p,a,s,f,orders,v,say,log,posted,art,find,click,pick,preview,switchTo:(i)=>{now=s.f[i]}})}finally{p.close()}
}

test('the first line previews a shape and its price without buying or finding one',()=>withHands(({f,preview,orders,say,log,art,find})=>{
  assert.ok(find('Wind')&&find('+ Root')&&find('Push')&&find('Speak')&&find('Let it fade'))
  assert.match(preview(),/wind push.*1\.28 MJ/i)
  for(const b of all(art,'button'))assert.equal(b.type,'button')
  assert.equal(orders.length,0)
  assert.equal(f.charge,8e6)
  say('my words')
  assert.doesNotMatch(log.lastChild.textContent,/wind|push/i)
}))
test('ten roots, a second root or none, eight motions and six accents are under one thumb',()=>withHands(({p,orders,click,pick,preview,find})=>{
  const root=pick('root'),other=pick('second'),motion=pick('verb')
  assert.ok(root&&other&&motion)
  const roots=new Set(),moves=new Set()
  for(let j=0;j<10;j++){
    const main=root.textContent.toLowerCase()
    roots.add(main)
    const seconds=new Set()
    for(let n=0;n<10;n++){
      seconds.add(other.textContent.toLowerCase())
      p.click(other)
    }
    assert.deepEqual(seconds,new Set(['+ root',...ROOTS.filter(x=>x!==main)]))
    p.click(root)
  }
  assert.deepEqual(roots,new Set(ROOTS))
  for(let j=0;j<8;j++){moves.add(motion.textContent.toLowerCase());p.click(motion)}
  assert.deepEqual(moves,new Set(VERBS))
  for(const word of MARKS.toReversed()){
    const b=find(upper(word))
    assert.equal(b.getAttribute('aria-pressed'),'false')
    p.click(b)
    assert.equal(b.getAttribute('aria-pressed'),'true')
  }
  assert.match(preview(),/wind push soft sharp slow wide many last.*793\.6 kJ/i)
  click('Sharp')
  assert.doesNotMatch(preview(),/sharp/i)
  assert.equal(orders.length,0)
  click('Speak')
  assert.deepEqual(orders,[{say:'wind push soft slow wide many last',seconds:0}])
}))
test('a new first root cannot duplicate the second. A change in light refreshes the quote',()=>withHands(({p,f,pick,click,preview,orders})=>{
  click('+ Root')
  assert.match(preview(),/wind fire push/i)
  for(let i=0;i<7;i++)p.click(pick('root'))
  assert.match(preview(),/fire push/i)
  assert.equal(pick('second').textContent,'+ Root')
  f.charge=4e7
  click('Speak')
  assert.equal(orders.length,0,'review an increased price before speaking')
  assert.match(preview(),/6 MJ/)
  click('Speak')
  assert.equal(orders[0].say,'fire push')
}))
test('a preview speaks only for the person who approved it and never for a dry hand',()=>withHands(({f,s,switchTo,orders,click,preview})=>{
  f.charge=0
  click('Speak')
  assert.match(preview(),/gather/i)
  assert.equal(orders.length,0)
  switchTo(1);s.f[1].charge=6e6
  click('Speak')
  assert.equal(orders.length,0)
  assert.ok(preview().includes(amount(price(s.f[1],{marks:[]}))))
  click('Speak')
  assert.equal(orders.length,1)
  switchTo(0);f.charge=6e6
  click('Speak')
  assert.equal(orders.length,1,'another person must see their price first')
}))
test('make a gust with the line, see its real cost, then send it away without another charge',()=>withHands(({a,s,orders,click,v,preview})=>{
  click('Push');click('Wide')
  assert.match(preview(),/wind hold wide/)
  assert.match(preview(),/bend|lift/i)
  click('Speak')
  const e=advance(a,2,()=>[orders.shift(),{}]).at(-1)
  assert.equal(e.key,'wind hold wide')
  near(e.energy,1.28e6)
  v.hear(e,0,s)
  click('Let it fade')
  assert.equal(orders[0].say,'no')
  advance(a,2,()=>[orders.shift(),{}])
  assert.equal(s.say.air.length,0)
  near(s.say.paid,1.28e6)
}))
test('a shared street, an outside question and a journey cannot open a private draft',()=>withHands(({log,say})=>{
  for(const opts of [{shared:true},{outside:true},{trip:true}]){
    say('word help',opts)
    assert.equal(all(log.lastChild,'output').length,0)
  }
}))

test('after the ordinary chat positions a tall answer, its working end stays beside the suggestions',()=>{
  const p=openPage({wide:320,tall:568,search:'?open',touch:true,audio:false})
  const s=street().s,log=p.get('log'),next=[],raf=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>next.push(fn)
  log.scrollHeight=1000
  const put=n=>{
    log.append(n)
    requestAnimationFrame(()=>{log.scrollTop=277})
  }
  const v=makeVoice({put,note:()=>{},ask:()=>{}})
  v.welcome(t=>v.send(t,listen(t),{s,me:0}))
  try{
    for(const more of [false,true]){
      p.click(p.get('tries').children[2])
      if(more)log.append(p.doc.createElement('article'))
      for(const fn of next.splice(0))fn()
      assert.equal(log.scrollTop,more?277:1000)
    }
  }finally{globalThis.requestAnimationFrame=raf;p.close()}
})
test('a request to let an empty hand fade is understood and spends nothing',()=>withHands(({click,posted,orders})=>{
  click('Let it fade')
  assert.equal(orders.length,0)
  assert.match(posted.at(-1),/clear|nothing|quiet|no word/i)
}))
test('a reply opened before a departure can still be touched safely between seats',()=>withHands(({switchTo,orders,click,preview})=>{
  switchTo(-1)
  click('Push')
  click('Speak')
  assert.equal(orders.length,0)
  assert.match(preview(),/land|choose|wait|gather/i)
}))
