// The body is a chain, not a stick. The hips go where the count says; the chest comes a little later, the head stays with what it looks at,
// arms and legs hang on behind, swing past when the hips stop, and settle. A blow is the same thing from the other end: the touched part goes
// first, the rest of the chain follows it link by link, and it takes as long to come to rest as that body needs. No clip, no loop: six weights
// on springs, each fighter with their own, driven by the speed the match really gave them. Picture only.
import {FIRST,RULES,heavy,spin,step,hands} from './first.mjs'
import {soon,known,hypot} from './behind.mjs'
const {min,max,sin,cos,PI,sqrt}=Math,TAU=2*PI
const CHEST=0,HEAD=1,HAND=2,FOOT=4,N=6,H=1/120
//          swings/s  dies out  left behind  from the link above  furthest (m)
const KIND=[[3.3,     .40,      .075,        0,                   .30],  // chest, on the hips
            [2.9,     .46,      .050,        .45,                 .17],  // head, on the chest
            [2.15,    .27,      .165,        .55,                 .66],  // hands
            [2.30,    .25,      .165,        .55,                 .66],
            [1.62,    .25,      .105,        .12,                 .74],  // feet
            [1.78,    .23,      .105,        .12,                 .74]]
const MOST=34 // m/s in one step: harder than that a limb would leave the body
const R=new Float64Array(16),minds=new WeakMap()
const own=(i,k)=>{const x=sin((i*7.13+k*3.71+1.7)*12.9898)*43758.5453;return x-Math.floor(x)} // a number between 0 and 1 that belongs to one fighter
/** Which part a blow lands on: from above the head, from below a leg, else mostly the chest. The same for whoever asks. */
export function touchOf(i,hit){const y=hit.way[1]??0,q=own(i,Math.round(hit.time*120)%97);return y<-.45?HEAD:y>.4?FOOT+(q>.5):q<.5?CHEST:q<.72?HEAD:HAND+(q>.86)}
export const HIGH=[.55,1.35,.35,.35,-1.2,-1.2] // how high above the middle of a body each part is, metres
export function bodyOf(f){
  let m=minds.get(f)
  if(!m){const h=heavy(f),i=f.i??0;m={now:-1,t:-1,d:new Float64Array(N*3),v:new Float64Array(N*3),w:KIND.map((k,n)=>TAU*k[0]*(.88+.24*own(i,n))/sqrt(h)),z:KIND.map((k,n)=>k[1]*(.85+.3*own(i,n+9))),hit:-9,ph:Array.from({length:8},(_,n)=>TAU*own(i,n+20)),rate:.82+.36*own(i,40),seen:null,touch:CHEST,quiet:1};minds.set(f,m)}
  return m
}
/** Let the time pass that passed in the match. Once for each picture. Six offsets in metres from where the pose has them: m.d. */
export function sway(f,t){
  const k=known(f);if(!k||!FIRST.on||RULES.upto<3)return null
  const m=bodyOf(f);if(m.now===k.now)return m
  let n=k.now-m.now;const fresh=m.now<0||n<0||n>30;m.now=k.now;m.t=t
  if(fresh){m.d.fill(0);m.v.fill(0);m.hit=f.struck?.time??-9;return m}
  // Where it was struck. The law says the way and the force; the height follows from the way: from above on the head, from below on the legs.
  const hit=f.struck&&f.struck.time!==m.hit&&t-f.struck.time<.3?f.struck:null
  if(f.struck)m.hit=f.struck.time
  if(hit&&RULES.upto>3){const s=5+9*(hit.hard??.5);m.touch=touchOf(f.i,hit)
    for(let a=0;a<3;a++){m.v[m.touch*3+a]+=hit.way[a]*s*(m.touch===HEAD?.55:m.touch===CHEST?.8:1.1)}}
  const gone=f.out,held=f.heldBy?.length?.5:1
  for(;n>0;n--){
    soon(f,-n+1,R);let ax=R[3],ay=R[4],az=R[5];soon(f,-n,R);ax-=R[3];ay-=R[4];az-=R[5]
    const l=hypot(ax,ay,az),c=l>MOST?MOST/l:1,A=[ax*c/H,ay*c/H,az*c/H];let up=[0,0,0]
    for(let j=0;j<N;j++){const [,,lag,link,far]=KIND[j],w=m.w[j],z=gone?m.z[j]*.6:m.z[j],o=j*3,on=j===HEAD||j===HAND||j===HAND+1,acc=[0,0,0]
      for(let a=0;a<3;a++){const x=m.d[o+a],e=-w*w*x-2*z*w*m.v[o+a]-lag*held*A[a]-(on?link*up[a]:0);acc[a]=e;m.v[o+a]+=e*H;m.d[o+a]=x+m.v[o+a]*H}
      // No joint tears: the further out, the harder it is held back.
      const r=hypot(m.d[o],m.d[o+1],m.d[o+2]);if(r>far){const s=far/r,q=(m.v[o]*m.d[o]+m.v[o+1]*m.d[o+1]+m.v[o+2]*m.d[o+2])/(r*r);for(let a=0;a<3;a++){if(q>0)m.v[o+a]-=q*m.d[o+a];m.d[o+a]*=s}}
      if(j===CHEST)up=acc.map(v=>max(-420,min(420,v)))}
  }
  return m
}
/** Small corrections of a body that is flying: never a loop, everybody their own. which: 0..5, gives metres along one axis. */
const drift=(m,t,n,slow)=>{const a=t*m.rate;return .6*sin(TAU*(.31+.05*n)*a+m.ph[n])+.4*sin(TAU*(.83-.07*n)*a+m.ph[(n+3)%8])+slow*.35*sin(TAU*(2.3+.21*n)*a+m.ph[(n+5)%8])}

const v=[0,0,0]
/** Lay it over a body of points (see first.mjs lean). share: how much is free for it (arms: 0 while they do something). */
export function trail(r,f,t,{s=1,stand=false,arms=1,trunk=1,legs=1,calm=1,joined=false,lag=1}={}){
  const m=sway(f,t);if(!m)return
  const d=m.d,o=r.belt,speed=hypot(...f.v),fast=min(1,speed/120),air=stand?0:1,g=calm*lag
  const every=(from,ax,az,a)=>{const c=cos(a),q=sin(a);for(const p of from?[r.top]:[r.chest,r.neck,r.top])spin(p,from??o,ax,az,c,q);if(from)return;for(const e of r.arms){spin(e.base,o,ax,az,c,q);spin(e.joint,o,ax,az,c,q);spin(e.hand,o,ax,az,c,q)}for(const e of r.beams){spin(e.base,o,ax,az,c,q);spin(e.tip,o,ax,az,c,q)}}
  // The chest goes round the hips, the head round the neck.
  {const x=d[0]*g*trunk+.030*air*drift(m,t,0,fast),z=d[2]*g*trunk+.030*air*drift(m,t,1,fast),l=hypot(x,z);if(l>.002)every(null,z/l,-x/l,min(.42,l/.95))}
  {const x=d[3]*g+.012*air*drift(m,t,2,0),z=d[5]*g+.012*air*drift(m,t,3,0),l=hypot(x,z);if(l>.002)every(r.neck,z/l,-x/l,min(.5,l/.42))}
  if(arms>.02){
    const owner=joined||r.arms.length<2?null:r.beams.map(b=>holder(b,r.arms)) // whose hand holds what, before anything moves
    const h=n=>{for(let a=0;a<3;a++)v[a]=(d[(HAND+n)*3+a]*g+.055*air*drift(m,t,n*2+a,fast))*s*arms;return v}
    if(joined){const a=[...h(0)],b=h(1);hands(r,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)}
    else for(let i=0;i<r.arms.length;i++){const q=r.arms[i];if(!(q.upper>0))continue;h(i&1);hands({arms:[q],beams:owner?r.beams.filter((b,n)=>owner[n]===i):r.beams},v[0],v[1],v[2])}
  }
  if(!stand&&legs>.02)for(let i=0;i<2;i++){const q=r.feet[i],n=(FOOT+i)*3,T=q.thigh??1.023*s,S=q.shin??.989*s
    const e=[0,1,2].map(a=>(d[n+a]*g+.075*drift(m,t,(i*3+a+1)%7,fast))*s*legs),tx=q.toe.x-q.ankle.x,ty=q.toe.y-q.ankle.y,tz=q.toe.z-q.ankle.z
    let x=q.ankle.x+e[0]-q.hip.x,y=q.ankle.y+e[1]-q.hip.y,z=q.ankle.z+e[2]-q.hip.z;const l=hypot(x,y,z)||1,k=min(1,(T+S)*.992/l);x*=k;y*=k;z*=k
    step(q,[q.hip.x+x,q.hip.y+y,q.hip.z+z,tx,ty,tz],T,S)}
}
/** Whether one thing lies in both hands: then both hands move as one. */
export const both=r=>r.arms.length>1&&r.beams.some(b=>r.arms.slice(0,2).every(q=>{const x=b.tip.x-b.base.x,y=b.tip.y-b.base.y,z=b.tip.z-b.base.z,n=x*x+y*y+z*z||1,a=q.hand.x-b.base.x,c=q.hand.y-b.base.y,e=q.hand.z-b.base.z,k=max(-.6,min(1.2,(a*x+c*y+e*z)/n));return hypot(a-x*k,c-y*k,e-z*k)<.42}))
/** Which arm holds this. */
export const holder=(b,arms)=>arms.reduce((n,q,i)=>near(b,q)<near(b,arms[n])?i:n,0)
const near=(b,q)=>hypot(b.base.x-q.hand.x,b.base.y-q.hand.y,b.base.z-q.hand.z)
/** How far from rest somebody still is, 0 to 1: after a blow it runs out over a second or two. */
export const shaken=f=>{const m=minds.get(f);if(!m)return 0;let s=0;for(let j=0;j<N;j++)s=max(s,hypot(m.d[j*3],m.d[j*3+1],m.d[j*3+2])/KIND[j][4]);return s}
