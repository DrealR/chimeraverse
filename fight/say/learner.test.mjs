import test from 'node:test'
import assert from 'node:assert/strict'
import {makeVoice} from './voice.mjs'
import {listen} from '../talk.mjs'
import {X,Z} from '../city.mjs'
import {street} from './road.mjs'

function pair(store){
  const s=street().s
  s.f[0].x=[-8,70,1];s.f[1].x=[8,70,1]
  s.minds[1]=true
  const notes=[],actions=[]
  const voice=makeVoice({store,note:t=>notes.push(t),ask:a=>actions.push(a)})
  const say=(text,more={})=>voice.send(text,listen(text),{s,me:0,...more})
  const ask=(word='velora')=>{
    say(word)
    voice.hear({part:'speak',by:0,tiny:true,key:'breath',energy:8000},0,s)
  }
  const order=(who,word='velora',local=true)=>voice.order(word,listen(word),local,who)
  return {say,ask,notes,s,order,actions}
}

test('only the neighbour who learned the name answers to it, even on the next walk',()=>{
  const shelf=new Map(),store={getItem:k=>shelf.get(k),setItem:(k,v)=>shelf.set(k,v),removeItem:k=>shelf.delete(k)}
  const a=pair(store)
  a.ask()
  a.say('it means seed grow')
  for(const t of [a,pair(store)]){
    assert.deepEqual(t.order('Oro'),{say:'seed grow',seconds:0})
    assert.equal(t.order('Another'),null)
    assert.equal(t.order('Oro','velora',false),null)
    assert.equal(t.order(undefined),null)
    assert.equal(t.order('Oro','velora?'),null)
  }
  a.say('forget my words')
  assert.equal(a.order('Oro'),null)
  assert.equal(pair(store).order('Oro'),null)
})
test('a wall and a closed room keep a very quiet lesson private',()=>{
  for(const step of ['before','after']){
    const t=pair()
    const wall=()=>t.s.grid.set(X/2,35,Z/2,5)
    if(step==='before')wall()
    t.ask()
    if(step==='before')assert.doesNotMatch(t.notes.at(-1),/Oro|mean/)
    if(step==='after')wall()
    t.say('it means wind push')
    t.say('velora')
    assert.equal(t.actions.at(-1).say,'breath')
  }
})
test('somebody with their own complete mind cannot be volunteered to ask a question',()=>{
  for(const who of [{who:'own',whole:true},()=>({}),{other:true}]){
    const t=pair()
    t.s.minds[1]=who
    t.ask()
    assert.doesNotMatch(t.notes.join(' '),/Oro|mean/)
  }
})
test('when a different neighbour takes the seat, the old question falls silent',()=>{
  const t=pair()
  t.ask()
  t.s.f[1]={...t.s.f[1],name:'A different voice'}
  t.say('it means water hold')
  t.say('velora')
  assert.equal(t.actions.at(-1).say,'breath')
})
test('a lesson is over if the person asking goes down, leaves or takes a seat',()=>{
  for(const stop of [f=>{f.down=2},f=>{f.out=true},f=>{f.within=2},f=>{f.shut=true}]){
    const t=pair()
    t.ask()
    stop(t.s.f[1])
    t.say('it means stone grow')
    t.say('velora')
    assert.equal(t.actions.at(-1).say,'breath')
  }
})

test('a visible neighbour just outside earshot gives me a distance, never a question or a lesson',()=>{
  const t=pair()
  t.s.f[1].x=[32.32,70,1]
  t.ask()
  assert.match(t.notes.at(-1),/Oro.*41 m.*40 m/)
  assert.doesNotMatch(t.notes.at(-1),/velora|mean/)
  t.say('it means seed grow')
  assert.equal(t.order('Oro'),null)
  assert.equal(t.actions.length,1)
  t.s.f[1].x=[32,70,1]
  t.ask()
  assert.match(t.notes.at(-1),/Oro.*velora.*mean/)
  t.say('it means seed grow')
  assert.equal(t.order('Oro').say,'seed grow')
})
test('the distance hint cannot see through a wall or reveal someone away or unavailable',()=>{
  for(const step of [s=>s.grid.set(X/2,35,Z/2,5),s=>{s.f[1].out=true},
    s=>{s.f[1].x[0]=96},s=>{s.f[1].shut=true},s=>{s.minds[1]={who:'own',whole:true}},
    s=>{s.f[1].down=1},s=>{s.flown[1]=true}]){
    const t=pair()
    t.s.f[1].x=[32.32,70,1]
    step(t.s)
    t.ask()
    assert.doesNotMatch(t.notes.at(-1),/Oro|41 m|velora/)
    assert.equal(t.actions.length,1)
  }
})

test('Word help tells me the range before I spend anything. An outside line gets no local names',()=>{
  const t=pair()
  t.s.f[1].x=[32.32,70,1]
  t.say('word help')
  assert.match(t.notes.at(-1),/Oro.*41 m.*40 m/)
  assert.match(t.notes.at(-1),/\/say velora/)
  t.say('word help',{outside:true})
  assert.doesNotMatch(t.notes.at(-1),/Oro|41 m/)
  t.s.f[1].x=[8,70,1]
  t.say('word help')
  assert.match(t.notes.at(-1),/Oro.*16 m/)
  assert.equal(t.actions.length,0)
})

test('Oro hears a new name at 39 m but not at 41 m',()=>{
  for(const distance of [39,41]){
    const t=pair(),[me,oro]=t.s.f
    oro.x=[me.x[0]+distance,me.x[1],me.x[2]]
    t.ask()
    assert.equal(t.actions.at(-1).say,'breath')
    const question=t.notes.at(-1)
    assert.equal(/Oro.*velora.*mean/.test(question),distance===39,question)
    t.say('it means seed grow')
    assert.equal(t.order('Oro')?.say,distance===39?'seed grow':undefined)
  }
})
