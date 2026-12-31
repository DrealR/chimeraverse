// The body rules on hulls that are drawn as a heap of stiff parts (the shifters). Each part goes with the piece of the body it belongs to:
// hips, upper body, upper and lower arm, thigh, shin. The body stands up as points (like people.mjs), the rules bend the points, and what
// every piece did becomes one turn and one step for its parts, laid over the picture the same way a broken hull is (wreck/look.mjs).
import {will,lean,heavy,FIRST,RULES} from './first.mjs'
import {trail,bodyOf} from './late.mjs'
import {known,hypot} from './behind.mjs'
import {strike} from './blow.mjs'
import {parts,put,sort,frame,BODIES,WORN} from '../games/limbs/poses.mjs'
import {swivel} from '../games/wreck/look.mjs'
const {min,max}=Math,cache=new WeakMap()
const HIP=0,TOP=1,ARM=[2,4],LEG=[6,8],SIDES=['R','L']
const P=()=>({x:0,y:0,z:0}),limb=()=>({base:P(),joint:P(),hand:P(),upper:0,lower:0}),leg=()=>({hip:P(),knee:P(),ankle:P(),toe:P(),thigh:0,shin:0})
const r={belt:P(),chest:P(),neck:P(),top:P(),arms:[limb(),limb()],feet:[leg(),leg()],beams:[]}
export const from=(ax,ay,az,bx,by,bz)=>{const n=hypot(ax,ay,az)*hypot(bx,by,bz);if(!(n>1e-9))return [0,0,0,1];const w=1+(ax*bx+ay*by+az*bz)/n;if(w<1e-6)return [0,0,0,1];const x=(ay*bz-az*by)/n,y=(az*bx-ax*bz)/n,z=(ax*by-ay*bx)/n,l=hypot(x,y,z,w);return [x/l,y/l,z/l,w/l]}
export const rot=(q,x,y,z)=>{const a=q[1]*z-q[2]*y+q[3]*x,c=q[2]*x-q[0]*z+q[3]*y,d=q[0]*y-q[1]*x+q[3]*z;return [x+2*(q[1]*d-q[2]*c),y+2*(q[2]*a-q[0]*d),z+2*(q[0]*c-q[1]*a)]}
/** Where a point of the standing hull lies in the own room of part j. */
export function inside(o,j,x){const c=put(o,0,j,[0,0,0]),e=[0,1,2].map(a=>put(o,0,j,[+(a===0),+(a===1),+(a===2)]).map((v,i)=>v-c[i])),d=x.map((v,i)=>v-c[i]);return e.map(v=>(v[0]*d[0]+v[1]*d[1]+v[2]*d[2])/(Math.pow(v[0],2)+Math.pow(v[1],2)+Math.pow(v[2],2)||1))}
/** Which piece every part belongs to, and where the joints sit. bodies: the bare hull this one is worn on. */
export function skeleton(o,rig,bare=o){
  let c=cache.get(o);if(c)return c
  const name=WORN[rig]??rig,b=BODIES[name];if(!b){cache.set(o,c={none:true});return c}
  const F=frame(bare,name),place=parts(o),piece=place.map(p=>{const k=sort(p,b);if(!k)return -1;if(k==='hip')return HIP;if(k==='top')return TOP;const n=SIDES.indexOf(k.at(-1)),arm=k[0]==='a';return (arm?ARM:LEG)[n]+(p[1]<F[(arm?'elbow':'knee')+SIDES[n]][1]?1:0)})
  if(o!==bare){cache.set(o,c={piece,none:false});return c}
  const near=(want,x)=>{let best=-1,far=1e9;place.forEach((p,j)=>{if(!p||!want.includes(piece[j]))return;const d=hypot(p[0]-x[0],p[1]-x[1],p[2]-x[2]);if(d<far){far=d;best=j}});return best<0?null:{j:best,x:inside(o,best,x)}}
  const w=F.waist,low=k=>Math.min(...place.filter((p,j)=>p&&piece[j]===k).map(p=>p[1])),pts={belt:near([HIP,TOP],w),chest:near([TOP],[w[0],w[1]+.25,w[2]]),neck:near([TOP],[w[0],w[1]+1.4,w[2]]),top:near([TOP],[w[0],w[1]+1.9,w[2]]),
    arms:SIDES.map((s,n)=>{const e=F['elbow'+s],u=F['shoulder'+s],l=low(ARM[n]+1);return [near([ARM[n]],u),near([ARM[n]],e),near([ARM[n]+1],[e[0],l,e[2]])]}),
    feet:SIDES.map((s,n)=>{const k=F['knee'+s],h=F['hip'+s];return [near([LEG[n]],h),near([LEG[n]],k),near([LEG[n]+1],[k[0],.2,k[2]]),near([LEG[n]+1],[k[0],.2,k[2]+.3])]})}
  const all=[pts.belt,pts.chest,pts.neck,pts.top,...pts.arms.flat(),...pts.feet.flat()];cache.set(o,c={piece,pts,none:all.some(p=>!p)});return c
}
const gap=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z),lay=(p,v)=>{p.x=v[0];p.y=v[1];p.z=v[2]}
const list_=q=>[q.belt,q.chest,q.neck,q.top,...q.arms.flatMap(a=>[a.base,a.joint,a.hand]),...q.feet.flatMap(a=>[a.hip,a.knee,a.ankle,a.toe])],points=list_(r),was=points.map(()=>[0,0,0]) // belt chest neck top | 4..9 arms | 10..17 legs
/** Stand the hull up as it is drawn right now. Returns the points, measured from the foot of its axis. */
export function stand(o,c,{frame:[a,b,k],angles,scale}){
  const at=p=>{const u=put(o,a,p.j,p.x),v=k?put(o,b,p.j,p.x):u;return swivel(angles,u.map((q,i)=>q+(v[i]-q)*k)).map(q=>q*scale)}
  const t=c.pts;[t.belt,t.chest,t.neck,t.top,...t.arms.flat(),...t.feet.flat()].forEach((p,i)=>{const v=at(p);was[i]=v;lay(points[i],v)})
  for(const q of r.arms){q.upper=gap(q.base,q.joint);q.lower=gap(q.joint,q.hand)}for(const q of r.feet){q.thigh=gap(q.hip,q.knee);q.shin=gap(q.knee,q.ankle)}
  return r
}
/** What each of the ten pieces did: a turn and a step. */
export function moved(){
  const S=[],go=(i,j,p,e)=>{const a=was[i],b=was[j],q=from(b[0]-a[0],b[1]-a[1],b[2]-a[2],e.x-p.x,e.y-p.y,e.z-p.z),u=rot(q,...a);return [...q,p.x-u[0],p.y-u[1],p.z-u[2]]}
  S[HIP]=[0,0,0,1,r.belt.x-was[0][0],r.belt.y-was[0][1],r.belt.z-was[0][2]];S[TOP]=go(0,2,r.belt,r.neck)
  for(let n=0;n<2;n++){const a=r.arms[n],l=r.feet[n],i=4+n*3,k=10+n*4;S[ARM[n]]=go(i,i+1,a.base,a.joint);S[ARM[n]+1]=go(i+1,i+2,a.joint,a.hand);S[LEG[n]]=go(k,k+1,l.hip,l.knee);S[LEG[n]+1]=go(k+1,k+2,l.knee,l.ankle)}
  return S
}
export function write(o,c,S,slot){const d=slot.data?.length===o.joints*8?slot.data:slot.data=new Float32Array(o.joints*8);for(let j=0;j<o.joints;j++){const m=S[c.piece[j]]??[0,0,0,1,0,0,0];for(let k=0;k<7;k++)d[j*8+k]=m[k]}return d}
/** The same turn for one point of part j, for whoever draws something round the body (aura/skin.mjs). */
export function bentPoint(slot,j,p){if(!slot?.data)return p;const d=slot.data,o=j*8,v=rot([d[o],d[o+1],d[o+2],d[o+3]],p[0],p[1],p[2]);return [v[0]+d[o+4],v[1]+d[o+5],v[2]+d[o+6]]}
/** Right after a shifter's own entries went onto the list. b: its motion, m: how far it is folded into a car or a jet. */
export function ownPlates(list,at,hulls,f,b,m,t,{calm=false}={}){
  if(!FIRST.on||!known(f)||RULES.upto<1||f.out||m.car+m.wing>.02)return false
  const e=list[at],o=hulls[e?.rig]?.source;if(!o)return false
  const c=skeleton(o,e.rig);if(c.none)return false
  const w=will(f,t),body=bodyOf(f),q=stand(o,c,e),g=calm?.5:1,air=b.flight>=.2,foot=RULES.upto>1&&body.push?.plant?body.push.plant.map((v,i)=>v-(e.x[i]-(i===1?e.pivot:0))):null
  if(w.load>=.01||w.go>=.01)lean(q,w,{s:1,heavy:heavy(f),yaw:e.angles[1],stand:!air,arms:f.act?0:1,calm:g,first:f.i&1,foot})
  if(RULES.upto>2)trail(q,f,t,{s:1,stand:!air,arms:f.act?.25:1,trunk:f.act?.5:1,legs:max(0,min(1,(b.flight-.2)*2)),calm:g})
  const off=[e.x[0]-f.x[0],e.x[1]-e.pivot-f.x[1],e.x[2]-f.x[2]];if(RULES.upto>3)strike(q,f,t,off.map(v=>-v),{s:1,stand:!air,calm:g})
  const S=moved(),slots=body.slots??=[]
  body.soles=q.feet.map(l=>[l.ankle.x+off[0],l.ankle.y-.15+off[1],l.ankle.z+off[2]]);body.palms=q.arms.map(l=>[l.hand.x+off[0],l.hand.y+off[1],l.hand.z+off[2]])
  for(let n=at;n<list.length;n++){const s=hulls[list[n].rig]?.source;if(!s)continue;const k=skeleton(s,list[n].rig,o);if(k.none)continue;const slot=slots[n-at]??={data:null,t:-1};write(s,k,S,slot);slot.t=t;list[n].bent=slot}
  return true
}
