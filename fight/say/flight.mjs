// The street is the clock. All changing state is on s.say, so the time room
// can put a word back between two mouths, including its unspent light.
import {body,velocity,laws,energyOf} from '../clash.mjs'
import {sizeOf} from '../size.mjs'
import {encounters,answer,here,live,pane} from './crossing.mjs'
import {CELL,X,Z} from '../city.mjs'
import {materialOf} from '../law.mjs'
import {turnAt,pullAt,clockAt} from '../well.law.mjs'
import {into,feeds} from '../beam/flight.law.mjs'
import {Same as M} from '../same.mjs'
import {spoken} from './words.mjs'
import {dimmed} from '../sea.mjs'
import {care} from './care.mjs'
import {gap,side,reach,stride,direction,landsOn,gentle,edge,grip,remaining,returnAim,gust,HOLD} from './paths.mjs'
import {add,sub,len,unit,mouth,price,recoil,impulse,shape,thinning,coupling,meeting,steam} from './law.mjs'

const {min,max,sqrt,floor,round,exp}=M
export const LIMIT=16,INTERVAL=.36
const updraft=q=>q.form.root==='wind'&&q.form.verb==='hold'
const passing=q=>q.form.verb==='push'||q.form.verb==='split'||q.form.verb==='call'
const freeVoice=f=>!f.out&&!(f.within>=0)&&f.down<=0&&!f.step&&!f.seam&&!f.heldBy.length
const blank=()=>({air:[],traces:[],voices:[],sips:[],next:0,serial:0,paid:0,work:0,heat:0,given:0})

export function makeSpeech({s,say,solid,pals,chip,free,REACH,pace,water}){
  const tell=(q,part,more={})=>say('word',q.x,{part,by:q.by,origin:q.origin,key:q.form.key,energy:q.energy,...more})
  const tend=care({s,solid,spend,tell,trace})
  const meet=encounters({s,pals,solid,REACH,cross,hit,wall})
  // Every withdrawal goes to exactly one of motion/fracture, a gift, or heat.
  function spend(q,n,work=0,given=0){
    const cost=min(q.energy,max(0,n)),heat=max(0,cost-work-given)
    const book=s.say
    book.work+=work
    book.given+=given
    book.heat+=heat
    s.total.heat+=heat
    q.energy-=cost
    q.mass=q.kg*q.energy
    if(q.energy>0)q.radius=reach(q)
  }
  function move(f,q,n,kick){
    f.p=kick.p
    f.v=velocity(f)
    s.total.heat+=kick.lost // motion the body brought, separate from the light of the word
    spend(q,n,kick.work)
  }
  function trace(q,kind,at=q.x){
    const list=s.say.traces
    if(list.length>=24)return
    list.push({kind,at,dir:q.dir,age:0,life:kind==='steam'?.88:.34,r:edge(q),root:q.form.root,tail:q.tail})
  }
  function fade(q,kind='fade'){
    trace(q,kind)
    spend(q,q.energy)
  }
  function speak(f,u){
    const form=spoken(u.say)
    if(!form)return
    if(form.tiny)delete form.unknown
    const book=s.say??=blank(),i=f.i,voice=book.voices[i]??={last:null,pairs:[]}
    const cost=price(f,form)
    const why=!cost?'empty':s.phase!=='fight'||s.lift||!freeVoice(f)?'busy':
      voice.last&&s.time-voice.last.time<INTERVAL?'soon':book.air.length>=LIMIT?'full':null
    if(why){say('word',f.x,{part:'refuse',by:i,why,tiny:!!form.tiny});return}
    const thin=voice.last=thinning(voice.last,form,s.time)
    const pair=form.second?form.root+' '+form.second:form.saidVerb?form.root+' '+form.verb:null
    const fresh=!!pair&&!voice.pairs.includes(pair)
    if(fresh)voice.pairs.push(pair)
    // Between fights the listener may have turned away to wander. Only
    // when there is no focus, aim a requested answer at the caller's
    // position now. A straight word cannot follow them round a corner.
    const x=mouth(f),focus=s.f[u.target??f.target]
    const o=focus??(s.climb?.mood==='calm'&&!u.act?s.f[u.mate]:null)
    const dir=Array.isArray(u.aim)?u.aim:here(o)?unit(sub(o.x,x)):f.face
    const energy=cost*.94*thin.keep,plan=shape(form,energy)
    const q={...plan,duration:plan.life,reply:!!u.reply,by:i,origin:i,id:++book.serial,x,prev:x,dir,form,age:0,travel:0,heldBy:-1,turns:0,
      fresh,initial:energy,energy:cost,kg:plan.mass/energy,width:plan.radius,tail:[x],point:s.time}
    f.charge-=cost
    s.total.paid+=cost
    book.paid+=cost
    move(f,q,cost-energy,recoil(f,dir,cost))
    book.air.push(q)
    tell(q,'speak',{energy:cost,fresh,echo:thin.repeats>0,tiny:!!form.tiny,pair})
  }
  function fork(q){
    const book=s.say,n=min(q.count,LIMIT-book.air.length+1)
    q.count=1
    if(n<2)return
    const d=q.dir,right=side(d)
    q.energy/=n;q.mass/=n;q.initial/=n
    q.fanned=q.age;q.whole=q.radius
    q.width/=sqrt(n);q.radius/=sqrt(n)
    for(let k=1;k<n;k++){
      const v=(k%2?1:-1)*Math.ceil(k/2)*q.span
      book.air.push({...q,id:++book.serial,dir:unit(add(d,right,v)),prev:q.x,tail:[q.x],branch:true})
    }
    tell(q,'split',{count:n})
  }
  function turn(q,f,u,part){
    const back=s.f[q.by]
    q.dir=returnAim(q,u,s.f)
    q.intent=null
    q.squeezed=part==='throw'?grip(q):0
    q.by=f.i;q.turns++;q.heldBy=-1;q.travel=0;q.returning=false;q.thread=null
    q.life=q.age+q.duration;q.turned=s.tick;q.hand=null;q.released=q.age
    spend(q,q.energy*(1-laws.spring(0)*.8))
    tell(q,part,{to:back.i})
  }
  // Fading light cannot be recovered with a last-instant catch or throw.
  function dying(q,left,dt){
    if(left>=.28)return false
    spend(q,q.energy*(1-remaining(left)/remaining(left+dt)))
    return q.energy<1
  }
  function trail(q){
    if(s.time-q.point>.023){
      q.point=s.time;q.tail.push(q.x)
      if(q.tail.length>12)q.tail.shift()
    }
  }
  function caught(q,dt,u){
    const f=s.f[q.heldBy],w=u[f.i]
    q.hold+=dt
    if(!freeVoice(f)||q.hold>=HOLD||w.say==='no'||q.turns>=3||
       gap(f.x,q.x)>12*sizeOf(f)||dying(q,HOLD-q.hold,dt)){
      tell(q,'let',{by:f.i});fade(q);return
    }
    // Rest the actual word above the guard, clear of the brow in a
    // following camera. Under a roof use just the room above the hands.
    const K=sizeOf(f),up=[0,1,0],hand=q.hand=add(add(f.x,f.face,1.48*K),up,.52*K)
    const high=add(hand,up,1.46*K),roof=pane(hand,high,solid)
    const rest=roof?add(hand,up,max(0,1.46*roof.t-.08)*K):high
    if(pane(q.x,hand,solid)||pane(q.x,rest,solid)){tell(q,'let',{by:f.i});fade(q);return}
    q.x=add(q.x,sub(rest,q.x),1-exp(-dt*18))
    trail(q)
    q.intent=returnAim(q,w,s.f)
    spend(q,q.energy*(1-exp(-dt*.45)))
    if(f.guard<0)turn(q,f,w,'throw')
  }
  function hit(q,f,u,dt){
    if(live(f)&&freeVoice(f)&&q.turns<3){turn(q,f,u,'bat');return}
    if(f.guard>=0){
      if(u.say!=='no'&&freeVoice(f)&&q.turns<3&&!s.say.air.some(t=>t.heldBy===f.i)){
        q.heldBy=f.i;q.hold=0;q.intent=returnAim(q,u,s.f)
        spend(q,q.energy*(f.guard<=.1?.06:.23))
        tell(q,'catch',{by:f.i,to:q.by})
      }else{tell(q,'block',{to:f.i});fade(q)}
      return
    }
    const {verb,root}=q.form
    if(gentle(verb))return
    const energy=q.energy,J=landsOn(q,f)
    if(verb==='hold'){
      const toward=add(sub(q.x,f.x),f.v,-.19)
      const cost=min(energy,q.initial*dt*.76)
      if(q.bound!==f.i){q.bound=f.i;tell(q,'hold',{to:f.i})}
      q.travel=q.range
      if(len(toward)>1e-4)move(f,q,cost,impulse(f,unit(toward),cost*J/energy,len(toward)*f.mass*dt*90))
      return
    }
    if(root==='time'){
      const pause=laws.hold(J),speaker=s.f[q.by]
      f.pause=max(f.pause,pause);speaker.pause=max(speaker.pause,pause)
    }
    const bite=min(J*(root==='fire'?.13:.045),1.1e5)
    const way=q.form.root==='thread'?'cut':q.form.root==='light'?'light':'push'
    const chips=bite>=1000?chip(f,bite,q.x,q.by,way):0
    spend(q,bite,chips?bite:0)
    move(f,q,q.energy,impulse(f,direction(q,f),min(J*(root==='fire'?.32:.8),q.energy)))
    tell(q,'hit',{to:f.i,energy,chips})
    trace(q,'hit')
  }
  // A crack costs six faces. Its piece keeps the mass of a pane and only
  // the motion the word can still buy after opening those faces.
  function wall(q,id){
    const m=materialOf(id&7),mass=m.density*CELL*CELL*.02
    const E=q.energy,cost=6*CELL*CELL*m.toughness
    const J=E*coupling(q,['','ice','wood','wood','metal','metal','stone','ice'][id&7])
    let work=0
    if(J>cost&&!q.form.tiny&&!gentle(q.form.verb)&&s.climb?.mood!=='calm'){
      const v=q.dir.map(c=>c*min(35,sqrt((J-cost)/mass)))
      const [x,y,z]=q.x.map(a=>floor(a/CELL))
      if(free(x+X/2,y,z+Z/2,v))work=cost+energyOf(body({mass,v}))
    }
    tell(q,'wall',{energy:E,mat:id&7,opened:work>0})
    trace(q,'wall')
    spend(q,E,work)
  }
  function fly(q,dt,u){
    q.prev=q.x
    const slow=pace?pace(q.x):clockAt(s.wells,q.x,s.time)
    dt*=slow
    q.age+=dt
    if(q.heldBy>=0){caught(q,dt,u);return}
    if(q.age>=q.life||q.energy<1||dying(q,q.life-q.age,dt)){fade(q);return}
    if(q.count>1&&q.age>=(q.form.verb==='split'?.25:.15))fork(q)
    q.radius=reach(q)
    const stitch=tend(q,dt,u)
    if(!q.energy)return
    if(s.wells.length){
      const h=into(q.x,s.wells,s.time)
      if(h){feeds(h,q.energy);tell(q,'well');spend(q,q.energy,0,q.energy);trace(q,'well');return}
      const d=turnAt(s.wells,q.x,q.dir,dt*q.speed,s.time)
      q.dir=unit(add(d,pullAt(s.wells,q.x,s.time),dt/q.speed))
    }
    // The light in a breath opens gradually at the mouth, then coasts.
    const distance=stride(q,dt)
    q.travel+=distance
    q.x=stitch?add(q.x,sub(stitch,q.x),min(1,(distance+dt*40)/max(.001,gap(stitch,q.x)))):add(q.x,q.dir,distance)
    if(water()?.deep(q.x)){
      if(q.form.root==='fire'){
        const m=steam(q.energy*.82,Infinity)
        tell(q,'steam',{energy:m.joules,kilos:m.kilos})
        fade(q,'steam');return
      }
      if(q.form.root==='light')spend(q,q.energy*(1-dimmed(distance)))
    }
    trail(q)
  }
  const opposite=q=>({to:q.by,otherOrigin:q.origin,otherKey:q.form.key})
  function bend(wind,q,at,dt){
    if(q.bentAt===s.tick)return
    const slow=pace?pace(at):clockAt(s.wells,at,s.time)
    const change=gust(wind,q,dt*slow)
    if(!change)return
    // The swept line up to this contact is already spoken for. From the
    // next step on the tail records the turn. One notice per passage.
    if(q.bentAt!==s.tick-1||q.bentBy!==wind.id)tell(wind,'bend',opposite(q))
    q.dir=change.dir;q.bentAt=s.tick;q.bentBy=wind.id
    spend(wind,change.cost)
  }
  function cross(a,b,at,dt){
    if(updraft(a)&&passing(b))return bend(a,b,at,dt)
    if(updraft(b)&&passing(a))return bend(b,a,at,dt)
    const m=meeting(a,b)
    if(m.steam)tell(a,'steam',{...opposite(b),energy:m.joules,kilos:m.kilos})
    else tell(a,'cross',{...opposite(b),energy:m.a+m.b})
    trace(a,m.steam?'steam':'cross',at)
    spend(a,m.a);spend(b,m.b)
  }
  // A veil spends its own light to remove the same amount of a beam.
  // A bright beam can come out the other side, dimmer and lighter.
  function beam(b,p){
    for(const q of s.say.air){
      if(q.form.verb!=='hide'||q.heldBy>=0||q.by===b.by||pals(q.by,b.by)||!b.energy||gap(p,q.x)>edge(q)||pane(p,q.x,solid))continue
      const light=b.left??(b.paid??b.energy)
      if(light<=0)continue
      const loss=min(light,q.energy),left=1-loss/light
      b.energy*=left;b.big=(b.big??1)*left
      if(b.paid)b.paid=max(0,b.paid-loss)
      if(b.left!=null)b.left=max(0,b.left-loss)
      if(b.homePaid!=null)b.homePaid*=left
      tell(q,'hide',{to:b.by,energy:loss})
      trace(q,'hide',p);spend(q,loss);s.total.heat+=loss
      if(!q.energy)s.say.air.splice(s.say.air.indexOf(q),1)
      return b.energy<=0
    }
    return false
  }
  function clear(){
    const book=s.say
    if(!book)return
    for(const q of book.air)spend(q,q.energy)
    book.air.length=book.traces.length=0
  }
  return {
    clear,beam,hands:(u,machine)=>answer(s,u,machine,solid,pals),
    print(mix,h){
      const book=s.say
      if(!book?.serial)return h
      const number=n=>{h=mix(h,round(n*1e4))}
      const word=w=>{for(const c of w)h=mix(h,c.charCodeAt(0))}
      number(book.serial);number(book.next)
      for(let i=0;i<s.f.length;i++){
        const v=book.voices[i],sip=book.sips[i]
        if(v?.last){
          number(i);word(v.last.key);number(v.last.time);number(v.last.repeats)
          for(const key of v.pairs)word(key)
        }
        if(sip){number(i);number(sip.at);number(sip.left)}
      }
      for(const q of book.air){
        for(const k of [q.by,q.origin,q.id,q.bentBy??0,q.bentAt??0,q.heldBy,q.hold??0,q.turns,q.travel,q.energy,q.initial,
          q.age,q.life,q.count,+q.reply,q.warned??-1,q.released??0,q.squeezed??0,+!!q.branch,q.fanned??0,...q.x,...q.dir])number(k)
        word(q.form.key)
      }
      return h
    },
    step(dt,u){
      const book=s.say
      if(book?.traces.length)book.traces=book.traces.filter(r=>(r.age+=dt)<r.life)
      if(book?.air.length){
        if(s.phase!=='fight'||s.lift){clear();return}
        const air=book.air
        for(let n=air.length,i=0;i<n;i++){
          const q=air[i]
          if(q.heldBy<0&&u[q.by].say==='no'){tell(q,'let');fade(q)}
          else fly(q,dt,u)
        }
        meet(air,u,dt)
        book.air=air.filter(q=>q.energy>0)
      }
      // The first opening after a full street goes to the next seat.
      const start=s.say?.next??0
      for(let k=0;k<u.length;k++){
        const i=(start+k)%u.length
        if(!u[i].say)continue
        const room=(s.say?.air.length??0)<LIMIT
        speak(s.f[i],u[i])
        if(room&&s.say?.air.length===LIMIT)s.say.next=(i+1)%u.length
      }
    }
  }
}
