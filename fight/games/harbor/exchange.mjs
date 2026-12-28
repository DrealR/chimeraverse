// The Games Keeper. A card belongs to two identified fighters in one round.
// The picture reads the contact recorded by the arena. It never awards a hit.
import {credit} from '../ways.mjs'
import {on_card} from './call-check/laws.mjs'

const history=new WeakMap()
const valid=(g,i)=>Number.isSafeInteger(i)&&i>=0&&i<g.many&&i<30
const key=(a,b)=>30*Math.min(a,b)+Math.max(a,b)
const duel=(g,i,j)=>valid(g,i)&&valid(g,j)&&i!==j
function remember(g){
 const ring={round:g.bout,tick:g.s.tick,pairs:new Map()}
 history.set(g,ring)
 return ring
}
// rank orders events on a single tick. An attempted shot never overrides
// a confirmed contact still on screen. No text is taken from the event.
function call(e){
 switch(e.type){
  case 'hit':return credit(e)?.way==='ram'?['RUSH HIT',5,'strike']:['HIT',4,'strike']
  case 'more':return e.part==='hit'?['ECHO HIT',4,'strike']:null
  case 'soak':return ['BLOCK',4,'guard']
  case 'spring':return ['PARRY',5,'guard']
  case 'clash':return [e.fist?'FIST CLASH':'BLADE CLASH',6,'clash']
  case 'burn':return ['BEAM HIT',4,'beam']
  case 'seam-open':return ['BEAM CLASH',6,'clash']
  case 'seam-reached':return ['BEAM HIT',7,'beam']
  case 'pelt':return ['DEBRIS HIT',4,'strike']
  case 'slam':return ['SLAM',5,'strike']
  case 'grab':return ['GRAB',3,'hold']
  case 'fling':return ['THROW',3,'hold']
  case 'will-push':return ['PUSH',3,'hold']
  case 'will-pull':return ['PULL',3,'hold']
  case 'beam':return ['BEAM FIRED',2,'windup']
  case 'draw':return ['CHARGING',1,'windup']
  default:return null
 }
}
export function see(g,events){
 if(g.many!==30||!g.show||g.flight||g.result||!Number.isSafeInteger(g.s.tick)||g.s.tick<0){
   history.delete(g)
   return
 }
 const tick=g.s.tick
 let ring=history.get(g)
 if(!ring||ring.round!==g.bout||tick<ring.tick)ring=remember(g)
 ring.tick=tick
 for(const e of events){
   if(!duel(g,e.by,e.to))continue
   const word=call(e)
   if(!word)continue
   const [label,rank,tone]=word
   const {by,to}=tone==='guard'?credit(e):e
   const k=key(by,to),last=ring.pairs.get(k)
   const elapsed=last?tick-last.tick:Infinity
   if(elapsed===0&&last.rank>=rank)continue
   if(tone==='windup'&&elapsed<60&&last.rank>=3)continue
   const reply=label==='HIT'&&elapsed>0&&elapsed<60&&last.by===to&&last.tone==='strike'
   ring.pairs.set(k,{by,to,tick,rank,tone,label:reply?'RETURN HIT':label})
 }
}
export function exchange(g,i,j){
 if(g.many!==30||!g.show||g.flight||g.result||!duel(g,i,j))return null
 const ring=history.get(g)
 if(!ring||ring.round!==g.bout||ring.tick>g.s.tick)return null
 const last=ring.pairs.get(key(i,j))
 if(!last)return null
 const age=g.s.tick-last.tick
 if(!Number.isInteger(age)||age<0||age>255||!on_card(age,+(last.by===i&&last.to===j||last.by===j&&last.to===i)))return null
 return {by:last.by,to:last.to,label:last.label,tone:last.tone,age}
}
