// The body goes first. A living body does not get moved: it looks, sinks its weight, loads its knees and then pushes. The picture runs a
// little behind the count (behind.mjs), so what a fighter will do in the next fifth of a second is known, and here it becomes: where they
// lean already, how far they are loaded, and how far they are stretched out in the push. Nothing here is guessed ahead of a blow, a wall
// or a throw: nobody can brace for what they do not see coming. Picture only; whoever is not a copy gets exactly what they had.
import {soon,known,gapTo,hypot} from './behind.mjs'
import {brakeTo} from './brake.mjs'
import {chain} from '../games/harbor/rush-motion.mjs'
const {min,max,exp,sin,cos,atan2,abs}=Math
const soft=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
/** Which of the rules are on: 1 the body goes first, 2 a push has a source, 3 the body is a chain, 4 a blow goes through it, 5 the dragon, 6 who stands notices. */
export const RULES={upto:9}
export const FIRST={on:true}
/** Whether a page wants its bodies to move themselves: always in the field of thirty. Only the first rule is available on this broadcast. Use bodies=0 to switch it off. */
export const ownBodies=params=>{const n=params.get('bodies');RULES.upto=n==='0'?0:1;return RULES.upto>0}
const A=[],B=[],C=[],D=[],E=[],memory=new WeakMap(),wishes=new WeakMap()
// How far somebody looks ahead with their body, in steps. Light ones late and short, heavy ones early and long; no two alike.
export const early=(i,mass=1)=>min(24,max(15,Math.round(18+5*(mass-1)+(i*7%5-2)*.9)))
export const heavy=f=>f.mass>0?min(1.35,max(.75,f.mass/400)):1 // 330, 400 and 490 kg
// The furthest step from now whose speed is still their own doing.
function own(f,k){soon(f,0,A);const j=A[7];let n=k;for(;n>0;n-=3){if(!soon(f,n,B))return 0;if(B[7]===j)break}return max(0,n)}

/** The fighter as their own body feels them: speed and look of a moment from now. The fighter themselves when nothing is known, on the ground feet stay true. */
export function eager(f,whole=false){
  if(!FIRST.on||!known(f)||f.out||f.down>0||f.heldBy?.length||whole&&f.onFoot)return f // feet on the ground walk with the speed they have
  let w=wishes.get(f);if(!w){w={v:[0,0,0],face:[0,0,1]};wishes.set(f,w)}
  if(whole){const {v,face}=w;Object.assign(w,f);w.v=v;w.face=face} // a body that reads everything gets everything
  const n=own(f,early(f.i,heavy(f)));soon(f,n,B);for(let k=0;k<3;k++)w.v[k]=B[3+k]
  if(f.act)for(let k=0;k<3;k++)w.face[k]=f.face[k]
  else{const m=min(n,12);soon(f,m,B);for(let k=0;k<3;k++)w.face[k]=B[8+k]}
  return w
}

const courses=new WeakMap(),TAU=2*Math.PI,wrap=a=>a-TAU*Math.floor((a+Math.PI)/TAU)
/** Whoever really flies turns into their path and only the head stays with the foe; whoever hovers, strikes, guards or stands close faces the foe. How far round the
 *  upright the body is turned from where it faces, in radians. face: that way, as an angle. A toy slides backward and sideways with the same front; nobody alive does. */
export function course(f,t,face){
  if(!FIRST.on||!known(f))return 0
  let m=courses.get(f);if(!m)courses.set(f,m={t:-1,turn:0,face})
  if(m.t===t)return m.turn
  const dt=m.t<0||t<m.t||t-m.t>.25?0:t-m.t;m.t=t
  const n=own(f,24);soon(f,n,B);soon(f,0,A)
  const free=!f.out&&!(f.down>0)&&!f.heldBy?.length&&!f.act&&!f.hold&&!f.draw&&!f.seam&&!(f.guard>=0)&&!f.fist?.move&&!(B[6]>0),next=hypot(B[3],B[5])
  // The gap closes or opens: two who circle each other hand to hand keep their fronts together.
  const share=free&&next>1?soft(11,36,next)*soft(5,15,gapTo(f,f.target)):0
  m.turn=wrap(m.turn-wrap(face-m.face));m.face=face // the front turned, the body did not yet
  let d=share>0?wrap(atan2(B[3],B[5])-face):0;if(abs(d)>2.5&&d*m.turn<0&&abs(m.turn)>.5)d-=Math.sign(d)*TAU // the way round they have begun
  const h=heavy(f),goal=d*share,most=dt*(share>0?9.5:14)/h;m.turn+=max(-most,min(most,(goal-m.turn)*(1-exp(-dt*(share>0?12:22)/h))))
  return m.turn
}
/** Whom the body of a person points at: the foe, or somebody that is not there in the direction they fly. */
export function front(f,p,foe,t){
  if(!FIRST.on||!known(f))return foe
  const x=foe?foe.x[0]-p.x[0]:p.face[0],y=foe?foe.x[1]-p.x[1]:p.face[1],z=foe?foe.x[2]-p.x[2]:p.face[2];if(hypot(x,z)<1e-6)return foe
  const a=course(f,t,atan2(x,z));if(abs(a)<.02)return foe
  const c=cos(a),s=sin(a),k=foe?1:20;return {...foe,x:[p.x[0]+(x*c+z*s)*k,p.x[1]+y*k,p.x[2]+(z*c-x*s)*k]}
}

const still=Object.freeze({load:0,go:0,u:Object.freeze([0,0,0]),look:0})
/** How loaded and how stretched somebody is at this moment, and which way they push. Once for each picture. t: the time of the match. */
export function will(f,t){
  if(!FIRST.on||!known(f))return still
  let m=memory.get(f);if(!m){m={t:-1,load:0,go:0,u:[0,0,0],look:0,plant:null,kick:0};memory.set(f,m)}
  if(m.t===t)return m
  const dt=m.t<0||t<m.t||t-m.t>.2?0:t-m.t;m.t=t
  const free=!f.out&&!(f.down>0)&&!f.heldBy?.length&&!f.act?.live&&!f.draw&&!f.seam&&!(f.within>=0)
  const k=brakeTo(known(f),own(f,24)),h=heavy(f);let load=0,go=0,x=0,y=0,z=0
  if(free){
    soon(f,k,C);soon(f,max(0,min(k,9)),D);soon(f,0,A);soon(f,-7,E)
    // what still lies ahead of them, against what is going on right now
    const ax=C[3]-D[3],ay=C[4]-D[4],az=C[5]-D[5],a=hypot(ax,ay,az),O=E[7]===A[7]?E:k===24?A:D,bx=D[3]-O[3],by=D[4]-O[4],bz=D[5]-O[5],b=hypot(bx,by,bz)
    go=soft(9,42,b);load=k>9?soft(8,36,a)*(1-go):0
    const s=load>go?1/(a||1):1/(b||1);if(load>go){x=ax*s;y=ay*s;z=az*s}else if(go>0){x=bx*s;y=by*s;z=bz*s}
  }
  if(!dt){m.load=load;m.go=go;m.u[0]=x;m.u[1]=y;m.u[2]=z;return m}
  // Loading takes a heavy one longer. Letting go is quick for everybody.
  const up=1-exp(-dt*24/h),off=1-exp(-dt*(go>.2?34:13)/h),ug=1-exp(-dt*30),dg=1-exp(-dt*9/h)
  m.load+=(load-m.load)*(load>m.load?up:off);m.go+=(go-m.go)*(go>m.go?ug:dg)
  if(load>.02||go>.02){const q=1-exp(-dt*26);m.u[0]+=(x-m.u[0])*q;m.u[1]+=(y-m.u[1])*q;m.u[2]+=(z-m.u[2])*q}
  m.look+=(max(load,go*.6)-m.look)*(1-exp(-dt*28))
  return m
}

// Turn everything above the hips round them, about a level axis: lengths stay.
export const spin=(p,o,ax,az,c,s)=>{const x=p.x-o.x,y=p.y-o.y,z=p.z-o.z,d=(ax*x+az*z)*(1-c);p.x=o.x+x*c-az*y*s+ax*d;p.y=o.y+y*c+(az*x-ax*z)*s;p.z=o.z+z*c+ax*y*s+az*d}
export const slide=(p,x,y,z)=>{p.x+=x;p.y+=y;p.z+=z}

/** Lay it over a drawn skeleton of the plated fighters (rush-motion.mjs). a: the drawn body, b: its motion, x: its place. */
export function gather(a,b,f,x,foot=null){
  const w=will(f,b.t);if(w.load<.01&&w.go<.01)return
  const m=a.glide,arms=(1-min(1,1.6*(m?.draw??0)))*(1-min(1,b.brace))*(1-min(1,1.3*b.hit))
  lean(a.rig,w,{s:a.rig.scale??1,heavy:heavy(f),yaw:b.yaw,stand:!!(a.pinL||a.pinR)||b.flight<.2,arms,calm:m?.calm?.5:1,first:a.pilot&1,foot})
}
/** The same for any body that stands as points: belt, chest, neck, top, arms, feet and what the hands hold. Lengths of legs and arms are kept by solving the joints again. */
export function lean(r,w,{s=1,heavy:h=1,yaw=0,stand=false,arms=1,calm=1,first=0,foot=null}){
  const [ux,uy,uz]=w.u,L=w.load*calm*(.85+.15*h),G=w.go*calm,o=r.belt
  // The hips: down and back while loading, out in front once it goes. A foot that stands stays where it stands.
  const back=(-.30*L+.17*G)*s,sink=-.20*L*s,dx=ux*back,dz=uz*back,dy=uy*back*(stand?.4:1)+sink
  const top=[r.chest,r.neck,r.top],ends=[],every=(go,...e)=>{for(const p of top)go(p,...e);for(const q of r.arms){go(q.base,...e);go(q.joint,...e);go(q.hand,...e)}for(const q of r.beams){go(q.base,...e);go(q.tip,...e)}}
  every(slide,dx,dy,dz)
  for(const q of r.feet){ends.push([q.ankle.x,q.ankle.y,q.ankle.z,q.toe.x-q.ankle.x,q.toe.y-q.ankle.y,q.toe.z-q.ankle.z]);slide(q.hip,dx,dy,dz);slide(q.knee,dx,dy,dz)}
  slide(o,dx,dy,dz)
  // The chest: over the knees while loading, behind the hips while they pull ahead. Who already lies flat in the air cannot bend further over: they draw the knees in, or rear up to brake.
  const fx=sin(yaw),fz=cos(yaw),lx=ux*.55+fx*.45*(1-hypot(ux,uz)*.5),lz=uz*.55+fz*.45*(1-hypot(ux,uz)*.5),l=hypot(lx,lz)
  if(l>.05){const bx=r.chest.x-o.x,by=r.chest.y-o.y,bz=r.chest.z-o.z,flat=max(0,min(1,(lx*bx+lz*bz)/(l*(hypot(bx,by,bz)||1)))),g=.52*L*min(1,l*1.4)*(by<0?0:1-flat*flat)-.30*G*hypot(ux,uz)*max(0,min(1,1+2*(ux*fx+uz*fz)));every(spin,o,lz/l,-lx/l,cos(g),sin(g))}
  // The legs: the knees come up under the weight, then both push out straight, one after the other.
  for(let i=0;i<2;i++){const q=r.feet[i],e=ends[i],mine=i===first,T=q.thigh??1.023*s,S=q.shin??.989*s
    if(!stand){
      const px=q.ankle.x+dx-q.hip.x,py=q.ankle.y+dy-q.hip.y,pz=q.ankle.z+dz-q.hip.z,k=1-.36*L*(mine?1:.8),n=(T+S)*.96,g=.62*G*(mine?1:.72)
      e[0]=q.hip.x+px*k+(-ux*n-px*k)*g;e[1]=q.hip.y+py*k+(-uy*n-(uy>-.4?.35:0)*n-py*k)*g;e[2]=q.hip.z+pz*k+(-uz*n-pz*k)*g
      // Something to push against within reach: the sole goes there and stays there until the leg is straight.
      if(foot){const x=foot[0]+(mine?.16:-.16)*fz*s-q.hip.x,y=foot[1]-q.hip.y,z=foot[2]-(mine?.16:-.16)*fx*s-q.hip.z,d=hypot(x,y,z),m=min(1,n/(d||1)),c=max(L*.6,min(1,G*1.6))*(d<n*1.35?1:0);e[0]+=(q.hip.x+x*m-e[0])*c;e[1]+=(q.hip.y+y*m-e[1])*c;e[2]+=(q.hip.z+z*m-e[2])*c}}
    step(q,e,T,S,fx*.35*s,.1*s,fz*.35*s)}
  // The arms: drawn back to throw, left behind by the push.
  if(arms>.02)hands(r,(-ux*.42*L-ux*.46*G)*s*arms,(-.16*L-uy*.4*G)*s*arms,(-uz*.42*L-uz*.46*G)*s*arms)
}
/** Put a foot at e (place, and where the toes point from there) and bend the knee as it was bent. */
export function step(q,e,T,S,kx=0,ky=0,kz=0){
  q.ankle.x=e[0];q.ankle.y=e[1];q.ankle.z=e[2]
  const jx=q.knee.x-(q.hip.x+q.ankle.x)/2,jy=q.knee.y-(q.hip.y+q.ankle.y)/2,jz=q.knee.z-(q.hip.z+q.ankle.z)/2
  chain(q.hip,q.knee,q.ankle,T,S,jx+kx,jy+ky,jz+kz);q.toe.x=q.ankle.x+e[3];q.toe.y=q.ankle.y+e[4];q.toe.z=q.ankle.z+e[5]
}
/** Move all hands the same way, as far as the shortest arm goes, so what they hold together stays together. */
export function hands(r,hx,hy,hz){
  let k=1
  for(const q of r.arms){if(!(q.upper>0))continue;const R=(q.upper+q.lower)*.985,gx=q.hand.x-q.base.x,gy=q.hand.y-q.base.y,gz=q.hand.z-q.base.z;if(hypot(gx+hx*k,gy+hy*k,gz+hz*k)>R){let lo=0,hi=k;for(let n=0;n<7;n++){const c=(lo+hi)/2;hypot(gx+hx*c,gy+hy*c,gz+hz*c)>R?hi=c:lo=c}k=lo}}
  hx*=k;hy*=k;hz*=k
  for(const q of r.arms){if(!(q.upper>0))continue;const jx=q.joint.x-(q.base.x+q.hand.x)/2,jy=q.joint.y-(q.base.y+q.hand.y)/2,jz=q.joint.z-(q.base.z+q.hand.z)/2;slide(q.hand,hx,hy,hz);chain(q.base,q.joint,q.hand,q.upper,q.lower,jx,jy-.02,jz)}
  for(const q of r.beams){slide(q.base,hx,hy,hz);slide(q.tip,hx,hy,hz)}
}
/** Where they look: at whom they fight, but first where they are about to go. */
export function glance(f,t,x,lookAt){
  const w=will(f,t);if(w.look<.22||f.act)return lookAt
  const p=[x[0]+w.u[0]*24,x[1]+w.u[1]*24+.6,x[2]+w.u[2]*24]
  if(!lookAt)return p
  const k=soft(.2,.6,w.look)*.8,d=hypot(lookAt[0]-x[0],lookAt[1]-x[1],lookAt[2]-x[2])||1
  return d<9?lookAt:lookAt.map((v,i)=>x[i]+(v-x[i])/d*24*(1-k)+(p[i]-x[i])*k)
}
