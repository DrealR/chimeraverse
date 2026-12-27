// The fight itself has to ring the bell. We only choose the starting spots and hands.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../arena.mjs'
import {worlds} from '../voyage.mjs'
import {body} from '../clash.mjs'
import {near} from '../skyline.mjs'
import {makeFolk,EVERY} from '../people/law.mjs'
import {watch,observe} from './events.mjs'
import {voices,hoursOf} from './sight.mjs'
import {blank,step} from './law.mjs'

const still={move:[0,0,0],jobs:[],on:[]}
function ring(air=false){
  const town=near('spark',4),folk=makeFolk({town,seed:81,count:56})
  const a=arena({seed:4,city:town.grid,minds:[false,false],...(air?{whole:true,climb:{home:0,worlds}}:{})})
  const {s}=a,hours=hoursOf(folk)
  let watchman=watch(folk),q=blank(4)
  const seen=[]
  function go(first=still,second=still){
    a.step([first,second])
    folk.tick(s)
    s.dirty.clear()
    const {next,stories}=observe(watchman,{s,folk})
    seen.push(...stories)
    watchman=next
    q=step(q,{tick:s.tick,time:s.time,grid:s.grid,voices:voices(folk,s,hours),stories,scene:{bodies:s.f}})
    return q
  }
  return {a,s,seen,go}
}
for(const guard of [false,true])test(guard?'the hand that turned the blow gets the credit':'a blow at the quay has its own witness',t=>{
  const {s,go}=ring(),[p,o]=s.f
  p.x=[-5,20,-20];o.x=[-5,20,20]
  for(let k=0;k<240;k++){
    const close=Math.hypot(...p.x.map((x,i)=>x-o.x[i]))<14
    const q=go({...still,stroke:k?null:[[0,0,0],[1,0,.12]]},{...still,guard:guard&&close})
    const bell=s.events.find(e=>['hit','spring','soak'].includes(e.type))
    if(!bell)continue
    const topic=q.topics.find(a=>a.born===s.tick)
    assert.equal(bell.by,p.i)
    assert.equal(bell.type==='hit',!guard)
    assert.ok(topic,bell.type+' at '+bell.at)
    assert.equal(topic.story.kind,guard?'guard':'hit')
    assert.equal(topic.story.who,(guard?o:p).name)
    assert.ok(topic.lines[0].text.includes(topic.story.who))
    assert.equal(topic.lines[0].saw,true)
    assert.equal(topic.print.tick,s.tick)
    t.diagnostic(bell.type+' · '+topic.lines[0].name+' · '+topic.lines[0].text)
    return
  }
  assert.fail('no blow reached the quay')
})

test('a second, quicker flight along the same quay can be recognised',t=>{
  const {s,a,go,seen}=ring(true),[p]=s.f
  function start(speed){
    p.x=[-5,22,-25];p.v=[0,0,speed];p.p=body({mass:p.mass,v:p.v}).p
    a.climb().fly(p.i,true)
  }
  function flight(){
    let q
    for(let k=0;k<3*EVERY;k++)q=go()
    return q
  }
  start(55)
  let q=flight()
  assert.ok(seen.some(e=>e.kind==='pass'))
  assert.ok(q.records[0]?.eyes.length)
  assert.ok(!q.topics.some(a=>a.story.kind==='record'))
  const previous=q.records[0]
  a.climb().fly(p.i,false)
  flight()
  start(98)
  q=flight()
  const story=q.topics.find(a=>a.story.kind==='record')
  assert.ok(story)
  assert.equal(story.story.who,p.name)
  assert.ok(story.story.speed>story.story.was)
  assert.equal(story.story.was,previous.speed)
  assert.ok(previous.eyes.some(w=>w.id===story.lines[0].author))
  t.diagnostic(story.lines[0].name+' · '+story.lines[0].text)
})
