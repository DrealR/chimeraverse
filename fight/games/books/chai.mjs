// Chai • One sealed contact, one call shared by the three cameras.
// No frame, audience number or stage direction enters the match random stream.
import {latest,signs,lineup} from './company.mjs'
const contact={
 clash:['Both struck at once','They met in a clash','We agreed to meet halfway.','We meant for coffee.','Two fists walked into a bar.','It used to be a rail.'],
 'seam-open':['Two beams met','The clash began','Who pays the light bill?','They’re splitting it.','Both flashed their brights.','Neither let the other merge.'],
 'seam-reached':['The beams met','One side broke through','The light at the tunnel’s end?','Incoming traffic.','Somebody won the stare-off.','By a whole sun.'],
 spring:['One strike came in','The parry sent it back','Keep the change.','And the entire punch.','I taught my fist to fetch.','It brought their punch back.'],
 soak:['The attack came in','The guard held','This suit has pockets.','That hit’s in the left one.','Nice hit.','I’ll save it for later.'],
 hit:['A strike connected','Watch the point of contact','Knock knock.','You could’ve just texted.','I said touch gloves.','Once. Before the fight.'],
 burn:['A beam connected','Light hit the armor','Who left the oven on?','Who gave it legs?','We said light sparring.','They heard light.'],
 pelt:['Debris made contact','The city got a hit in','A brick has entered the chat.','It came through the screen.','The wall took a swing.','It put the block behind it.'],
 grab:['A fighter took hold','The grab connected','You can let go now.','We’re in the same photo.','Personal space?','We share a lease now.'],
 fling:['A fighter was thrown','A fighter went flying','You said let me go.','You didn’t say how far.','A one-way ticket.','Luggage is still in the grab.'],
 slam:['A slam connected','That was the impact','This meeting’s adjourned.','The floor has the minutes.','The elevator is broken.','Express service still works.'],
 dive:['The dive came down','It connected','A perfect dive.','We’ll add the pool tomorrow.','That’s a ten.','Minus ten for no water.'],
 more:['An echo struck','Another contact landed','I asked for a hand.','There’s a family plan.','Anybody here alone?','All twelve of me.'],
 'saber-out':['A blade came loose','Watch where it goes','The sword quit.','It wants a better handle.','We’re taking a short break.','The sword already left.']
}
// A character-specific beat first, then a rest while another beat plays.
const voices={
 'robin:spring':['Steal from the rich.','Give to the guy who swung.'],
 'nemo:slam':['Nemo found the seabed.','On the third floor.'],
 'nemo:dive':['Dive! Dive! Dive!','Captain, that’s pavement.'],
 'monkey:grab':['I’ve got a staff.','I still do my own grabbing.'],
 'monkey:more':['I only brought one hair.','It brought cousins.'],
 'scheherazade:slam':['A thousand and one stories.','Down to the ground floor.'],
 'count:burn':['The Count drew the blinds.','They sent sunrise.'],
 'creature:hit':['Handmade.','Even the hand.'],
 'achilles:soak':['Hit anywhere you like.','Terms apply below the ankle.'],
 'beowulf:grab':['I came unarmed.','I’m borrowing these.']
}
const key='chimera.chai.cues.1',seen=new WeakMap()
const kinds=Object.keys(signs)
const valid=new Set(kinds.flatMap(k=>[k+'1',k+'2',...lineup.map(h=>h.id+':'+k).filter(id=>Object.hasOwn(voices,id))]))
const clean=q=>Number.isSafeInteger(q)&&q>=0
function read(session){
 try{
   const a=JSON.parse(session?.getItem(key)??'null')
   if(Array.isArray(a)&&a.length<=12&&a.every(v=>Array.isArray(v)&&v.length===4&&v.slice(0,3).every(clean)&&valid.has(v[3])))return a
 }catch{}
 return []
}
export function coin(seed,round,tick){
 let n=(seed^Math.imul(round,0x9e3779b1)^Math.imul(tick,0x27d4eb2d))>>>0
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))&1
}
export const airCard=(g,c)=>seen.get(g)?.source===c?(seen.get(g)?.card??c):c
export function comedy(session){
 let memory=read(session)
 function close(g){
   const c=latest(g)
   if(!g?.final?.clean||g.many!==30||!g.show||!c||g.final.round!==c.round||g.seed!==c.seed||!Object.hasOwn(contact,c.type))return
   if(seen.get(g)?.source===c)return seen.get(g).card
   const {seed,round,tick,type,hero}=c,stamp=[seed,round,tick]
   if(!stamp.every(clean))return
   const v=contact[type],personal=hero+':'+type
   const ids=[personal,type+'1',type+'2'].filter(id=>valid.has(id))
   const recent=id=>memory.findLastIndex(x=>x[3]===id)
   const earlier=memory.find(x=>stamp.every((k,i)=>k===x[i])&&ids.includes(x[3]))
   const id=earlier?.[3]??ids.sort((a,b)=>recent(a)-recent(b))[0]
   const joke=!!coin(seed,round,tick)
   const n=joke?(id===type+'2'?4:2):0
   const lines=Object.freeze(joke&&id===personal?voices[id].slice():v.slice(n,n+2))
   const card=Object.freeze({...c,lines,joke,cue:joke?id:type+'0'})
   seen.set(g,{source:c,card})
   if(joke&&!earlier){
     memory=[...memory,[...stamp,id]].slice(-12)
     try{session?.setItem(key,JSON.stringify(memory))}catch{}
   }
   return card
 }
 return {close}
}
