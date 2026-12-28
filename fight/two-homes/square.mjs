import {homeAt,rollAt} from './accord.mjs'
// Chai · meet at dawn, choose by walking, build with the ore that made it home.
// Keep the previous day and the present one. A tiny scar outlives each vote.
import {OFFERS,NAMES,ledger,propose,ballot,favor,decide,wants} from '../wishes/law.mjs'
const {max,min,hypot,floor}=Math
export const CLOSE=36,REVIEW=12
const tags=['stoneKg','metalKg']
const elapsed=s=>s.time%600
const free=(f,i)=>f.state==='up'&&f.zone==='planet'&&!f.launching&&f.planet===i&&f.side===i&&
 f.carryingBody<0&&f.carriedBy===-1&&f.carry.metalKg+f.carry.stoneKg===0
const lane=(f,t)=>hypot(f.localPos[0]-t[0],f.localPos[2]-t[2])
const near=(f,t,r)=>lane(f,t)<=r&&Math.abs(f.localPos[1]-t[1])<10
function quay(){return {
 ore:{stoneKg:0,metalKg:0},sample:null,yesterday:null,town:null,projects:[],returned:[],skipped:[]
}}
const provision=d=>d.quays??=[quay(),quay()]
export const quarter=(s,i)=>s.stats.day?.quays?.[i]??null
export const minutes=(s,i)=>quarter(s,i)?.town??null
export function works(s,i,kind){
 return quarter(s,i)?.projects.find(p=>p.kind===kind&&p.ticks===REVIEW)??null
}
export function site(s,i,kind){
 const p=s.planets[i],j=NAMES.indexOf(kind)-1
 return [p.heartAt[0]+(i?-1:1)*(j?12:17),p.heartAt[1],p.heartAt[2]+j*12]
}
export const point=(s,i,kind)=>site(s,i,kind).map((x,j)=>x+s.planets[i].top[j])
// The first dispatch fills the rescue lantern. The yard tags only the rest.
// Tags never enter the balance twice. Ships spend unmarked ore first.
// Night shares come back, so include the parts in the guardian until then.
export function landed(d,p,k,kg){
 const q=provision(d)[p.index]
 q.ore[k]+=kg
}
export function spent(s,p){
 const q=quarter(s,p.index)
 if(!q)return
 const g=s.stats.day.watch?.[p.index]
 for(const k of tags)q.ore[k]=min(q.ore[k],p.stockpile[k]+(g?.[k]||0))
}
export function ruins(s,p){
 const q=quarter(s,p.index)
 if(!q)return
 for(const k of tags){
   for(const item of q.projects)s.wreckage[k]+=OFFERS[item.kind][k]
   q.ore[k]=0
 }
 q.projects=[];q.town=null;q.yesterday=null
}
// Each muster belongs to one dawn. An evening rescue cannot rewrite a vote.
function dawn(s,i,day){
 const when=(day-1)*600
 if(!s.stats.day.welcome?.visits.some(v=>v.at<=when))return undefined
 return rollAt(s,i,when)
}
function record(s,i,q,day){
 const p=s.planets[i]
 if(q.sample?.day!==day){
   const roll=dawn(s,i,day)
   const ids=roll??s.fighters.filter(f=>f.side===i).map(f=>f.i)
   q.sample={day,side:i,seconds:0,...(roll?{roll}:{}),rows:ids.map(j=>[j,0,0,0])}
 }
 const x=q.sample
 const risk=p.heartAlive&&s.fighters.some(t=>t.side!==i&&t.state==='up'&&t.zone==='planet'&&t.planet===i&&
  hypot(t.localPos[0]-p.heartAt[0],t.localPos[1]-p.heartAt[1],t.localPos[2]-p.heartAt[2])<=22)
 x.seconds++
 for(const row of x.rows){
   const f=s.fighters[row[0]]
   if(f.state==='up'&&f.charge<9e6)row[1]++
   if(f.state==='down'&&(f.zone==='space'||f.planet!==i))row[2]++
   if(risk&&f.state==='up'&&f.zone==='planet'&&f.planet===i)row[3]++
 }
}
function pension(s,i,q,say){
 const p=s.planets[i],day=s.stats.day.number
 for(const b of q.projects){
   if(b.ticks<REVIEW||b.opened===day)continue
   b.last=b.today
   if(b.opened<day-1)b.quiet=b.last?0:b.quiet+1
   b.today=0
   if(b.quiet>=2){
     for(const k of tags){
       p.stockpile[k]+=OFFERS[b.kind][k];q.ore[k]+=OFFERS[b.kind][k]
     }
     q.returned.unshift({kind:b.kind,who:b.who,day})
     q.returned.length=min(3,q.returned.length)
     say('wish-returned',{side:i,kind:b.kind,who:b.who,at:point(s,i,b.kind)})
   }
 }
 q.projects=q.projects.filter(b=>b.quiet<2)
}
// An invitation is open to anyone of this home. A visitor can break
// a tie but cannot put a proposal on the board or appoint a builder.
export function answer(s,id,vote,emit){
 const {side,kind}=vote,a=minutes(s,side)
 if(!a||a.closed||!a.cards.some(w=>w.kind===kind)||id!==-1&&s.fighters[id]?.side!==side)return false
 if(id===-1?!favor(a,kind):!ballot(a,id,kind))return false
 emit('wish-voice',{side,kind,by:id,at:point(s,side,kind)})
 return true
}
export function gatherRound(s,f,it,direct){
 const i=f.side,q=quarter(s,i),a=q?.town
 if(!a||(!a.cards.length&&!a.closed)||!free(f,i)||!s.planets[i].heartAlive||f.charge<1e6)return false
 const waiting=q.projects.find(b=>b.ticks<REVIEW)
 // Voters are free to return to the field. At most three stay to work.
 if(a.closed&&(!waiting||!waiting.hands.includes(f.i)))return false
 if(s.fighters.some(t=>t.side!==i&&t.state==='up'&&t.zone==='planet'&&t.planet===i&&lane(t,f.localPos)<22))return false
 const voted=a.voters.find(v=>v[0]===f.i)
 const kind=a.closed?waiting.kind:voted?.[1]||wants(a,q.yesterday.rows.find(r=>r[0]===f.i))
 if(!kind)return false
 const at=site(s,i,kind)
 const phi=f.slot*2.4,r=1.9+f.slot%3*.7
 const goal=[at[0]+Math.cos(phi)*r,at[1],at[2]+Math.sin(phi)*r]
 if(lane(f,goal)>1.15||Math.abs(f.localPos[1]-goal[1])>6)direct(it.move,f.localPos,goal)
 if(!a.closed&&!voted&&near(f,at,5))ballot(a,f.i,kind)
 if(f.charge<10e6)it.gather=true
 return true
}
export function missing(s,i,kind){
 const q=quarter(s,i),p=s.planets[i],o=OFFERS[kind]
 return tags.map(k=>max(0,o[k]-min(q.ore[k],p.stockpile[k])))
}
function fund(s,i,q,emit){
 const a=q.town,p=s.planets[i],kind=a.choice,o=OFFERS[kind]
 if(!o||a.built||!p.heartAlive||missing(s,i,kind).some(Boolean))return
 const who=a.cards.find(v=>v.kind===kind).who
 const hands=a.voters.filter(v=>v[1]===kind&&free(s.fighters[v[0]],i)).map(v=>v[0])
 for(const f of s.fighters)if(free(f,i)&&!hands.includes(f.i))hands.push(f.i)
 if(!hands.length)return
 for(const k of tags){q.ore[k]-=o[k];p.stockpile[k]-=o[k]}
 q.projects.push({kind,who,hands:hands.slice(0,3),day:a.day,ticks:0,opened:0,quiet:0,today:0,last:0,total:0})
 a.built=true
 emit('wish-start',{side:i,kind,who,at:point(s,i,kind)})
}
function construct(s,i,q,emit){
 for(const b of q.projects){
   if(b.ticks===REVIEW)continue
   const at=site(s,i,b.kind)
   const nearSite=f=>free(f,i)&&near(f,at,7)
   if(!b.hands.some(id=>nearSite(s.fighters[id]))){
     const queued=s.fighters.filter(f=>free(f,i)&&f.charge>=1e6).sort((a,b)=>lane(a,at)-lane(b,at))
     if(queued.length)b.hands=queued.slice(0,3).map(f=>f.i)
     if(!queued.some(nearSite))continue
   }
   if(++b.ticks<REVIEW)continue
   const d=s.stats.day
   b.opened=d.number
   d.dispatch=s.fighters[b.who].name+'’s '+OFFERS[b.kind].name+' is open in '+s.planets[i].name
   d.since=s.time
   emit('wish-open',{side:i,kind:b.kind,who:b.who,at:point(s,i,b.kind)})
 }
}
export function serve(b,n){
 if(b&&n>0){b.today+=n;b.total+=n}
}
function light(s,i,q,draw){
 const well=works(s,i,'well'),home=s.planets[i]
 if(!well||!home.heartAlive)return
 let low=null
 for(const f of s.fighters)if(f.side===i&&f.state==='up'&&f.zone==='planet'&&f.planet===i&&
   near(f,home.heartAt,23)&&f.charge<min(f.cap,15e6)&&(!low||f.charge<low.charge))low=f
 if(!low)return
 const got=draw(min(8e5,min(low.cap,15e6)-low.charge))
 low.charge+=got;serve(well,got)
 if(got>0){well.to=low.i;well.since=s.time}
}
export function assemble(s,emit,draw){
 if(s.tick%120!==0)return
 const d=s.stats.day,quays=provision(d),now=elapsed(s)
 for(const [i,q] of quays.entries()){
   if(s.planets[i].broken)continue
   record(s,i,q,d.number-(now===0?1:0))
   if(now===0){
     pension(s,i,q,emit)
     q.yesterday=q.sample;q.sample=null
     q.skipped=q.projects.map(b=>b.kind)
     q.town=ledger(q.yesterday,q.skipped,dawn(s,i,d.number))
     if(q.town.cards.length){
       emit('wish-day',{side:i,number:d.number,at:s.planets[i].top.slice()})
       d.dispatch='Morning  ·  Meet at the heart to choose what comes next';d.since=s.time
     }
   }
   const a=q.town
   if(a&&!a.closed&&now>=CLOSE){
     a.closed=true;a.choice=decide(a).kind
     if(a.choice)emit('wish-choice',{side:i,kind:a.choice,at:point(s,i,a.choice)})
   }
   if(a?.closed&&a.choice&&!a.built)fund(s,i,q,emit)
   construct(s,i,q,emit)
   light(s,i,q,draw)
 }
}

export function workMass(s){
 let stoneKg=0,metalKg=0
 for(const q of s.stats.day?.quays??[])for(const p of q.projects){
   stoneKg+=OFFERS[p.kind].stoneKg;metalKg+=OFFERS[p.kind].metalKg
 }
 return {stoneKg,metalKg}
}
export function countSquare(s,mix){
 const qs=s.stats.day?.quays
 if(!qs)return
 const words=JSON.stringify(qs)
 for(let j=0;j<words.length;j++)mix(words.charCodeAt(j))
}
const nonneg=(x,limit=1e18)=>Number.isFinite(x)&&x>=0&&x<=limit
const bounded=(a,n)=>Array.isArray(a)&&a.length<=n
const ones=a=>new Set(a).size===a.length
const known=b=>NAMES.includes(b.kind)
const both=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function checkSquare(s){
 const d=s.stats.day,qs=d.quays
 if(qs===undefined)return true
 try{
   if(!Array.isArray(qs)||qs.length!==2)return false
   for(const [i,q] of qs.entries()){
     const p=s.planets[i],a=q.town,w=d.watch?.[i],ark=d.arks[i]
     const member=(j,at)=>Number.isInteger(j)&&s.fighters[j]&&homeAt(s,j,at)===i
     const here=j=>member(j,s.time)||member(j,0)||Number.isInteger(j)&&d.welcome?.visits.some(v=>v.i===j&&v.host===i)
     const present=x=>both(x.roll,dawn(s,i,x.day))&&both(x.rows.map(r=>r[0]),rollAt(s,i,(x.day-1)*600))
     if(!bounded(q.projects,3)||!ones(q.projects.map(b=>b.kind))||!bounded(q.returned,3)||!bounded(q.skipped,3))return false
     let held=ark.stoneKg+ark.metalKg
     for(const k of tags){
       if(!nonneg(q.ore[k],p.stockpile[k]+(w?.[k]||0)+1e-6))return false
       held+=q.ore[k]
     }
     if(p.broken&&(q.projects.length||a||q.ore.stoneKg+q.ore.metalKg))return false
     for(const b of q.projects){
       if(!known(b)||!member(b.who,(b.day-2)*600)||!bounded(b.hands,3)||!b.hands.length||!ones(b.hands)||!b.hands.every(here))return false
       if(!Number.isInteger(b.day)||b.day<2||b.day>d.number||!Number.isInteger(b.ticks)||!nonneg(b.ticks,REVIEW)||
          !Number.isInteger(b.opened)||!Number.isInteger(b.quiet)||!nonneg(b.quiet,1))return false
       if(b.ticks===REVIEW?(b.opened<b.day||b.opened>d.number):b.opened!==0)return false
       if(!nonneg(b.total)||!nonneg(b.today)||!nonneg(b.last)||b.today+b.last>b.total+1)return false
       if(b.to!=null&&(b.kind==='wall'||!member(b.to,b.since)||!nonneg(b.since,s.time)))return false
       if(b.kind==='beacon'&&(!Number.isSafeInteger(b.calls??0)||(b.calls??0)<b.total))return false
       if(b.tick!==undefined&&(b.kind!=='wall'||!Number.isSafeInteger(b.tick)||!nonneg(b.tick,s.tick)))return false
       held+=OFFERS[b.kind].stoneKg+OFFERS[b.kind].metalKg
     }
     if(held>d.shipped[i]+1e-4)return false
     for(const b of q.returned)if(!known(b)||!here(b.who)||!Number.isInteger(b.day)||b.day<2||b.day>d.number)return false
     if(q.sample){
       if(q.sample.side!==i||q.sample.day!==d.number||!present(q.sample)||q.sample.seconds>floor(elapsed(s)))return false
       propose(q.sample)
     }
     if(!a){if(q.yesterday||q.projects.length)return false;continue}
     if(a.day!==d.number||a.side!==i||q.yesterday.day!==a.day-1||q.yesterday.side!==i||!present(q.yesterday)||!both(a.roll,dawn(s,i,a.day)))return false
     if(!both(q.skipped,q.projects.filter(b=>b.day<a.day).map(b=>b.kind))||!both(a.cards,propose(q.yesterday,q.skipped)))return false
     if(a.support!==null&&!a.cards.some(b=>b.kind===a.support))return false
     if(!bounded(a.voters,a.roll?.length??15)||!a.voters.every(v=>Array.isArray(v)&&v.length===2)||a.closed!==(elapsed(s)>=CLOSE))return false
     const pick=decide(a).kind
     if(a.choice!==(a.closed?pick:null))return false
     const today=q.projects.filter(b=>b.day===a.day)
     if(today.length>1||a.built!==!!today.length)return false
     if(a.built&&(today[0].kind!==a.choice||today[0].who!==a.cards.find(b=>b.kind===a.choice).who))return false
   }
   return true
 }catch{return false}
}
