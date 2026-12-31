// The trip is a separate open-space exhibition, with its own arena and clock.
// Only the six public identities and the previous outcome cross this boundary.
// Nothing in here steps the league match, calls the cup or accepts a player input.
import {here,bodyOf} from '../../say/crossing.mjs'
import {passage,drift,dressCoast} from './passage.mjs'
import {flight_board} from './flight-rattle/laws.mjs'
import {createCrossing,ROUTE} from '../tour.law.mjs'
import {FULL,STEP} from '../../arena.mjs'
import {crewOf} from '../harbor/coast.mjs'
import {tour,venue} from '../harbor/circuit.mjs'

export const LAUNCH=12.25,DURATION=20
const {max,min,hypot}=Math
export function canFly(g,no,{auto,inside,pending,routed}){
 if(!Number.isSafeInteger(no)||no<1||!g?.show||g.many!==30||g.own<0||!routed)return false
 const holds=Number(!auto)|Number(!!inside)<<1|Number(!!pending)<<2|Number(g.seat>=0)<<3|
   Number(!g.result||!g.final?.clean)<<4|Number(!!g.tape?.length)<<5|Number(g.final?.round!==no)<<6
 return !!flight_board(venue(no),holds)
}
export function manifest(g){
 // Take the victors first. Fill the other team from the strongest rival crew.
 // A draw selects the leading two crews. A private player name never travels.
 const ranked=g.s.f.slice().sort((a,b)=>(g.tally[b.i].downs-g.tally[a.i].downs)||a.i-b.i)
 const first=g.s.f[g.final.winners[0]]??ranked[0]
 // Bonds can dissolve at the finish. Keep the champions together and
 // bring back their district wing if a surviving pilot was the last one.
 const draft=(captain,initial,blocked)=>{
   const same=f=>crewOf(f.i,g.ground)===crewOf(captain.i,g.ground)
   const i=ranked.filter(f=>!blocked.includes(f.i))
   return [...new Set([...initial,captain.i,
    ...i.filter(f=>f.side===captain.side).map(f=>f.i),
    ...i.filter(same).map(f=>f.i),...i.map(f=>f.i)])].slice(0,3)
 }
 const hosts=draft(first,g.final.winners,[])
 const challengers=ranked.filter(f=>!hosts.includes(f.i))
 const opponent=challengers.find(f=>f.side!==first.side&&crewOf(f.i,g.ground)!==crewOf(first.i,g.ground))??challengers[0]
 if(!opponent||hosts.length!==3)return []
 const rivals=draft(opponent,[],hosts)
 if(rivals.length!==3)return []
 return hosts.flatMap((i,k)=>[i,rivals[k]])
}
const target=(s,f)=>{
 const chosen=bodyOf(s,f.target)
 return here(chosen)&&chosen.side!==f.side?chosen:
   s.f.filter(q=>here(q)&&q.side!==f.side).sort((a,b)=>gap(f,a)-gap(f,b))[0]
}
const gap=(a,b)=>b?hypot(...a.x.map((v,k)=>v-b.x[k])):Infinity
const label={hit:'Strike',burn:'Burn',clash:'Blade clash',grab:'Grab',fling:'Throw','seam-open':'Beam clash','seam-burst':'Burst',slam:'Slam'}
function desk(s,lead,old,locked=false){
 const live=s.f.filter(here)
 if(!live.length)return null
 const range=f=>gap(f,target(s,f))
 const sorted=live.slice().sort((a,b)=>range(a)-range(b)||a.i-b.i)
 const best=sorted[0]
 const same=bodyOf(s,lead)
 const k=!same||same.out||range(same)>max(locked?160:29,range(best)*(locked?7:1.7))?best:same
 const available=(i,except)=>{const b=bodyOf(s,i);return here(b)&&!except.includes(b)?b:null}
 const x=locked&&available(old?.x,[k])||target(s,k)||live.find(f=>f!==k)||k
 const y=locked&&available(old?.['first-person'],[k,x])||sorted.find(f=>f!==x&&f!==k)||k
 return {kick:k.i,x:x.i,'first-person':y.i}
}

export function depart(g,no){
 const ids=manifest(g)
 if(ids.length<2)return null
 const from=venue(no),to=venue(no+1),origin=bodyOf(g.s,ids[0]).x.slice()
 // The arena leads with the first traveler and its closest rival. Manifest
 // order alternates sides, with a strictly increasing distance from the lead.
 const people=ids.map((i,k)=>{
   const p=g.people[i]
   return {...p,name:p.own?'Reemy':i===15?'Wizard':p.name}
 })
 const fighters=ids.map((i,k)=>({i:k,name:people[k].name,side:k%2,mass:g.s.f[i].joined?.body?.inside?.[0]?.mass??g.s.f[i].mass,
    x:[origin[0]+k,origin[1],origin[2]],charge:FULL}))
 const c=createCrossing({fromWorld:ROUTE[from],toWorld:to===3?'breakwater':ROUTE[to],
    fighters,seed:g.seed,seconds:DURATION})
 const a=c.spaceArena,s=a.s
 const info=g.broadcast(),flight={from:tour[from],to:tour[to],picks:desk(s,0),ids,progress:0,hit:0}
 const stats=people.map(p=>({morph:{form:p.chassis?.kind==='shift'?'Flight':'',wing:p.chassis?.kind==='shift'?1:0,car:0,folds:0}}))
 const eventLog=[],tally=ids.map(()=>({downs:0}))
 const air=passage(c)
 Object.defineProperty(flight,'passage',{value:air})
 let acc=0,hot=null,cutAt=0
 const packet={show:true,many:30,seat:-1,own:-1,bout:no,seed:g.seed,port:{top:c.zero},course:from,planet:-1,calm:g.calm,
  a,s,people,flight,falls:[],onScreen:g.onScreen,stats,tally,told:[],hands:[],ring:()=>190,highlights:eventLog,
  grow:{who:ids.map(i=>({level:{...g.grow.who[i].level}}))},
  broadcast:()=>({...info,world:tour[to],active:s.f.filter(here).length,total:ids.length,clock:Math.floor(c.elapsed),
    event:hot&&c.elapsed-hot.t<1.3?hot:null,leader:[],winners:[],label:'',exhibition:true,updated:false})}
 function step(dt,stage,hear){
   acc=min(acc+max(0,dt),STEP*7)
   while(acc>=STEP-1e-9&&!c.done){
     acc-=STEP
     const clock=s.tick
     stage.before()
     c.step(STEP)
     air.step(STEP)
     if(clock!==s.tick){
       for(const e of s.events){
          if(e.type==='hit'||e.type==='burn')flight.hit++
          if(!Object.hasOwn(label,e.type))continue
          const i=e.by??e.i,j=e.to??e.j
          if(!people[i])continue
          hot={name:label[e.type],i,j,t:c.elapsed,who:people[i].name}
       }
       stage.after()
       hear(s,flight.picks.kick)
     }
     if(s.phase!=='fight'){
        if(!flight.coasting){
          flight.coasting=true
          packet.s=drift(s)
        }
        packet.s.time+=STEP
        dressCoast(packet.s,air,s)
        stage.after()
     }
   }
   const next=desk(s,flight.picks.kick,flight.picks,c.elapsed-cutAt<3.15)
   if(!next)return true
   if(Object.keys(next).some(role=>next[role]!==flight.picks[role]))cutAt=c.elapsed
   flight.picks=next
   flight.progress=c.u
   packet.port.top=c.zero
   return c.done
 }
 return {packet,step,c,flight,get fraction(){return min(1,acc/STEP)}}
}
