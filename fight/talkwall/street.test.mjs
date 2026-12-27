// The street makes these changes itself. Give the fighter a route, the
// building some damage and its old stones back. Never supply a report.
import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../skyline.mjs'
import {RATE} from '../past.mjs'
import {makeFolk,EVERY} from '../people/law.mjs'
import {WISHES} from '../people/knows.mjs'
import {watch,observe} from './events.mjs'
import {voices,hoursOf,saw} from './sight.mjs'
import {blank,step,needs} from './law.mjs'
import {edition} from './edition.mjs'

function quay(count=56){
  const town=near('spark',4),grid=town.grid,life=makeFolk({town,seed:81,count})
  const person={i:0,name:'Reemy',x:[-5,4.2,-21],v:[0,0,0],face:[0,0,-1],within:-1}
  const s={tick:0,time:0,f:[person],flown:[true],events:[],beams:[],grid,dirty:new Set()}
  life.guests([0])
  const hours=hoursOf(life),news=[],lines=[]
  let bells=watch(life),state=edition(blank(4))
  function advance(steps,until=()=>false){
    for(let n=0;n<steps;n++){
      s.time=++s.tick/RATE
      life.tick(s)
      s.dirty.clear()
      const {stories,next}=observe(bells,{s,folk:life})
      bells=next
      if(stories.length||needs(state,s.tick)){
        news.push(...stories)
        const list=voices(life,s,hours)
        state=edition(step(state,{...s,voices:list,stories,scene:{bodies:s.f}}))
        for(const t of state.topics)if(t.born===s.tick){
          const w=list.find(a=>a.id===t.lines[0].author)
          assert.ok(saw(grid,w,t.story.at,t.story.reach))
          assert.ok(t.story.subjects.every(a=>saw(grid,w,a.x,t.story.reach)))
          lines.push(t)
        }
      }
      if(until())return true
    }
    return false
  }
  return {life,person,grid,s,advance,news,lines}
}

for(const [j,kind] of WISHES.entries())test('a neighbour asks about the '+kind+' and the street decides when help has arrived',t=>{
  const {life,person,advance,news,lines,s}=quay(j===1?36:56)
  const {S}=life
  S.wished=j
  assert.ok(advance(60*RATE,()=>S.wish?.phase==='open'))
  const w=S.wish
  assert.equal(w.kind,kind)
  const o=S.people[w.j],start=person.x
  advance(2*RATE)
  person.x=[w.at[0],w.at[1]+2,w.at[2]]
  advance(4*EVERY)
  assert.ok(!news.some(a=>a.kind==='rescue'))
  if(kind==='word'){
    assert.equal(w.phase,'done')
    advance(5*RATE)
    assert.ok(!news.some(a=>a.kind==='rescue'))
    return
  }
  assert.equal(w.phase,'held')
  assert.equal(o.act,'cling')
  // Stay clear of the paving for a full second, then put them down on it.
  person.x=[-5,24,-24];advance(RATE)
  assert.equal(w.phase,'held')
  person.x=start
  assert.ok(advance(RATE,()=>w.phase==='done'))
  assert.ok(life.street(life.cell(o.x,o.z)))
  const [story]=news.filter(q=>q.kind==='rescue')
  assert.ok(story)
  assert.equal(story.tick,s.tick)
  assert.equal(story.other,o.name)
  assert.equal(story.who,'Reemy')
  assert.equal(story.subjects[1].id,'p'+o.i)
  const topic=lines.find(q=>q.story===story)
  assert.ok(topic)
  const first=topic.lines[0]
  t.diagnostic(first.name+' · '+first.text)
  assert.ok(first.text.includes(o.name)&&first.text.includes('Reemy'))
  assert.equal(topic.print.cast[1].id,'p'+o.i)
  advance(10*RATE)
  assert.equal(news.filter(q=>q.kind==='rescue').length,1)
})
test('the real street counts a damaged house and recognises the last stone returning to it',t=>{
  const {life,grid,s,advance,news,lines}=quay()
  const c=life.houses[0].c,damaged=[]
  for(let y=1;y<grid.Y&&damaged.length<12;y++)for(const column of [c,c+1,c-1,c+grid.X,c-grid.X]){
    const i=column+grid.X*grid.Z*y
    if(grid.cells[i]&&damaged.length<12)damaged.push([i,grid.cells[i]])
  }
  assert.equal(damaged.length,12)
  for(const [i] of damaged){grid.cells[i]=0;s.dirty.add(i)}
  advance(EVERY)
  assert.equal(life.S.lost[0],damaged.length)
  for(const [i,old] of damaged){
    assert.equal(news.length,0)
    grid.cells[i]=old;s.dirty.add(i)
    advance(EVERY)
  }
  assert.equal(life.S.lost[0],0)
  assert.equal(news.length,1)
  assert.equal(news[0].kind,'home')
  assert.equal(lines.length,1)
  t.diagnostic(lines[0].lines[0].name+' · '+lines[0].lines[0].text)
  assert.ok(lines[0].print.front.some(p=>p.glass))
})
