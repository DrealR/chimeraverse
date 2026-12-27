// No drawing or clock of its own. One step per arena tick. A wall can stay quiet.
import {RATE} from '../past.mjs'
import {WALLS,where,strip} from './walls.mjs'
import {eyesFor,listen,speak} from './witness.mjs'
import {chooseLine,note,again} from './conversation.mjs'
import {record} from './moment.mjs'
import {point} from './sight.mjs'

export const LIFE=60*RATE
export const blank=seed=>({seed,topics:[],next:1,used:[],records:[],due:Infinity,reading:null})
export const needs=(q,tick)=>tick>=q.due
export function read(state,wall,tick){
  const site=WALLS[wall]
  if(!site)return []
  const here=[]
  let brought
  for(const t of state.topics){
    if(t.born>tick||tick>=t.gone)continue
    if(t.spark&&t.spark.arrival[wall]<=tick&&(!brought||t.spark.tick>brought.spark.tick))brought=t
    if(t.wall===wall||site.high||t.id===state.reading?.id&&state.reading.wall===wall&&
      state.reading.open!=null&&t.spark?.arrival[wall]<=tick)here.push(t)
  }
  if(brought){
    const j=here.indexOf(brought)
    if(j>=0)here.splice(j,1)
    here.unshift(brought)
  }
  // The next visitor sees the latest news. Let this reader finish the
  // particular line they opened, but never keep it past its own lights-out.
  const r=state.reading,limit=site.high?1:2
  if(r?.wall===wall&&r.open!=null&&here.length>limit){
    const j=here.findIndex(t=>t.id===r.id)
    if(j>=limit)here[limit-1]=here[j]
  }
  return here.slice(0,limit)
}

function close(t,tick){
  return {...t,ended:tick,answer:Infinity,calls:[]}
}

function addLine(q,t,ctx,choice){
  const {line,w}=choice,{tick}=ctx
  t={...t,lines:[...t.lines,line],sheltered:t.sheltered||line.role==='stand'}
  if(t.lines.length===4||line.role==='peace'||t.lines.length===3&&line.role!=='stand'&&line.role!=='differ')return close(t,tick)
  const calls=speak(t,line,w,ctx)
  return {...t,answer:again(q,t,tick),calls}
}
function follow(q,ctx){
  let changed=false
  const active=q.topics.filter(t=>t.gone>ctx.tick)
  if(active.length!==q.topics.length){q={...q,topics:active};changed=true}
  for(let i=0;i<q.topics.length;i++){
    const t=q.topics[i]
    if(t.ended!=null)continue
    let a=listen(t,ctx)
    if(ctx.tick>=a.answer){
      const visible=read(q,a.wall,ctx.tick),row=visible.findIndex(s=>s.id===a.id)
      const shown=row<0?null:strip(WALLS[a.wall],visible.length,row)
      const next=chooseLine(q,a,ctx,shown)
      a=next?addLine(q,a,ctx,next):close(a,ctx.tick)
      if(next)q=note(q,next.line)
    }
    // The next speaker sees all earlier replies, including those this step.
    if(a!==t){
      if(!changed){q={...q,topics:[...q.topics]};changed=true}
      q.topics[i]=a
    }
  }
  return q
}

// Local records compare different passes by the same flier. An eye has to
// span both. Losing sight for a few seconds does not count as landing.
function speed(q,ctx,story,eyes){
  const {by,who,speed,run}=story,{tick}=ctx
  if(!Number.isFinite(speed)||!(speed>0)||!Number.isInteger(by)||by<0||by>=64)return {q}
  const old=q.records[by]?.who===who?q.records[by]:null
  const next=!old||(run!=null?run!==old.run:tick-old.tick>RATE*2)
  const former=next?(old&&{speed:old.speed,eyes:old.eyes}):old.former
  const faster=!old||speed>old.speed,records=[...q.records]
  const mark=records[by]={who,run,tick,former,called:!next&&old.called,
    speed:faster?speed:old.speed,eyes:faster?eyes:old.eyes}
  q={...q,records}
  if(!faster||mark.called||!former||speed<=former.speed*1.001)return {q}
  const both=eyes.filter(a=>former.eyes.some(b=>a.id===b.id&&a.name===b.name))
  if(!both.length)return {q}
  mark.called=true
  return {q,story:{...story,kind:'record',was:former.speed},eyes:both}
}

function publish(q,ctx,story){
  const {grid,tick}=ctx
  if(!story||story.tick!==tick||!point(story.at)||!story.reach)return q
  const wall=where(grid,story.at)
  if(wall<0)return q
  let eyes
  if(story.kind==='pass'){
    eyes=eyesFor(ctx,story)
    if(!eyes.length)return q
    const run=speed(q,ctx,story,eyes)
    if(!run.story)return run.q
    q=run.q;story=run.story;eyes=run.eyes
  }
  const personal=story.kind==='rescue'||story.kind==='lead'||story.kind==='record'||story.kind==='house'||story.kind==='home'
  if(q.topics.some(t=>t.story.kind===story.kind&&t.story.who===story.who&&t.story.other===story.other&&
    t.story.house===story.house&&tick-t.born<6*RATE||
    !personal&&t.wall===wall&&tick-t.born<2.6*RATE))return q
  eyes??=eyesFor(ctx,story)
  if(!eyes.length)return q
  let t={id:q.next,wall,story,lines:[],eyes,heard:[],calls:[],born:tick,gone:tick+LIFE,ended:null,sheltered:false}
  const first=chooseLine(q,t,ctx)
  if(!first)return q
  t.print=record(grid,story,first.w,ctx.scene)
  t=addLine(q,t,ctx,first)
  const topics=[t,...q.topics].slice(0,10),r=q.reading
  if(r?.open!=null&&q.topics.at(-1)?.id===r.id&&q.topics.length===10)topics[9]=q.topics[9]
  // A pinned print can outlive ten later editions. Keep its space on the
  // common sheet until it closes, even if that means skipping over it.
  let slot=t.id%12
  while(q.topics.some(a=>a.slot===slot))slot=(slot+1)%12
  t.slot=slot
  return {...note(q,first.line),next:t.id+1,topics}
}
export function step(state,{tick,time=tick/RATE,grid,voices=[],stories=[],scene}){
  if(!needs(state,tick)&&!stories.length)return state
  const ctx={tick,time,grid,voices,scene}
  let q=needs(state,tick)?follow(state,ctx):state
  for(const story of stories)q=publish(q,ctx,story)
  let due=Infinity
  for(const t of q.topics){
    due=Math.min(due,t.gone,t.answer)
    for(const c of t.calls)due=Math.min(due,c.due)
  }
  return due===q.due?q:{...q,due}
}
