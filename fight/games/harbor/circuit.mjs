import {findWall} from './wall.mjs'
import {comedy} from '../books/chai.mjs'
import {label as bookName,meet,collect,latest} from '../books/company.mjs'
// The Games Keeper. Score only the tick where the law declares the result.
// Pause, spectating, refresh and replay cannot award a second title.
import {see as seeExchange} from './exchange.mjs'
import {listening} from '../moving/rivals.mjs'
export const EDITION='Harbor 63.38'
export const changes='Heard Ashore'
export const tour=['Spark City','Lantern Reach','Bell Deep','Breakwater City']
const running='chimera.harbor.return.1',archive='chimera.harbor.cup.1'
const range=(n,k)=>Number.isSafeInteger(n)&&n>=0&&n<=k
const tag=p=>p.own?'Reemy':bookName(p)
const round=(v,d=1)=>Number.isFinite(v)?Math.round(v*d)/d:0
const v=f=>Math.hypot(...f.v)
const peak=(g,i)=>Math.max(1,...Object.values(g.grow.who[i].level))
const best=(g,i)=>Object.entries(g.grow.who[i].level).sort((a,b)=>b[1]-a[1])[0]?.[0]??g.people[i].first
const marked=new Map([['seam-open','Beam clash'],['clash','Blade clash'],['seam-burst','Beam burst'],['seam-reached','Beam hit'],['seam-together','Convergence'],['step','Step'],['slam','Slam'],['grab','Grab'],['fling','Throw'],['hit','Hit'],['shock','Shock wave'],['well','Gravity well'],['saber-out','Disarm'],['saber-back','Recall'],['beam','Beam'],['burn','Burn'],['boom','Explosion'],['out','Knockout'],['break','Break'],['draw','Charge'],['parry','Parry']])
const action=f=>f.out?'Out':f.hold?'Grapple':f.heldBy?.length?'Held':f.draw?'Charging':f.seam?'Clash':f.act?.kind==='strike'?'Strike':f.act?.kind==='grab'?'Grab':f.guard>=0?'Guard':f.gather?'Gathering':v(f)>90?'Boost':v(f)>36?'Pursuit':'Tracking'
export const who=(g,i)=>{
 const p=g.people[i],f=g.s.f[i],m=g.stats?.[i]?.morph
 if(!p||!f)return null
 return {i,name:tag(p),level:peak(g,i),ability:best(g,i),speed:round(v(f)*3.6),move:action(f),downs:g.tally[i].downs,
   form:p.chassis?.kind==='drake'?(f.x[1]>4.5||v(f)>24?'Flight':'Prowl'):m?.form??p.meta?.tool??'',control:g.seat===i?'Player':p.meta?.model?p.meta.model+' tactics':p.own?'Autopilot':p.meta?.controller?'Local · '+p.meta.controller:'Local'}
}
export function remembered(store){
 try{
   const q=JSON.parse(store?.getItem(running)??'null')
   if(q&&range(q.seed,1e8)&&q.seed>0&&range(q.round,1e7)&&q.round>0&&Math.abs(Date.now()-q.at)<1800000)return q
 }catch{}
 return null
}
const write=(store,key,value)=>{try{if(value==null)store?.removeItem(key);else store?.setItem(key,JSON.stringify(value))}catch{}}
const read=(store)=>{
 try{const a=JSON.parse(store?.getItem(archive)??'[]');if(Array.isArray(a))return a.filter(q=>q&&range(q.round,1e7)&&Array.isArray(q.winners)&&q.winners.every(i=>range(i,29))&&typeof q.clean==='boolean').slice(-48)}catch{}
 return []
}
const here=key=>{try{return globalThis[key]}catch{return null}}
export const venue=(round)=>Math.max(0,(round-1)%tour.length)
export function circuit({session=here('sessionStorage'),at=globalThis.location}={}){
 const build=at?.pathname?.split('/')[2],edition=/^\d{4}-\d\d-\d\d-\d\d-\d\d-\d\dz$/.test(build)?build:EDITION
 // Keep only the round and its result in this tab.
 const live=read(session),ring=listening(),host=comedy(session)
 let book=live,g=null,headline=null,hot=null,runs=null,finished=false,stage=0,no=0
 const resume=remembered(session)
 function standby(done=finished){
    if(g&&g.many===30&&g.show)
       write(session,running,{seed:g.seed+Number(done),round:no+Number(done),at:Date.now(),
         ...(done?g.reserved?{play:true}:{}:g.seat===g.own&&g.own>=0?{play:true}:g.reserved?{queued:true}:{})})
    else write(session,running,null)
 }
 const clear=()=>{ring.clear();g=null;write(session,running,null)}
 let lastMoon=null
 function begin(match,number,world){
   g=match;stage=world;no=number;finished=false;hot=headline=null
   runs=g.people.map(()=>({events:{},morphs:0,high:0,forms:{}}))
   g.highlights=[];g.eventCount={};g.bout=no;g.course=stage;g.title=EDITION;g.broadcast=()=>snapshot()
   meet(g,book,lastMoon)
   ring.start(g)
   standby()
 }
 function mark(name,i,j,priority){
   const t=round(g.s.time,100),tick=g.s.tick
   if(!range(i,g.many-1))return
   const r=runs[i];r.events[name]=(r.events[name]??0)+1
   g.eventCount[name]=(g.eventCount[name]??0)+1
   if(priority<=1)return
   if(priority>=4&&(!hot||t-hot.t>2.3||priority>hot.priority))hot={name,i,j,t,priority}
   if(priority>=4&&(!g.highlights.length||t-g.highlights.at(-1).t>1.4||priority>g.highlights.at(-1).priority)){
     g.highlights.push({name,tick,t,i,j:range(j,g.many-1)?j:null,priority})
     if(g.highlights.length>64)g.highlights.shift()
   }
 }
 function step(){
   if(!g||finished)return
   seeExchange(g,g.s.events)
   collect(g,g.s.events)
   ring.hear(g)
   for(const e of g.s.events){
      if(e.type==="break")findWall(g,e)
      const name=e.type==='clash'&&e.fist?'Fist clash':marked.get(e.type)
      if(!name)continue
      const i=e.by>=0?e.by:e.to
      const pr=e.type==='seam-open'||e.type==='seam-together'?9:e.type==='clash'||e.type==='seam-burst'?8:e.type==='out'?7:
        ['boom','slam','saber-out','parry','well'].includes(e.type)?5:['fling','step','grab'].includes(e.type)?4:1
      mark(name,i,e.to,pr)
   }
   for(const f of g.s.f){
     const i=f.i,r=runs[i],m=g.stats[i].morph
     if(!f.out)r.high=Math.max(r.high,v(f))
     if(!m)continue
     if(m.folds!==r.morphs){r.morphs=m.folds;mark(m.form+' shift',i,f.target,4)}
     if(!f.out)r.forms[m.form]=(r.forms[m.form]??0)+1
   }
   if(g.result)return close()
   if(g.s.tick%1200===0)standby()
 }
 function close(){
   if(!g||finished||!g.result)return
   finished=true
   const r=g.result,winners=r.over==='long'?[]:[...r.team],clean=!g.tape.length&&!g.exhibition
   const fighters=g.people.map((p,i)=>({...who(g,i),levels:{...g.grow.who[i].level},model:p.meta?.model??null,harness:p.meta?.harness??null,
      first:p.first,knockouts:g.tally[i].downs,landed:{...g.tally[i].lands},joules:{...g.tally[i].J},observations:g.stats[i].reads,
      topKmh:round(runs[i].high*3.6),forms:runs[i].forms,folds:runs[i].morphs,events:runs[i].events}))
   const entry={build:edition,edition:EDITION,seed:g.seed,round:no,world:tour[stage],venue:stage,
     time:round(r.time,100),tick:r.tick,reason:r.over,clean,winners,fighters,highlights:g.highlights.slice(),at:Date.now()}
   g.final=entry
   if(latest(g))lastMoon=latest(g)
   if(clean)host.close(g)
   if(g.many===30){
      book=[...book.filter(q=>!(q.round===no&&q.seed===g.seed&&q.build===edition)),entry].slice(-48)
      write(session,archive,book.map(({build,seed,round,world,reason,winners,clean})=>({build,seed,round,world,reason,winners,clean})))
   }
   standby(true)
   return entry
 }
 function snapshot(){
   const champ=book.findLast(q=>q.clean&&q.winners.length&&q.winners.every(i=>i<g.people.length))
   const current=g.final?.winners??[],names=ids=>ids.map(i=>tag(g.people[i]))
   const winners=names(current),leader=champ?names(champ.winners):[]
   const label=g.final?(g.final.reason==='long'?'Time limit':!winners.length?'Draw':winners.length===1?'Winner':'Winning team'):''
   return {round:no,world:tour[stage],stage,build:edition,title:EDITION,active:g.result?g.result.team.length:g.s.f.filter(f=>!f.out).length,
    total:g.many,clock:round(g.result?.time??g.s.time),event:hot&&g.s.time-hot.t<2.6?{...hot,name:hot.name,who:tag(g.people[hot.i])}:null,
    changes,updated:false,leader:g.many===30?leader:[],winners,label,exhibition:!!(g.tape.length||g.exhibition)}
 }
 return {begin,step,standby,clear,snapshot,resume,get book(){return book.slice()},get just(){return g?.final??null}}
}
