// A scene belongs to one meeting. Only the ringside listeners write this
// short-lived record. A lens can ask twice without advancing the scene.
const rooms=new WeakMap()
const present=(g,i)=>Number.isInteger(i)&&i>=0&&i<30&&!!g.s.f[i]&&!g.s.f[i].out&&!(g.s.f[i].within>=0)
export const available=g=>!!(g&&g.show&&g.takeover===3&&g.many===30&&g.seat<0&&!g.calm&&!g.result&&!g.flight&&!g.bell&&!g.tape?.length&&!g.travel?.active)
export function clearStory(g){rooms.delete(g)}
export function script(kind,n){
 const lines={
   help:[['Just the two of us?', 'Count again.'],['Who’s got your back?', 'I do.'],['You came alone?', 'Take another look.']],
   grudge:[['I remember that hit.', 'Then move.'],['Still owe you one.', 'I kept the receipt.']],
   rescue:[['You pulled me out.', 'So stay on your feet.'],['I owe you my life.', 'Then live.']],
   water:[['Still taste the salt?', 'You’re next.'],['How was the water?', 'Come find out.']],
   return:[['We’ve done this before.', 'I changed the ending.'],['Same move again?', 'Look closer.']],
   duel:[['Blink and you’ll miss it.', 'I’m watching.'],['You can still let go.', 'So can you.'],['Is that all you’ve got?', 'Ask me in a second.'],['Move.', 'Make me.']]
 }
 const bank=lines[kind]??lines.duel
 return bank[Math.abs(n)%bank.length]
}
const fresh=()=>({next:0,tick:-1,history:new Map(),falls:new Map(),wet:new Map(),seen:new WeakSet(),views:new Map()})
const key=(a,b)=>a<b?a*32+b:b*32+a
const canSpeak=(g,d,i)=>present(g,i)&&i!==15&&i!==g.own&&!g.people[i]?.own&&d.voices[i]!=null
const link=(g,q,l)=>l.on&&present(g,l.id)&&g.s.f[l.id].seam===q
function noteWater(g,state){
 const time=g.s.time
 for(const e of g.s.events??[]){
   if(e.type==='burn'&&e.by>=0&&e.to>=0&&e.by!==e.to)state.falls.set(e.to,{at:time,by:e.by,tick:e.tick})
   if(e.type!=='splash')continue
   const h=state.falls.get(e.by)
   if(h&&time>=h.at&&time-h.at<2.2&&e.speed>12)state.wet.set(key(h.by,e.by),{by:h.by,to:e.by,at:time,tick:e.tick})
 }
}
// No names or prompts are taken from stream chat. d.voices was prepared by
// the same allowlist as the radio, without the custom seat or hidden pilot.
export function hearScene(g,d){
 if(!available(g)||!d?.voices){clearStory(g);return}
 let state=rooms.get(g)
 if(!state||state.tick>g.s.tick){state=fresh();rooms.set(g,state)}
 if(state.tick===g.s.tick)return
 state.tick=g.s.tick
 noteWater(g,state)
 const s=g.s,now=s.time
 if(state.current){
   const c=state.current,q=c.q,live=q.it.s.lean
   if(!present(g,c.first)||!present(g,c.other)||now<c.start||now-c.start>8.4){state.current=null;return}
   if(!q.gone&&!q.it.s.over&&!q.fight?.run&&!c.reply){
     const first=live.find(l=>l.id===c.first)
     const answer=first&&live.find(l=>l.side!==first.side&&l.id!==c.first&&link(g,q,l)&&canSpeak(g,d,l.id))
     if(answer&&now-c.start<2.17)c.reply={by:answer.id,name:d.voices[answer.id],at:now}
   }
   if(q.fight?.run&&!c.run)c.run=now
   if(q.gone||q.it.s.over){
     if(!c.end)c.end=now
     if(now-c.end>1.16)state.current=null
   }
   return
 }
 if(now<state.next)return
 for(const q of s.seams??[]){
   if(!q.it?.s||!q.fight||q.gone||q.it.s.over||q.fight.run||state.seen.has(q))continue
   const born=q.born
   if(!Number.isFinite(born)||now-born<.055||now-born>.84)continue
   const hands=q.it.s.lean.filter(l=>link(g,q,l))
   let first=hands.find(l=>canSpeak(g,d,l.id))
   if(!first)continue
   let other=hands.find(l=>l.side!==first.side)
   if(!other)continue
   let a=first.id,b=other.id
   const id=key(a,b),water=state.wet.get(id)
   const fault=(i,j)=>d.law?.feeling?.(i,j)??{}
   const also=canSpeak(g,d,b)
   const reverse=also&&(water?.by===b||!water&&(fault(b,a).thanks>0||fault(b,a).grudge>0))
   if(reverse)[a,b]=[b,a]
   const emotion=fault(a,b)
   const kind=!also?'help':water?'water':emotion.thanks>0?'rescue':emotion.grudge>0?'grudge':state.history.has(id)?'return':'duel'
   const n=(g.bout??g.seed??0)+a*3+b+state.history.size
   const line=script(kind,n)
   state.current={q,first:a,other:b,start:born,kind,line,voice:d.voices[a],reply:also?{by:b,name:d.voices[b],at:now}:null}
   state.seen.add(q);state.history.set(id,now);state.next=now+9
   return
 }
}
export function sceneAt(g,i){
 const state=rooms.get(g),c=state?.current
 if(!c||!available(g)||state.tick!==g.s.tick||!(i===c.first||i===c.other||i===c.reply?.by))return null
 const age=g.s.time-c.start,answer=c.reply
 const beat=(shot,by,name,say,u)=>({shot,by,name,say,u,first:c.first,other:c.other,age,kind:c.kind})
 if(age<0||!present(g,c.first)||!present(g,c.other))return null
 if(c.end)return g.s.time-c.end<.76?beat('aftermath',null,null,null,0):null
 if(c.run||c.q.fight?.run)return beat('release',null,null,null,0)
 if(age<.52)return beat('street',c.first,null,null,age/.52)
 // A camera that arrived for the reply alone has no question to answer.
 if(age>1.04&&c.spoke==null)return age<4.1?beat('wide',null,null,null,0):null
 if(age<1.87)return beat('challenge',c.first,c.voice,c.line[0],(age-.52)/1.35)
 if(answer&&present(g,answer.by)&&age<3.28){
   const begin=Math.max(1.87,answer.at-c.start)
   if(age>=begin)return beat('answer',answer.by,answer.name,age-begin<.07?null:c.line[1],(age-begin)/(3.28-begin))
 }
 return age<4.1?beat('wide',null,null,null,0):null
}
export function onFilm(g,role,i,cue){
 const d=rooms.get(g)
 if(!d)return
 if(!cue)d.views.delete(role)
 else {
   if(role==='kick'&&cue.shot==='challenge'&&cue.say&&d.current?.first===cue.by)
     d.current.spoke??=g.s.time
   d.views.set(role,{i,t:g.s.tick,cue})
 }
}
export function inFrame(g,role,i){
 if(!available(g))return null
 const v=rooms.get(g)?.views.get(role)
 return v&&v.i===i&&v.t===g.s.tick?v.cue:null
}
// Give the regular arena camera an opening on the same fight as a
// second desk without taking its pilot away. Keep the original Fall,
// manual view and live struggle protections in rotation.
export function pickScene(g,book){
 const state=rooms.get(g),c=state?.current
 if(!c||!available(g)||state.tick!==g.s.tick||g.s.time-c.start>6.5)return
 if(c.end&&g.s.time-c.end>.76)return
 if(c.run&&g.s.time-c.run>2.45)return
 return [c.first,c.other].find(i=>book.includes(i)&&present(g,i))
}
