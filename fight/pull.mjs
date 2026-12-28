// Every world pulls. Near the ground the air carries you and you feel nothing of it. The thinner the air, the more of you is the world's.
//
// Law: a world of mass M pulls whatever is r metres from its middle with GM/r². The same for a body, a Super Atom and a loose plate.
//      It works on momentum, so whoever is fast turns as anybody does, and nobody is pulled past light (C, clash.mjs).
// Law: wings push air. As the air thins, they carry less of you: all up to `thick` of the world's air, nothing from the top on.
// Rule: against a world your light gives you `push` of its pull at the ground, and no more. So you climb out on the speed you bring.
//       Flat, down, round and to the side you are as quick as ever. Turning costs nothing: whoever is fast can always steer out.
// Rule: passing by, your ahead turns with you: whoever keeps the same key held is not fighting the bend. Lean another way and you turn from there; steer along with the bend and you only catch up with it, it is never counted twice.
// Rule: far out the way goes along with you (T.tide), and what goes along is the whole path: the pull runs just as much faster, so the curve stays the same.
// Law: a world is on its way, and so heavy that it never notices what it gives. Passing by, your path is bent, and the push that bent it is momentum the world handed you.
//      It is counted, metre a second for metre a second (`won`), and the way carries you that much faster when you come out (S.way, as on a lap).
//      Your own speed stays your own. Hold against the bend and there is nothing to count. Dip into the air and it is gone.
// Rule: out of it (knocked out) you fall as a stone falls, glow in the air, and come down. A press and you fly again (downed.mjs).
// Mass: the numbers. No clock and no dice in here.
import {C} from './clash.mjs'
import {LAYER} from './layers.mjs'
import {grip} from './drag.mjs'
import {FALL,FAR} from './downed.mjs'
import {FALLS,costs,eases,folded,heat,slows} from './fall.mjs' // hands off you fall, held up you pay, and fast air burns
import {heavyFactor} from './up-always.mjs'
export const PULL=Object.freeze({
  g:90,            // m/s² on the ground of a world whose table says gravity 1. Chosen once; the mass is g·gravity·R², and everything below follows
  thick:.5,        // share of the air's height in which the wings carry all of you
  push:.36,        // share of that ground pull your light gives you against a world, with a boost
  sink:1.5,        // s: in control and slow, you sink at most this many seconds' worth of the pull where you are
  floats:.6,       // the share of you a world may have before a slow boost sinks. Hands off is another matter (fall.mjs)
  fast:250,        // m/s: from here on you fly by your speed: your path is bent, not held
  reach:2.6,       // radii from the middle of a world within which a pass by is counted
  least:60,        // m/s: a pass that gave less than this is none
  most:3000,       // m/s the way can carry from passes, one after the other
  keeps:16,falls:.7,// s: in the open it goes down to a third in this time, and lets go within this when you let go or turn hard
  home:.45,        // 1/s: once you are past, your ahead comes back to where you look at this pace
  hard:.5,         // rad between where you go and where you point: a hard turn
  drag:900,        // m of thick air that take two thirds of a falling body's speed
  glow:[200,560],  // m/s at the top of the air at which a glow begins, and at which it is whole
  has:1,           // m/s²: a world farther off than this does not have you, limp or not
  waits:22         // s: the longest somebody lies limp in one fall
})
const {hypot,min,max,sqrt,exp,acos,atan2,cos,sin,ceil}=Math,P=PULL
const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),clip=v=>max(0,min(1,v)),ease=v=>(v=clip(v),v*v*(3-2*v))
// ------------------------------------------------------------- what follows from the size of a world
export const mass=w=>P.g*(w.gravity??1)*w.R*w.R // G and the mass in one, m³/s²
export const top=w=>w.air*LAYER.out                 // m: where you leave its layer
export const at=(w,h)=>mass(w)/Math.pow((w.R+h),2)          // m/s²
export const escape=(w,h=0)=>sqrt(2*mass(w)/(w.R+h))// m/s, for a stone
export const orbit=(w,h=0)=>sqrt(mass(w)/(w.R+h))
export const carry=(w,h)=>1-ease((h/w.air-P.thick)/(LAYER.out-P.thick)) // how much of you the air takes
export const lifts=w=>P.push*P.g*(w.gravity??1)    // m/s²
export const free=w=>w.R/sqrt(P.push)-w.R          // m: from this height on your light is stronger than the pull
// The speed with which somebody who keeps the boost straight up has to come through the top to be free: what the climb costs, less what the light gives.
export const needs=w=>{const a=w.R+top(w),b=w.R+free(w);return a<b?sqrt(max(0,2*mass(w)*(1/a-1/b)-2*lifts(w)*(b-a))):0}
// All worlds together, at a place among them.
export function pullAt(worlds,x){let g=[0,0,0];for(const w of worlds){const d=sub(w.at,x),l=max(len(d),w.R*.5);g=add(g,d,mass(w)/Math.pow(l,3))}return g}
// What a pull does to somebody who already goes at v: across it is itself, along it less and less toward light.
export const turns=(g,v)=>add(g,v,-dot(g,v)/(C*C))
const beside=n=>{const u=Math.abs(n[1])<.9?[0,1,0]:[1,0,0];return unit(add(u,n,-dot(u,n)))} // some way that is square to n, always the same one
// v turned the way that brings `from` onto `to`, both of length 1. Half a turn has no one way round: it goes round `beside`, and what is left of it the usual way.
export function turned(v,from,to){const c=dot(from,to);if(c<-.9999){const k=beside(from),h=2*dot(k,v);return turned(k.map((q,i)=>q*h-v[i]),from.map(q=>-q),to)}const x=[from[1]*to[2]-from[2]*to[1],from[2]*to[0]-from[0]*to[2],from[0]*to[1]-from[1]*to[0]],k=dot(x,v)/(1+c);return [v[0]*c+x[1]*v[2]-x[2]*v[1]+x[0]*k,v[1]*c+x[2]*v[0]-x[0]*v[2]+x[1]*k,v[2]*c+x[0]*v[1]-x[1]*v[0]+x[2]*k]}
// Your hand goes from `hand` to `now`: what becomes of your ahead. Toward it, you only catch up; what you leaned away before, comes back first (aside, rad).
// Past it, it goes along with your hand. A big turn is many small ones, so one press and a slow look round end at the same place. Half a turn goes round by the side your ahead is on.
const BIT=.05 // rad
function lean(lead,hand,now,aside){
  const c=dot(lead,hand),e=add(lead,hand,-c),l=len(e);if(l<1e-4)return [unit(turned(lead,hand,now)),0]
  const t=e.map(c=>c/l),a=dot(sub(now,hand),t),caught=max(0,min(a-aside,atan2(l,c)));return [unit(turned(lead,hand,unit(add(now,t,-caught)))),max(0,aside-a)]
}
export function follow(lead,hand,now,aside=0){
  const c=max(-1,min(1,dot(hand,now))),all=acos(c),n=ceil(all/BIT);if(n<2)return lean(lead,hand,now,aside)
  let x=add(now,hand,-c);if(len(x)<1e-3){x=add(lead,hand,-dot(lead,hand));if(len(x)<1e-4)x=beside(hand)}x=unit(x)
  let q=lead,w=aside,h=hand;for(let i=1;i<=n;i++){const a=all*i/n,to=i<n?hand.map((c,k)=>c*cos(a)+x[k]*sin(a)):now;[q,w]=lean(q,h,to,w);h=to}
  return [q,w]
}
// The path ahead with nobody steering: how low it goes, how much the pass gives, and where it runs (points: x, y, z and in how many seconds). world: one of the list, x and v among the worlds.
export function ahead(w,x,v,{steps=150,points=0}={}){
  let q=sub(x,w.at),u=[...v],won=0,low=len(q),t=0,when=0;const out=points?[[...x,0]]:null,far=w.R*P.reach,M=mass(w),line=w.R+w.air*LAYER.in
  for(let n=0;n<steps;n++){
    const r=len(q),s=len(u),dt=.035*r/max(s,1),g=q.map(c=>-c*M/Math.pow(r,3)),half=add(u,turns(g,u),dt/2),next=add(q,half,dt),r_=len(next),g_=next.map(c=>-c*M/Math.pow(r_,3));u=add(half,turns(g_,half),dt/2)
    if(r<far){const a=half.map(c=>c/max(len(half),1e-9)),k=dot(g,a);won+=len(add(g,a,-k))*dt}
    q=next;t+=dt;if(r_<low){low=r_;when=t}if(out&&n%max(1,Math.floor(steps/points))===0)out.push([...add(w.at,q),t])
    if(r_<line)return {won:0,low:r_-w.R,when:t,falls:true,points:out}
    if(r_>far&&dot(q,u)>0)break
  }
  return {won,low:low-w.R,when,falls:false,points:out}
}
// What the hands may add to a speed in one step. v, want: m/s. n: up. full: m/s² they push with. air: 0 to 1. light: m/s² against the pull. down: m/s they may sink. k: how much of you is the world's. hold: m/s² that keep you from sinking faster.
export function hands({v,want,to=want,n,full,dt,air,light,sink,k,boost,hold=0}){
  let e=sub(want,v);const l=len(e),most=full*dt;if(l>most)e=e.map(c=>c*most/l)
  const speed=len(v),a=speed>1?v.map(c=>c/speed):null,wl=len(to),d=wl>1?to.map(c=>c/wl):null;let across=[0,0,0]
  if(a){
    let along=dot(e,a);across=add(e,a,-along)
    if(boost&&d&&speed>P.fast){if(along<0&&dot(a,d)>.3){const s=len(across);along=along*(1-k)-k*min(-along,s<speed?speed-sqrt(speed*speed-s*s):speed)}} // out here nothing slows you
    e=add(across,a,along)
  }
  // Hands off, you sink no faster than `sink`. What holds you there is as strong as what pulls, so it does the same where everything runs faster.
  const soft=u=>{const low=min(-sink,dot(want,n)),un=dot(u,n);return !boost&&hold&&un<low?add(u,n,min(low-un,hold*dt)):u}
  const up=dot(e,n);if(!(up>0))return soft(add(v,e))
  const vn=dot(v,n),turn=max(0,dot(across,n))*ease((speed-(boost?15:P.fast*.6))/(boost?45:P.fast*.6)),holds=vn<-sink&&!(boost&&speed>P.fast&&d&&dot(d,n)<.3)?min(up,-sink-vn):0
  return soft(add(v,add(e,n,-max(0,up-(full*air+light)*dt-turn-holds))))
}
// ------------------------------------------------------------- in the open world
const fresh=()=>({way:0,won:0,got:0,told:false,owed:0,v:null,by:-1,lead:null,hand:null,aside:0,low:1/0,hot:0,since:-1,from:0,rose:false,out:false,near:-1,last:0,fold:0,falls:0,pays:0,came:0,tired:false,dive:false,down:0})
export const DROP=Object.freeze({tap:.2,leans:9,grips:.5}) // s: shorter than this is a tap, longer is coming down slowly. m/s2: how much the stick leans a free fall. Who is at grips with somebody does not let go
// All it remembers lies in G[i].pull and in S: way (m/s the way carries), glow (0 to 1), fall (who is falling, and how fast), line (what lies ahead). So a moment can be put back whole.
// This is the same thermometer in free flight and aboard Planet Tour.
// q.h and v are metres and metres per second in the local planet frame.
export function entryHeat(S,i,m,q,v,vn,k,flies_,wet,lit,dt){
  // A high entry stays hot through the dense layer. A low drop starts cold.
  if(-vn>FALLS.comes&&q.h>q.w.air*(FALLS.line+FALLS.soft))m.hot=1
  else if(-vn<FALLS.comes*.5||wet||q.h<8)m.hot=0
  const entry=m.hot?1:ease((v-240)/240),warm=lit&&!wet?entry*heat(q.w,q.h,v,m.hot?1:flies_?Math.pow((1-carry(q.w,q.h)),2):k)/100:0
  if(wet)S.glow[i]=0
  S.glow[i]+=(warm-S.glow[i])*(1-exp(-dt*(warm>S.glow[i]?FALLS.warms:FALLS.cools)));if(S.glow[i]<.002)S.glow[i]=0
}

export function pullOf({s,G,S,T,worlds,home,say,real,steered,velocity}){
  const here=worlds[home],n_=s.f.length;S.glow=s.f.map(()=>0);S.fall=s.f.map(()=>null);S.line=s.f.map(()=>null);S.pulled=s.f.map(()=>0);S.holds=s.f.map(()=>0);S.drops=s.f.map(()=>0);if(!S.way)S.way=s.f.map(()=>0)
  const of=f=>G[f.i].pull??=fresh(),busy=f=>f.within>=0||s.aloft,alive=w=>!(w.R<=0)&&!s.broken?.[worlds.indexOf(w)]
  // Where somebody is, for the pull: which world, which way is up, how high, and how much of them is the world's.
  function place(f){
    if(G[f.i].inside!==false){const h=f.x[1],w=here;return {w,j:home,h,n:[0,1,0],k:alive(w)?1-carry(w,h):0,air:carry(w,h),inside:true}}
    let j=-1,h=1/0;worlds.forEach((w,i)=>{if(!alive(w))return;const l=len(sub(f.x,w.at))-w.R;if(l<h){h=l;j=i}}) // a world that broke has nobody any more
    if(j<0){const d=sub(f.x,here.at),l=len(d)||1;return {w:here,j:home,h:l-here.R,n:d.map(c=>c/l),k:0,air:0,inside:false}}
    const w=worlds[j],d=sub(f.x,w.at),l=len(d)||1,air=carry(w,h)
    return {w,j,h,n:d.map(c=>c/l),k:1-air*(f.down>0||G[f.i].pull?.dive?0:1-ease((len(f.v)-P.fast)/P.fast)),air,inside:false} // coming by from outside, fast, the thin air does not hold you yet
  }
  const fights=f=>{if(S.mood!=='fight')return 0;let g=0;for(const o of s.f)if(o!==f&&o.side!==f.side&&!o.out&&!(o.down>0))g=max(g,grip(true,len(sub(o.x,f.x))));return g} // two who are at each other hold each other up there
  const boosts=u=>!!u?.boost&&len(u.move)>.2,weighs=(q,m)=>q.k+(max(q.k,folded(q.w,q.h))-q.k)*m.fold // how much of you the world has: all of it, once your wings are folded
  // Without a boost: what the air gives is free, what holds you against the pull is light, and hands off you fall.
  function loose(f,u,w_,q,dt,glide,fade){
    const m=of(f),k=weighs(q,m)*(1-fights(f)),off=!(len(u.move)>.2);if(!(k>0)&&!m.falls)return glide(w_)
    const free=off||m.falls>0,w=free?w_:glide(w_,1-k*(1-opens(q)),q.n) // whoever lets go is the world's, and wings that catch a fall catch it with all they have. q.n: up and to the side you push with all you have each
    const r=runs(f),bill=a=>max(0,a) // moving stays free of light
    const v=eases({v:f.v,want:w.want,to:w_.want,n:q.n,full:w.pull,dt,k,g:at(q.w,q.h),all:q.inside?undefined:len(pullAt(worlds.filter(alive),f.x)),r,w:q.w,h:q.h,off,catching:m.falls>0,bill}),z=free?fade(v,!off):null
    return z??{want:v,pull:max(w.pull,len(sub(v,f.v))/dt*1.001),flies:w.flies}
  }
  // Far out the way runs faster than you do, and the pull with it.
  const runs=f=>{const lead=s.f[S.lead],w=f===lead||len(sub(f.x,lead.x))<LAYER.near?max(0,S.tide||0):0,v=len(f.v);return (1+w)*(1+(v>1?(G[f.i].pull?.way??0)/v:0))}
  const inWater=f=>f.sea?.wet>=.5||!!G[f.i].swim||!G[f.i].fly&&!!G[f.i].wet
  const clearFall=(i,m)=>{m.dive=false;m.came=0;m.since=-1;S.fall[i]=null}
  // One tap of down, with the stick let go and nobody at your throat: the sky lets go of you. A second tap, a jump or a boost, and it has you again.
  function lets(f,u,m,dt){
    const i=f.i,mv=u?.move??[0,0,0],g=G[i],down=u?.jobs?.drop||mv[1]<-.5
    const water=inWater(f),flown=g.fly&&!water,free=!f.hold&&!f.heldBy.length&&!(f.down>0)&&!f.out&&s.phase==='fight'
    // A lean can change the direction while the button stays down. Time the whole press.
    const tapped=!down&&m.down>0&&m.down<=DROP.tap&&mv[1]<=.2&&!u?.boost
    if(!down)m.down=0
    else if(!flown||!free||u?.boost||f.step||!steered(i)||!m.down&&hypot(mv[0],mv[2])>=.2)m.down=-1
    else if(m.down>=0)m.down+=dt
    if(m.dive){
      if(f.down>0)m.dive=false // the same fall continues, now without the use of your wings
      else if(!flown||!free){
        if(!flown&&S.fall[i])say('fallen',f.x,{by:i,speed:max(m.came,S.fall[i].speed),from:m.from,seconds:s.time-m.since,world:here.name,ground:!water,feet:!water})
        clearFall(i,m)
      }else if(tapped||u?.boost||u?.jobs?.jump||mv[1]>.2){clearFall(i,m);say('wings',f.x,{by:i,open:true})}
    }else if(tapped&&flown&&free&&steered(i)&&!f.step&&fights(f)<DROP.grips){
      const q=place(f);if(alive(q.w)&&at(q.w,q.h)>P.has){m.dive=true;m.since=-1;m.came=0;say('wings',f.x,{by:i,open:false,high:q.h,world:q.w.name})}
    }
  }
  const opens=q=>ease((q.w.R+q.h-(q.w.R+free(q.w)))/((q.w.R+free(q.w))*.4)) // free of a world, all your push is your own again
  return {
    place,
    // Climbing, the air gives you no more than it does at the ground. Flat it does, as ever.
    thin(f,m,thin){if(!(thin>1))return thin;const q=place(f),l=len(m);if(!(q.k>0)||!(l>.1))return thin;return 1+(thin-1)*(1-max(0,dot(m,q.n)/l)*q.k*(1-opens(q))*(1-fights(f)))},
    // What the hands ask for, as far as air and light can give it.
    wish(f,u,w,dt,glide=w=>w,fade=()=>null){
      // Wings off: what you want is what the fall does with you. Your weight on one side leans it a little.
      const opening=G[f.i].pull?.dive&&(u?.jobs?.jump||u?.jobs?.rise||u?.move?.[1]>.2)
      if(G[f.i].pull?.dive&&!opening&&!busy(f)&&!(f.down>0)){const l=hypot(u.move[0],u.move[2]),k=l>.2?DROP.leans*dt/l*min(1,l):0;return {want:add(f.v,[u.move[0]*k,0,u.move[2]*k]),pull:max(300,DROP.leans*2)}}
      if(busy(f)||f.step||w.pull>=2600||f.act?.live||f.down>0||f.heldBy.length)return w
      const q=place(f);if(!boosts(u))return loose(f,u,w,q,dt,glide,fade);if(!(q.k>0))return glide(w);const k=q.k*(1-fights(f));if(!(k>0))return glide(w)
      const m=of(f),l=len(u.move);let want=w.want
      if(m.lead&&l>.2){const now=unit(u.move);[m.lead,m.aside]=follow(m.lead,m.hand,now,m.aside);m.hand=now;want=turned(want,now,m.lead)}
      const to=want,z=glide({...w,want},1-k*(1-opens(q)));want=z.want
      const r=runs(f),boost=!!u.boost&&len(u.move)>.2,g=at(q.w,q.h),asksUp=boost&&dot(to,q.n)>.15*len(to),heavy=heavyFactor(k,g),grav=g*k*r,netBoost=max(P.push*P.g,z.pull*.45)*heavy*k*r
      const want_=asksUp?add(want,q.n,grav*dt):want,full_=asksUp?max(z.pull,grav+netBoost):z.pull,light_=boost?(asksUp?grav+netBoost:lifts(q.w)*k*r)+w.pull*opens(q):w.pull*opens(q)*.2
      const v=hands({v:f.v,want:want_,to,n:q.n,full:full_,dt,air:1-k,light:light_,sink:P.sink*g*ease((k-P.floats)/(1-P.floats))/r,k,boost,hold:1.3*g*k*r})
      return {want:v,pull:max(z.pull,len(sub(v,f.v))/dt*1.001),flies:z.flies}
    },
    step(dt,hands_,press=dt){for(const f of s.f){
      const m=of(f),i=f.i;if(busy(f)||f.jumped===s.tick&&!m.v){m.v=null;continue}
      const u=hands_[i];lets(f,u,m,press)
      const q=place(f),limp=f.down>0,dive=m.dive,air=q.air,r_=q.w.R+q.h,fight=limp||dive?0:fights(f),flies_=boosts(u)&&!limp,open=!dive&&(limp||flies_||len(u?.move??[0,0,0])>.2),k=dive?1:(limp||flies_?q.k:weighs(q,m))*(1-fight),moves=G[i].fly||limp||!q.inside,run=runs(f)
      m.fold=flies_?0:m.fold+((open?0:1)-m.fold)*(1-exp(-dt*FALLS.folds));S.holds[i]=m.pays/dt;m.pays=0;if(m.tired&&f.charge>costs(f.mass,at(q.w,q.h)))m.tired=false
      // the pull itself
      let g=[0,0,0]
      if(moves&&k>0&&!f.heldBy.length){
        if(q.inside){const flat=hypot(f.v[0],f.v[2]);g=[0,-k*max(0,at(q.w,q.h)-flat*flat/r_-(limp?FALL:0)),0]} // level over a round world: who goes round fast enough weighs nothing
        else g=pullAt(worlds.filter(alive),f.x).map(c=>c*k)
      }
      S.pulled[i]=len(g)
      let d=g.map(c=>c*dt*run);const before=f.v
      // The dive already pays drag along its path in tip.mjs. Count the air once.
      const tipping=!!(G[i].tip?.since>0&&G[i].fly&&steered(i)&&!limp&&!dive&&!f.out&&!inWater(f))
      if(!flies_&&!tipping&&q.h>0&&(limp?S.fall[i]:moves&&k>0)&&!f.heldBy.length)d=add(d,f.v,-slows(q.w,q.h,len(f.v),dt*run)*(limp?1:k)) // a boost has the air in its top speeds already
      if(d[0]||d[1]||d[2]){const v=len(f.v),w=1/sqrt(1-min(.9999,v*v/(C*C)));f.p=add(f.p,d,f.mass*w);f.v=velocity(f)}
      const v=len(f.v),a=v>1?f.v.map(c=>c/v):null,vn=dot(f.v,q.n)
      // a pass by: what bent the path is counted
      const steers=!limp&&!f.out&&steered(i)&&!!u?.boost&&len(u.move)>.2&&fight<.5,point=steers?m.lead??unit(u.move):null,flies=steers&&!q.inside&&v>P.fast&&a
      const off=point&&a?acos(max(-1,min(1,dot(point,a)))):0
      if(flies&&r_<q.w.R*P.reach&&(m.by===q.j||vn<-.15*v)){ // you have to come in from outside: leaving is no pass
        if(m.by!==q.j||q.h<m.low){if(m.by!==q.j){m.won=0;m.low=1/0}m.by=q.j;m.got=0;m.told=false}
        if(!m.lead&&off<P.hard){m.hand=unit(u.move);m.lead=[...m.hand];m.aside=0}
        if(m.lead&&(d[0]||d[1]||d[2]))m.lead=unit(turned(m.lead,unit(before),a))
        const across=add(d,a,-dot(d,a)),l=len(across),own=m.v?sub(before,m.v):[0,0,0],against=l>1e-9?max(0,-dot(own,across)/l):0
        m.won+=max(0,l-against);m.low=min(m.low,q.h)
        if(vn>0&&q.h>m.low+q.w.R*.04&&(m.got||m.won>P.least)){m.owed+=m.won;m.got+=m.won;m.won=0;if(!m.told&&q.h>m.low+q.w.R*.25){m.told=true;say('swung',f.x,{by:i,gain:m.got,low:m.low,world:q.w.name})}}
      }else{m.won=m.got=0;m.by=-1;m.low=1/0}
      if(m.lead){if(!flies)m.lead=m.hand=null;else if(m.by<0||q.h>free(q.w)&&vn>0){m.lead=unit(add(m.lead,m.hand,P.home*dt));if(dot(m.lead,m.hand)>.9995&&m.by<0)m.lead=m.hand=null}}
      // and carries you on
      if(m.owed>0){const x=min(m.owed,max(m.owed*2.2,60)*dt);m.owed=m.owed-x<1?0:m.owed-x;m.way=min(P.most,m.way+x)}
      if(m.way>0||m.owed>0){
        const go=flies&&off<P.hard;if(!go)m.owed=0;m.way*=exp(-dt/(q.inside?.12:go?P.keeps:P.falls/3));if(m.way<1)m.way=0;S.way[i]=m.way
        if(m.way>0&&a){const by=a.map(c=>c*m.way*(1+(run>1?(run/(1+m.way/v)-1):0))*dt);f.x=add(f.x,by);f.was=null;f.trail=f.trail.map(t=>[...add(t,by),t[3]]);for(const c of f.chips)c.x=add(c.x,by);for(const b of s.beams)if(b.by===i)b.from=add(b.from,by);for(const o of S.loose)if(o.to===i)o.x=add(o.x,by)}
      }else if(m.last>0)S.way[i]=0
      m.last=m.way
      // what lies ahead
      if(s.tick%6===i%6)S.line[i]=flies&&r_<q.w.R*4&&vn<0?(({won,low,when,falls})=>falls||won<P.least?null:{won,low,when,world:q.j})(ahead(q.w,f.x,f.v)):null
      // out, or back
      if(m.near!==q.j){m.near=q.j;m.out=q.h>free(q.w)} // another world is the nearest now: whom it never held, it does not let go
      if(steers&&!q.inside&&!m.out&&q.h>free(q.w)&&vn>0){m.out=true;say('free',f.x,{by:i,world:q.w.name,speed:v})}
      if(q.h<top(q.w))m.out=false
      if(steers&&vn>40&&q.k>.3)m.rose=true;if(m.rose&&vn<=0){m.rose=false;if(q.k>.3&&q.h<free(q.w)&&v<P.fast)say('held',f.x,{by:i,world:q.w.name,high:q.h,needs:needs(q.w)})}if(q.k<=0)m.rose=false
      // a fall
      const D=f.downed
      if((limp||dive)&&(S.fall[i]||q.k>.02||dive)&&at(q.w,q.h)>P.has&&alive(q.w)&&!f.heldBy.length){
        if(!S.fall[i]){m.since=s.time;m.from=q.h}const was=S.fall[i]?.speed??v;m.came=max(v,m.came-150*dt) // the speed you came with, also when a roof was first
        S.fall[i]={speed:v,down:-vn,from:m.from,high:q.h,world:q.j}
        if(D?.part===1&&!D.presses&&(vn<0||v<escape(q.w,q.h))&&s.time-m.since<P.waits)D.lost=min(D.lost,FAR-.2) // whom the world has, falls to it: nobody wakes half way who did not ask to
        // A voluntary drop ends in lets(). A body knocked out mid-fall can still meet water first.
        const wet=inWater(f)||f.sea?.impact===s.tick&&!f.sea.wet,floor=D?.rest===s.tick||f.knock?.ground===s.tick||!f.sea&&q.h<=1.5,rests=m.came>60&&v<m.came*.5
        if(limp&&(wet||!f.sea?.wet&&(floor||was>60&&v<was*.6||rests))){
          say('fallen',f.x,{by:i,speed:max(was,v,m.came),from:m.from,seconds:s.time-m.since,world:q.w.name,ground:!wet&&(floor||rests&&q.inside&&q.h<300)})
          clearFall(i,m)
        }
      }else if(S.fall[i]){m.since=-1;S.fall[i]=null}
      // a fall that the wings have to catch
      if(limp||dive||flies_||tipping||f.out)m.falls=0;else if(-vn>FALLS.catches&&q.h>q.w.air*FALLS.line)m.falls=max(m.falls,-vn);else if(m.falls&&v<60){say('caught',f.x,{by:i,speed:m.falls,world:q.w.name,high:q.h});m.falls=0};S.drops[i]=m.falls
      if(q.w.door&&q.h<1.5){f.x=add(f.x,q.n,1.5-q.h);if(vn<0){f.p=add(f.p,q.n,-dot(f.p,q.n));f.v=velocity(f)}} // it is as solid as the others, also for whom its door does not open
      // the heat of the air
      entryHeat(S,i,m,q,v,vn,k,flies_,inWater(f),alive(q.w),dt)
      m.v=f.v
    }
    // everything loose out there falls by the same law
    if(G.some(g=>g.inside===false)){const all=worlds.filter(alive);for(const o of S.loose)if(o.to<0&&!o.rest&&o.x[1]>top(here))o.v=add(o.v,pullAt(all,o.x),dt);for(const f of s.f)if(G[f.i].inside===false)for(const c of f.chips)if(!c.still)c.v=add(c.v,pullAt(all,c.x),dt)}
    }
  }
}
