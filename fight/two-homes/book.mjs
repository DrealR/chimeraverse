import {ports,goodRoutes} from './atlas.mjs'
import {account} from './accord.mjs'
import {checkSquare} from './square.mjs'
import {nightCount} from './watch.mjs'
// One day can be folded at any tick. The old grid is rebuilt from its seed.
// Mined seams, the pilots' next decisions and both dice have to survive too.
import {bell,COUNT} from './sky.mjs'
import {START_SPEED,MAX_SPEED} from './growth.mjs'
import {told,writers} from '../kept.mjs'
const need=(v,what)=>{if(!v)throw Error('Cannot reopen '+what)}
const safe=(v,b=1e9)=>Number.isSafeInteger(v)&&Math.abs(v)<=b
const fields=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]))
const except=(o,skip)=>Object.fromEntries(Object.entries(o).filter(([key])=>!skip.includes(key)))
const ready=(obj,list)=>Array.isArray(obj)&&obj.length===list.length
const ink=(key,value)=>{
 if(typeof value==='number'&&!Number.isFinite(value)||['__proto__','constructor','prototype'].includes(key))throw Error('Unusable value in book')
 return value
}
const planetKeys=['owner','heartAlive','heartHp','heartLightJ','stockpile','groundStoneKg','groundMetalKg','groundLightJ','broken','breaking','crack','history']
const stateKeys=['tick','time','seat','ships','motes','arrows','atom','wreckage','stats','result','summary']
const fixed=['i','slot','side','name','hero','temper','body','first','kin']
const home=['home','foe'],boat=['buildingShip','readyShip','activeCradle']
const fixedSide=['id','name','homePlanet','kin']
const roll=r=>told(r.next)?.[0]?.set
const recall=(r,set)=>{
 const writer=writers(r.next)?.[0]
 need(writer&&Array.isArray(set)&&set.length===2&&set.every(x=>safe(x,4294967295))&&set[0]===roll(r)[0],'the dice')
 writer.write(set)
}
function remember(summary){
 const out={...summary}
 for(const k of home)out[k]=summary[k]?.index??null
 for(const k of boat)out[k]=summary[k]?.id??null
 return out
}
function join(summary,s){
 for(const [names,list] of [[home,s.planets],[boat,s.ships]])for(const k of names){
   if(summary[k]===null)continue
   need(Number.isInteger(summary[k])&&list[summary[k]],'the crew plan')
   summary[k]=list[summary[k]]
 }
 return summary
}
function refill(f,row,skip=[]){
 for(const k of Object.keys(row)){
   need(Object.hasOwn(f,k)&&!skip.includes(k),'an unknown field')
   f[k]=row[k]
 }
}
// The quick combat stamp deliberately ignores most of a day. This second
// check covers every serialized field for accidental damage, including dice.
// Local save only. Never use a client save as evidence in shared play.
export function pageCheck(data){
 const text=JSON.stringify(data,ink)
 let a=1,b=0
 for(let i=0;i<text.length;i++){
   a=(a+(text.charCodeAt(i)&255))%65521;b=(b+a)%65521
   a=(a+(text.charCodeAt(i)>>>8))%65521;b=(b+a)%65521
 }
 return (b*65536+a)>>>0
}
const MAX=512*1024
const same=(a,b)=>a.planet===b.planet&&a.type===b.type&&a.tick===b.tick
// Slot references, ownership and origin tags share one physical inventory.
// Check those links separately from the byte check on the whole page.
const count=(a,n)=>Array.isArray(a)&&a.length===n
const positive=n=>Number.isFinite(n)&&n>=0
const vector=q=>count(q,3)&&q.every(Number.isFinite)
const load=q=>q&&positive(q.metalKg)&&positive(q.stoneKg)
const part=(q,o)=>q===null||load(q)&&q.metalKg<=o.metalKg+1e-7&&q.stoneKg<=o.stoneKg+1e-7
function verifyDay(s){
 const d=s.stats.day
 if(s.planets.length===2){need(d===undefined,'unexpected sky');return}
 const clock=bell(s.time)
 need(d&&d.number===clock.n&&d.phase===clock.name&&count(d.arks,2)&&count(d.pace,COUNT)&&count(d.source,COUNT),'the calendar')
 need(d.pace.every(n=>Number.isFinite(n)&&n>=START_SPEED&&n<=MAX_SPEED+.000001),'the earned speed')
 need(s.atom.tail===undefined||Number.isFinite(s.atom.tail)&&Math.abs(s.atom.tail)<.00001,'reserve rounding')
 need(goodRoutes(s),'the new routes')
 need(nightCount(s),'the guardian ledger')
 need(checkSquare(s),'the morning ledger')
 need([d.claim,d.held,d.hauls,d.shipped,d.roots].every(a=>count(a,2)&&a.every(positive))&&d.claim.every(n=>n<=8),'the crossing')
 const id=k=>safe(k,COUNT-1)&&k>=-1
 const land=q=>['planet','space'].includes(q.zone)&&safe(q.planet,s.planets.length-1)&&q.planet>=0&&vector(q.localPos)
 need(Array.isArray(d.trails)&&d.trails.length<=16&&d.trails.every(t=>(t.to===0||t.to===1)&&positive(t.kg)&&positive(t.at)&&t.at<=s.time&&id(t.by)),'the lights')
 need(Array.isArray(d.fall)&&d.fall.length<=36,'the lost freight')
 let metal=0,stone=0
 for(const q of d.fall){
   need(load(q)&&part(q.from,q)&&land(q)&&vector(q.at)&&[0,1].includes(q.side),'the loose cargo')
   if(q.zone==='space')need(positive(q.u)&&q.u<=1&&[q.spaceLat,q.spaceAlt].every(Number.isFinite),'an orbital crate')
   metal+=q.metalKg;stone+=q.stoneKg
 }
 need(metal<=s.wreckage.metalKg+1e-6&&stone<=s.wreckage.stoneKg+1e-6,'duplicate freight')
 for(const f of s.fighters){
   need(load(f.carry)&&part(d.source[f.i],f.carry),'the delivery tag')
   if(f.carriedBy<-1)need(f.state==='carried'&&d.arks[-2-f.carriedBy]?.carryingBody===f.i,'a missing lantern')
 }
 for(const sh of s.ships)if(sh.fromCinder)need(part(sh.fromCinder,sh.cargo),'a ship manifest')
 for(const [i,a] of d.arks.entries()){
   need((a.mendDay===undefined||safe(a.mendDay)&&a.mendDay>0&&a.mendDay<=d.number&&a.mended===true)&&
     (a.called===undefined||safe(a.called,d.number)&&a.called>=0&&(!a.called||a.target>=0)),'a lantern day')
   need(a.i===-1&&i===a.side&&land(a)&&vector(a.worldPos)&&positive(a.u)&&a.u<=1&&id(a.carryingBody)&&id(a.target),'a lantern')
   need(load(a)&&a.stoneKg<=108&&a.metalKg<=156&&a.built===(a.stoneKg===108&&a.metalKg===156),'a lantern hull')
   need([a.lightIn,a.charge,a.outJ].every(positive)&&a.charge<=60e6+.001&&Math.abs(a.lightIn-a.charge-a.outJ)<.1,'a lantern charge')
   if(a.carryingBody>=0){
     const f=s.fighters[a.carryingBody]
     need(a.built&&(f.side===i||d.welcome?.calls[i]?.yes&&d.welcome.calls[i].i===f.i)&&f.state==='carried'&&f.carriedBy===-2-i&&a.target===f.i,'a lantern passenger')
   }
 }
}

export function makeBook({s,lot,pilots,stateHash,audit,last,recallLast}){
 const save=()=>{
   const marks=s.events.filter(e=>e.type==='planet-broken')
   const tail=s.events.slice(-24).filter(e=>!marks.some(p=>same(p,e)))
   const data={edition:2,seed:s.seed,sky:s.sky,stamp:stateHash(),now:fields(s,stateKeys),markers:[...marks,...tail].sort((a,b)=>a.tick-b.tick),
     people:s.fighters.map(f=>except(f,fixed)),sides:s.sides.map(f=>except(f,fixedSide)),
     planets:s.planets.map(p=>({spec:p.spec,changed:fields(p,planetKeys),dug:p.nodes.filter(n=>n.mined).map(n=>n.id)})),
     pilots:pilots.mem,reports:pilots.summaries.map(remember),last:last(),
     dice:[roll(lot),roll(pilots.lot)],journal:s.lessons.save()}
   const text=JSON.stringify({...data,check:pageCheck(data)},ink)
   need(text.length<=MAX,'a book this large')
   return text
 }
 function resume(data){
   need(s.tick===0&&data.seed===s.seed&&data.sky===s.sky,'a different sky')
   const {people,sides,planets,now,pilots:chairs,reports,dice,markers}=data
   need(ready(people,s.fighters)&&ready(chairs,s.fighters)&&ready(sides,s.sides)&&ready(reports,s.sides)&&ready(planets,s.planets),'the manifest')
   need(safe(now.tick,s.stats.day?1e12:86401)&&now.tick>=0&&safe(now.seat,s.fighters.length-1)&&now.seat>=-1&&now.time===now.tick*(1/120),'the clock')
   need([now.ships,now.motes,now.arrows,markers].every(Array.isArray),'the manifest')
   need(now.ships.length<=512&&now.motes.length<=8000&&now.arrows.length<=100&&markers.length<=30,'cargo')
   Object.assign(s,fields(now,stateKeys))
   s.events.push(...markers)
   for(const [i,p] of s.planets.entries()){
     const {changed,dug}=planets[i]
     Object.assign(p,fields(changed,planetKeys))
     need(Array.isArray(dug)&&dug.length<=p.nodes.length&&new Set(dug).size===dug.length,'the veins')
     for(const id of dug){
       const n=p.nodes[id]
       need(Number.isInteger(id)&&n,'a missing vein')
       n.mined=true
       if(!p.broken){p.grid.set(n.gx,n.gy,n.gz,0);p.dirty.add(n.idx)}
     }
   }
   for(let i=0;i<people.length;i++){
     const f=s.fighters[i],row=people[i]
     need(['planet','space'].includes(row.zone)&&['up','down','aboard','carried'].includes(row.state),'a body')
     need([row.localPos,row.worldPos,row.face,row.v].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)),'a coordinate')
     refill(f,row,fixed)
     refill(pilots.mem[i],chairs[i])
   }
   for(let i=0;i<sides.length;i++){
     refill(s.sides[i],sides[i],fixedSide)
     refill(pilots.summaries[i],join(reports[i],s))
   }
   recall(lot,dice[0]);recall(pilots.lot,dice[1]);recallLast(data.last)
   need(account(s,true),'the two crews')
   verifyDay(s)
   const a=audit()
   need(a.minPoolJ>=-1e-6&&a.metalErrKg<1e-5&&a.stoneErrKg<1e-5&&a.lightErrJ<1,'the balance')
   need(data.stamp===stateHash(),'a changed day')
 }
 return {save,resume}
}
export function continueDay(make,text,sky){
 need(typeof text==='string'&&text.length<=MAX,'this much history')
 const {check,...raw}=JSON.parse(text,ink)
 need(check===pageCheck(raw),'a damaged page')
 need(raw.edition===2&&raw.sky===sky&&Number.isSafeInteger(raw.seed)&&Number.isSafeInteger(raw.sky),'this edition')
 need(Array.isArray(raw.planets)&&(raw.planets.length===2||raw.planets.length===3||raw.planets.length>=5&&raw.planets.length<=ports.length)&&raw.journal?.sky===sky,'the home pair')
 need(raw.planets.every((p,i)=>p?.spec?.role===(i<2?'home':'contested')),'the map')
  // A saved flight can predate the clearer coordinate name. First check its
  // original bytes, then read only the known kinds of moving objects.
  const now=raw.now,d=now?.stats?.day
  for(const group of [raw.people,now?.ships,now?.motes,d?.arks,d?.fall]){
    if(!Array.isArray(group))continue
    for(const row of group)if(row&&Object.hasOwn(row,'local')){
      need(!Object.hasOwn(row,'localPos'),'two positions')
      row.localPos=row['local']
      delete row['local']
    }
  }
  const m=make({seed:raw.seed,sky,planets:raw.planets.map(p=>p.spec),lessons:raw.journal})
 m.book.resume(raw)
 return m
}
