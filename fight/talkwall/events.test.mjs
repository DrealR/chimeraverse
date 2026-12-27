import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../skyline.mjs'
import {makeFolk} from '../people/law.mjs'
import {report,observe,watch} from './events.mjs'
import {clear} from './sight.mjs'

const town=near('spark',4),grid=town.grid,folk=makeFolk({town,seed:4})
const at=[-5,4.2,-21]
const arena=()=>({tick:12,time:.1,grid,f:[
  {i:0,name:'Reemy',x:[...at],v:[0,0,0],face:[1,0,0]},
  {i:1,name:'Oro',x:[-2,4,-21],v:[0,0,0]}],events:[]})
test('the fight names the hand that actually moved and rejects old or borrowed words',()=>{
  const s=arena(),e={at,by:0,text:'Somebody made this up',tick:12}
  const see=type=>report({...e,type},s)
  for(const type of ['hit','takeoff','leap','beam','bout','mirror','tear']){
    const story=see(type)
    assert.equal(story.who,'Reemy')
    assert.deepEqual(story.at,at)
    assert.equal(story.text,undefined)
    assert.equal(story.subjects[0].name,'Reemy')
  }
  assert.equal(see('spring').who,'Oro')
  assert.equal(see('soak').who,'Oro')
  assert.equal(see('clash').who,undefined)
  assert.equal(see('seam-open').kind,'seam')
  for(const part of [{tick:11},{at:[0,NaN,0]},{by:-1},{type:'typed'},{type:'bare'},{type:'rain'},{type:'saved'},{type:'new-home'},{type:'record'}])
    assert.equal(report({...e,type:'leap',...part},s),null)
  const moment=see('leap')
  s.f[0].v[0]=200;s.f[0].x[1]=91
  assert.deepEqual(moment.subjects[0].x,at)
  assert.equal(moment.subjects[0].v[0],0)
})
test('the rain has to start over open paving and cannot go on starting',()=>{
  const s=arena(),dry=watch(folk)
  const change=(q,rain)=>observe(q,{s,folk,rain})
  const wet=change(dry,true)
  assert.equal(wet.stories[0].kind,'storm')
  assert.equal(change(wet.next,true).stories.length,0)
  const [x,y,z]=wet.stories[0].at
  const i=grid.at(Math.floor(x/2+72),12,Math.floor(z/2+72))
  const kept=grid.cells[i];grid.cells[i]=1
  assert.equal(change(dry,true).stories.length,0)
  grid.cells[i]=kept
  assert.equal(change(wet.next,false).stories.length,0)
  assert.equal(change(change(wet.next,false).next,true).stories.length,1)
  assert.equal(dry.rain,false)
})
test('a rescued neighbour has to reach dry ground, and a message is no rescue',()=>{
  const s=arena(),q=watch(folk),w={phase:'held',kind:'sea',i:3,j:4,by:0,t:s.time,at:[-4,2,-21]}
  const look=v=>observe(v,{s,folk})
  folk.S.wish=w
  assert.equal(look(q).stories.length,0)
  w.phase='done';w.kind='word'
  assert.equal(look(q).stories.length,0)
  w.kind='roof'
  const a=look(q)
  assert.equal(a.stories[0].kind,'rescue')
  assert.equal(a.stories[0].other,folk.S.people[4].name)
  assert.equal(look(a.next).stories.length,0)
  folk.S.wish=null
})
test('a new window with a real home and a repaired old home tell different stories',()=>{
  const s=arena(),q=watch(folk),look=v=>observe(v,{s,folk})
  assert.equal(look(q).stories.length,0)
  folk.S.lost[0]=8
  const broken=look(q)
  assert.equal(broken.stories.length,0)
  folk.S.lost[0]=0
  const mended=look(broken.next)
  assert.equal(mended.stories[0].kind,'home')
  assert.ok(clear(grid,mended.stories[0].at,mended.stories[0].at))
  assert.equal(look(mended.next).stories.length,0)
  const h={who:town.homes[1].who,on:18,off:2,cells:[grid.at(69,2,62)]}
  town.homes.push(h)
  assert.equal(look(q).stories.length,0)
  const i=h.cells[0],saved=grid.cells[i];grid.cells[i]=18
  const fresh=look(q)
  assert.equal(fresh.stories[0].kind,'house')
  assert.equal(look(fresh.next).stories.length,0)
  town.homes.pop();grid.cells[i]=saved
})
test('a flight mark comes from actual speed in air, never the walk or a fall',()=>{
  const s=arena(),q=watch(folk),look=()=>observe(q,{s,folk}).stories
  s.climb={mode:['ground','air']}
  s.f[0].v[0]=83
  assert.equal(look().length,0)
  s.climb.mode[0]='air'
  const p=look()[0]
  assert.equal(p.kind,'pass')
  assert.equal(p.speed,83)
  s.f[0].down=1
  assert.equal(look().length,0)
  s.f[0].down=0;s.f[0].v[0]=24
  assert.equal(look().length,0)
})
test('an airborne run carries its own start, including a stretch out of sight',()=>{
  const s=arena(),f=s.f[0]
  s.climb={mode:['air','ground']};f.v=[45,0,0]
  const lift=observe(watch(folk),{s,folk})
  assert.equal(lift.stories[0].run,12)
  f.x=[240,6,0];s.tick+=12
  const away=observe(lift.next,{s,folk})
  assert.equal(away.stories.length,0)
  f.x=[...at];s.tick+=420
  const home=observe(away.next,{s,folk})
  assert.equal(home.stories[0].run,12)
  s.tick+=12;s.climb.mode[0]='ground'
  const land=observe(home.next,{s,folk})
  s.tick+=12;s.climb.mode[0]='air'
  const next=observe(land.next,{s,folk})
  assert.equal(next.stories[0].run,s.tick)
})
test('one last patch finishes a long repair, once only, on the right house',()=>{
  const s=arena(),q=watch(folk)
  const patch=(v,n)=>{folk.S.lost[1]=n;return observe(v,{s,folk})}
  let p=q
  for(const n of [3,0,14,9,4,4,2,1]){
    const a=patch(p,n)
    assert.equal(a.stories.length,0)
    p=a.next
  }
  const last=patch(p,0)
  assert.equal(last.stories[0]?.kind,'home')
  assert.equal(last.stories[0]?.house,1)
  assert.equal(patch(last.next,0).stories.length,0)
})
test('an unfinished address waits for its own window, and neither an old pane nor a duplicate is a second house',()=>{
  const s=arena(),q=watch(folk),look=v=>observe(v,{s,folk})
  const i=grid.at(69,2,62),saved=grid.cells[i],n=town.homes.length
  const h={who:town.homes[1].who,on:18,off:2,cells:[i]}
  try{
    grid.cells[i]=0
    town.homes.push(h)
    const waiting=look(q)
    assert.equal(waiting.stories.length,0)
    grid.cells[i]=18
    const done=look(waiting.next)
    assert.equal(done.stories[0]?.kind,'house')
    assert.equal(done.stories[0].house,n)
    town.homes.push({...h})
    const duplicate=look(done.next)
    assert.equal(duplicate.stories.length,0)
    town.homes.push(town.homes[0])
    assert.equal(look(duplicate.next).stories.length,0)
  }finally{town.homes.length=n;grid.cells[i]=saved}
})
