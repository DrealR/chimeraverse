// The same body rules for people. Their skeleton is sixteen bones that each know a place and a turn (pose.mjs), measured from the middle of
// the body. Here it stands up as points, the rules bend the points, and every bone follows the way its own piece went. No length changes.
import {will,lean,heavy,FIRST,RULES} from './first.mjs'
import {trail,sway,shaken,bodyOf} from './late.mjs'
import {known,hypot} from './behind.mjs'
import {strike,landing} from './blow.mjs'
import {notice,turnTo} from './notice.mjs'
import {step} from './first.mjs'
const {atan2}=Math
const PELVIS=0,CHEST=1,HEAD=2,ARMS=[[3,4,5],[6,7,8]],LEGS=[[9,10,11],[12,13,14]],BACK=15
const P=()=>({x:0,y:0,z:0}),limb=()=>({base:P(),joint:P(),hand:P(),upper:0,lower:0}),leg=()=>({hip:P(),knee:P(),ankle:P(),toe:P(),thigh:0,shin:0})
const r={belt:P(),chest:P(),neck:P(),top:P(),arms:[limb(),limb()],feet:[leg(),leg()],beams:[]},old=new Float64Array(112)
const put=(p,b,i)=>{p.x=b[i*7];p.y=b[i*7+1];p.z=b[i*7+2]},gap=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const turn=(b,i,x,y,z)=>{const o=i*7+3,q=b[o],w=b[o+1],e=b[o+2],s=b[o+3],a=w*z-e*y+s*x,c=e*x-q*z+s*y,d=q*y-w*x+s*z;return [x+2*(w*d-e*c),y+2*(e*a-q*d),z+2*(q*c-w*a)]}
const rot=(q,x,y,z)=>{const a=q[1]*z-q[2]*y+q[3]*x,c=q[2]*x-q[0]*z+q[3]*y,d=q[0]*y-q[1]*x+q[3]*z;return [x+2*(q[1]*d-q[2]*c),y+2*(q[2]*a-q[0]*d),z+2*(q[0]*c-q[1]*a)]}
// The smallest turn that brings one way onto another.
const from=(ax,ay,az,bx,by,bz)=>{const n=hypot(ax,ay,az)*hypot(bx,by,bz);if(!(n>1e-9))return [0,0,0,1];const w=1+(ax*bx+ay*by+az*bz)/n;if(w<1e-6)return [0,0,0,1];const x=(ay*bz-az*by)/n,y=(az*bx-ax*bz)/n,z=(ax*by-ay*bx)/n,l=hypot(x,y,z,w);return [x/l,y/l,z/l,w/l]}
const mul=(a,b,o)=>{const x=b[o],y=b[o+1],z=b[o+2],w=b[o+3];b[o]=a[3]*x+a[0]*w+a[1]*z-a[2]*y;b[o+1]=a[3]*y-a[0]*z+a[1]*w+a[2]*x;b[o+2]=a[3]*z+a[0]*y-a[1]*x+a[2]*w;b[o+3]=a[3]*w-a[0]*x-a[1]*y-a[2]*z}

/** Stand it up. */
export function up(b){
  old.set(b);put(r.belt,b,PELVIS);put(r.chest,b,CHEST);put(r.neck,b,HEAD);const t=turn(b,HEAD,0,.4,0);r.top.x=r.neck.x+t[0];r.top.y=r.neck.y+t[1];r.top.z=r.neck.z+t[2]
  ARMS.forEach(([a,c,d],i)=>{const q=r.arms[i];put(q.base,b,a);put(q.joint,b,c);put(q.hand,b,d);q.upper=gap(q.base,q.joint);q.lower=gap(q.joint,q.hand)})
  LEGS.forEach(([a,c,d],i)=>{const q=r.feet[i];put(q.hip,b,a);put(q.knee,b,c);put(q.ankle,b,d);const e=turn(b,d,0,0,.3);q.toe.x=q.ankle.x+e[0];q.toe.y=q.ankle.y+e[1];q.toe.z=q.ankle.z+e[2];q.thigh=gap(q.hip,q.knee);q.shin=gap(q.knee,q.ankle)})
  return r
}
/** And back into bones. held: also the hand and the end of the blade. */
export function down(b,held=null){
  const at=(i,p)=>{b[i*7]=p.x;b[i*7+1]=p.y;b[i*7+2]=p.z},O=i=>[old[i*7],old[i*7+1],old[i*7+2]]
  const along=(i,k,p,e)=>{const a=O(i),c=O(k);return from(c[0]-a[0],c[1]-a[1],c[2]-a[2],e.x-p.x,e.y-p.y,e.z-p.z)}
  const chest=along(CHEST,HEAD,r.chest,r.neck),h0=O(HEAD),t0=turn(old,HEAD,0,.4,0)
  at(PELVIS,r.belt);at(CHEST,r.chest);mul(chest,b,CHEST*7+3);at(HEAD,r.neck);mul(from(t0[0],t0[1],t0[2],r.top.x-r.neck.x,r.top.y-r.neck.y,r.top.z-r.neck.z),b,HEAD*7+3)
  {const c=O(CHEST),k=O(BACK),e=rot(chest,k[0]-c[0],k[1]-c[1],k[2]-c[2]);at(BACK,{x:r.chest.x+e[0],y:r.chest.y+e[1],z:r.chest.z+e[2]});mul(chest,b,BACK*7+3)}
  ARMS.forEach(([a,c,d],i)=>{const q=r.arms[i],u=along(a,c,q.base,q.joint),l=along(c,d,q.joint,q.hand);at(a,q.base);mul(u,b,a*7+3);at(c,q.joint);mul(l,b,c*7+3);at(d,q.hand);mul(l,b,d*7+3)
    if(i===1&&held){const w=O(d);for(const k of ['hand','tip']){const v=held[k],e=rot(l,v[0]-w[0],v[1]-w[1],v[2]-w[2]);v[0]=q.hand.x+e[0];v[1]=q.hand.y+e[1];v[2]=q.hand.z+e[2]}}})
  LEGS.forEach(([a,c,d],i)=>{const q=r.feet[i],u=along(a,c,q.hip,q.knee),l=along(c,d,q.knee,q.ankle),t=turn(old,d,0,0,.3);at(a,q.hip);mul(u,b,a*7+3);at(c,q.knee);mul(l,b,c*7+3);at(d,q.ankle);mul(from(t[0],t[1],t[2],q.toe.x-q.ankle.x,q.toe.y-q.ankle.y,q.toe.z-q.ankle.z),b,d*7+3)})
}
// What the right hand holds, as a line; down() lets it follow the hand.
const blade=held=>{const {hand:h,tip:t}=held;return h&&t&&gap({x:h[0],y:h[1],z:h[2]},{x:t[0],y:t[1],z:t[2]})>.6?[{base:{x:h[0],y:h[1],z:h[2]},tip:{x:t[0],y:t[1],z:t[2]}}]:[]}
/** Lay the rules over the bones a person holds. f: the fighter as counted, t: the time of the match, busy: a hand is on something. */
export function ownWay(held,f,t,{busy=false,calm=false}={}){
  if(!FIRST.on||!known(f)||f.out||f.down>.9||RULES.upto<1)return false
  const w=will(f,t),first=!f.onFoot&&!(f.down>0)&&(w.load>=.01||w.go>=.01),chain=RULES.upto>2&&(!f.onFoot||shaken(f)>.05);if(chain||RULES.upto>2)sway(f,t)
  const b=held.bone,m=bodyOf(f),plant=RULES.upto>1?m.push?.plant:null,spots=()=>{m.soles=[11,14].map(i=>[b[i*7],b[i*7+1]-.1,b[i*7+2]]);m.palms=[5,8].map(i=>[b[i*7],b[i*7+1],b[i*7+2]])}
  const hits=landing(f,t),n=notice(f,f.x,t,atan2(f.face[0],f.face[2])),looks=!!(n.head||n.up||n.chest||n.duck);if(!first&&!chain&&!hits&&!looks){spots();return false}
  const q=up(b),c=calm?.5:1
  if(first)lean(q,w,{s:1,heavy:heavy(f),yaw:atan2(f.face[0],f.face[2]),stand:false,arms:busy?0:1,calm:c,first:f.i&1,foot:plant&&[plant[0]-f.x[0],plant[1]-f.x[1],plant[2]-f.x[2]]})
  // Their own wave (flow.mjs) already lets the limbs hang back a little, so here is a little less of it.
  if(chain)trail(q,f,t,{s:1,stand:!!f.onFoot,arms:busy?.15:f.act?.25:1,trunk:f.act?.5:1,calm:c,lag:.8})
  if(hits){r.beams=blade(held);strike(q,f,t,[0,0,0],{s:1,stand:!!f.onFoot,calm:c});r.beams=[]}
  if(looks&&(n.chest||n.duck)){const e=q.feet.map(l=>[l.ankle.x,l.ankle.y,l.ankle.z,l.toe.x-l.ankle.x,l.toe.y-l.ankle.y,l.toe.z-l.ankle.z]);if(turnTo(q,n,{calm:c}))q.feet.forEach((l,i)=>step(l,e[i],l.thigh,l.shin))}
  down(b,held)
  if(looks){const y=(n.head-n.chest)*c/2,u=-n.up*c/2,a=atan2(f.face[0],f.face[2])+n.head,s=Math.sin(u);mul([Math.cos(a)*s,0,-Math.sin(a)*s,Math.cos(u)],b,HEAD*7+3);mul([0,Math.sin(y),0,Math.cos(y)],b,HEAD*7+3)}
  spots();return true
}
