// Between struggle and bang. The only clock and all the accounts live on this meeting.
import {breakPoint,split,finish} from './pierce.mjs'
import {pass} from './carried.mjs'
import {parts,PRESS,FULL} from './struggle.law.mjs'
import {add,sub,dot,length,unit,ease,approach,budget,recover,window,follow,carried,limit} from './takeover.law.mjs'
const {max,min,sqrt}=Math
const present=(s,q,l)=>l.on&&s.f[l.id].seam===q&&!s.f[l.id].out
const weight=l=>max(1,l.flux??l.lit)
function divide(list){
  const all=list.reduce((a,t)=>a+t.watts,0)
  for(const t of list)t.share=t.watts/all
  return list
}
export function start(w,q,lost,dt){
  const {s}=w,z=q.it.s,F=q.fight
  const sources=[],targets=[]
  for(const l of z.lean){
    const on=present(s,q,l),leave=!on&&q.left?.findLast(x=>x.id===l.id&&s.time-x.at<.3)
    if(l.side!==lost){
      if(on)sources.push({id:l.id,watts:weight(l),hurt:0})
    }else if(on||leave)targets.push({id:l.id,watts:weight(l),at:[...z.at],fixed:leave?.x,
      ...((w.takeover===2||w.takeover===3)&&leave?.at===s.time&&s.f[l.id].down>0?{revision:2,looseAt:leave.at}:null)})
  }
  if(!sources.length||!targets.length){F.lead=0;q.it.close('burst',null);return}
  targets.sort((a,b)=>Number(!!a.fixed)-Number(!!b.fixed)||b.watts-a.watts)
  for(const t of targets)if(t.looseAt!=null)pass(t,s.f[t.id],s.time,dt)
  const hand=t=>t.fixed??s.f[t.id].x
  const distance=max(...targets.map(t=>length(sub(hand(t),z.at))))
  const energy=q.it.gather(),by=sources[0].id
  const r=F.run={phase:distance>60?'closing':'run',closing:0,age:0,from:[...z.at],velocity:[...z.v],duration:min(.3,.15+distance/125),
    energy,lost,by,bite:w.BITE,sources:divide(sources),targets:divide(targets),used:0,paid:0,elapsed:0}
  for(const t of targets)t.end=[...hand(t)]
  for(const h of [...targets,...sources])s.f[h.id].safe=max(s.f[h.id].safe??0,s.time+2.5)
  if(r.phase==='run')w.say('clash-run',z.at,{by,to:targets[0].id,energy})
  return r
}
function arriving(w,q,r){
  const {s}=w
  r.phase='drive';r.arrived=r.age
  r.span=min(.9,.24+.66*sqrt(r.energy/FULL))
  const claimed=new Set(r.targets.filter(t=>!t.fixed).map(t=>t.id))
  for(const t of r.targets){
    if(t.fixed){
      // A detached beam keeps the old address. Resolve occupancy on arrival only.
      let nearest=2.4;t.id=-1
      for(const f of s.f){
        if(f.out||f.within>=0||claimed.has(f.i)||r.sources.some(a=>a.id===f.i))continue
        const d=length(sub(f.x,t.fixed))
        if(d<nearest){nearest=d;t.id=f.i}
      }
      if(t.id<0)continue
      claimed.add(t.id)
    }
    const f=s.f[t.id],d=sub(t.end,r.from)
    const axis=length(d)>.1?d:sub(t.end,s.f[r.by].x)
    budget(t,f,parts(r.energy).shock,r.lost,unit(add(unit(axis),[0,1,0],.32)))
    if(w.takeover===3&&!w.pals?.(r.by,t.id))t.exit=breakPoint(f,r.energy*t.share,w.armourCount?.[t.id],r.sources)
    f.safe=max(f.safe??0,s.time+2.5);f.guard=-1;f.act=f.draw=null
    w.dropBlade?.(f);f.down=max(f.down,1.1)
  }
}
function apply(w,f,p){
  f.p=add(f.p,p,1);f.v=w.velocity(f)
}
function push(w,q,r,used){
  const {s,chip,wound,BITE}=w
  let reaction=[0,0,0],paid=0
  for(const t of r.targets){
    if(t.id<0)continue
    const f=s.f[t.id],due=t.total*used-t.impulse
    const hit=wound(.2*r.energy,BITE)*t.share*used-t.hurt
    const p=t.direction.map(v=>v*due)
    apply(w,f,p);reaction=sub(reaction,p)
    t.impulse+=due;t.hurt+=hit;paid+=t.J*(used-r.used)
    t.due=(t.due??0)+(t.exit?split(w,r,t,hit,used):hit)
    if(t.due>=3e4||used>=1||r.contact){t.chips+=chip(f,t.due,add(f.x,t.direction,-3),r.by);t.due=0}
    f.down=max(f.down,.32);f.safe=max(f.safe,s.time+2.5)
  }
  // Equal and opposite momentum, split by the supporting beams. Count the recoil work too.
  for(const a of r.sources){
    const f=s.f[a.id],p=reaction.map(v=>v*a.share)
    const hit=wound(.012*r.energy,BITE)*a.share*used-a.hurt
    a.hurt+=hit;a.due=(a.due??0)+hit
    if(a.due>=3e4||used>=1||r.contact){chip(f,a.due,q.it.s.at,-1);a.due=0}
    a.recoil??=[0,0,0]
    const next=add(a.recoil,p,1)
    paid+=(dot(next,next)-dot(a.recoil,a.recoil))/(2*f.mass)
    a.recoil=next;apply(w,f,p)
  }
  r.used=used
  const J=q.it.spend(min(paid,max(0,parts(r.energy).shock-r.paid)))
  r.paid+=J;s.atom.home-=J;s.blown.shock+=J;s.blown.bodies+=J
}
export function advance(w,q,dt){
  const {s}=w,z=q.it.s,F=q.fight,r=F.run
  const drift=carried(F,s,dt)
  z.time+=dt;z.events=[];r.age+=dt
  for(const l of z.lean){l.spent=l.fed=0;l.from=[...s.f[l.id].x]}
  if(!r.sources.some(a=>s.f[a.id].seam===q&&s.f[a.id].push>.75))r.lower??=0
  if(r.lower!=null){
    if(r.phase==='drive'){
      for(const t of r.targets)if(t.id>=0)t.at=[...s.f[t.id].x]
      q.it.hold(follow(z.at,r.targets[0].at,drift,dt),dt)
    }
    r.lower+=dt
    if(r.lower>=.15){for(const t of r.targets)if(t.exit)finish(w,r,t);q.it.close('fade',null)}
    return
  }
  // A remote interruption can leave more than 60 m. Keep both colours while the
  // pair closes the excess distance, then start the timed transfer and its counter.
  if(r.phase!=='drive')for(const t of r.targets)if(t.looseAt!=null)pass(t,s.f[t.id],s.time,dt)
  if(r.phase==='closing'){
    r.closing+=dt;r.age=0
    let far=0
    for(const t of r.targets){
      t.end=t.fixed??[...s.f[t.id].x]
      const next=limit(t.at,t.end,dt)
      t.velocity=sub(next,t.at).map(x=>x/dt);t.at=t.from=next
      far=max(far,length(sub(t.end,next)))
    }
    q.it.hold(r.targets[0].at,dt)
    if(far<=56){
      r.phase='run';r.from=[...z.at];r.velocity=[...z.v]
      w.say('clash-run',z.at,{by:r.by,to:r.targets[0].id,energy:r.energy})
    }
    return
  }
  if(r.phase==='run'){
    z.phase=(z.phase+2*Math.PI*z.beat*dt)%(2*Math.PI)
    let reached=true
    // The last sample inside the interval can fall just short under slow motion.
    if(r.age<r.duration&&r.age+dt>.3+1e-9)r.duration=r.age
    for(const t of r.targets){
      const f=s.f[t.id],l=z.lean.find(l=>l.id===t.id)
      if(!t.fixed&&!present(s,q,l))t.fixed=t.end
      t.end=t.fixed??[...f.x]
      if(!t.fixed&&r.age<=window){
        l.cue=.5+.5*Math.cos(z.phase+2*Math.PI*z.beat*length(sub(t.end,z.at))/1200)
        if(recover(F,f,l)){
          // Resume the same seam. The saving press pays through the normal extra-light path.
          const h=F.hands[t.id];h.gives=1;h.push=min(1,f.charge/PRESS);h.ready=0
          F.run=null;F.at=z.at;F.lead*=.55;F.go=0;F.idle=0;F.until=s.time+.35
          return
        }
      }
      const p=approach(r,t,t.end,dt)
      t.at=t.fixed?p:follow(t.at,p,drift,dt)
      if(length(sub(t.at,t.end))>1e-6)reached=false
    }
    q.it.hold(r.targets[0].at,dt)
    if(reached&&r.age+1e-10>=r.duration){
      arriving(w,q,r)
      if(r.targets.every(t=>t.id<0)){r.reason='empty';q.it.close('reached',r.lost)}
    }
    return
  }
  r.elapsed=min(r.span,r.elapsed+dt)
  let contact=false
  for(const t of r.targets){
    if(t.id<0)continue
    const f=s.f[t.id]
    t.at=[...f.x]
    if(f.rub===s.tick||f.lastBreak===s.time||f.sea?.impact===s.tick||f.sea?.wet>0||
       w.grounded?.(f)||w.solid(add(f.x,t.direction,1.25)))contact=true
  }
  q.it.hold(follow(z.at,r.targets[0].at,drift,dt),dt)
  r.contact=contact;push(w,q,r,ease(r.elapsed/r.span))
  if(contact||r.used>=1){
    r.reason=contact?'contact':'spent'
    for(const t of r.targets)if(t.id>=0){
      const f=s.f[t.id]
      w.say('burn',f.x,{by:r.by,to:t.id,energy:.2*r.energy*t.share*(r.used-(t.exit?.passed??0)),chips:t.chips})
      if(t.exit)finish(w,r,t)
    }
    q.it.close('reached',r.lost)
  }
}
