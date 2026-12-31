// The one who strikes. A blow begins in the back foot, goes through the hip into the shoulder, and only then the arm goes out; it gets there at
// the moment the count says it lands, stays a blink on what it hit and is thrown back by it. The picture runs behind the count, so the moment
// and the place are known a fifth of a second before they are seen. The one who is struck is in late.mjs. Picture only.
import {known,hypot} from './behind.mjs'
import {FIRST,RULES,spin,step,hands,slide} from './first.mjs'
import {bodyOf,touchOf,holder,HIGH} from './late.mjs'
import {lean as whole,NONE} from '../games/contact/look.mjs'
const {min,max,exp,sin,cos}=Math
const soft=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
export const FOOTFIRST=.17,HOLD=.05 // s: the back foot pushes this long before the blow lands; so long the hand stays on it
const minds=new WeakMap(),NUM=11,RING=64

/** The blow that is about to land or has just landed: {u: seconds since it landed, below nought before it; j: on whom; to: from the middle of the striker to the place it lands, metres}. */
export function landing(f,t){
  if(!FIRST.on||RULES.upto<4||f.out||f.down>0)return null
  const k=known(f);if(!k)return null
  let m=minds.get(f);if(!m)minds.set(f,m={at:-9,j:-1,to:[0,0,0],end:-1,next:null})
  const L=k.live.s,w=L.f[k.i].swung;if(w&&w.time!==m.at&&w.time!==m.next?.time&&w.time>t-.02)m.next=w
  // A second blow waits until the hand has come back from the first one.
  if(m.next&&(t-m.at>.09||m.next.time-t<.07)){const n=m.next;m.next=null;let best=9;m.j=-1
    for(const p of L.f){if(p.i===k.i||p.struck?.time!==n.time)continue;const back=Math.round((n.time-t)*120),o=((k.now+max(0,back))%RING)*k.N*NUM,a=o+k.i*NUM,b=o+p.i*NUM,r=k.ring,d=[r[b]-r[a],r[b+1]-r[a+1],r[b+2]-r[a+2]],l=hypot(...d);if(l<best){best=l;m.j=p.i;const h=HIGH[touchOf(p.i,p.struck)],e=max(0,l-.5)/(l||1);m.to=[d[0]*e,d[1]*e+h,d[2]*e]}}
    m.at=n.time;m.end=-1}
  if(m.j<0)return null
  const u=t-m.at;return u<-FOOTFIRST-.03||u>.42?null:(m.u=u,m)
}
/** Lay it over a body of points. o: where the middle of the fighter is in the room of the points. Gives back how far the blow is short of its place, metres. */
export function strike(r,f,t,o,{s=1,stand=false,calm=1}={}){
  const m=landing(f,t);if(!m)return null
  const u=m.u,to=m.to,l=hypot(to[0],to[2])||1,dx=to[0]/l,dz=to[2]/l,T=[o[0]+to[0],o[1]+to[1],o[2]+to[2]],mine=bodyOf(f)
  const ends=[];r.arms.forEach((q,i)=>{if(q.upper>0)ends.push({i,p:q.hand})});r.beams.forEach(b=>{ends.push({i:holder(b,r.arms),b})})
  if(!ends.length)return null
  // What arrives is a hand, or whichever place of the blade is nearest: a long one goes through.
  const spot=e=>{if(!e.b)return e.p;const p=e.b.base,q=e.b.tip,x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,k=min(1,max(.1,((T[0]-p.x)*x+(T[1]-p.y)*y+(T[2]-p.z)*z)/(x*x+y*y+z*z||1)));return {x:p.x+x*k,y:p.y+y*k,z:p.z+z*k}},far=e=>{const p=spot(e);return hypot(p.x-T[0],p.y-T[1],p.z-T[2])}
  // Which of them it is: the one the arm can bring there. That is settled when the arm goes out.
  if(m.end<0||m.end>=ends.length||u<-.07){const short=e=>{const q=r.arms[e.i]??r.arms[0],p=spot(e);return max(0,hypot(q.hand.x+T[0]-p.x-q.base.x,q.hand.y+T[1]-p.y-q.base.y,q.hand.z+T[2]-p.z-q.base.z)-(q.upper+q.lower)-.6*s)+.25*far(e)};m.end=ends.reduce((b,e,i)=>short(e)<short(ends[b])?i:b,0)}
  const e=ends[m.end],arm=r.arms[e.i]??r.arms[0]
  // Back foot, hip, shoulder, hand: each a little later than the one before.
  const foot=soft(-FOOTFIRST,-.09,u)*(1-soft(.02,.22,u)),hip=soft(-.13,-.04,u)*(1-soft(.05,.3,u)),wind=soft(-FOOTFIRST-.03,-.11,u)*(1-soft(-.1,-.03,u)),turn=soft(-.085,-.005,u)*(1-soft(HOLD,.34,u)),reach=soft(-.07,-.004,u)*(u<HOLD?1:exp(-(u-HOLD)*13))
  // The hips go to it, no further than a step and not past it; the shoulder of that arm first goes back, then through.
  const off=(T[0]-arm.base.x)*dx+(T[2]-arm.base.z)*dz,go=min(1.3*s,max(-.5*s,off-(arm.upper+arm.lower)*.7))*hip*calm,every=(fn,...a)=>{for(const p of [r.chest,r.neck,r.top])fn(p,...a);for(const q of r.arms){fn(q.base,...a);fn(q.joint,...a);fn(q.hand,...a)}for(const b of r.beams){fn(b.base,...a);fn(b.tip,...a)}}
  const was=r.feet.map(q=>[q.ankle.x,q.ankle.y,q.ankle.z,q.toe.x-q.ankle.x,q.toe.y-q.ankle.y,q.toe.z-q.ankle.z]);every(slide,dx*go,0,dz*go);slide(r.belt,dx*go,0,dz*go);for(const q of r.feet){slide(q.hip,dx*go,0,dz*go);slide(q.knee,dx*go,0,dz*go)}
  // Two hands on one thing: both shoulders come round to it. One hand: that shoulder goes through.
  const pair=r.arms.length>1&&r.beams.some(b=>r.arms.every(q=>q.upper>0&&near(b,q)<.6))
  const bx=arm.base.x-r.belt.x,bz=arm.base.z-r.belt.z,way=bz*dx-bx*dz>=0?1:-1,a=way*(.62*turn-.55*wind)*calm*(pair?.35:1);if(Math.abs(a)>.001)every(round,r.belt,cos(a),sin(a))
  {const g=(.26*turn-.16*wind)*calm;every(spin,r.belt,dz,-dx,cos(g),sin(g))}
  // The foot further from it pushes; on the ground it stays where it stands and the leg gets long.
  const back=r.feet.reduce((b,q,i)=>(q.ankle.x-r.belt.x)*dx+(q.ankle.z-r.belt.z)*dz<(r.feet[b].ankle.x-r.belt.x)*dx+(r.feet[b].ankle.z-r.belt.z)*dz?i:b,0)
  r.feet.forEach((q,i)=>{const T_=q.thigh??1.023*s,S=q.shin??.989*s,w=was[i];if(!stand){const k=i===back?-.62*foot:.30*hip;w[0]+=dx*(go+k*s);w[1]-=(i===back?.10:-.18)*foot*s;w[2]+=dz*(go+k*s)}
    const x=w[0]-q.hip.x,y=w[1]-q.hip.y,z=w[2]-q.hip.z,d=hypot(x,y,z)||1,c=min(1,(T_+S)*.992/d);step(q,[q.hip.x+x*c,q.hip.y+y*c,q.hip.z+z*c,w[3],w[4],w[5]],T_,S)})
  // The hand, or what it holds, to the place. As far as the arm is long.
  const now=spot(e),h=[T[0]-now.x,T[1]-now.y,T[2]-now.z]
  for(let n=0;n<(pair?8:1);n++)for(const q of pair?r.arms:[arm]){const x=q.hand.x-q.base.x+h[0],y=q.hand.y-q.base.y+h[1],z=q.hand.z-q.base.z+h[2],l=hypot(x,y,z),R=(q.upper+q.lower)*.98,k=l>R?1-R/l:0;h[0]-=x*k;h[1]-=y*k;h[2]-=z*k}
  hands(pair?r:{arms:[arm],beams:r.beams.filter(b=>r.arms.length<2||near(b,arm)<.6)},h[0]*reach,h[1]*reach,h[2]*reach)
  // It is thrown back by what it hit.
  if(u>=0&&m.kick!==m.at){m.kick=m.at;const d=2*3+(e.i&1)*3;for(const [k,v] of [[d,-9],[0,-2.2],[3,-1.5]]){mine.v[k]+=dx*v;mine.v[k+2]+=dz*v}}
  return far(e)
}
const round=(p,o,c,s)=>{const x=p.x-o.x,z=p.z-o.z;p.x=o.x+x*c+z*s;p.z=o.z+z*c-x*s}
const near=(b,q)=>hypot(b.base.x-q.hand.x,b.base.y-q.hand.y,b.base.z-q.hand.z)
/** The tilt of the whole stiff body at a blow, as it is today: with the chain at work only the smaller part of it is left. */
export function tilt(f,t,yaw,calm=false){
  const q=whole(f,t,yaw,calm);if(q===NONE||!FIRST.on||RULES.upto<4||!known(f)||!(f.struck&&t-f.struck.time<1.6))return q
  const p=whole({...f,struck:null},t,yaw,calm),k=.38,mix=(a,b)=>b+(a-b)*k
  return {pitch:mix(q.pitch,p.pitch),roll:mix(q.roll,p.roll),shift:q.shift.map((v,i)=>mix(v,p.shift[i])),turn:q.turn,hit:q.hit}
}
