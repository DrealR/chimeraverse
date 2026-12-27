import test from 'node:test'
import assert from 'node:assert/strict'
import {near,DAY} from '../skyline.mjs'
import {RATE} from '../past.mjs'
import {AIR,NAMES} from '../people/law.mjs'
import {blank,step,needs,read} from './law.mjs'
import {report} from './events.mjs'
import {shape} from './lines.mjs'

const grid=near('spark',4).grid,at=[-5,4.2,-21],f=[{i:0,x:at,name:'Reemy'}]
const witness=(name,x=-5,z=-25)=>({id:name,name,eye:[x,4,z]})
const field=NAMES.map((n,i)=>witness(n,-7+i%5,-26-i%4))
const leap=(tick=0,type='leap')=>report({type,at,by:0},{grid,f,tick})
const go=(q,tick,voices,story=null,extra={})=>step(q,{tick,voices,grid,stories:story?[story]:[],...extra})
function rest(q,from,end,voices){
  for(let i=from;i<=end;i++)if(needs(q,i))q=go(q,i,voices)
  return q
}
test('each name in a story, as well as the deed, must be visible to this witness',()=>{
  const a=leap(),w=field[0]
  a.subjects.push({id:'p7',name:'Lost',x:[-5,4,-66]})
  for(const voices of [[w],[{...w,willing:false}]])assert.equal(go(blank(7),0,voices,a).topics.length,0)
  for(const x of [{name:'Reemy'},{fighter:0},{willing:false},{awake:false},{human:true}]){
    assert.equal(go(blank(3),0,[{...w,...x}],leap()).topics.length,0)
  }
})
test('a late arrival never becomes an eyewitness and one true telling is as far as news goes',()=>{
  const a=witness('Wick'),b=witness('Cricket',-5,-38),c=witness('Skein',-5,-46)
  const voices=[a,b,c],story={...leap(),reach:8}
  const start=go(blank(4),0,voices,story)
  assert.deepEqual(start.topics[0].eyes.map(e=>e.id),['Wick'])
  const arrives=Math.ceil(13*RATE/AIR)
  const early=rest(start,1,arrives-1,voices)
  assert.equal(early.topics[0].heard.length,0)
  const heard=go(early,arrives,voices)
  assert.equal(heard.topics[0].heard.length,1)
  const end=rest(heard,arrives+1,3000,[...voices,witness('Oro')])
  const t=end.topics[0],l=t.lines[1]
  assert.equal(t.lines.length,2)
  assert.equal(l.author,b.id)
  assert.equal(l.saw,false)
  assert.equal(l.source,'Wick')
  assert.equal(l.heard,arrives)
  assert.equal(l.parent,t.lines[0].id)
  assert.equal(l.to,'Wick')
  assert.ok(l.why)
  assert.ok(t.ended)
  assert.equal(start.topics[0].lines.length,1)
})
test('a wall, sleep at arrival or walking away can stop a word on its way',()=>{
  const a=witness('Wick'),b=witness('Cricket',-5,-38)
  const story={...leap(),reach:8},q=go(blank(4),0,[a,b],story)
  for(const gone of [{...b,asleep:true},{...b,name:'Oro'},witness('Cricket',-5,-46)]){
    const end=rest(rest(q,1,25,[a,gone]),26,2400,[a,b])
    assert.equal(end.topics[0].lines.length,1)
  }
  const i=grid.at(69,2,56),v=grid.cells[i];grid.cells[i]=6
  const lost=rest(q,1,25,[a,b]);grid.cells[i]=v
  assert.equal(rest(lost,26,2400,[a,b]).topics[0].lines.length,1)
})
test('the second rebuke turns into an intervention and the first speaker can make up',()=>{
  const voices=field.slice(0,5).map(w=>({...w,mood:3}))
  const start=go(blank(41),0,voices,leap(0,'hit'))
  const end=rest(start,1,3200,voices),t=end.topics[0]
  assert.deepEqual(t.lines.map(l=>l.role),['tell','worry','stand','peace'])
  assert.equal(t.lines[1].author,t.lines[3].author)
  assert.equal(t.lines[3].parent,t.lines[2].id)
  assert.ok(t.sheltered&&t.ended)
  assert.deepEqual(end,rest(start,1,3200,voices))
  assert.equal(read(end,0,t.gone).length,0)
  assert.equal(go(end,t.gone,voices).topics.length,0)
})
test('the first measured pass is quiet and only a witness to both can call a new mark',()=>{
  const v=field.slice(0,1),p=(tick,speed)=>({...leap(tick),kind:'pass',speed})
  const first=go(blank(41),0,v,p(0,55))
  assert.equal(first.topics.length,0)
  const same=go(first,12,v,p(12,78))
  assert.equal(same.topics.length,0)
  assert.equal(go(same,400,v,p(400,74)).topics.length,0)
  assert.equal(go(same,400,field.slice(1),p(400,99)).topics.length,0)
  const beat=go(same,400,field,p(400,99)).topics[0]
  assert.equal(beat.story.kind,'record')
  assert.equal(beat.story.was,78)
  assert.equal(beat.lines[0].name,v[0].name)
})
test('a day of real steps produces three hundred distinct short lines from many voices',()=>{
  let q=blank(839)
  const rows=[],names=new Set(),roles=new Set(),keys=new Set()
  const types=['leap','hit','beam','mirror','clash','wake','takeoff','bout','sonic','guard','tear','seam-open','topple','calm']
  let n=0
  for(let i=0;i<DAY*RATE;i++){
    const start=i%(RATE*4)===0
    if(!start&&!needs(q,i))continue
    const a=go(q,i,field,start?leap(i,types[n++%types.length]):null)
    for(const t of a.topics)for(const l of t.lines)if(l.tick===i){
      const key=shape(l.text)
      assert.ok(!keys.has(key),l.text)
      keys.add(key);rows.push(l);names.add(l.name);roles.add(l.role)
      assert.ok(l.text.length<=64)
      assert.ok(l.saw||t.eyes.some(w=>w.id===l.source))
      assert.ok(!l.parent||t.lines.some(a=>a.id===l.parent&&a.tick<l.tick&&l.to===a.name))
    }
    q=a
    assert.ok(q.topics.length<=10)
  }
  assert.ok(rows.length>=300,String(rows.length))
  assert.ok(names.size>=45)
  assert.ok(['tell','worry','joke','wonder','stand','peace'].every(r=>roles.has(r)))
})
test('crossing midnight or slowing time never lets the same words straight back in',()=>{
  const a=DAY*RATE-1300,voices=field.slice(0,1)
  const q=go(blank(9),a,voices,leap(a)),first=q.topics[0].lines[0].text
  const again=a+DAY*RATE
  const slow=go(q,again,voices,leap(again),{time:DAY+20})
  assert.ok(!slow.topics.some(t=>t.lines.some(l=>l.text===first)))
  assert.equal(go(q,again,voices,leap(again)).topics[0].lines[0].text,first)
})
test('people answer the particular jump and the next speaker can pick up on the puppet strings',()=>{
  const voices=['Wick','Bobbin','Cricket','Thimble','Mustard','Thistle'].map(n=>witness(n))
  const story={...leap(),reach:8}
  const q=go(blank(4),0,[voices[0]],story)
  const t=q.topics[0],ear=voices.slice(1).map(w=>({id:w.id,name:w.name,source:'Wick',from:'Wick',line:t.lines[0].id,spoke:0,heard:2}))
  const readers=voices.slice(1)
  const first=go({...q,topics:[{...t,heard:ear}]},t.answer,readers.filter(v=>v.name!=='Cricket'))
  const a=first.topics[0].lines[1]
  assert.equal(a.name,'Bobbin')
  assert.match(a.text,/puppets/)
  assert.equal(a.saw,false)
  // An actual witness reading Bobbin's words on the building can answer
  // her question. A second listener cannot pass it on for her.
  const b=first.topics[0],eyes=readers.map(w=>({...w}))
  const got=go({...first,topics:[{...b,eyes:[...b.eyes,...eyes]}]},b.answer,readers).topics[0]
  const c=got.lines[2]
  assert.equal(c.parent,a.id)
  assert.match(c.text,/strings|puppet/)
  assert.equal(c.saw,true)
})
test('a flight can beat its old mark halfway through a new pass, but losing sight does not start a new flight',()=>{
  const v=field.slice(0,2)
  const see=(q,tick,run,speed,who=v)=>go(q,tick,who,{...leap(tick),kind:'pass',speed,run})
  const first=see(blank(9),0,0,79)
  assert.equal(see(first,420,0,95).topics.length,0,'still in the first pass')
  const early=see(first,420,410,62)
  const beat=see(early,432,410,86)
  const t=beat.topics[0]
  assert.equal(t?.story.kind,'record')
  assert.equal(t.story.was,79)
  assert.equal(t.story.speed,86)
  const late=see(beat,1212,410,140)
  assert.equal(late.topics.length,1)
  assert.equal(late.records[0].speed,140)
  assert.equal(see(late,2112,2000,135).topics.length,1)
  assert.equal(see(late,2112,2000,145,field.slice(2)).topics.length,1)
})
test('two answers due on the same tick cannot object twice to the same person on different walls',()=>{
  const voices=field.slice(0,8).map(w=>({...w,mood:3}))
  const q=go(blank(84),0,voices,leap(0,'hit'))
  const heard=rest(q,1,20,voices),t=heard.topics[0]
  const other={...t,id:2,wall:1,story:{...t.story,kind:'beam'},lines:[{...t.lines[0],id:16}]}
  other.heard=t.heard.map(h=>({...h,line:16}))
  const after=go({...heard,topics:[other,t]},t.answer,voices)
  assert.equal(after.topics.flatMap(t=>t.lines.filter(l=>l.role==='worry')).length,1)
})
test('even another witness cannot read a reply that has fallen off the building',()=>{
  const voices=field.slice(0,6)
  const q=go(blank(33),0,voices,leap())
  const old={...q.topics[0],calls:[],heard:[]}
  const hide=id=>({...old,id,answer:Infinity,ended:20})
  const other={...q,topics:[hide(3),hide(2),old],due:old.answer}
  const tryIt=go(other,old.answer,voices)
  assert.equal(tryIt.topics[2].lines.length,1)
  assert.equal(go({...q,topics:[old]},old.answer,voices).topics[0].lines.length,2)
})
test('an ear alone never borrows Cricket’s eyewitness joke',()=>{
  const voices=[witness('Wick'),witness('Cricket',-5,-38)]
  const q=go(blank(4),0,voices,{...leap(),reach:8})
  const after=rest(q,1,1300,voices).topics[0]
  assert.equal(after.lines[1].saw,false)
  assert.doesNotMatch(after.lines[1].text,/feet went too|saw|watched|looked/)
})
test('ordinary differences and the need for a peacemaker can both arise among the same neighbours',()=>{
  const voices=field.slice(0,14),roles=new Set()
  for(let i=0;i<50;i++){
    const q=go(blank(7+i),0,voices,leap(0,'hit')),t=q.topics[0]
    const leader=t.lines[0],complaint={id:9,name:'Pebble',author:'Pebble',text:'A little less force?',role:'worry',saw:true,parent:leader.id}
    const a={...t,lines:[leader,complaint],heard:[],calls:[]}
    const end=go({...q,topics:[a],due:t.answer},t.answer,voices)
    roles.add(end.topics[0].lines[2]?.role)
  }
  assert.ok(roles.has('stand')&&roles.has('differ'),[...roles].join(', '))
})
test('a blocked strip keeps the words from a witness even when they can see the middle of the wall',()=>{
  const voices=[witness('Wick',-5,-29),witness('Barley',-5,-29)]
  const q=go(blank(3),0,voices,leap()),t={...q.topics[0],calls:[],heard:[]}
  const listen=()=>go({...q,topics:[t]},t.answer,voices).topics[0].lines
  const i=grid.at(grid.X/2-3,3,grid.Z/2-20),v=grid.cells[i]
  assert.equal(listen().length,2)
  grid.cells[i]=1
  try{
    assert.equal(listen().length,1)
  }finally{grid.cells[i]=v}
})

test('late in a busy day the neighbours still answer particular incidents and each other’s ideas',t=>{
  const types=['leap','hit','beam','mirror','clash','wake','takeoff','bout','sonic','spring','tear','seam-open','topple','calm']
  const pair=[...f,{i:1,x:[-3,4.2,-22],name:'Oro'}]
  let q=blank(839),echoes=0,particular=0,late=0,j=0
  const voices=field.map((w,i)=>({...w,id:'p'+i}))
  for(let tick=0;tick<DAY*RATE;tick++){
    const newOne=tick%(RATE*4)===0
    if(!newOne&&!needs(q,tick))continue
    const story=newOne?report({type:types[j++%types.length],at,by:0,speed:394},{f:pair,grid,tick}):null
    q=go(q,tick,voices,story)
    for(const topic of q.topics){
      const l=topic.lines.at(-1)
      if(l.tick!==tick||!l.cue)continue
      particular++
      const parent=topic.lines.at(-2)
      if(parent?.cue&&pickUp({name:l.name},parent)?.text===l.cue)echoes++
      if(tick>=DAY*RATE*.75)late++
    }
  }
  t.diagnostic(particular+' written for the incident, '+echoes+' taking up a neighbour’s words, '+late+' particular replies in the last quarter')
  assert.ok(particular>=175)
  assert.ok(echoes>=52)
  assert.ok(late>=30)
})
import {pickUp} from './answers.mjs'

test('two actual objections to a sonic pass make room for help before a clever reply',()=>{
  const [first,second,third,...rest]=['Quill','Copper','Wick','Cricket','Linden','Heron'].map(n=>witness(n))
  const voices=[first,second,third,...rest]
  for(let i=0;i<20;i++){
    const q=go(blank(i),0,[first],leap(0,'sonic')),root=q.topics[0]
    const worry={id:9,parent:root.lines[0].id,name:second.name,author:second.id,saw:true,
      role:'worry',text:'I’d warn the windows first.'}
    const topic={...root,eyes:voices,lines:[root.lines[0],worry],calls:[],heard:[]}
    const result=go({...q,topics:[topic]},topic.answer,voices).topics[0]
    assert.equal(result.lines[2].role,'stand')
    assert.equal(result.lines[2].name,third.name)
    assert.ok(result.sheltered)
  }
})

import {FISHES} from '../people/law.mjs'
import {allKinds} from './lines.mjs'
import {chooseLine} from './conversation.mjs'
test('different incidents catch different eyes even if everyone is in exactly the same place',()=>{
  const catchIt=(kind,voices,seed=4)=>{
    const story={kind,who:'Reemy',other:'Oro'}
    const t={id:1,story,eyes:voices,lines:[]}
    return chooseLine(blank(seed),t,{voices,tick:0,time:0,grid}).w.name
  }
  const first=new Set(allKinds.map(kind=>catchIt(kind,field)))
  assert.ok(first.size>=10,[...first].join(', '))
  const dock=[{...field[0],trade:FISHES},field[1]]
  const comesFirst=(kind,list)=>Array.from({length:64},(_,i)=>catchIt(kind,list,i)===dock[0].name).filter(Boolean).length
  for(const kind of ['storm','splash']){
    assert.ok(comesFirst(kind,dock)>comesFirst(kind,field.slice(0,2)))
    assert.ok(comesFirst(kind,dock)<64)
  }
  assert.equal(comesFirst('leap',dock),comesFirst('leap',field.slice(0,2)))
})

test('when either critic can step in, prefer the voice that can reach the one who objected',()=>{
  const first=witness('Quill'),critic=witness('Copper',-4,-23)
  const near={...witness('Wick',-5,-24),mood:3}
  const far={...witness('Linden',-6,-44),mood:3,eye:[-6,8,-44]}
  const listeners=[first,critic,near,far]
  const t={id:1,wall:0,story:leap(0,'hit'),eyes:listeners,heard:[],lines:[
    {id:8,author:first.id,name:first.name,role:'tell',saw:true},
    {id:9,author:critic.id,name:critic.name,role:'worry',saw:true}
  ]}
  const pick=(seed,voices)=>chooseLine(blank(seed),t,{voices,grid,tick:520,time:520/RATE},[-5,8,-51.9])
  assert.equal(pick(4,[first,critic,far]).w.id,far.id)
  assert.equal(pick(4,[first,critic,near]).w.id,near.id)
  for(let seed=0;seed<48;seed++)assert.equal(pick(seed,listeners).w.id,near.id)
})

test('prefer fresh phrasing when two eyes have the story, but keep a lone eyewitness',()=>{
  const voices=[witness('Quill'),witness('Barley')],t=20*RATE
  const before={...blank(12),next:2},event=leap(t,'beam')
  const say=(q,v=voices)=>go(q,t,v,event).topics[0].lines[0]
  const first=say(before),w=voices.find(w=>w.name===first.name)
  // The same writer has described a mirror in exactly their usual cadence.
  // The next charge has a different subject but could start the same way.
  const told=go(blank(12),0,[w],leap(0,'mirror'))
  const after={...before,used:told.used}
  assert.equal(say(after,[w]).text,first.text)
  assert.notEqual(say(after).name,first.name)
  const fresh=go(after,t+DAY*RATE,voices,leap(t+DAY*RATE,'beam'))
  assert.equal(fresh.topics[0].lines[0].name,first.name)
})
