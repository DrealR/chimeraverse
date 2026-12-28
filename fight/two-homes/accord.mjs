import {guest_reply} from './watch-share.mjs'
// Deji · a pilot may change crews. Their birthplace, skills and debts stay.
// A visit begins only after a real lantern has paid the normal revival cost.
export const homeSide=i=>i<10||i>=20&&i<25?0:1
export const MAX_CREW=18
export const evening=t=>t%600>=300&&t%600<480
export const homeAt=(s,id,t=s.time)=>{
 const stay=s.stats.day?.welcome?.visits.find(r=>r.i===id)
 return stay&&stay.at<=t&&(!stay.until||t<stay.until)?stay.host:homeSide(id)
}
export function rollAt(s,i,t){
 return s.fighters.filter(f=>homeAt(s,f.i,t)===i).map(f=>f.i)
}
export function signed(s,id){
 return s.stats.day?.welcome?.visits.find(z=>z.i===id&&!z.until)
}
export function pending(s,id){
 return s.stats?.day?.welcome?.calls.find(z=>z?.i===id)??null
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const turn=t=>Math.floor(t/600)+1
function here(f,host){
 return f?.state==='down'&&f.zone==='planet'&&f.planet===host&&f.side!==host&&f.carriedBy===-1&&
  f.downTime>=600&&f.carryingBody<0&&!f.carry.stoneKg&&!f.carry.metalKg
}
// A pilot you have played waits for your answer, even if you change
// cameras first. The flag belongs to this saved sky and never leaves it.
export function keepVoice(s){
 const d=s.stats.day
 if(s.seat<0)return
 const hands=d.hands??=[]
 if(!hands.includes(s.seat))hands.push(s.seat)
}
const active=(s,i)=>s.stats.day?.welcome?.visits.filter(r=>r.host===i&&!r.until).length??0
export function seek(s,a){
 const d=s.stats.day,i=a.side,w=d.welcome
 if(s.time%600<300||s.time%600>434||s.time<900||w?.tried[i]===d.number||active(s,i)>=3||
    !a.built||a.carryingBody>=0||a.charge<16e6||s.sides[i].roster.length>=MAX_CREW)return null
 // Always give their own crew first refusal. One lift cannot have two pilots.
 let best=null
 for(const f of s.fighters)if(here(f,i)&&distance(a.worldPos,f.worldPos)<=300&&d.arks[1-i].target!==f.i&&
    !w?.visits.some(r=>r.i===f.i)&&(!best||f.downTime>best.downTime))best=f
 return best
}
// One circuit of the eight headlands. From the dock a lantern cannot see a
// pilot hidden past the 300 m glow. Spend real light searching outside it.
const circuit=Array.from({length:8},(_,k)=>[195*Math.sin(k*Math.PI/4),9,195*Math.cos(k*Math.PI/4)])
export function beginSweep(s,a){
 const day=s.stats.day,time=s.time%600
 if(s.time<926||time<326||time>383||a.charge<16e6||a.carryingBody!==-1||a.target!==-1||
    day.welcome?.tried[a.side]===day.number||a.scanned===day.number||active(s,a.side)>=3)return false
 a.scanned=day.number;a.headland=0
 return true
}
export function sweep(s,a,fly,emit){
 if(a.headland==null)return false
 if(a.charge<14e6||!s.planets[a.side].heartAlive||!evening(s.time)||s.time%600>434||a.scanned!==s.stats.day.number){
   delete a.headland;return false
 }
 const f=seek(s,a)
 if(f){
   delete a.headland
   a.target=f.i;a.departed=s.time
   emit('lantern-away',{side:a.side,who:a.target,at:[...a.worldPos]})
   return true
 }
 const p=s.planets[a.side],next=circuit[a.headland].map((v,k)=>v+p.heartAt[k])
 if(fly(next)&&++a.headland===circuit.length)delete a.headland
 return true
}
const visitList=d=>d.welcome??={calls:[null,null],tried:[0,0],visits:[]}
function say(s,line){
 s.stats.day.dispatch=line;s.stats.day.since=s.time
}
export function offer(s,a,f,emit){
 const i=a.side,h=s.planets[i]
 if(a.target!==f?.i||!a.built||a.carryingBody>=0||active(s,i)>=3||s.time<900||
    s.stats.day.welcome?.tried[i]===turn(s.time)||s.stats.day.welcome?.visits.some(v=>v.i===f.i)||
    !here(f,i)||distance(a.worldPos,f.worldPos)>2||a.charge<12e6||!evening(s.time)||s.time%600>452||
    !h.heartAlive||h.broken||s.stats.day.arks[1-i].target===f.i)return false
 const w=visitList(s.stats.day)
 w.tried[i]=turn(s.time)
 w.calls[i]={i:f.i,host:i,at:s.time,wait:Math.floor(f.downTime),asked:f.i===s.seat||!!s.stats.day.hands?.includes(f.i),reply:0}
 say(s,h.name+' offered '+f.name+' a place after '+Math.floor(f.downTime)+' s')
 emit('guest-invited',{who:f.i,side:i,at:[...a.worldPos],wait:Math.floor(f.downTime)})
 return true
}
const free=(s,a)=>{s.stats.day.welcome.calls[a.side]=null;a.target=-1}
export function releaseGuest(s,a,emit){
 const c=s.stats.day.welcome?.calls[a.side]
 if(!c)return
 const f=s.fighters[c.i]
 if(a.carryingBody===c.i){
   a.carryingBody=-1
   if(f.state==='carried'&&f.carriedBy===-2-a.side){f.carriedBy=-1;f.state='down'}
 }
 say(s,f.name+' stays with '+s.planets[f.side].name)
 emit('guest-stayed',{who:c.i,side:a.side,at:[...f.worldPos]})
 free(s,a)
}
export function choice(s,a,f,emit){
 const c=s.stats.day?.welcome?.calls[a.side]
 if(!c)return 'absent'
 const age=s.time-c.at
 if(s.seat===c.i)c.asked=true
 const voice=c.reply===1?2:c.reply===0?(c.asked?1:0):3
 const action=age>=0&&age<256?guest_reply(Math.floor(age),voice):0
 if(!here(f,a.side)||f.i!==c.i||!evening(s.time)||s.stats.day.arks[1-a.side].target===c.i||
    !s.planets[a.side].heartAlive||a.charge<12e6||!action){
   releaseGuest(s,a,emit)
   return 'stay'
 }
 if(action===2){
   if(distance(a.worldPos,f.worldPos)>2)return 'near'
   c.yes=s.time
   return 'yes'
 }
 return 'wait'
}
function transfer(s,f,host){
 const from=s.sides[f.side].roster,to=s.sides[host].roster
 if(f.side===host||from[f.slot]?.id!==f.i||to.length>=MAX_CREW||to.some(m=>m.id===f.i))throw Error('Check the crew')
 const [person]=from.splice(f.slot,1)
 for(let k=f.slot;k<from.length;k++)s.fighters[from[k].id].slot=k
 Object.assign(person,{job:'guard',target:null,wish:null,accepted:false,refusedWhy:null})
 f.slot=to.length;f.side=host;to.push(person)
}
// A rescue can travel in the other direction. Relighting a dark heart is
// one gift per visitor. Changing crews still takes its own, later answer.
export const KINDLE_J=8e6
export function atBirth(s,f){
 if(!f||f.state!=='up'||f.zone!=='planet'||!evening(s.time)||f.planet!==homeSide(f.i)||
    f.launching||f.carryingBody>=0||f.carry.stoneKg||f.carry.metalKg||!signed(s,f.i))return false
 const h=s.planets[f.planet]
 return !h.broken&&distance(f.localPos,h.heartAt)<=15
}
export const canReturn=(s,f)=>atBirth(s,f)&&s.planets[f.planet].heartAlive&&s.sides[f.planet].roster.length<MAX_CREW
export const cold=(s,f)=>atBirth(s,f)&&!s.planets[f.planet].heartAlive&&!signed(s,f.i).lit
export const canKindle=(s,f)=>cold(s,f)&&Number.isFinite(f.charge)&&f.charge>=KINDLE_J+8e6
export function reply(s,who,answer,emit,spend){
 const f=s.fighters[who]
 if(who!==s.seat||!f)return false
 if(answer==='kindle'){
   if(!canKindle(s,f)||typeof spend!=='function')return false
   const h=s.planets[f.planet],visit=signed(s,who)
   visit.lit={i:h.index,at:s.time,price:KINDLE_J}
   f.charge-=KINDLE_J;spend(KINDLE_J)
   h.heartAlive=true;h.heartHp=.36
   say(s,f.name+' brought a spark back to '+h.name)
   emit('heart-mended',{side:f.planet,by:who,at:h.top.map((v,i)=>v+h.heartAt[i]),paid:KINDLE_J})
   return true
 }
 if(answer==='return'){
   if(!canReturn(s,f))return false
   signed(s,who).until=s.time
   transfer(s,f,homeSide(who))
   say(s,f.name+' returned to '+s.planets[f.side].name)
   emit('guest-returned',{who,side:f.side,at:[...f.worldPos]})
   return true
 }
 const c=pending(s,who)
 if(!c||c.yes||c.reply||!['join','stay'].includes(answer))return false
 c.asked=true;c.reply=answer==='join'?1:-1
 return true
}
export function welcome(s,a,f,wake,emit){
 const host=a.side,w=s.stats.day.welcome,c=w?.calls[host]
 if(!c||c.i!==f.i||!c.yes||s.sides[host].roster.length>=MAX_CREW||active(s,host)>=3||
   f.side===host||!evening(s.time)||turn(s.time)!==turn(c.at)){
   if(c)free(s,a)
   return {ok:false}
 }
 // Let the same heart, dock, distance and charge checks decide. There is
 // no rise and no roster change on a failed payment.
 const old=f.side
 let res
 try{f.side=host;res=wake(f.i,a)}finally{f.side=old}
 if(res.ok){
   transfer(s,f,host)
   w.visits.push({i:f.i,host,at:s.time,ask:c.at,yes:c.yes,wait:c.wait,paid:res.sent,chosen:c.asked})
   say(s,f.name+' joined '+s.planets[host].name+'  ·  Born on '+s.planets[old].name)
   emit('guest-joined',{who:f.i,side:host,from:old,paid:res.sent,at:[...f.worldPos]})
 }
 free(s,a)
 return res
}
export function countVisits(s,mix){
 const {welcome:w,hands,arks}=s.stats.day
 if(hands){mix(-47);for(const i of hands)mix(i)}
 for(const a of arks)if(a.scanned!==undefined){mix(-63-a.side);mix(a.scanned);mix(a.headland??-1)}
 if(!w)return
 for(const c of JSON.stringify(w))mix(c.charCodeAt(0))
}

// A saved account names the price, two moments of agreement and the real
// roster. Rebuild immutable slots from those rows only after checking them.
export function account(s,load=false){
 const d=s.stats.day,w=d?.welcome
 if(!d)return true
 const safe=(k,n)=>Number.isInteger(k)&&k>=0&&k<n
 const clock=n=>Number.isFinite(n)&&n>=0&&n<=s.time
 const many=(a,n)=>Array.isArray(a)&&a.length===n
 if(!many(d.arks,2)||d.hands!==undefined&&(!Array.isArray(d.hands)||d.hands.length>30||
   d.hands.some((v,k)=>!safe(v,30)||d.hands.indexOf(v)!==k)))return false
 for(const a of d.arks){
   if(!a)return false
   if(a.scanned!==undefined&&(!a.built||!safe(a.scanned,d.number+1)||a.scanned<2))return false
   if(a.headland!==undefined&&(!safe(a.headland,8)||a.scanned!==d.number||!evening(s.time)||
     a.zone!=='planet'||a.planet!==a.side||a.target!==-1||a.carryingBody!==-1))return false
 }
 if(w!==undefined){
   if(!w||!many(w.calls,2)||!many(w.tried,2)||!w.tried.every(k=>safe(k,d.number+1))||
      !Array.isArray(w.visits)||w.visits.length>30)return false
   const guests=new Set(),days=new Set()
   let last=0
   for(const v of w.visits){
     const day=turn(v.at),k=day*2+v.host
     if(!safe(v.i,30)||v.host!==1-homeSide(v.i)||!clock(v.at)||!clock(v.ask)||!clock(v.yes)||!evening(v.at)||
       !evening(v.ask)||turn(v.ask)!==day||v.ask<900||v.at<last||v.yes<v.ask||v.yes>=v.ask+14||v.at<=v.yes||
       typeof v.chosen!=='boolean'||!v.chosen&&v.yes-v.ask<4||!Number.isInteger(v.wait)||v.wait<600||v.wait>v.ask||
       v.paid!==1e7||v.until!==undefined&&(!clock(v.until)||v.until<=v.at||!evening(v.until))||
       guests.has(v.i)||days.has(k)||w.tried[v.host]<day)return false
     const l=v.lit
     if(l!==undefined&&(!l||l.price!==KINDLE_J||l.i!==homeSide(v.i)||!clock(l.at)||l.at<=v.at||
        !evening(l.at)||v.until!==undefined&&l.at>=v.until))return false
     guests.add(v.i);days.add(k);last=v.at
   }
   for(const i of [0,1]){
     if(active(s,i)>3)return false
     const c=w.calls[i],a=d.arks[i]
     if(c===null){
       if(a.carryingBody>=0&&homeAt(s,a.carryingBody)!==i)return false
       continue
     }
     if(!c||!safe(c.i,30)||guests.has(c.i)||homeSide(c.i)===i||c.host!==i||!clock(c.at)||c.at<900||
        !evening(c.at)||!evening(s.time)||turn(c.at)!==turn(s.time)||days.has(turn(c.at)*2+i)||
        c.at%600>452||!Number.isInteger(c.wait)||c.wait<600||c.wait>c.at||typeof c.asked!=='boolean'||
        ![0,1,-1].includes(c.reply)||!a.built||w.tried[i]!==turn(c.at)||a.target!==c.i)return false
     if(c.yes!==undefined){
       if(!clock(c.yes)||c.yes<c.at||c.yes>=c.at+14||c.reply!==1&&c.asked||c.reply!==0&&!c.asked||
         !c.asked&&c.yes-c.at<4||a.carryingBody!==c.i||s.fighters[c.i].carriedBy!==-2-i)return false
     }else if(c.reply!==0||s.time-c.at>=14||a.carryingBody>=0||!here(s.fighters[c.i],i))return false
   }
 }
 const ids=new Set()
 for(const team of s.sides){
   const list=team.roster
   if(!Array.isArray(list)||list.length<12||list.length>MAX_CREW)return false
   for(const [slot,r] of list.entries()){
     if(!r||!safe(r.id,30)||ids.has(r.id)||team.id!==homeAt(s,r.id))return false
     const f=s.fighters[r.id]
     if(f.name!==r.name||!load&&(f.side!==team.id||f.slot!==slot))return false
     ids.add(r.id)
   }
 }
 if(ids.size!==30)return false
 if(load)for(const team of s.sides)for(const [slot,r] of team.roster.entries()){
   s.fighters[r.id].side=team.id;s.fighters[r.id].slot=slot
 }
 return true
}
