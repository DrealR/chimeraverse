// The one move that is theirs. Seven of them (Aster and Ra share the first light), and a throw two friends can do for each other.
// Everybody sees it coming, it costs light, it ends, and there is a plain way to beat it (`beat`).
// Off unless an arena is opened with {owns:[a name for each fighter]}. No page, no clock, no chance of its own: the arena hands in its dice.
// Rule: who may begin, and when it is over (own-rattle, whole numbers). Mass: nothing here. What it looks like is in ownlight.mjs.
import {next} from './own-rattle/laws.mjs'
import {keep} from './kept.mjs'
const {hypot,min,max,sqrt,exp}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=len(a);return l>1e-9?a.map(x=>x/l):[0,0,1]}
export const READY=0,SHOWING=1,DOING=2,RESTING=3
// cost in joules, times in seconds, reach in metres. First guesses, to be moved by play.
export const SAME=Object.freeze({aster:'ra'}) // who has the very gift of somebody else
const ROWS=Object.freeze({
  chai:Object.freeze({name:'Stand in',cost:5e6,shows:.18,does:1.3,rest:3.2,reach:16,tells:'You take half of what lands near you. Then you hit back with it.',beat:'Do not hit her. Take hold of her.'}),
  mei:Object.freeze({name:'Take my step',cost:5e6,shows:.15,does:.25,rest:3,reach:32,tells:'You pull a sister out of trouble. Alone, your wind throws a rival off you.',beat:'Guard, and the wind goes round you.'}),
  ra:Object.freeze({name:'First light',cost:6e6,shows:.42,does:.95,rest:4,reach:70,tells:'Whoever is looking at you cannot guard for a second.',beat:'Guard before it opens, or look away.'}),
  reemy:Object.freeze({name:'Two more of you',cost:8e6,shows:.14,does:2.2,rest:2.4,reach:45,tells:'They step out of you, each with a third of your light, and fight beside you.',beat:'There will be three. Hit two back into light: only the real one has a heartbeat.'}),
  oro:Object.freeze({name:'Take mine',cost:8e6,shows:.14,does:2.2,rest:2.4,reach:45,tells:'Your light goes to a friend. Alone, it goes into your next blow.',beat:'Make that blow miss. Then it is gone.'}),
  deji:Object.freeze({name:'Be the stone',cost:6e6,shows:.32,does:3,rest:4,reach:16,tells:'You eat a piece of the city and turn as hard as it was.',beat:'Half as quick now, and light goes straight in.'}),
  wizard:Object.freeze({name:'Three strings',cost:7e6,shows:.46,does:1.7,rest:4.2,reach:15,tells:'You hold somebody still.',beat:'Stop pulling. Then the strings let go.'})
})
export const OWNS=Object.freeze({...ROWS,...Object.fromEntries(Object.entries(SAME).map(([who,as])=>[who,ROWS[as]]))})
export const THROW=Object.freeze({name:'Throw your friend',cost:9e6,shows:.20,does:.35,rest:2.6,reach:9,tells:'Your friend flies out with the light of both.',beat:'Step out of the way. Nobody thrown can turn.'})
// How much harder than armour each stuff makes them, by its number in law.mjs: brick, glass, steel, wood, stone.
export const HARD=Object.freeze({1:1.7,2:1.25,3:2.1,4:1.35,5:1.9})
export const HALF=.5,SLOW=Object.freeze({chai:.35,deji:.5,bound:.14}),LET=.32,TRUCE=.15
// Law of the throw, from twins.mjs: they run as one, and each throws all who are left. For two: what the thrower is left with, and what the thrown one has. `light` is what each of the two puts in.
export const thrown=(kg,light,run=0)=>{const u=sqrt(2*light)/sqrt(kg);return [run-u,run+u]}
// Law of the wind: whole at her hand, nothing at `reach`. A guard lets a fifth of it through.
export const wind=(far,reach,guarded)=>far>=reach?0:(1-far/reach)*(guarded?.2:1)
// Law of the debt: what Chai took comes back in one blow, never more than half again.
export const owed=took=>.10+.40*(1-exp(-max(0,took)/5e5))

// Law of the one who stands alone: against this many for each of their own, their armour is this much harder, their arm this much stronger, and once they are up they stay up this long.
export const alone=(foes,own=1)=>{const n=foes/own;return n<2.5?null:{tough:n*ALONE.tough,arm:1+n*ALONE.arm,stands:ALONE.stands}}
export const ALONE={tough:.95,arm:.08,stands:1.2}

export function makeOwn({s,kinds,say,chip,letGo,solid,loosen,friends,dice,may=()=>true}){
  const st=s.f.map((f,i)=>({kind:Object.hasOwn(OWNS,kinds[i])?SAME[kinds[i]]??kinds[i]:null,stage:READY,t:0,to:-1,brother:false,asked:false,took:0,gift:1,until:0,used:false,hard:1,stuff:0,bound:-1,still:0,at:null,wait:1+i*.37,seen:0}))
  s.own=st
  const most=f=>Math.max(...s.f.filter(o=>!friends(o,f)).map(o=>s.f.filter(q=>friends(q,o)).length),0),lone=s.f.map(f=>alone(most(f),s.f.filter(o=>friends(o,f)).length));s.f.forEach((f,i)=>{if(lone[i])f.tough=lone[i].tough})
  const move=q=>q.brother?THROW:OWNS[q.kind],doing=(q,k)=>q.stage===DOING&&!q.brother&&q.kind===k,apart=(a,b)=>len(sub(a.x,b.x)),here=o=>!o.out&&!(o.within>=0)
  const mates=f=>s.f.filter(o=>o!==f&&here(o)&&friends(o,f)),rivals=f=>s.f.filter(o=>o!==f&&here(o)&&!friends(o,f)),near=(f,list)=>list.reduce((a,o)=>!a||apart(f,o)<apart(f,a)?o:a,null)
  const rival=f=>f.target>=0&&here(s.f[f.target])&&!friends(s.f[f.target],f)?s.f[f.target]:near(f,rivals(f))
  const brother=f=>{const q=st[f.i];if(q.kind!=='reemy'&&q.kind!=='deji')return null;const o=near(f,mates(f).filter(o=>(st[o.i].kind==='reemy'||st[o.i].kind==='deji')&&st[o.i].kind!==q.kind));return o&&apart(f,o)<=THROW.reach&&!o.hold&&!o.heldBy.length&&rivals(f).length?o:null}
  // The nearest block that could be eaten, looked for along a few lines and always in the same order.
  const food=f=>{const ways=[[0,-1,0],f.face,[f.face[2],0,-f.face[0]],[-f.face[2],0,f.face[0]],[-f.face[0],0,-f.face[2]],[0,1,0]];let best=null;for(const w of ways)for(let k=1.5;k<=(best?best.far:OWNS.deji.reach);k+=1.4){const at=add(f.x,w,k),id=solid(at)&7;if(id&&HARD[id]){if(!best||k<best.far)best={at,id,far:k,way:w};break}}return best}
  // Who it is for. Null when there is nobody and nothing to do it with: then it does not begin, and costs nothing.
  function aim(f,q){
    if(q.brother)return brother(f)
    if(q.kind==='mei'){const M=mates(f).filter(o=>apart(f,o)<120&&(o.heldBy.some(i=>!friends(s.f[i],o))||o.down>0&&rivals(o).some(r=>apart(r,o)<30)));const o=near(f,M);if(o)return o;const r=rival(f);return r&&apart(f,r)<OWNS.mei.reach?r:null}
    if(q.kind==='oro'){const M=mates(f).filter(o=>apart(f,o)<OWNS.oro.reach&&o.charge<f.charge);const o=near(f,M);return o??f}
    if(q.kind==='wizard'){const r=rival(f);return r&&apart(f,r)<=OWNS.wizard.reach?r:null}
    if(q.kind==='deji')return food(f)?f:null
    return f
  }
  const faces=(o,f)=>dot(unit(o.face),unit(sub(f.x,o.x)))>.2
  const clear=(a,b)=>{const d=sub(b,a),l=len(d),n=unit(d);for(let k=2.5;k<l-2.5;k+=1.5)if(solid(add(a,n,k)))return false;return true}
  const push=(o,way,v)=>{o.p=add(o.p,unit(way),o.mass*v)}
  // It has been shown. Now it happens.
  function open(f,q){
    const o=q.to>=0?s.f[q.to]:null
    if(q.brother){const lent=min(o.charge,THROW.cost);o.charge-=lent;s.total.paid+=lent;const [back,out]=thrown((f.mass+o.mass)/2,(THROW.cost+lent)*.8/2),r=rival(f),run=f.v.map((v,k)=>(v+o.v[k])/2),way=r?unit(add(sub(r.x,o.x),r.v,min(1.2,apart(r,o)/max(60,out)))):unit(f.face);f.p=add(run.map(v=>v*f.mass),way,f.mass*back*.6);o.p=add(run.map(v=>v*o.mass),way,o.mass*out);o.flung={by:f.i,until:s.time+1.1};q.way=way;s.total.fling++;return}
    if(q.kind==='chai')f.braced=max(f.braced??0,s.time+OWNS.chai.does) // she stays on her feet
    if(q.kind==='mei'){
      if(o&&friends(o,f)){const keepers=o.heldBy.map(i=>s.f[i]),t=keepers[0]??near(o,rivals(o));for(const k of keepers)if(k.hold)letGo(k.hold,'friend');o.down=0;push(o,t?sub(o.x,t.x):f.face,95);q.way=t?unit(sub(o.x,t.x)):f.face}
      else if(o){const way=unit(sub(o.x,f.x)),k=wind(apart(f,o),OWNS.mei.reach,o.guard>=0);push(o,way,150*k);if(k>.3){o.act=null;o.draw=null}push(f,[way[2],.25,-way[0]],70);q.way=way}
    }
    if(q.kind==='ra'){for(const r of rivals(f))if(apart(f,r)<OWNS.ra.reach&&r.guard<0&&faces(r,f)&&clear(f.x,r.x)){st[r.i].seen=s.time+OWNS.ra.does;r.guardWait=max(r.guardWait,OWNS.ra.does);say('own',r.x,{by:f.i,to:r.i,kind:'ra',part:'caught'})}
      for(const m of mates(f))if(apart(f,m)<OWNS.ra.reach)m.charge=max(m.charge,min(m.cap??4e7,m.charge+1.2e6))} // it lights the way home for the others
    if(q.kind==='oro'){if(o&&o!==f){const had=o.charge;o.charge=max(had,min(o.cap??4e7,had+7e6))}else{q.gift=1.45;q.until=s.time+OWNS.oro.does;q.used=false}}
    if(q.kind==='deji'){const b=food(f);if(b){q.hard=HARD[b.id];q.stuff=b.id;q.at=b.at;loosen(b.at,b.way.map(v=>-v*22))}else{q.hard=1;q.stuff=0}}
    if(q.kind==='wizard'&&o){if(o.guard>=0||apart(f,o)>OWNS.wizard.reach*1.25)return false;const w=st[o.i];w.bound=f.i;w.still=0;o.act=null}
    return true
  }
  function close(f,q,why){
    if(q.kind==='chai'&&!q.brother&&q.stage===DOING&&q.took>0){q.gift=1+owed(q.took);q.until=s.time+1.6;q.used=false}
    if(q.kind==='wizard')for(const w of st)if(w.bound===f.i)w.bound=-1
    q.hard=1;say('own',f.x,{by:f.i,kind:q.brother?'throw':q.kind,part:'over',why})
  }
  let sharing=false
  keep(st,()=>({set:[sharing],held:[dice]}),v=>{[sharing]=v}) // the dice go back with the fight, or a machine would choose differently the second time
  const law={st,
    // Machines ask for theirs when it would do some good, and not every time. `machine(f)` says whose hands are a machine's.
    hands(u,machine){
      for(const f of s.f){const q=st[f.i];if(!machine(f)||!here(f))continue
        if(q.bound>=0&&q.still>=0&&s.time-q.since>.5)u[f.i]={...u[f.i],move:[0,0,0],boost:false,stroke:null,power:null} // it takes them half a second to think of letting go
        if(!q.kind||q.stage!==READY||s.time<q.wait||f.down>0||f.heldBy.length)continue
        if(!may(f.i)&&!(q.kind==='chai'||(q.kind==='mei'||q.kind==='oro')&&mates(f).length))continue // not their turn: only what helps a friend
        q.wait=s.time+.45+.5*dice();const r=rival(f);if(!r||f.charge<OWNS[q.kind].cost*1.3)continue
        const far=apart(f,r),b=brother(f),hot=r.act?.live,yes=b?far>18&&far<100&&f.charge>THROW.cost*1.2:q.kind==='chai'?hot&&(far<30||mates(f).some(m=>apart(m,f)<OWNS.chai.reach&&apart(r,m)<30)):q.kind==='mei'?mates(f).some(m=>m.heldBy.length&&apart(f,m)<120)||hot&&far<20:q.kind==='ra'?far>8&&far<OWNS.ra.reach-4&&r.guard<0&&faces(r,f):q.kind==='oro'?mates(f).some(m=>m.charge<6e6&&apart(f,m)<OWNS.oro.reach)||far<35&&!r.guardWait:q.kind==='deji'?far<45:far<OWNS.wizard.reach&&r.guard<0
        if(yes&&dice()<.55)u[f.i]={...u[f.i],own:true}
      }
    },
    step(dt,u){
      if(s.phase!=='fight'){for(const f of s.f){const q=st[f.i];if(q.stage!==READY)close(f,q,'round');Object.assign(q,{stage:READY,t:0,took:0,gift:1,bound:-1,brother:false})}return}
      for(const f of s.f)if(lone[f.i]){const q=st[f.i];if(q.fell&&f.down<=0)f.braced=max(f.braced??0,s.time+lone[f.i].stands);q.fell=f.down>0}
      for(const f of s.f){const q=st[f.i];if(!q.kind)continue
        const ask=u[f.i]?.own===true,press=ask&&!q.asked;q.asked=ask;q.t+=dt
        const M=move(q),free=here(f)&&f.down<=0&&!f.heldBy.length&&q.bound<0,long=q.stage===SHOWING?M.shows:q.stage===DOING?M.does:M.rest
        let to=null;if(q.stage===READY&&press&&free){q.brother=!!brother(f);to=aim(f,q);if(!to)say('own',f.x,{by:f.i,kind:q.brother?'throw':q.kind,part:'nobody'})}
        const N=move(q),hurt=q.stage===SHOWING&&q.kind==='ra'&&f.down>0||q.lost===true,facts=(q.t>=long?1:0)|(press&&to?2:0)|(f.charge>=N.cost?4:0)|(free?8:0)|(hurt?16:0),now=next(q.stage,facts);q.lost=false
        if(q.stage===READY&&press&&to&&!(facts&4))say('own',f.x,{by:f.i,kind:q.kind,part:'poor'})
        if(now===q.stage)continue
        if(now===SHOWING){f.charge-=N.cost;s.total.paid+=N.cost;q.to=to.i;q.took=0;say('own',f.x,{by:f.i,to:to.i,kind:q.brother?'throw':q.kind,part:'shows'})}
        if(now===DOING){const o=s.f[q.to];if(q.to>=0&&(!here(o)||q.brother&&apart(f,o)>THROW.reach*1.6)||open(f,q)===false){q.stage=RESTING;q.t=0;say('own',f.x,{by:f.i,to:q.to,kind:q.brother?'throw':q.kind,part:'stopped'});continue}say('own',f.x,{by:f.i,to:q.to,kind:q.brother?'throw':q.kind,part:'does',...(q.stuff&&q.kind==='deji'?{mat:q.stuff}:null)})}
        if(now===RESTING)close(f,q,free&&!hurt?'done':'broken')
        if(now===READY)q.brother=false
        q.stage=now;q.t=0
      }
      for(const f of s.f){const q=st[f.i]
        if(q.gift>1){if(f.act?.kind==='strike')q.used=true;else if(q.used||s.time>q.until){q.gift=1;q.used=false}} // one blow, whether it lands or not
        if(q.bound>=0){const w=s.f[q.bound],Q=st[q.bound];if(!q.since||q.since<0)q.since=s.time
          if(!doing(Q,'wizard')||!here(w)){q.bound=-1}
          else{const m=len(u[f.i]?.move??[0,0,0]);q.still=m<TRUCE&&!u[f.i]?.boost?q.still+dt:0
            if(q.still>LET){q.bound=-1;Q.lost=true;say('own',f.x,{by:q.bound,to:f.i,kind:'wizard',part:'let go'})}
            else{const at=add(w.x,w.face,6),d=sub(at,f.x);f.p=add(f.p.map(v=>v*exp(-dt*2.4)),unit(d),f.mass*min(120,len(d)*16)*dt)}}}
        if(q.bound<0)q.since=-1
      }
    },
    // What a blow becomes on its way to somebody. Half of it goes to Chai when she stands in, and stone keeps out everything but light.
    takes(f,energy,from,by,way){
      if(sharing||!(energy>0))return energy
      const q=st[f.i];let e=energy;if(doing(q,'deji')&&way!=='light')e/=q.hard
      if(doing(q,'chai')){q.took+=e;return e*HALF}
      if(by>=0&&!friends(s.f[by],f))for(const c of s.f){const k=st[c.i];if(c===f||!doing(k,'chai')||!here(c)||!friends(c,f)||apart(c,f)>OWNS.chai.reach)continue
        const give=e*HALF;e-=give;k.took+=give;sharing=true;chip(c,give,from,by,way);sharing=false;say('own',c.x,{by:c.i,to:f.i,kind:'chai',part:'took'});break}
      return e
    },
    force:f=>(lone[f.i]?.arm??1)*st[f.i].gift*(doing(st[f.i],'deji')&&st[f.i].hard>1?1.2:1),
    pull:f=>{const q=st[f.i];return (doing(q,'chai')?SLOW.chai:doing(q,'deji')?SLOW.deji:1)*(q.bound>=0?SLOW.bound:1)},
    // What a page may say about it: the name, whether it can be done now, and if not, why.
    look(i){const q=st[i],f=s.f[i];if(!q?.kind)return null;const b=q.stage===READY?!!brother(f):q.brother,M=b?THROW:OWNS[q.kind];return {kind:q.kind,brother:b,name:M.name,cost:M.cost,stage:q.stage,share:q.stage===RESTING?min(1,q.t/M.rest):q.stage===READY?min(1,f.charge/M.cost):1,ready:q.stage===READY&&f.charge>=M.cost,poor:q.stage===READY&&f.charge<M.cost,bound:q.bound>=0,gift:q.gift>1,seen:q.seen>s.time}},
    print(mix,h){for(const q of st)for(const v of [q.stage,q.t*1e3,q.took,q.gift*1e3,q.bound,q.hard*100])h=mix(h,Math.round(v));return h},
    clear(){for(const q of st)Object.assign(q,{stage:READY,t:0,took:0,gift:1,used:false,bound:-1,still:0,since:-1,hard:1,brother:false,asked:false,lost:false})}
  }
  return law
}
