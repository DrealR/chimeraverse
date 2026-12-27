import {keep as keep_} from './kept.mjs'
// Sabers that fall, hands that come off, and the pull that brings both back.
//
// Rule: a saber out of the hand is a body like any other: it has mass, momentum and spin, it falls, bounces and comes to rest.
//       It is never gone. It is lit while it moves and dark once it lies still.
// Rule: a hand holds as much as it can. Tired, hurt or in the middle of a swing it holds less; a guard holds more. A push that
//       beats the grip takes the saber out of the hand, and the more it beats it by, the further the saber goes.
// Rule: who calls a saber pulls on it with a real force. It is paid from their light, and it pulls just as hard on them. The
//       nearer and the fresher one pulls harder, so two who call the same one can both see who is winning.
// Rule: a lit saber through a bare wrist takes the hand, and what the hand held. It can be called back and joined again.
//       What cuts what is not decided here: that is powers/sabers.mjs.
// A choice, not nature: how much a hand holds (HOLDS), how hard a call pulls (PULL), what it costs (KEEP, JOIN), and whose saber may be called (right).
// Mass: 8 kg for a saber and 6 for a hand. They are taken from the body they leave and given to the body they reach.
import {cut} from './sabers.mjs'
import {body,velocity,energyOf} from './clash.mjs'
import {hypot} from './same.mjs'
const {min,max,abs,sqrt}=Math
export const HILT=8,FIST=6,FALL=16,DRAG=.02,BOUNCE=.42,RUB=.72,LIE=.16 // kg, kg, m/s², 1/m, and how high above the ground a hilt lies
export const HOLDS=720,FELT=3.2,MEET=1.25,FRESH=4 // N s a whole and rested hand holds, N s it feels for each m/s of a blade, how much harder two blades that meet push than one that lands, s it holds tighter after getting one back
export const PULL=2000,FAR=200,NEARER=70,LONG=1.1,RUSH=170,KEEP=2.2e6,TAKE=3,CATCH=2.6,HOME=1.7 // N, m, m, s, m/s, J/s, m, m, s: longer than this nobody waits for what is theirs, however fast they travel
export const SAW=.75,SLOWLY=.4 // s it goes slower once somebody lost what they held, and how much slower
export const JOIN=3.5e6,WELD=.7,WRIST=.02 // J and s to join a hand again, m² of a wrist
export const FOREARM=15,LATE=.16 // plates on one forearm, and how often a body that was hit had its sword arm in the way
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>sqrt(dot(a,a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]},clamp=(v,a,b)=>max(a,min(b,v))
// The one dial for whose saber this is: 1 is a full pull, 0 is none at all. Today everybody is equal.
export const right=(f,thing,s)=>1
// How much one hand holds, N s. full: joules of a full charge. plates: the share of the armour still on.
export function grip({charge,full,plates=1,guard=false,swing=false,down=false,both=true,fresh=false}){
  return HOLDS*(.6+.4*clamp(charge/full,0,1))*(.7+.3*clamp(plates,0,1))*(guard?1.7:1)*(swing?.85:1)*(down?.8:1)*(both?1:.65)*(fresh?1.5:1)
}
// The speed a push gives a saber, m/s, or 0 while the hand holds.
export const knocked=(push,holds)=>push>holds?min(46,13+(push-holds)/HILT):0
// How hard somebody can pull on something that far away, N.
export const strength=({charge,full,far,right:k=1})=>PULL*clamp(k,0,1)*(.45+.55*clamp(charge/full,0,1))/(1+(far/90)*(far/90))
// Two hands and what is in them. 0 is the hand that swings, 1 is the hand that grabs.
export const palm=(f,h=0)=>add(add(add(f.x,cross([0,1,0],f.face),h?-.95:.95),f.face,.9),[0,1,0],.25)
export function drops({s,r,full=4e7,wrists=[118,130],lights,solid=()=>0,open=()=>false,say=()=>{},whole=()=>1,near=18}){
  const N=s.f.length,things=[],T=s.arms={things,out:0,back:0,taken:0,cut:0,joined:0,paid:0,heat:0,given:0}
  const colour=i=>lights?.[i]??(i%2?[.94,.45,.29]:[.37,.83,.81])
  for(let i=0;i<N;i++)things.push({kind:'saber',n:i,owner:i,by:i,hand:0,mass:HILT,light:colour(i)})
  for(let i=0;i<N;i++)for(const h of [0,1])things.push({kind:'hand',n:N+2*i+h,owner:i,by:i,hand:h,side:h,mass:FIST})
  for(const t of things)Object.assign(t,{x:[0,0,0],v:[0,0,0],d:[0,0,1],w:[0,0,0],rest:false,lit:false,age:0,from:t.owner,pulled:[],climb:0,rang:-9,still:0,near:0})
  for(const f of s.f)f.arms={lost:[false,false],holds:[f.i,-1],calls:-1,weld:0,fresh:-9,hurt:-99,wrist:wrists[f.i%wrists.length],strained:-9,struck:-1}
  const handOf=(i,h)=>things[N+2*i+h],loose=t=>t.by<0,armed=f=>f.arms.holds[0]>=0||f.arms.holds[1]>=0
  // The hand a new saber would go to, or -1.
  const free=f=>!f.arms.lost[0]&&f.arms.holds[0]<0?0:!f.arms.lost[1]&&f.arms.holds[1]<0?1:-1
  const holds=(f,h=f.arms.holds[0]>=0?0:1)=>grip({charge:f.charge,full,plates:whole(f),guard:f.guard>=0,swing:!!f.act,down:f.down>0,both:h===0&&!f.arms.lost[1]&&f.arms.holds[1]<0&&!f.hold,fresh:s.time-f.arms.fresh<FRESH})
  // Something leaves a body: at first it goes on just as fast, and then the push moves it. What it gains the body gives.
  function part(t,way,fast,why,by=-1){
    const f=s.f[t.by],h=t.hand,had=energyOf(f),at=t.kind==='hand'?palm(f,t.side):palm(f,h),p0=f.p
    if(t.kind==='saber')f.arms.holds[h]=-1;else f.arms.lost[t.side]=true
    // The hilt leaves with its share of the momentum and the impulse of the blow.
    const p=add(p0.map(q=>q*t.mass/f.mass),way,fast*t.mass),v=velocity({mass:t.mass,p});f.mass-=t.mass;f.p=sub(p0,p);f.v=velocity(f);T.given+=energyOf(f)+energyOf({mass:t.mass,p})-had // the blow, or the arm, gave this much
    const flat=cross([0,1,0],unit(way));Object.assign(t,{by:-1,from:f.i,x:at,v,d:unit(add(f.face,[0,1,0],.6)),w:add(flat.map(q=>q*(7+6*r())),[r()-.5,r()-.5,r()-.5],5),rest:false,lit:t.kind==='saber',age:0,climb:0,still:0,hot:1,pulled:[]});if(solid(t.x))t.x=[...f.x]
    if(s.f.length===2&&why!=='let')s.linger=max(s.linger??0,t.kind==='hand'?SAW*1.3:SAW) // for both of them alike the world goes slower for a moment, so that anybody can see what just happened
    if(t.kind==='saber'){T.out++;say('saber-out',at,{by,to:f.i,saber:t.n,why,speed:fast})}else{T.cut++;f.arms.hurt=s.time;f.arms.weld=0;say('hand-off',at,{by,to:f.i,side:t.side})}
  }
  // A push reaches a hand. tip: how fast the blade was that brought it. The weaker of two full hands gives first.
  function shaken(f,tip,way,why,by=-1){
    if(!armed(f)||!(tip>0)||s.phase!=='fight')return 0
    const h=f.arms.holds[1]>=0?1:0,fast=knocked(tip*FELT,holds(f,h));if(!fast)return 0
    const side=cross([0,1,0],unit(way)),k=r()<.5?-1:1;part(things[f.arms.holds[h]],unit(add(add(way.map(q=>q*.6),side,.55*k),[0,1,0],.75)),fast,why,by);return fast
  }
  // Two blades meet. Both hands feel the same push, and the one that holds less gives way.
  function crossed(a,b,tip,n){
    tip*=MEET;const strain=f=>armed(f)?tip*FELT/holds(f,f.arms.holds[1]>=0?1:0):0,x=strain(a),y=strain(b);if(max(x,y)<=1)return
    if(y>x||y===x&&r()<.5)shaken(b,tip,n,'clash',a.i);else shaken(a,tip,n.map(q=>-q),'clash',b.i)
  }
  // The hand opens because it wants to.
  function open_(f){const h=f.arms.holds[1]>=0?1:0,k=f.arms.holds[h];if(k<0||f.down>0)return false;part(things[k],unit(add(f.face,[0,1,0],.5)),14,'let',f.i);return true}
  // ---- blades and arms
  // The plates that lie on one forearm (0: the hand that swings).
  function plates(f,h){const g=f.armour,x=h?0:6,out=[];for(let y=5;y<=9;y++)for(let z=0;z<3;z++)if(g.get(x,y,z))out.push({x,y,z,id:g.get(x,y,z)});return out}
  // Which arm was out, and so in the way of the blade that landed: the one that swung, the one that reached or called, or the one that came up too late.
  const arm=(f,was)=>was?.kind==='grab'?1:was?0:f.arms.calls>=0?max(0,free(f)):r()<LATE?(armed(f)&&f.arms.holds[0]<0?1:0):-1
  // A blade lands on somebody whose arm is out. First it takes the plates of that forearm, and once they are gone it can take the hand.
  // Returns the plates it took, for the arena to throw about.
  function lands(f,o,was,line,tip){
    const h=arm(o,was),blade=things[f.arms.holds[0]>=0?f.arms.holds[0]:f.arms.holds[1]];if(h<0||!blade||o.arms.lost[h]||s.phase!=='fight')return []
    const on=plates(o,h),many=4+(tip/18|0),off=cut({light:blade.light,body:'metal',area:WRIST}).through?on:on.sort((a,b)=>a.y-b.y||a.z-b.z).slice(0,many);if(on.length>many/2)return off // the armour had all of it
    const c=cut({light:blade.light,body:'flesh',area:WRIST,bears:tip<o.arms.wrist});if(!c.through)return off
    T.heat+=c.cost;const side=cross([0,1,0],unit(line)),k=r()<.5?-1:1,hand=handOf(o.i,h),held=o.arms.holds[h],way=unit(add(add(line.map(q=>q*.6),side,.6*k),[0,1,0],.9))
    if(held>=0)part(things[held],unit(add(way,side,-.9*k)),16+8*r(),'hand',f.i);part(hand,way,11+6*r(),'cut',f.i);return off
  }
  // ---- calling
  const able=f=>f.down<=0&&!f.out&&!f.act&&!f.hold&&!f.heldBy?.length&&!f.draw&&!f.seam&&!(f.within>=0)&&s.phase==='fight'
  const mine=(f,t)=>t.kind==='saber'?free(f)>=0:t.owner===f.i
  const yours=(f,t)=>t.kind==='saber'&&t.owner===f.i // what is yours has no far
  const may=(f,t)=>!!t&&loose(t)&&mine(f,t)&&right(f,t,s)>0&&(yours(f,t)||len(sub(t.x,f.x))<FAR)
  // What a hand would call: what it needs most, then what it faces, then what is nearest.
  function best(f){
    let b=-1,score=1e9;const bare=!armed(f);for(const t of things){if(!may(f,t))continue;const d=sub(t.x,f.x),l=len(d),front=dot(d,f.face)>-.2*l,q=l+(front?0:400)+((t.kind==='saber')===bare?0:1000)-(bare&&yours(f,t)?1e9:0);if(q<score){score=q;b=t.n}}
    return b
  }
  // rides: this one is a person, and what is theirs comes the short way. From further than NEARER, or after LONG behind a wall, it steps closer, as a Super Atom does (climb.mjs, draws).
  const rides=t=>{const f=s.f[t.owner];return t.by<0&&f.arms.calls===t.n&&!!f.arms.went}
  function nearer(f,t){
    const a=f.arms,way=sub(t.x,f.x),l=len(way),late=a.calls===t.n&&s.time-a.since>LONG;if(!late&&l<=NEARER)return
    if(late){a.since=s.time;if(l<8)way[1]+=l}
    t.x=[late?6:NEARER,3].map(m=>add(f.x,unit(way),min(l,m))).find(p=>!solid(p))??[...f.x];t.v=[...f.v];t.rest=false
  }
  function hear(f,x,person=false){ // what this one asked for on this step: true, or the number of a thing
    const a=f.arms,was=a.calls;a.calls=-1
    if(x===null||x===undefined||x===false||!able(f)){a.weld=0;return}
    const k=x===true?was>=0&&may(f,things[was])?was:best(f):may(f,things[x])?x:-1;if(k<0){a.weld=0;return}
    // However it was called, what is theirs comes the short way, and an empty light only makes it slower.
    const own=person&&things[k].owner===f.i;if(own){a.calls=was;nearer(f,things[k]);a.calls=-1;if(s.time-(a.heard??-9)>.3||a.waits!==k){a.waits=k;a.first=s.time}a.heard=s.time}
    if(own&&things[k].kind==='saber'&&s.time-a.first>HOME){const t=things[k],h=free(f);t.x=palm(f,h);t.v=[...f.v];reach(f,t,h);return}
    if(!own&&f.charge<KEEP/60){if(s.time-a.strained>1){a.strained=s.time;say('strain',f.x,{by:f.i,energy:KEEP})}return}
    if(was!==k)a.since=s.time;a.went=!person||things[k].owner!==f.i?null:was===k&&a.went?a.went:[...things[k].v];a.calls=k;f.guard=-1;if(was!==k)say('call',f.x,{by:f.i,thing:k,saber:things[k].kind==='saber'?k:-1})
  }
  const pay=(f,j)=>{const q=min(f.charge,j);f.charge-=q;T.paid+=q}
  // One force, felt by both ends. The light pays for keeping it up and for all the speed it makes.
  function pull(f,t,dt){
    const goal=palm(f,t.kind==='hand'?t.side:max(0,free(f))),d=sub(goal,t.x),l=len(d),own=rides(t)&&t.owner===f.i,ride=own?sub(f.v,f.arms.went):[0,0,0],most=strength({charge:f.charge,full,far:own?0:l,right:right(f,t,s)})
    let want=add(f.v,add(unit(d),[0,1,0],t.climb>0?1.4:0),min(RUSH,own?20+l*8:8+l*3.4));const need=sub(want,add(t.v,ride)).map(q=>q*t.mass/.07);if(!s.aloft)need[1]+=t.mass*FALL
    const n=len(need),J=need.map((q,i)=>q*(n>most?most/n:1)*dt+ride[i]*t.mass),b=body({mass:t.mass,v:t.v}),had=energyOf(f)+energyOf(b)
    b.p=add(b.p,J);t.v=velocity(b);f.p=sub(f.p,J);f.v=velocity(f);if(own)f.arms.went=[...f.v]
    const got=energyOf(f)+energyOf(b)-had;if(got<0)T.heat-=got;pay(f,KEEP*dt+max(0,got));t.pulled.push(f.i);t.rest=false;t.lit=t.kind==='saber';t.still=0
  }
  // Two become one: the momentum adds, and what is left over of the motion is heat.
  function joins(f,t){const q=body({mass:t.mass,v:t.v}),had=energyOf(f)+energyOf(q);f.mass+=t.mass;f.p=add(f.p,q.p);f.v=velocity(f);T.heat+=had-energyOf(f)}
  // It comes to the hand, with all it carries.
  function reach(f,t,h){
    joins(f,t)
    t.by=f.i;t.hand=h;t.rest=false;t.lit=true;t.pulled=[];f.arms.holds[h]=t.n;f.arms.calls=-1;f.arms.fresh=s.time
    const own=t.owner===f.i;own?T.back++:T.taken++;say(own?'saber-back':'saber-taken',palm(f,h),{by:f.i,to:t.owner,saber:t.n,from:t.from})
  }
  function weld(f,t,dt){ // the hand is at the wrist: it takes light and a moment to join it
    const a=f.arms;t.x=palm(f,t.side);t.v=[...f.v];t.d=[...f.face];t.w=[0,0,0];a.weld+=dt;pay(f,JOIN/WELD*dt);t.pulled.push(f.i);t.rest=false
    if(a.weld<WELD)return;joins(f,t);t.by=f.i;a.lost[t.side]=false;a.weld=0;a.calls=-1;T.joined++;say('hand-back',t.x,{by:f.i,side:t.side})
  }
  // ---- falling
  const blocked=p=>p[1]<LIE||!!solid(p)
  function land(t,k,u){
    if(u>5&&s.time-t.rang>.16){t.rang=s.time;say('saber-land',t.x,{thing:t.n,saber:t.kind==='saber'?t.n:-1,speed:u,by:t.from})}
    const nrm=[0,0,0];nrm[k]=t.v[k]>0?-1:1;const e=t.kind==='hand'?.2:BOUNCE;t.v=t.v.map((q,j)=>j===k?(u<2.2?0:-q*e):q*RUB);const roll=cross(nrm,t.v).map(q=>q*1.3);t.w=t.w.map((q,j)=>q*.35+roll[j]*.65)
    if(k!==1)t.climb=.5
  }
  // A restoring force changes momentum. Adding it to speed can give a loose body more than C.
  function restore(t,d,k){
    const b=body(t)
    b.p=add(b.p,d,k*t.mass)
    t.v=velocity(b)
  }
  function fall(t,dt){
    t.age+=dt;t.climb=max(0,t.climb-dt);t.hot=max(0,(t.hot??0)-dt/6)
    if(t.rest){if((s.tick+t.n)%12===0&&!s.aloft&&!blocked(add(t.x,[0,-.5,0]))){t.rest=false;t.lit=t.kind==='saber';t.still=0}else return}
    const own=rides(t),slow=own?1:1/(1+DRAG*len(t.v)*dt);t.v=t.v.map(q=>q*slow);if(!s.aloft)t.v[1]-=FALL*dt;else if(!own)t.v=t.v.map(q=>q*(1-.5*dt))
    for(const w of s.wells??[]){const g=sub(w.at,t.x),l=len(g);t.v=add(t.v,unit(g),900/(1+l*l/90)*dt)}
    // The sea belongs to the town. In the moving sky the boundary follows aloft.at.
    const out=hypot(t.x[0],t.x[2]);if(!s.aloft&&s.climb?.inside?.[t.from]!==false&&out>165&&!own)restore(t,[t.x[0],0,t.x[2]],-(out-165)*dt*4/out) // the sea wind turns it back, as it does a body
    if(s.aloft){const g=sub(t.x,s.aloft.at),l=len(g);if(l>s.aloft.reach)restore(t,g,-(l-s.aloft.reach)*dt*6/l)}
    t.w=t.w.map(q=>q*(1-.12*dt));t.d=unit(add(t.d,cross(t.w,t.d),dt))
    if(!s.aloft&&t.x[1]>=LIE&&solid(t.x)){ // a wall closed over it. It lies there until somebody calls it, and then it burns its way out
      if(!t.pulled.length){t.v=[0,0,0];t.w=[0,0,0];t.rest=true;t.lit=false;return}
      if(s.tick%10===0)open(t.x,t.v);const v=len(t.v),k=v>14?14/v:1;t.v=t.v.map(q=>q*k);t.x=add(t.x,t.v,dt);if(t.x[1]<LIE)t.x[1]=LIE;return
    }
    if(s.aloft){t.x=add(t.x,t.v,dt);return}
    let floor_=false;for(const k of [1,0,2]){const p=[...t.x];p[k]+=t.v[k]*dt;if(blocked(p)){const u=abs(t.v[k]);if(k===1&&t.v[1]<=0){floor_=true;if(p[1]<LIE)t.x[1]=LIE}land(t,k,u)}else t.x=p}
    t.still=floor_&&len(t.v)<1.6?t.still+dt:0
    if(t.still>.2){t.rest=true;t.lit=false;t.v=[0,0,0];t.w=[0,0,0];t.d=unit([t.d[0],0,t.d[2]||1e-3]);say('saber-rest',t.x,{thing:t.n,saber:t.kind==='saber'?t.n:-1})}
  }
  // What can hit it: the wave of a blow, and a body that swings past.
  function hit(t){
    for(const q of s.shocks??[]){const R=343*(s.time-q.born),l=len(sub(t.x,q.at));if(l<R&&l>=R-343/60&&q.energy>2e5&&t.wave!==q){t.wave=q;const u=min(34,sqrt(q.energy/2)*.5/(l+8));if(u>2){t.v=add(t.v,unit(add(sub(t.x,q.at),[0,l*.5+1,0])),u);t.rest=false;t.lit=t.kind==='saber';t.still=0}}}
    for(const f of s.f){if(!f.act?.live||f.act.kind!=='strike'||t.struck===f.act||len(sub(t.x,f.x))>4||t.age<.3)continue;t.struck=f.act;const u=min(40,12+f.act.tip*.12),way=unit(add(add(f.face,[0,1,0],.45),sub(t.x,f.x),.1));t.v=add(t.v,way,u);f.p=add(f.p,way,-u*t.mass);f.v=velocity(f);t.rest=false;t.lit=t.kind==='saber';t.still=0;t.w=add(t.w,cross([0,1,0],way),9);say('saber-land',t.x,{thing:t.n,saber:t.kind==='saber'?t.n:-1,speed:u,by:f.i})}
  }
  function step(dt){
    if(s.phase==='mend')return home(dt)
    for(const t of things)t.pulled=[]
    for(const f of s.f){const k=f.arms.calls;if(k<0)continue;const t=things[k];if(!may(f,t)||!able(f)){f.arms.calls=-1;f.arms.weld=0;continue}
      if(f.charge<=0){f.arms.calls=-1;f.arms.weld=0;continue}
      if(t.kind==='hand'&&(f.arms.weld>0||len(sub(t.x,palm(f,t.side)))<CATCH+len(sub(t.v,f.v))*dt*2))weld(f,t,dt);else pull(f,t,dt)}
    for(const t of things){if(!loose(t))continue;if(t.kind==='hand'&&s.f[t.owner].arms.weld>0){t.age+=dt;continue}hit(t);fall(t,dt)
      if(t.kind!=='saber'||s.phase!=='fight')continue
      // The hand that called it closes on it. An empty-handed one also takes what lies under the hand.
      let to=null,best_=1e9;for(const f of s.f){if(f.out||f.down>0||f.within>=0)continue;const called=t.pulled.includes(f.i),h=free(f);if(h<0||!(right(f,t,s)>0))continue;const l=len(sub(t.x,palm(f,h)));if(l<(called?CATCH+len(sub(t.v,f.v))*dt*1.5:!armed(f)&&t.age>(t.from===f.i?1.2:.4)&&!f.act&&!f.heldBy?.length?TAKE+len(f.v)*dt:0)&&l<best_){best_=l;to=[f,h]}}
      if(to)reach(to[0],t,to[1])}
  }
  // Hand all of it to the same fight in another world. `put` moves a place, `frame` is how fast the new world moves, `late` how much later its clock is.
  function hand(to,{put,frame,late}){
    to.things.forEach((g,k)=>{const t=things[k];Object.assign(g,{by:t.by,hand:t.hand,x:put(t.x),v:t.by<0?add(t.v,frame,-1):[0,0,0],d:[...t.d],w:[...t.w],rest:false,lit:t.kind==='saber',age:t.age,from:t.from,pulled:[],climb:0,rang:-9,still:0,hot:t.hot})})
    s.f.forEach((f,i)=>{const g=to.of(i);g.arms={...f.arms,lost:[...f.arms.lost],holds:[...f.arms.holds],calls:-1,weld:0,fresh:f.arms.fresh+late,hurt:f.arms.hurt+late,strained:-9};g.mass=f.mass})
    Object.assign(to.sums,{out:T.out,back:T.back,taken:T.taken,cut:T.cut,joined:T.joined});for(const t of things)if(t.by!==t.owner||t.kind==='saber'&&t.hand)put_back(t)
  }
  const put_back=t=>{if(t.by>=0){const g=s.f[t.by],w=g.mass;g.arms.holds[t.hand]=-1;g.mass-=t.mass;g.p=g.p.map(q=>q*g.mass/w);t.by=-1}fix(t)}
  // The city mends, and everything goes back to whom it belongs.
  function home(dt){
    for(const f of s.f){f.arms.calls=-1;f.arms.weld=0;for(const h of [0,1]){const k=f.arms.holds[h];if(k>=0&&(k!==f.i||h!==0)){const t=things[k];f.arms.holds[h]=-1;f.mass-=t.mass;f.p=f.p.map(q=>q*f.mass/(f.mass+t.mass));Object.assign(t,{by:-1,x:palm(f,h),v:[0,0,0],rest:false,lit:true,age:0,from:f.i})}}}
    const late=s.time-s.phaseAt>3;for(const t of things){if(!loose(t))continue;const f=s.f[t.owner],h=t.kind==='hand'?t.side:0,goal=palm(f,h),k=5*dt/(1+5*dt);t.x=add(t.x,sub(goal,t.x),k);t.v=[0,0,0];t.lit=t.kind==='saber';t.rest=false;t.d=unit(add(t.d,cross([0,6,0],t.d),dt));t.pulled=[];if(len(sub(goal,t.x))<.5||late)fix(t)}
  }
  function fix(t){const f=s.f[t.owner],was=f.mass;f.mass+=t.mass;f.p=f.p.map(q=>q*f.mass/was);t.by=f.i;t.rest=false;t.lit=true;if(t.kind==='hand')f.arms.lost[t.side]=false;else{t.hand=0;f.arms.holds[0]=t.n}}
  // ---- what a body can do with the hands it has. One hand: shorter, slower, softer. No blade: a fist.
  const one=f=>f.arms.lost[0]||f.arms.lost[1]
  return  keep_({
    things,armed,free,holds,whole,shaken,crossed,lands,hear,step,one,open:open_,best,may,part,right,strength:(f,t)=>strength({charge:f.charge,full,far:len(sub(t.x,f.x)),right:right(f,t,s)}),
    sore:f=>one(f)&&s.time-f.arms.hurt<30,
    blade:f=>armed(f)?one(f)?.86:1:.66,             // of the usual reach
    force:f=>(armed(f)?one(f)?.78:1:.55)*(one(f)&&s.time-f.arms.hurt<6?.85:1), // of the usual speed of the tip
    slow:f=>one(f)?1.3:1,
    grabs:f=>!f.arms.lost[1]&&f.arms.holds[1]<0,    // the hand that grabs has to be there, and empty
    calls:f=>f.arms.calls>=0,
    near,
    done:()=>things.every(t=>t.by===t.owner&&(t.kind==='hand'||t.hand===0)),
    settle(){for(const t of things)if(t.by!==t.owner||t.kind==='saber'&&t.hand!==0)put_back(t);for(const f of s.f){f.arms.calls=-1;f.arms.weld=0}},
    hand,of:i=>s.f[i],sums:T,
    // What the grab button means to somebody right now: a body near enough is grabbed; with nobody near, a hand that is free calls.
    wants(f){const k=best(f);if(k<0||s.f.some(o=>o.side!==f.side&&!o.out&&len(sub(o.x,f.x))<near))return false;const d=sub(things[k].x,f.x);return !armed(f)||dot(d,f.face)>.2*len(d)},
    print(mix,h){for(const t of things)if(t.by<0)for(const v of [...t.x,...t.v])h=mix(h,Math.round(v*1e3));for(const f of s.f)h=mix(h,f.arms.holds[0]*7+f.arms.holds[1]*3+(f.arms.lost[0]?1:0)+(f.arms.lost[1]?2:0));return h},
  },()=>({set:[s,r,full,wrists,lights,solid,open,say,whole,near],held:[N,things,T]}),v_=>{[s,r,full,wrists,lights,solid,open,say,whole,near]=v_})
}
