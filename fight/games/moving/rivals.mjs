import {label as bookName} from '../books/company.mjs'
// Chai's event law, heard from the broadcast desk. A weak key lets an
// old arena go. Neither a pilot nor the referee gets this memory back.
import {hearScene,clearStory} from './exchange-scene.mjs'
import {stories,MIN_EVENTS} from '../stories/law.mjs'
import {visible_duo} from './mic-rule/laws.mjs'
const desks=new WeakMap()
const publicSlot=i=>Number.isInteger(i)&&i>=0&&i<30&&i!==15
const pair=(i,j)=>Number.isInteger(i)&&Number.isInteger(j)&&i>=0&&i<=255&&j>=0&&j<=255&&visible_duo(i,j)===1
const roles=new Set(['kick','x','first-person'])
const eligible=g=>g?.show&&g.many===30&&g.seat<0&&!g.flight&&!g.tape?.length
const live=(g,i)=>!!g.s.f[i]&&!g.s.f[i].out
// Use the show's published crew only. A nickname from a custom arena
// must never get interpolated into lines addressed to the stream.
const roster=new Set(['Kestrel','Deji','Mo Shift','Kestrel 07','Vesper 19','Keel 41','Manta 32',
 'Kite','Axle','Mica','Halo','Chai','Mei','Ra','Gantry 81','Caldera 86','Surge Drake',
 'Axle II','Mica II','Halo II','Julep II','Spark II','Cobalt II','Torch II','Skip II','Monarch II','Latch II','Silk II'])
const identity=(p,i)=>{
 const name=i===15?'Wizard':p.own?'Reemy':roster.has(p.name)?bookName(p):'Pilot '+(i+1)
 return {name,own:!!p.own,pilot:p.pilot,first:p.first,body:p.body,temper:p.temper,
    voice:p.pilot==='Kestrel'?'careful':p.pilot==='Deji'?'wild':null}
}
export function listening(){
 let prior=null,current=null
 function start(g){
   const last=prior;prior=null
   if(current){clearStory(current);desks.delete(current)}
   current=g
   if(!eligible(g)||g.people?.length!==30||g.s?.f?.length!==30)return
   try{
     const cast=g.people.map(identity),no=g.bout
     const history=last?.round===no-1?last.record:null
     const law=stories({s:g.s,seed:g.seed,people:cast,left:f=>g.left?.(f?.i??f),prior:history})
     const voices=g.people.map((p,i)=>publicSlot(i)&&!p.own&&p.pilot==='Breakwater'&&roster.has(p.name)?cast[i].name:null)
     desks.set(g,{law,cast,voices,tracks:new Map(),at:-1,round:no,carried:!!history})
   }catch{desks.delete(g)}
 }
 function hear(g){
   const d=desks.get(g)
   if(!d||!d.law||d.at===g.s.tick)return
   if(!eligible(g)||g.s.tick<=d.at){desks.delete(g);return}
   try{
     d.at=g.s.tick
     d.law.hear(g.s.events,g.told)
     hearScene(g,d)
     if(g.result){
       if(g.result.over!=='long')prior={round:g.bout,record:{...d.law.carry({strict:true}),round:g.bout}}
       d.law=null;d.closed=g.s.tick
     }
   }catch{desks.delete(g)}
 }
 return {start,hear,clear(){if(current){clearStory(current);desks.delete(current)};prior=current=null}}
}
export function duet(g,role,i,j){
 const d=desks.get(g)
 if(!d||!roles.has(role))return null
 const now=g.s.time,tracks=d.tracks
 // The arena keeps ticking under the podium. Finish a line that was
 // already spoken without asking a defeated pilot to say another word.
 if(g.result&&d.closed!=null&&eligible(g)&&g.bell?.kind==='break'){
   const last=tracks.get(role)
   return last?.line&&now>=last.at&&now<last.until&&g.s.tick-d.closed<600?last.line:null
 }
 if(!eligible(g)||g.result||g.bell||!Number.isFinite(now)||now<6||d.at!==g.s.tick){
   tracks.delete(role);return null
 }
 let q=tracks.get(role)
 // This is a dated radio caption. Only begin on its pair, then leave
 // their words readable through a cut. A later camera never inherits it.
 if(q&&q.line&&now>=q.at&&now-q.at<=.55&&now<q.until){
   q.at=now
   return q.line
 }
 if(!pair(i,j)||!live(g,i)||!live(g,j)){tracks.delete(role);return null}
 if(!q||q.i!==i||q.j!==j||now<q.at||now-q.at>.55){
   tracks.set(role,{i,j,at:now,next:now+.28,line:null,until:0})
   return null
 }
 q.at=now
 q.line=null
 if(now<q.next)return null
 q.next=now+.10
 if(!d.law.ready(now,false))return null
 try{
   const seen=id=>(id===i||id===j)&&live(g,id)
   const l=d.law.take({time:now,focus:i,seen})
   if(!l||!seen(l.by)||!seen(l.to)||!pair(l.by,l.to)||l.proof.length<MIN_EVENTS||
       !l.who.every(publicSlot)||d.cast[l.by].own||l.say.length>94||
       l.proof.some(e=>!Number.isSafeInteger(e.tick)||e.tick<0||e.tick>g.s.tick))return null
   q.until=now+Math.max(3.1,Math.min(4.8,1.65+.05*l.say.length))
   q.line=Object.freeze({id:l.id,from:d.cast[l.by].name,to:d.cast[l.to].name,tag:l.tag,say:l.say,clock:Math.floor(now/60)+':'+String(Math.floor(now)%60).padStart(2,'0'),
     by:l.by,target:l.to,kind:l.kind,tick:g.s.tick,proof:l.proof})
   return q.line
 }catch{desks.delete(g);return null}
}
export function wrapLine(pen,text,width=410){
 if(!text||!pen.measureText)return [text]
 const measure=s=>pen.measureText(s).width
 if(measure(text)<=width)return [text]
 const words=text.split(' ')
 let best=Infinity,rows=[text]
 for(let i=1;i<words.length;i++){
   const left=words.slice(0,i).join(' '),right=words.slice(i).join(' ')
   const a=measure(left),b=measure(right),rank=Math.max(a,b)+Number(b>a)*7
   if(rank<best){best=rank;rows=[left,right]}
 }
 return rows
}
export function sayOnAir(g,cue,ink,slate,color){
 g.font='650 21px system-ui, sans-serif'
 const rows=wrapLine(g,'“'+cue.say+'”')
 const height=36+rows.length*25
 slate(24,96,464,height,color)
 ink(cue.clock,40,114,16,'#cfdae4',670,45)
 ink(cue.tag.toUpperCase(),94,114,16,color,820,105)
 ink(cue.from+'  →  '+cue.to,216,114,17,'#e4edf2',720,240)
 for(let n=0;n<rows.length;n++)ink(rows[n],40,139+n*25,21,'#fffaf0',650,411)
}
