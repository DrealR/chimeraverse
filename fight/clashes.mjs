import {keep as keep_} from './kept.mjs'
// Beams that meet do not pass through each other. They make a seam, a ball of light
// that anyone can lean on, steer, or lead away together. The physics is in seam.mjs.
// This file joins it to the arena: who leans, what it costs them, and how it ends.
//
// Every joule pushed comes out of the pusher's own charge. What leaves the seam goes
// home to the Super Atom, and `s.atom.home` counts it.
import {seam,meet,beam,HANDS} from './seam.mjs'
import {makeFight} from './clash/fight.mjs'
const {hypot,min,max,exp}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]}
export const DRAW=.35   // s of light gathering in the hands before a beam leaves. Long enough to see it and answer
export const NEAR=230   // m, how far away a friend can stand and still lean in
export const MANY=3     // seams at once
const THIN=.6            // m, a beam held by hand is narrow, so most of it finds the seam's throat
const LINGER=1.3        // s a finished seam stays for the picture
export const DRIVE=.8    // how much of the speed the other light comes at you with it drives you back at. Under one, so it always gains

// Law of the answer: an early answer meets the beam halfway. A late one meets it at your own hands.
export const between=(late,early,k)=>{const gap=sub(early,late),l=len(gap),near=min(6,l*.25),t=max(0,min(1,k));return add(late,gap,(near+(l/2-near)*t)/(l||1))}
// Law of the wound: a body takes light the way it takes a blow, and never more than one blow's worth.
// Reading: all of it lands in one instant and at one place, so it bites about three times as deep as a swing.
export const wound=(joules,most)=>most*(1-exp(-joules*.06/most))

const open_=q=>!q.it.s.over
const can=(q,f)=>open_(q)&&!q.fight?.run&&(q.teams.includes(f.side)||!q.fight&&q.teams.length<q.sides)&&len(sub(q.it.s.at,f.x))<NEAR
// The held beam your hands go onto if you fire now: the nearest that somebody is still on. It asks for next to no light of your own.
// The arena goes by this, and so does the page before it promises you a beam.
export const onto=(s,f)=>f.charge>2e5?s.seams.filter(q=>can(q,f)&&q.it.s.lean.some(l=>l.on)).sort((a,b)=>len(sub(a.it.s.at,f.x))-len(sub(b.it.s.at,f.x)))[0]:undefined

export function clashes(w){
  const {s,price,FULL,BITE,say,chip,shock,dice:r,drive=DRIVE}=w
  s.seams=[];const fight=w.fight?makeFight({...w,wound}):null // two who push against each other, and the blast (clash/)
  const entry=(q,f)=>q?.it.s.lean.find(l=>l.id===f.i),refund=(f,J=price.beam)=>{f.charge=max(f.charge,min(f.cap??FULL,f.charge+J))}
  const seat=(q,f)=>{let k=q.teams.indexOf(f.side);if(k<0&&q.teams.length<q.sides)k=q.teams.push(f.side)-1;return k}
  // Rule: a hand is on one seam at a time. Whoever leans on another lets go of the first.
  function lean(q,f){
    const side=seat(q,f);if(side<0)return false
    let_go(f)
    const first=q.it.s.lean.find(l=>l.side===side&&l.on&&l.id!==f.i)
    q.it.lean({id:f.i,side,from:f.x,hz:f.note,width:THIN,bond:first?w.bond?.(f,s.f[first.id])??.5:.5})
    f.seam=q;f.draw=null;f.act=null;f.guard=-1;f.push=1;f.moods={offers:r()<.4?s.time+.4+r():Infinity,follows:r()<.8,force:.55+r(),seen:0};return true
  }
  function let_go(f){if(!f.seam)return;if(w.braced)(f.seam.left??=[]).push({id:f.i,at:s.time,...(w.takeover?{x:[...f.x]}:null)});f.seam.it.leave(f.i);f.seam=null}
  function open(a,b,at){
    if(s.seams.filter(open_).length>=MANY)return false
    const sides=max(2,min(4,s.sides.length)),q={it:seam({at,sides}),teams:[a.side,b.side],sides,born:s.time,gone:0,home:0};s.seams.push(q)
    lean(q,a);lean(q,b);fight?.begin(q);say('seam-open',at,{by:a.i,to:b.i,energy:2*price.beam});w.freeze?.(.1);return true
  }
  // The light starts to gather. Or, where somebody already holds a seam open, both hands go onto it. One that everyone has left takes no hands.
  function draw(f,o){
    if(f.seam)return
    const q=onto(s,f);if(q){lean(q,f);return}
    if(f.charge<(w.least?.(f)??price.beam)||f.draw||o.i<0&&!w.open)return
    f.draw={at:o.i,age:0};say('draw',f.x,{by:f.i,...(o.i<0?null:{to:o.i})})
  }
  // The nearer the other light has come, the harder it drives you back. Even, or winning, you hold your ground. 0 to 1.
  function driven(q,f){
    const on=q.it.s.lean.filter(l=>l.on),far=on.reduce((n,l)=>n+len(sub(q.it.s.at,s.f[l.id].x)),0)/(on.length||1)
    return on.length>1&&far>1?max(0,min(1,(1-len(sub(q.it.s.at,f.x))/far-.08)/.92)):0
  }
  // How fast it drives you back, m/s: always less than the speed the light itself comes at you with, so being driven is losing and never a way out.
  const back=(q,f)=>driven(q,f)>0?drive*min(1,driven(q,f)*4)*max(0,dot(q.it.s.v,unit(sub(f.x,q.it.s.at)))):0
  // A wall or the ground behind you: there is nowhere left to give way to.
  const pinned=(f,away)=>f.x[1]<1.6&&away[1]<-.2||!!w.solid?.(add(f.x,away,1.8))
  // The place where they meet travels with whoever it is driving, so sliding away is no escape, and nobody wins or loses by it. A wall stops them and not the light.
  function carried(q,dt){
    let most=null,side=-1
    for(const l of q.it.s.lean){
      const f=s.f[l.id];if(!l.on||!f||!(drive>0)||!(driven(q,f)>0))continue
      const away=unit(sub(f.x,q.it.s.at)),v=max(0,dot(f.v,away)),go=(pinned(f,away)?max(v,back(q,f)):v)*dt
      if(go>(most?len(most):0)){most=away.map(v=>v*go);side=l.side}
    }
    if(most)q.it.carry(most,side)
  }
  // Each step before anyone flies: a leaner stands still unless the other light is winning, and the way they would fly is the way they tip it.
  function hands(u){
    for(const f of s.f){
      const q=f.seam,x=u[f.i];if(!q)continue
      const l=entry(q,f);if(!open_(q)||!l?.on){f.seam=null;continue}
      // Braced: whoever is in it stays in it. Taking the hands off only stops the push, and the other light comes. Only somebody else can tear them out.
      const quits=x.guard||x.stroke||x.lean===false||x.power==='step'
      if(q.fight?.run){
        f.push=quits?0:x.lean??1;f.pours=x.gather===true&&!quits
        u[f.i]={...x,guard:false,stroke:null,move:[0,0,0],boost:false,power:null,grab:null,throw:null}
        continue
      }
      if(f.down>0||f.out||!w.braced&&quits||f.heldBy.some(i=>s.f[i].side!==f.side)||len(sub(q.it.s.at,f.x))>NEAR*1.4){let_go(f);continue}
      f.pours=x.gather===true&&!quits;f.push=quits?0:x.lean??1;f.tilt=x.tilt??(l.placed&&len(x.move)>.3?unit(x.move):null)
      if(w.braced){u[f.i]={...x,guard:false,stroke:null,move:l.placed?add(x.move.map(v=>v*.1),unit(sub(f.x,q.it.s.at)),(q.fight?fight.back(q,f):back(q,f))/w.cruise):[0,0,0],boost:false,power:null,grab:null,throw:null};continue}
      u[f.i]={...x,move:l.placed?add(x.move.map(v=>v*.1),unit(sub(f.x,q.it.s.at)),(q.fight?fight.back(q,f):back(q,f))/w.cruise):x.move,boost:!l.placed&&x.boost,power:null,grab:null,throw:null}
    }
    return u
  }
  // Test both advancing fronts on one clock. A pair closes by up to 20 m
  // per tick. Waiting until the next tick lets each beam burn the other
  // fighter before this check. Reuse the flight samples and refine the first
  // meeting in its sample. A fresh seam starts spending on the following tick.
  function cross(step=0,n=1,obstructed=()=>false){
    if(s.beams.length<2)return
    // The original pre-flight pass still handles light already held in a team move.
    const live=s.beams.filter(b=>!b.done&&b.head<=420&&(!step||(!b.wait&&!b.duo&&b.also==null&&!b.crowd)))
    if(live.length<2)return
    const rays=live.map(b=>beam({from:b.from,aim:b.dir})),pairs=[]
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
      const a=live[i],b=live[j],f=s.f[a.by],g=s.f[b.by]
      if(f.side===g.side||f.seam||g.seam)continue
      // At 420 m neither of these unit-width rays is 4 m wide.
      if(len(sub(a.from,b.from))>a.head+b.head+2*step+8)continue
      const limit=min(step,420-a.head,420-b.head)
      const touch=u=>meet(rays[i],rays[j],max(0,a.head+u),max(0,b.head+u)) // light that has not left yet has flown no way
      let lo=0
      for(let k=0;k<=n;k++){
        let hi=min(limit,step*k/n),hit=touch(hi)
        if(!hit){if(hi===limit)break;lo=hi;continue}
        for(let p=0;p<22&&hi>lo;p++){
          const mid=(lo+hi)*.5,v=touch(mid)
          if(v){hi=mid;hit=v}else lo=mid
        }
        if(!obstructed(a,hi)&&!obstructed(b,hi))pairs.push({a,b,f,g,at:hit.at,u:hi})
        break
      }
    }
    // Earliest first. A hand can only fund one meeting. Exact ties retain
    // the arena's deterministic cast order.
    pairs.sort((a,b)=>a.u-b.u)
    for(const {a,b,f,g,at} of pairs){
      if(a.done||b.done||f.seam||g.seam||!open(f,g,at))continue
      a.done=b.done=9;refund(s.f[a.payer??a.by],a.paid);refund(s.f[b.payer??b.by],b.paid);w.spare?.(a);w.spare?.(b)
    }
  }
  // A beam that arrives while the other is still drawing meets the light in those hands.
  function caught(b,o){
    const f=s.f[b.by];if(o.draw?.at!==b.by||f.side===o.side||!open(f,o,between(o.x,f.x,o.draw.age/DRAW)))return false
    b.done=9;refund(s.f[b.payer??b.by],b.paid);w.spare?.(b);return true
  }
  function finish(q){
    const e=q.it.s.over,lost=q.it.s.side.length&&e.side!==null?q.teams[e.side]:null,won=q.it.s.lean.find(l=>l.side!==e.side&&l.on)??q.it.s.lean[0],by=lost===null?won?.id??-1:won.id
    let to=-1,most=0
    for(const x of e.shares){const f=s.f[x.id];if(!f||!(x.energy>0))continue
      if(x.energy>most&&f.side===lost){most=x.energy;to=f.i}
      f.p=add(f.p,x.push);const from=s.f[by]&&s.f[by].side!==f.side?by:-1,n=chip(f,wound(x.energy,BITE),e.at,from);f.down=max(f.down,min(.9,x.energy/1.2e7+(x.reached?.3:0)));f.act=null
      if(x.reached)say('burn',f.x,{by:from<0?f.i:from,to:f.i,energy:x.energy,chips:n})}
    if(e.how==='reached'||e.how==='burst')shock(e.at,max(3e4,e.energy*.035),-1)
    say('seam-'+e.how,e.at,{by,...(to>=0?{to}:null),energy:e.energy,harm:e.harm})
    for(const l of q.it.s.lean)if(s.f[l.id].seam===q)s.f[l.id].seam=null
  }
  // A throw may outlive its picture. Keep the guard through impact or a return to controlled flight.
  const landing=new Set()
  function step(dt){
    for(const f of landing){
      if(f.out||f.onFoot||f.rub===s.tick||f.sea?.wet>0||w.grounded?.(f)||f.down<=0&&!f.knock)landing.delete(f)
      else f.safe=max(f.safe,s.time+.1)
    }
    fight?.wave(dt);if(!s.seams.length)return
    const wells=s.wells.map(h=>({at:h.at,strength:h.m??1}))
    for(const q of s.seams){
      if(q.gone){q.gone+=dt;continue}
      if(q.fight?.run)fight.advance(q,dt)
      else{
      const h=new Map();for(const l of q.it.s.lean){const f=s.f[l.id];if(!f.out)h.set(l.id,{from:f.x,push:f.seam===q?(q.fight?fight.pays(f):f.push):0,charge:f.charge,more:f.seam===q?(q.fight?fight.more(q,f):w.more?.(f)??0):0,...(f.seam===q&&f.tilt?{tilt:f.tilt}:null)})}
      if(!q.fight){carried(q,dt);w.slide?.(q,dt)}
      q.it.step(h,dt,wells,q.fight&&w.shade?fight.shade(q,dt):null);if(q.fight)fight.step(q,dt)
      for(const l of q.it.s.lean)if(l.spent>0){const f=s.f[l.id];f.charge=max(0,f.charge-l.spent);f.p=add(f.p,l.recoil);f.spent=l.spent/dt
        for(const m of q.it.s.lean)if(m!==l&&m.side===l.side&&s.f[m.id].seam===q)w.work?.(f,s.f[m.id],l.spent)} // friends on one lock are at one work
      for(const l of q.it.s.lean)if(l.fed>0)w.fed?.(s.f[l.id],l.fed) // light that was loaded goes in with the push, and it cannot burn the hands
      }
      const L=q.it.ledger(),home=L.light+L.warm+L.burst;s.atom.home+=home-q.home;q.home=home
      for(const e of q.it.s.events)if(!['reached','burst','away','fade','join'].includes(e.type))say('seam-'+e.type,e.at,{by:e.by??q.it.s.lean[0]?.id??-1})
        else if(e.type==='join'&&q.it.s.lean.length>2)say('seam-join',s.f[e.by].x,{by:e.by})
      if(q.it.s.over&&q.fight?.run?.phase==='drive')for(const t of q.fight.run.targets)if(t.id>=0)landing.add(s.f[t.id])
      if(q.it.s.over){if(q.fight&&['burst','reached'].includes(q.it.s.over.how))fight.bang(q);else finish(q);s.atom.home+=L.hands;q.gone=dt}
    }
    s.seams=s.seams.filter(q=>q.gone<LINGER)
  }
  const look=()=>s.seams.map(q=>({...q.it.look(),teams:q.teams,who:q.it.s.lean.map(l=>({id:l.id,side:l.side})),gone:q.gone,age:s.time-q.born,fight:fight?.look(q)??null}))
  function clear(){landing.clear();for(const q of s.seams){const L=q.it.ledger();if(!q.gone)s.atom.home+=L.flight+L.seam+L.hands}s.seams=[];fight?.clear();for(const f of s.f){f.seam=null;f.draw=null}}

  // A machine player leans as a careful person would: on the beat, easing off before the hands burn.
  // Some offer to end it well, and most of them follow when the other side does.
  function mind(i,m,out,seen){
    const f=s.f[i],q=f.seam
    if(q&&open_(q)){
      if(!q.fight?.run&&f.charge<1e4&&q.it.s.lean.every(l=>!l.on||s.f[l.id].charge<1e4))return {...out,stroke:null,power:null,lean:false} // everyone still on it is dry: nothing left to hold it with, so let go
      const l=entry(q,f),z=q.it.s,mine=l?.side,hot=(l?.heat??0)/HANDS,them=z.lean.some(o=>o.side!==mine&&o.on&&o.tilt>.5&&(!q.fight||w.person(o.id)));f.moods.seen=them?f.moods.seen+1:0
      const lead=!q.fight&&s.time>f.moods.offers||f.moods.follows&&f.moods.seen>30
      return {...out,stroke:null,guard:false,power:null,boost:l?.placed?false:out.boost,move:l?.placed?[0,0,0]:out.move,lean:hot>.75&&!q.fight?.run?.sources.some(a=>a.id===i)?.5:q.fight?fight.leans(q,f,l,w.mild?.(i)):l?.cue>.7?1.7:f.moods.force,tilt:lead?[0,1,0]:null}
    }
    const o=f.target>=0?seen.f[f.target]:null
    if(o?.draw&&!m.sawDraw){m.sawDraw=true;if(f.down<=0&&r()<.8){if(f.charge>=price.beam)return {...out,power:'beam',stroke:null};m.guardUntil=s.time+.4}}else if(!o?.draw)m.sawDraw=false
    if(f.down<=0&&f.charge>3e6&&s.tick%12===i%12&&s.seams.some(q=>can(q,f)&&q.teams.includes(f.side))&&r()<.2)return {...out,power:'beam',stroke:null}
    return out
  }
  return  keep_({draw,hands,cross,caught,step,look,clear,mind,let_go},()=>({set:[w],held:[s,price,FULL,BITE,say,chip,shock,r,drive,landing]}),v_=>{[w]=v_})
}
