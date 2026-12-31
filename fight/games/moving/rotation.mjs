import {rival as exchangeRival} from './match-lens.mjs'
import {here,bodyOf} from '../../say/crossing.mjs'
import {podium} from './podium.mjs'
import {cutIn} from './room.mjs'
import {pickScene} from './exchange-scene.mjs'
import {cover,opposing} from './cover.mjs'
import {rejoin} from './rejoin.mjs'
import {draw_budget} from './pace-check/laws.mjs'
import {strain} from './side-check/laws.mjs'
// The Games Keeper. A spectator owns no hands. Each camera starts with one
// member of each trio, including both sides of each of the five districts.
// The clocks, preferences and cuts live outside the match and its replay.
export const desks=Object.freeze(['kick','x','first-person'])
export const books=Object.freeze({
  kick:Object.freeze([3,6,2,14,11,19,20,23,26,28]),
  x:Object.freeze([4,7,12,15,9,17,21,24,0,1]),
  'first-person':Object.freeze([5,16,13,8,10,18,22,25,27,29])
})
const first={kick:[3,2,11,14,20,23,6,19,26,28],x:[21,15,1,4,12,9,24,0,7,17],'first-person':[27,18,13,10,5,29,8,16,22,25]}
const state=new WeakMap()
const active=f=>here(f)&&f.x?.length===3&&f.x.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function opponent(g,i){
 const f=g.s.f,q=bodyOf(g.s,i),e=bodyOf(g.s,q?.target)
 if(!active(q))return -1
 if(active(e)&&e.side!==q.side)return e.i
 let best=-1,near=Infinity
 for(const u of f)if(active(u)&&q.side!==u.side){
    const d=distance(q.x,u.x)
    if(d<near){best=u.i;near=d}
 }
 return best
}
function camera(t,index){
 return {at:t,current:-1,until:-1,turn:0,linger:null,seen:Array(30).fill(0),index}
}
// The first desk to see a contest gets its special lens. Every desk
// already with a rider keeps the rider while the other side pushes back.
export function locked(s,i){
 const seam=s?.f?.[i]?.seam
 return !!seam&&!!s.seams?.includes(seam)&&opposing(s,seam).some(k=>k.id===i)
}
function rolling(g){
 const t=g.s.time,f=g.s.f
 let old=state.get(g)
 if(!old||old.at>t||old.round!==g.bout){
   old={at:-1,round:g.bout,picks:desks.map((_,n)=>camera(t,n)),record:null}
   state.set(g,old)
 }
 if(old.at===t&&old.record&&old.end===!!g.result)return old.record
 old.at=t;old.end=!!g.result
 const alive=f.filter(active),roster=new Set(alive.map(f=>f.i)),used=new Set(),picks={}
 const assigned=cover(g.s,old.picks,books,desks)
 const h=g.highlights?.at(-1)
 // Keep an important exchange on its home channel for the actual contact.
 const live=h&&t>=h.t&&t-h.t<.86&&h.priority>=5
 const sameAction=(i,j)=>i===j||f[i]?.target===j||f[j]?.target===i||
    active(f[j])&&active(f[i])&&distance(f[i].x,f[j].x)<38
 // A fighter borrowed by an empty desk may be holding a live beam.
 // Reserve those shots before any home desk can ask for them back.
 // Next take the unclaimed nearby fighters, then borrow from the rest.
 const held=new Map()
 for(const {index,current} of old.picks)if(roster.has(current)&&!held.has(current)&&locked(g.s,current))held.set(current,index)
 const free=alive.map(q=>q.i).filter(i=>!held.has(i))
 const pools=desks.map((role,n)=>{
   const current=old.picks[n].current
   const keep=held.get(current)===n
   return {role,n,nearby:keep?[current]:books[role].filter(i=>roster.has(i)&&!held.has(i))}
 })
 pools.sort((a,b)=>Number(!a.nearby.length)-Number(!b.nearby.length))
 for(const {role,n,nearby} of pools){
   const memory=old.picks[n]
   const options=nearby.length?nearby:free.length?free:alive.map(q=>q.i)
   const unique=options.filter(i=>!used.has(i)),choices=unique.length?unique:options
   // Linger through a knockout, never through a join. Resolve the keeper
   // immediately even when the other seat belonged to a different group.
   const root=bodyOf(g.s,memory.current)
   if(root&&root.i!==memory.current&&active(root)){memory.current=root.i;memory.linger=null}
   const current=memory.current,on=roster.has(current),age=t-memory.at
   const other=live&&choices.find(i=>(i===h.i||i===h.j)&&i!==current)
   const fresh=live&&other!==undefined&&other!==false&&age>=4.2&&current!==h.j&&current!==h.i
   if(on||memory.current<0)memory.linger=null
   else if(memory.linger===null)memory.linger=t
   const finish=!!f[current]?.out&&memory.linger!==null&&t-memory.linger<.83&&!g.result
   const clash=on&&choices.includes(current)&&locked(g.s,current)
   const scene=role==='kick'?pickScene(g,books.kick):undefined
   const reserve=scene!=null&&choices.includes(scene)&&
      (current===scene||!clash&&on&&age>=(memory.turn===1?.58:2.6)&&!f[current].hold&&!f[current].act?.live)
   const shot=reserve?scene:assigned?.get(n),take=!clash&&shot!==undefined&&choices.includes(shot)
   const away=on&&!take&&!clash?cutIn(g,role,current,age,choices,opponent,live&&(h.i===current||h.j===current)):null
   const hold=take?shot===current:!away&&on&&choices.includes(current)&&(age<memory.until&&!fresh||clash)
   if(!hold&&!finish){
     let next=-1,best=-Infinity
     for(const i of take?[shot]:away??choices){
        const q=f[i],foe=f[opponent(g,i)],d=foe?distance(q.x,foe.x):1000
        const near=Array.from(used).some(j=>sameAction(i,j))
        const close=d<25?4:d<70?2:0,action=q.seam?8:q.act?.live||q.hold||q.draw?3:0
        const spotlight=live&&(i===h.i||i===h.j)?9:0
        const opening=memory.turn===0&&i===first[role][Math.max(0,(g.bout??1)-1)%10]?100:0
        const tie=((i*19+(g.bout??0)*7+memory.turn*3)%31)/50
        const value=opening+spotlight+close+action+tie-15*memory.seen[i]-(near?14:0)-(current===i?16:0)
        if(value>best){best=value;next=i}
     }
     if(next>=0){
       memory.current=next;memory.at=t;memory.linger=null
       memory.until=5.7+((memory.turn*5+n*7+next)%11)*.18
       memory.turn++;memory.seen[next]++
     }
   }
   const i=memory.current
   if(i>=0)used.add(i)
   picks[role]=i
 }
 old.record=Object.freeze(picks)
 return old.record
}
export function rotation(g){
 if(g?.flight)return g.flight.picks
 if(!g?.show||g.many!==30||g.seat>=0||g.s?.f?.length!==30||!Number.isFinite(g.s.time))return null
 return podium(g)??rolling(g)
}
export function stars(g,follow,foe,override=-1){
 const r=rotation(g)
 if(!r)return []
 const ids=[follow,foe]
 const exact=bodyOf(g.s,override)
 for(const i of [active(exact)?exact.i:r.x,r['first-person']]){
   ids.push(i,exchangeRival(g,i,opponent(g,i)))
 }
 return [...new Set(ids.map(i=>bodyOf(g.s,i)?.i))].filter(i=>i>=0&&g.s.f[i])
}


// Count only newly received encoder samples. The inspector reads at most
// eight times a second, while the draws and video clocks run independently.
// A seek or reconnect resets counters. Never drop the main view for a spare.
// One report of trouble is an accident that has passed. The spare view yields
// when the same encoder reports trouble twice in a row.
const byte=n=>Number.isFinite(n)?Math.min(255,Math.max(0,Math.floor(n))):0
export function relief(){
 const last=new Map(),bad=new Map(),recover=rejoin(desks)
 let due=-1,until=-1
 function clear(){last.clear();bad.clear();recover.clear();due=until=-1}
 function ready(t,studio){
    if(!Number.isFinite(t)){clear();return false}
    if(t>=due){
       due=t+125
       const report=studio?.delivery
       if(report)for(const role of desks){
          const q=report[role],p=last.get(role)
          if(!q||!Number.isFinite(q.sent)||!Number.isFinite(q.dropped))continue
          if(p&&p.sent===q.sent&&p.dropped===q.dropped)continue
          const late=p&&q.sent>=p.sent?q.dropped-p.dropped:0
          const run=strain(bad.get(role)??0,q.queue>=5||!draw_budget(byte(q.gap),byte(late))?1:0)
          bad.set(role,run)
          if(run===2){until=t+3000;recover.hold(t,report)}
          last.set(role,{sent:q.sent,dropped:q.dropped})
       }
       if(t<until&&recover.ready(t,report))until=t
    }
    return t>=until
 }
 return {ready,clear}
}
// The host can enter at any round change. Reserve the first slot only
// while needed and move its incumbent without losing the incumbent's pose.
export function reserve(actors,ids,host){
 if(host<0||!actors.length||!ids.includes(host)||actors[0].i===host)return
 const other=actors.findIndex(a=>a.i===host)
 const free=other<0?actors.findIndex(a=>a.i<0):other
 if(free>0)[actors[0],actors[free]]=[actors[free],actors[0]]
}
