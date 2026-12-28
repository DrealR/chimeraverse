// Chai · the account beside each model is taken straight from the count.
// No HTML, no prompts and no messages leave this browser.
import {OFFERS,NAMES,decide} from '../wishes/law.mjs'
import {minutes,quarter,missing,CLOSE,REVIEW} from './square.mjs'
const {ceil,round}=Math
const color=['#ffda85','#9eeaff','#ffb0bb']
const metric=(kind,sec)=>kind==='well'?sec+' s below 9 MJ':kind==='wall'?sec+' s of raids':sec+' s stranded'
export function result(s,b){
 const last=b.to==null?'':'  ·  '+s.fighters[b.to].name
 if(b.ticks<REVIEW)return 'Raising  ·  '+b.ticks+' / '+REVIEW
 if(b.kind==='well')return (b.total/1e6).toFixed(1)+' MJ given'+last
 if(b.kind==='beacon')return b.total+' home from '+(b.calls||0)+' calls'+last
 return (b.total/120).toFixed(1)+' s under shield'
}
export function report(s,i){
 const a=minutes(s,i),q=quarter(s,i)
 if(!a?.cards.length)return ''
 if(!a.closed)return a.voters.length+' voted  ·  '+ceil(CLOSE-s.time%600)+' s left'
 if(!a.choice)return 'No votes  ·  The ore stays in the yard'
 const offer=OFFERS[a.choice]
 if(!a.built){
   const [stone,metal]=missing(s,i,a.choice),cost=[]
   if(stone)cost.push(ceil(stone)+' kg stone')
   if(metal)cost.push(ceil(metal)+' kg metal')
   return offer.name+'  ·  '+(cost.length?'Need '+cost.join(' and '):'Waiting for a builder')
 }
 const b=q.projects.find(p=>p.kind===a.choice)
 return offer.name+'  ·  '+result(s,b)
}
export function makeForum({sheet,add,say,attr,press,show,button,command}){
 const block=add(sheet,'section','meeting'),mark=add(block,'div','who')
 const title=add(mark,'b','kicker','Morning vote'),fact=add(mark,'span','signal')
 const offer=add(block,'div','dim'),slots=NAMES.map((key,j)=>{
   const div=add(block,'div','pledge'),row=add(div,'div','who')
   const name=add(row,'b'),act=button(row,'',()=>pick(key))
   const note=add(div,'div','reason'),explain=add(div,'div','dim')
   if(div.style)div.style.borderLeftColor=color[j]
   return {div,name,act,note,explain,key}
 })
 const built=add(block,'div','returns'),receipt=add(block,'div','dim')
 let here=-1,any=false
 function pick(kind){
   if(any)command('vote',{side:here,kind})
 }
 return function paint(s,i){
   const q=quarter(s,i),a=q?.town,person=s.fighters[s.seat]
   const active=a?.cards.length>0
   here=i;any=!!active&&!a.closed&&(!person||person.side===i)
   show(block,!!a&&(active||q.projects.length||q.returned.length))
   if(block.hidden||!a)return
   const {votes}=decide(a)
   const own=person?a.voters.find(v=>v[0]===s.seat)?.[1]:a.support
   const help=!person?'Break a tie. The crew has the votes.':person.side===i?'One vote. Change it until the bell.':'Only pilots from this home can vote.'
   say(title,a.closed?'The yard':'Morning vote')
   say(fact,active?report(s,i):'Day '+a.day)
   say(offer,active&&!a.closed?help:'From Cinder  ·  '+round(q.ore.stoneKg)+' kg stone + '+round(q.ore.metalKg)+' kg metal')
   for(const {div,name,act,note,explain,key} of slots){
     const j=a.cards.findIndex(v=>v.kind===key),w=a.cards[j],o=OFFERS[key]
     show(div,!!w&&(!a.closed||a.choice===key))
     if(!w||div.hidden)continue
     say(name,o.name+'  ·  '+votes[j]+(votes[j]===1?' vote':' votes'))
     say(note,s.fighters[w.who].name+'  ·  '+metric(key,w.wait)+'  ·  '+w.witnesses+(w.witnesses===1?' pilot':' pilots'))
     say(explain,o.promise+' '+o.stoneKg+' kg stone + '+o.metalKg+' kg metal.')
     show(act,any)
     if(any){
       press(act,own===key);say(act,own===key?(person?'Your vote':'Your pick'):(person?'Vote':'Support'))
       attr(act,'aria-label',(person?'Vote for ':'Support ')+o.name)
     }
   }
   const rows=q.projects.filter(b=>b.day!==a.day).map(b=>OFFERS[b.kind].name+'  ·  '+result(s,b))
   show(built,!!rows.length)
   if(rows.length)say(built,rows.join('\n'))
   const r=q.returned[0],recent=r&&r.day===a.day
   show(receipt,!!recent)
   if(recent)say(receipt,'Two quiet days. '+s.fighters[r.who].name+' returned the '+OFFERS[r.kind].name+' materials to the yard.')
 }
}
