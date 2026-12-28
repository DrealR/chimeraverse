// Mei · remember the things that changed a match. This is a reader. A name,
// a title or a saved rank must never change the strength of a physical blow.
import {NEED,SEEN} from '../games/grow.mjs'
import {disciplines} from '../games/harbor/disciplines.mjs'
import {STORIES} from './stories.mjs'
const tools={monkey:'strike',achilles:'boost',beowulf:'guard',scheherazade:'guard',nemo:'build',creature:'fetch',robin:'beam',count:'strike'}
export const trigger=h=>tools[h?.id]
export const price=h=>+(h.price/1e6).toFixed(2)+' MJ'
export function giftMeter(s,f){
 const h=f?.hero
 if(!h)return ''
 let key=h.gift+'  ·  '+price(h)
 if(f.state!=='up'||f.zone!=='planet'||f.launching)return key+'  ·  On foot'
 if(s.tick<f.until)return key+'  ·  Active'
 if(s.tick<f.nextGift)return key+'  ·  '+(Math.ceil((f.nextGift-s.tick)/12)/10).toFixed(1)+' s'
 if(f.charge<h.price+(h.id==='scheherazade'?8e6:0))return key+'  ·  Gather'
 return key
}
const lesson={hit:'strike',beam:'beam','arrow-hit':'bow',revive:'aid',delivered:'deliver','ship-built':'build','body-grabbed':'carry'}
const all=['strike','beam','bow','aid','deliver','build','carry','gift','flight']
function clean(records=[],count=20){
 if(!Array.isArray(records))throw TypeError('No lesson list')
 const read=x=>{if(!Number.isSafeInteger(x)||x<0||x>1e9)throw RangeError('Bad record');return x}
 if(records.length>count)throw RangeError('Too many pilots')
 return Array.from({length:count},(_,i)=>{
   const a=records[i]
   return {ways:Object.fromEntries(all.map(k=>[k,read(a?.ways?.[k]??0)])),met:Array.from({length:count},(_,j)=>read(a?.met?.[j]??0)),
     saved:read(a?.saved??0),wins:read(a?.wins??0)}
 })
}
export function makeLessons(s,saved){
 if(!Number.isSafeInteger(s.sky))throw TypeError('A sky for the story')
 const pages=clean(saved?.sky===s.sky?saved.people:[],s.fighters.length)
 const names=s.fighters.map(f=>f.name)
 const drills=s.fighters.map(f=>disciplines(f))
 const person=i=>{
   const p=pages[i]
   if(!p)return null
   const {ways,met}=p
   // Only what someone actually did can be their best move. A witnessed
   // fight is a meeting, not an apprenticeship or a friendship.
   const best=all.filter(k=>ways[k]>0).sort((a,b)=>ways[b]-ways[a])[0]
   const count=ways[best]||0
   const level=1+NEED.slice(1).filter(k=>count>=k).length
   const visits=met.map((n,j)=>({name:names[j],id:j,n})).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.id-b.id)
   return {level,best,count,drills:drills[i],visits,kin:visits.filter(x=>x.n>=SEEN&&s.fighters[x.id].side===s.fighters[i].side),
      saved:p.saved,wins:p.wins,ways:{...ways}}
 }
 let last=-1
 function observe(){
   if(s.tick<=last)return
   last=s.tick
   for(const e of s.stepEvents){
     const i=e.type==='launch-solo'?e.who:e.by,p=pages[i]
     if(e.type==='end'){
       if(s.result)for(const f of s.fighters)if(f.side===s.result.winner)pages[f.i].wins++
       continue
     }
     if(!p)continue
     const type=e.type
     let key=lesson[type]
     if(type==='gift'&&e.hero!=='robin')key='gift'
     if(type==='launch-solo')key='flight'
     if(!key)continue
     p.ways[key]++
     if(type==='revive')p.saved++
     const j=type==='launch-solo'?null:e.who??e.body??e.to
     if(!Number.isInteger(j)||!pages[j]||i===j)continue
     p.met[j]++;pages[j].met[i]++
   }
 }
 return {person,observe,level:i=>1+NEED.slice(1).filter(k=>all.some(a=>pages[i].ways[a]>=k)).length,
   save:()=>({sky:s.sky,people:clean(pages,s.fighters.length)})}
}
export function travellingRoles(s,side){
 return STORIES.map(h=>s.fighters.find(f=>f.hero?.id===h.id)).filter(f=>f&&(side<0||side===f.side))
}
