import test from 'node:test'
import assert from 'node:assert/strict'
import {makeVoice} from './voice.mjs'
import {listen} from '../talk.mjs'
import {street,advance} from './road.mjs'

function shelf(){
  const items=new Map()
  return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k),items}
}
function town(store=shelf()){
  const a=street(),s=a.s,words=[],orders=[]
  s.minds[1]=true
  const voice=makeVoice({store,note:t=>words.push(t),ask:o=>orders.push(o)})
  const send=(text,opts={})=>voice.send(text,listen(text),{s,me:0,...opts})
  const step=(n=1)=>{
    const e=advance(a,n,()=>[orders.shift()??{},{}])
    s.flown[1]=false // the silent hands above kept the neighbour still during flight
    for(const r of e)voice.hear(r,0,s)
    return e
  }
  const read=()=>{assert.ok(send('my words'));return words.at(-1)}
  return {s,voice,store,send,step,words,orders,read}
}

test('the book is blank until a paid word leaves the mouth, even when out of light',()=>{
  const {s,send,read,step,orders}=town()
  assert.doesNotMatch(read(),/wind|push|stone|light|grow|split/)
  s.f[0].charge=0
  send('wind push')
  assert.equal(orders.length,1)
  step()
  assert.doesNotMatch(read(),/wind|push/)
  s.f[0].charge=8e6
  send('Empújalos con viento')
  assert.doesNotMatch(read(),/wind|push/)
  step()
  const page=read()
  assert.match(page,/wind push/i)
  assert.doesNotMatch(page,/soft|stone|water|grow|split/)
})
test('a local shelf survives reopening, merges translations and records no raw text',()=>{
  const t=town()
  t.send('Please push the wind around my purple mittens')
  t.step();t.step(48)
  t.send('pousse le vent');t.step()
  const page=town(t.store).read()
  assert.equal((page.match(/wind push/gi)??[]).length,1)
  assert.doesNotMatch(JSON.stringify([...t.store.items]),/mittens|pousse|please/i)
  t.send('forget my words',{outside:true})
  assert.match(t.read(),/wind push/)
  t.send('forget my words')
  assert.doesNotMatch(town(t.store).read(),/wind push/)
})
test('nearby Oro can ask, wait for an answer and remember a single taught word on this device',()=>{
  const t=town()
  t.send('flúmma')
  assert.deepEqual(t.orders,[{say:'breath',seconds:0}])
  assert.ok(!t.words.some(x=>/mean/i.test(x)))
  t.s.flown[1]=false
  const ev=t.step()
  assert.ok(ev[0].tiny)
  assert.match(t.words.at(-1),/Oro.*flumma.*mean|Oro.*mean.*flumma/i)
  assert.doesNotMatch(t.read(),/flumma|breath|wind|water/)
  assert.ok(t.send('it means water split'))
  assert.match(t.words.at(-1),/Oro.*water split/i)
  assert.equal(t.orders.length,0)
  assert.doesNotMatch(t.read(),/water split/)
  const b=town(t.store)
  b.send('flumma')
  assert.equal(b.orders[0].say,'water split')
  b.step()
  assert.match(b.read(),/water split/)
})
test('a refusal, a walk away, an expired question or an outside answer cannot teach anything',()=>{
  for(const mode of ['no','far','later','outside','another','stranger','busy']){
    const t=town()
    t.send('zela');t.step()
    if(mode==='no')t.send('no')
    if(mode==='far')t.s.f[1].x[2]+=100
    if(mode==='later')t.s.time+=60
    if(mode==='busy')t.s.flown[1]=true
    t.send(mode==='another'?'lera means wind push':'zela means wind push',{outside:mode==='outside',me:mode==='stranger'?1:0})
    assert.ok(t.orders.every(o=>o.say==='no'))
    const b=town(t.store)
    b.send('zela')
    assert.equal(b.orders[0].say,'breath',mode)
  }
})
test('alone or beside another player, nobody pretends to be that person',()=>{
  for(const who of ['human','out','far']){
    const t=town()
    if(who==='human')t.s.minds[1]=false
    if(who==='out')t.s.f[1].out=true
    if(who==='far')t.s.f[1].x[2]=1000
    t.send('zela')
    t.step()
    assert.doesNotMatch(t.words.join(' '),/Oro|mean/)
    assert.ok(!JSON.stringify([...t.store.items]).includes('zela'))
  }
})
test('no private discoveries or alias changes happen in transit or shared play',()=>{
  for(const condition of [{shared:true},{trip:true}]){
    const t=town()
    t.send('wind push',condition)
    assert.equal(t.orders.length,0)
    t.send('suku',condition)
    assert.equal(t.orders.length,0)
  }
})
test('a closed or unreadable shelf still leaves a working book for this walk',()=>{
  for(const store of [null,{getItem:()=>'{',setItem(){throw Error('full')}},{getItem(){throw Error('private')},removeItem(){throw Error('private')}}]){
    const t=town(store)
    t.send('sound mend last');t.step()
    assert.match(t.read(),/sound mend last/i)
    t.send('forget my words')
    assert.doesNotMatch(t.read(),/sound mend last/i)
  }
})
test('known commands still belong to their old hands, and refusals never cost light',()=>{
  const t=town()
  for(const text of ['beam','sound','why did that push so hard?','promise me you will never push fire','charge up','how do I play','no wind','the wind is nice','hello','stay here','let go']){
    assert.ok(!t.send(text),text)
  }
  assert.equal(t.orders.length,0)
  assert.equal(t.voice.order('water push',listen('water push')).say,'water push')
  assert.equal(t.voice.order('zela',listen('zela')),null)
  t.send('wind push');t.step()
  t.send('no')
  assert.ok(t.step().some(e=>e.part==='let'))
  assert.ok(!t.s.say.air.length)
})
