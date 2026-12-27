// A neighbour answers the person just above. A second objection at the
// same person becomes a request to ease up, followed only by a possible apology.
import {hash} from '../build.mjs'
import {script,shape,words,opening,allKinds} from './lines.mjs'
import {inKind,specific,differ,pickUp} from './answers.mjs'
import {willing,proof,inEarshot} from './witness.mjs'
import {RATE} from '../past.mjs'
import {DAY} from '../skyline.mjs'
import {FISHES} from '../people/law.mjs'

const serious=new Set(['topple','hit','rescue','lead','wake','tear'])
const gentle=new Set('Bramble Tally Fennel Wick Nettle Larch Copper Barley Sedge Candle Heron Maple Lintel Feather Ferry Saddle Pigeon Damson Walnut Chai Aster'.split(' '))
const why={
  tell:'saw it',ask:'wanted to hear more from the witness',wonder:'liked the thought',joke:'wanted to make them laugh',
  worry:'worried about the street',stand:'stopped a second rebuke',peace:'took back their own objection',
  care:'wanted to help',differ:'saw another side of it'
}
const elapsed=(then,now)=>now-then>=DAY-1e-8 // at the same instant next day, allow for the last bit of a second
export function fresh(used,text,time){
  if(!text)return false
  const key=shape(text)
  for(let i=used.length-1;i>=0&&!elapsed(used[i].time,time);i--)if(used[i].key===key)return false
  return true
}
export function note(q,l){
  let first=0
  while(first<q.used.length&&elapsed(q.used[first].time,l.time))first++
  const used=q.used.slice(first)
  used.push({key:shape(l.text),time:l.time,by:l.author,after:l.after,start:l.start})
  return {...q,used}
}
function recent(q,id,time){
  for(let i=q.used.length-1;i>=0&&time-q.used[i].time<10;i--)if(q.used[i].by===id)return true
  return false
}
function canAnswer(t,w,last){
  if(!last)return t.eyes.some(v=>v.id===w.id&&v.name===w.name)
  if(last.role==='stand'||last.role==='differ')return t.lines.find(l=>l.role==='worry')?.author===w.id
  return !t.lines.some(l=>l.author===w.id||l.name===w.name)
}
function reply(w,t,last,seed,other){
  if(!last)return 'tell'
  if(last.role==='stand'||last.role==='differ')return 'peace'
  const k=t.story.kind,lean=script[w.name].lean
  const risky=k!=='leap'||t.story.air||t.story.wet||t.story.speed>25||w.mood===3
  const critical=risky&&differ[k]&&(w.mood===3||lean==='w'||w.mood===2&&lean!=='s')
  if(last.role==='worry')return critical||inKind(w.name,t.story)?.role==='worry'?'stand':'differ'
  if(critical&&t.lines.length===1&&!other)return 'worry'
  if(serious.has(k)||w.mood===3)return 'care'
  if(last.role!=='joke'&&(lean==='j'||hash(seed,t.id,27)<.22))return 'joke'
  return 'wonder'
}

// Questions, offers and wishes need no claim to a first-hand sight.
const byEar=text=>/^(Could |Would |Can |May |I want |I’d like to |I’ll lend |Does |Do you |I hope |Anyone |Let me know |How |Is |Will |Who’s |What |Where |Which )/.test(text)
export function chooseLine(q,t,ctx,onWall=false){
  const {grid,voices,tick,time}=ctx
  const {story}=t,last=t.lines.at(-1),n=t.lines.length
  // One person's other active threads count too. Never send a crowd from wall to wall.
  const other=story.who&&q.topics.some(a=>a.story.who===story.who&&a.id!==t.id&&a.lines.some(l=>l.role==='worry'))
  // A different thing catches each eye. Do not give the same two people
  // every first word just because everyone set out in the same order.
  const chance=132+(last?n:8*allKinds.indexOf(story.kind))
  const water=story.kind==='storm'||story.kind==='splash'
  const critic=last?.role==='worry'&&voices.find(v=>v.id===last.author&&v.name===last.name)
  // Even a different deed can sound like the last one. Give another eye
  // a turn before reusing a familiar opening. A lone witness can still speak.
  const starts=last?null:new Set()
  if(starts)for(let i=q.used.length-1;i>=0&&!elapsed(q.used[i].time,time);i--){
    if(q.used[i].start)starts.add(q.used[i].start)
  }
  let best=-10,choice=null
  for(let i=0;i<voices.length;i++){
    const w=voices[i]
    if(!willing(w)||!canAnswer(t,w,last))continue
    const how=last?proof(t,w,last,grid,onWall):{saw:true,source:w.id}
    if(!how)continue
    const seed=q.seed+i*43
    let role=reply(w,t,last,seed,other)
    // If another person has a specific objection to this same incident,
    // they get first chance to stop a pile-on. A cautious temperament
    // alone leaves room for someone with a different view.
    const force=role==='stand'&&(w.mood===3||inKind(w.name,story)?.role==='worry')?2:0
    let weight=hash(t.id,chance,seed)+.08*Number(how.saw)+force-
      (recent(q,w.id,time)?.7:0)-(last?.role===role?.45:0)
    const start=last?undefined:opening(w.name,story.kind)
    if(starts?.has(start))weight-=2.5
    // A quiet word close by gives the first speaker a chance to answer.
    // They must still hear it arrive or read it before they can make peace.
    if(critic&&how.saw&&inEarshot(grid,w,critic))weight+=1
    if(!last&&serious.has(story.kind)&&gentle.has(w.name))weight+=1.6
    if(!last&&water&&w.trade===FISHES)weight+=.42
    let text,cue,after
    if(last&&n<3&&w.mood!==3&&['wonder','care','worry','joke'].includes(role)){
      const echo=pickUp(w,last),own=echo??inKind(w.name,story)
      if(own&&weight+(echo?5:2)>best&&(echo||own.role!==last.role||own.role!=='joke')&&(!other||own.role!=='worry')&&(own.role!=='worry'||n===1&&story.kind!=='leap')){
        const spoken=specific(own,story)
        if((how.saw||byEar(spoken))&&fresh(q.used,spoken,time)){role=own.role;text=spoken;cue=own.text;weight+=echo?5:2}
      }
    }
    if(weight<=best)continue
    if(!how.saw&&!text&&(role==='wonder'||role==='joke'||role==='worry'))role='ask'
    text??=words(w,story,role)
    if(!fresh(q.used,text,time)){
      // Once a familiar response has been used, an honest question about
      // the subject may still be worth asking. Never displace a truce.
      if(!last||last.role==='ask'||!['care','ask','wonder','joke'].includes(role))continue
      weight-=.55
      if(weight<=best||q.used.some(l=>l.after&&l.by===w.id&&!elapsed(l.time,time)))continue
      text=words(w,story,'after')
      if(!fresh(q.used,text,time))continue
      role='ask';after=true
    }
    if(role==='ask'&&last?.role==='ask')continue
    best=weight
    const line={id:t.id*8+n,author:w.id,name:w.name,role,text,tick,time,...how,
      parent:last?.id??null,to:last?.name??null,cue,after,start,why:why[role]}
    choice={w,line}
  }
  return choice
}
export const again=(q,t,tick)=>tick+Math.round(RATE*(2.5+hash(t.id,t.lines.length,q.seed)*1.8))
