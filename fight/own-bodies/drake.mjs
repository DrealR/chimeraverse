// The dragon carries itself. Its wings do the work: they go up while it gathers itself, beat down as it leaves, beat faster the harder it has
// to pull and lie still in a glide, and the body rises on every beat and sinks between two. The head turns first, the neck follows it, the body
// comes after the neck, and every link of the tail has the heading the body had a moment ago, so it runs after the head like a train. Claws
// reach out before a grab and lie back in fast flight. Its hull is a heap of stiff parts; each gets a turn and a step (see plates.mjs).
import {will,heavy,FIRST,RULES} from './first.mjs'
import {sway} from './late.mjs'
import {soon,known,gapTo,hypot} from './behind.mjs'
import {parts} from '../games/limbs/poses.mjs'
import {swivel} from '../games/wreck/look.mjs'
const {min,max,exp,sin,cos,atan2,asin,abs,floor,sqrt,PI}=Math,TAU=2*PI
const soft=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)},wrap=a=>a-TAU*floor((a+PI)/TAU),cap=(x,m)=>x>m?m:x<-m?-m:x
export const BODY=0,NECK=[1,2,3,4],SNOUT=5,WINGS=[6,7,8,9,10,11,12,13],LEGS=[[14,15,16],[17,18,19],[20,21,22],[23,24,25]],TAIL=[26,27,28,29,30,31,32,33],JOINTS=34
const SHARE=[.16,.42,.74,1],BEND=.42 // how much of the look every link of the neck takes; the most one joint gives, radians
const minds=new WeakMap(),A=[],B=[],C=[]
/** Which way a speed points: [round the upright, up and down (up is negative)]. */
const aim=v=>[atan2(v[0],v[2]),-asin(cap(v[1]/(hypot(v[0],v[1],v[2])||1),1))]
const quat=m=>{ // columns of a turn to a quaternion
  const [a,b,c]=m,t=a[0]+b[1]+c[2];let q;if(t>0){const s=sqrt(t+1)*2;q=[(b[2]-c[1])/s,(c[0]-a[2])/s,(a[1]-b[0])/s,s/4]}else if(a[0]>b[1]&&a[0]>c[2]){const s=sqrt(1+a[0]-b[1]-c[2])*2;q=[s/4,(b[0]+a[1])/s,(c[0]+a[2])/s,(b[2]-c[1])/s]}else if(b[1]>c[2]){const s=sqrt(1+b[1]-a[0]-c[2])*2;q=[(b[0]+a[1])/s,s/4,(c[1]+b[2])/s,(c[0]-a[2])/s]}else{const s=sqrt(1+c[2]-a[0]-b[1])*2;q=[(c[0]+a[2])/s,(c[1]+b[2])/s,s/4,(a[1]-b[0])/s]}
  const l=hypot(...q)||1;return q.map(v=>v/l)}
const basis=a=>[swivel(a,[1,0,0]),swivel(a,[0,1,0]),swivel(a,[0,0,1])],on=(m,p)=>[0,1,2].map(k=>m[0][k]*p[0]+m[1][k]*p[1]+m[2][k]*p[2])
const between=(m,n)=>[0,1,2].map(c=>[0,1,2].map(r=>n[0][r]*m[0][c]+n[1][r]*m[1][c]+n[2][r]*m[2][c])) // takes what stood as m to how it stands as n
const middle=(o,f)=>(o.middles??=[])[f]??=parts(o,f)

/** The state of one dragon: where head, body and tail point, where its wings are. Once for each picture. */
export function mind(f,x,t,{fly}){
  let m=minds.get(f);if(!m)minds.set(f,m={t:-1,past:[]})
  if(m.t===t)return m
  const dt=m.t<0||t<m.t||t-m.t>.25?0:t-m.t,h=heavy(f),w=will(f,t),v=hypot(...f.v);m.t=t
  // The body answers to the speed of a moment from now, the head to the end of what it knows: so the head is first. Blows are not known ahead.
  soon(f,0,A);let k=16,far=24;for(;far>0;far-=3){soon(f,far,B);if(B[7]===A[7])break}k=min(k,far);soon(f,max(0,k-8),C);if(far<=0)soon(f,0,B)
  const own=s=>hypot(s[3],s[4],s[5])>8&&fly?aim([s[3],s[4],s[5]]):[atan2(f.face[0],f.face[2]),0],body=own(C),look=own(B)
  const foe=known(f).live.s.f[f.target],near=foe?soft(60,16,gapTo(f,f.target)):0,act=known(f).live.s.f[known(f).i]?.act
  if(foe&&(near>0||f.act)){const e=aim([foe.x[0]-x[0],foe.x[1]-x[1],foe.x[2]-x[2]]),s=max(near*.8,f.act?1:0);look[0]+=wrap(e[0]-look[0])*s;look[1]+=(e[1]-look[1])*s}
  if(!dt){Object.assign(m,{yaw:body[0],pitch:body[1],headYaw:0,headPitch:0,roll:0,beat:.25,rate:1.2,lift:0,claw:0,back:0,rise:0,past:[]});m.pivot=fly?1.1:1.32}
  else{
    const turn=wrap(body[0]-m.yaw),q=1-exp(-dt*13/h),most=dt*9/h,step=cap(turn*q,most);m.yaw+=step;m.pitch+=cap((body[1]-m.pitch)*q,most*.8)
    m.roll+=(cap(-step/dt*.17*soft(12,60,v),1.05)-m.roll)*(1-exp(-dt*7/h))
    const r=1-exp(-dt*19/h);m.headYaw+=(cap(wrap(look[0]-m.yaw),1.3)-m.headYaw)*r;m.headPitch+=(cap(look[1]-m.pitch,.95)-m.headPitch)*r
    // The beat: up for the start, hard down in the push, slow in a glide, nearly still in a dive.
    const pull=soft(4,60,hypot(B[3]-A[3],B[4]-A[4],B[5]-A[5])),climb=soft(-.1,.6,A[4]/(v||1)),dive=soft(.25,.8,-A[4]/(v||1)),p=m.beat-floor(m.beat)
    let rate=(.75+1.7*pull+.8*climb+.5*(1-soft(6,40,v)))*(1-.75*dive);if(w.load>.2)rate=p>.25&&p<.4?.3:min(6,((1.25-p)%1)/.07);else if(w.go>.3)rate=max(rate,p<.8?3.4:2.4)
    m.rate+=(rate-m.rate)*(1-exp(-dt*22));m.beat+=m.rate*dt
    m.lift+=((fly?1:0)-m.lift)*(1-exp(-dt*6));m.back+=(soft(20,75,v)*(fly?1:0)-m.back)*(1-exp(-dt*7/h))
    m.claw+=(((f.act?.kind==='grab'||act?.kind==='grab'||f.draw)?1:0)-m.claw)*(1-exp(-dt*(m.claw<.5?14:6)));m.pivot+=((fly?1.1:1.32)-m.pivot)*(1-exp(-dt*9))
    m.rise=.34*m.lift*-cos(TAU*(m.beat-.25+.02))*min(1.25,.35+m.rate*.4)
  }
  m.past.push([t,m.yaw,m.pitch,m.rise]);while(m.past.length>2&&m.past[1][0]<t-.5)m.past.shift()
  return m
}
const then=(m,t,k)=>{const p=m.past;let i=p.length-1;while(i>0&&p[i][0]>t)i--;const a=p[i],b=p[i+1];if(!b||t<=a[0])return a[k];return a[k]+(b[k]-a[k])*(t-a[0])/(b[0]-a[0])}

/** What the picture of the dragon needs instead of today's: its place, its three angles, the pose of its wings and a turn for every part. Null when the piece is off. o: its hull. */
export function ownDrake(f,x,t,{fly,frame,o,scale=.94,calm=false}){
  if(!FIRST.on||RULES.upto<5||!known(f)||f.out||!o||o.joints!==JOINTS)return null
  const m=mind(f,x,t,{fly}),g=calm?.6:1,s=sway(f,t),d=s?.d,beat=m.beat-floor(m.beat),k=beat*12,i=floor(k)%12,pose=fly?[9+i,9+(i+1)%12,k-floor(k)]:frame
  const angles=[m.pitch,m.yaw,m.roll*g],from=basis(angles),slot=m.slot??={data:new Float32Array(JOINTS*8),t:-1},D=slot.data,a=middle(o,pose[0]),b=middle(o,pose[1]),at=j=>a[j].map((v,n)=>(v+(b[j][n]-v)*pose[2])*scale),mid=(p,q)=>{const u=at(p),w=at(q);return on(from,u.map((v,n)=>(v+w[n])/2))}
  const put=(j,M,joint,to)=>{const q=quat(M),r=on(M,joint),n=j*8;D[n]=q[0];D[n+1]=q[1];D[n+2]=q[2];D[n+3]=q[3];for(let c=0;c<3;c++)D[n+4+c]=to[c]-r[c]},carry=(M,joint,to,p)=>{const u=on(M,p.map((v,n)=>v-joint[n]));return u.map((v,n)=>v+to[n])}
  const still=[[1,0,0],[0,1,0],[0,0,1]],none=[0,0,0];for(const j of [BODY,...WINGS])put(j,still,none,none)
  const chain=(list,start,turnOf)=>{let M=still,joint=none,to=none,prev=start;const out=[];list.forEach((j,n)=>{const c=mid(prev,j),e=carry(M,joint,to,c);M=between(from,basis(turnOf(n,j)));joint=c;to=e;put(j,M,c,e);prev=j;out.push({M,joint,to})});return out}
  // Neck and head, first of all. A blow that lands on them swings them.
  const side=[from[0][0],from[0][1],from[0][2]],kick=d?[(d[3]*side[0]+d[4]*side[1]+d[5]*side[2])*.9,-(d[4]*.9)]:[0,0],nod=.05*m.lift*sin(TAU*(m.beat-.1))
  const neck=chain(NECK,BODY,n=>[m.pitch+(m.headPitch+kick[1])*SHARE[n]+nod*(n<2?-1:1),m.yaw+(m.headYaw+kick[0])*SHARE[n],m.roll*g*(1-.6*SHARE[n])]),last=neck.at(-1);put(SNOUT,last.M,last.joint,last.to)
  // The tail, last of all: every link where the body pointed a moment ago, and the wave of the beat runs down it.
  let py=m.yaw,pp=m.pitch;chain(TAIL,BODY,n=>{const u=t-.03*(n+1)*heavy(f),y=then(m,u,1),p=then(m,u,2),wave=.055*m.lift*g*(.4+.1*n)*sin(TAU*(m.beat-.09*n));py+=cap(y-py,BEND);pp+=cap(p-pp,BEND*.8);return [pp+wave,py,m.roll*g*(1-.1*n)]})
  // The legs: back along the belly in fast flight, out in front before a grab, always a little behind the body.
  LEGS.forEach((l,n)=>{const front=n<2,late=d?cap((d[(front?6:12)+(n&1)*3]*from[2][0]+d[(front?6:12)+(n&1)*3+1]*from[2][1]+d[(front?6:12)+(n&1)*3+2]*from[2][2])*-.9,.6):0,base=(front?1.05:.8)*m.back*(1-m.claw)-(front?.95:.7)*m.claw*m.lift+late*m.lift
    let M=still,joint=none,to=none;l.forEach((j,q)=>{const c=q?mid(l[q-1],j):on(from,at(j).map((v,e)=>v+(e===1?.42*scale:0))),e=carry(M,joint,to,c);M=between(from,basis([m.pitch+base*(1+.22*q)-(front&&m.claw>0?m.claw*.25*q:0),m.yaw,m.roll*g]));joint=c;to=e;put(j,M,c,e)})})
  slot.t=t
  return {x:[x[0],x[1]+m.rise*g,x[2]],angles,pivot:m.pivot,frame:pose,bent:slot,yaw:m.yaw}
}
