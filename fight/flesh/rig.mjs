// Every bone the skin hangs on, from the sixteen the fight already has. It reads; it never moves a joint.
// Rule: eyes, lids, fingers, feet, plates and threads each follow the joint that carries them. Mass: how far a finger folds and a cracked plate sags.
import {makeSaber,needs} from '../saber.mjs'
import {BONES,spin,qmul,whirl} from '../pose.mjs'
import {plates,wholeness,GONE,CRACK} from '../figure.mjs'
import {SLOTS,RIG,MOUTH,PALM,slots,stand,plateBone,grow} from './body.mjs'
import {marks,joints} from './sculpt.mjs'
import {makeThreads} from './threads.mjs'
import {makeFace} from './face.mjs'
import {plant,load} from './feet.mjs'
const {sin,min,hypot,exp}=Math
export const BONE=8 // numbers in a bone: place, size, turn
const kept=new Map()
// The middle of each plate, from the joint that carries it: a plate that has come off turns about it.
export function centres(kind){if(!kept.has(kind)){const b=grow(kind,2),S=stand(kind);kept.set(kind,plates.map((p,i)=>{const m=[0,0,0],j=BONES.indexOf(plateBone(kind,p))*3;let n=0;for(let v=0;v<b.count;v++)if(b.tag[v*4+1]===i){n++;for(let k=0;k<3;k++)m[k]+=b.pos[v*4+k]/8192}return m.map((v,k)=>n?v/n-S[j+k]:0)}))}return kept.get(kind)}
const FOLD={out:[.18,.26,.04],rest:[.34,.42,.10],focus:[1.05,1.15,.55],effort:[1.45,1.50,.80],strike:[1.50,1.55,.85],pain:[.22,.62,-.05],tired:[.22,.30,.05]} // knuckles, finger ends, thumb, in radians
export function makeRig(kind,seed=1){
  const bones=new Float32Array(slots(kind)*BONE),S=stand(kind),K=marks(kind),J=joints(kind),T=makeThreads(kind,seed),F=makeFace(kind,seed),health=new Float32Array(plates.length).fill(1),fold=[...FOLD.rest],from=(n,b)=>[0,1,2].map(k=>S[SLOTS[n]*3+k]-J[b][k]),mid=centres(kind)
  const knuckle=from('knuckleA','wristA'),tips=[0,1,2].map(k=>S[SLOTS.tipsA*3+k]-S[SLOTS.knuckleA*3+k]),thumb=from('thumbA','wristA'),put=(s,p,q,size=1)=>{const o=s*BONE;bones[o]=p[0];bones[o+1]=p[1];bones[o+2]=p[2];bones[o+3]=size;bones[o+4]=q[0];bones[o+5]=q[1];bones[o+6]=q[2];bones[o+7]=q[3]}
  let feet={a:0,b:0},saber=makeSaber(),out=0
  // armour: whole, cracked and loose, or gone. A piece the law holds is drawn where the law says. On its own because a body can
  // hold its pose while a plate it lost goes on falling.
  const wear=(B,f,{time=0,pieces=null,full}={})=>{const at=i=>[B[i*7],B[i*7+1],B[i*7+2]],turn=i=>[B[i*7+3],B[i*7+4],B[i*7+5],B[i*7+6]],add=(p,q,o)=>{const s=spin(q,o);return [p[0]+s[0],p[1]+s[1],p[2]+s[2]]}
    if(full)wholeness(f.armour,full,health);const v=Array.isArray(f.v)&&f.v.every(Number.isFinite)?min(1,hypot(...f.v)/60):0
    plates.forEach((n,i)=>{const b=SLOTS[plateBone(kind,n)],p=at(b),q=turn(b),s=SLOTS.plates+i,m=mid[i];if(health[i]>=CRACK)return put(s,p,q)
      if(health[i]>=GONE){const side=i&1?1:-1,r=qmul(q,whirl(.05+.012*v*sin(time*37+i),0,side*(.10+.02*v*sin(time*29+i*2)))),c=add(p,q,[m[0]*1.04,m[1]-.012,m[2]*1.04]);return put(s,add(c,r,[-m[0],-m[1],-m[2]]),r)}
      const l=Array.isArray(pieces)?pieces.find(o=>o.of===f&&o.plate===i):null;if(l&&Array.isArray(l.x)&&l.x.every(Number.isFinite)&&l.q.every(Number.isFinite)){const c=l.x.map((u,k)=>u-f.x[k]);return put(s,add(c,l.q,[-m[0],-m[1],-m[2]]),l.q)}
      put(s,add(p,q,m),q,0)})
  }
  return {wear,bones,health,face:F,threads:T,get feet(){return feet},get steel(){return out},step(pose,f,{dt=0,time=0,foe=null,floor=null,pieces=null,full,stow=0}={}){
    const B=pose.bone,at=i=>[B[i*7],B[i*7+1],B[i*7+2]],turn=i=>[B[i*7+3],B[i*7+4],B[i*7+5],B[i*7+6]],add=(p,q,o)=>{const s=spin(q,o);return [p[0]+s[0],p[1]+s[1],p[2]+s[2]]}
    for(let i=0;i<RIG;i++)put(i,at(i),turn(i))
    const hq=turn(SLOTS.head),hp=at(SLOTS.head);F.step(f,{dt,time,foe,head:hq,at:f.x,joint:hp});const {up,low}=F.edges()
    for(const [s,x,k] of [['A',-1,0],['B',1,1]]){const p=add(hp,hq,[x*K.eye[0],K.eye[1],K.eye[2]]);put(SLOTS['eye'+s],p,F.eyes[k]);put(SLOTS['lidU'+s],p,qmul(hq,whirl(-up,0,0)));put(SLOTS['lidL'+s],p,qmul(hq,whirl(-low,0,0)))}
    // the free hand
    const want=FOLD[F.name]??FOLD.rest,e=1-exp(-min(.1,Math.max(0,Number.isFinite(dt)?dt:0))*14);for(let k=0;k<3;k++)fold[k]+=(want[k]-fold[k])*e
    const w=turn(SLOTS.wristA),wp=at(SLOTS.wristA),more=pose.fingers??0,kq=qmul(w,whirl(0,0,fold[0]+more)),kp=add(wp,w,knuckle);put(SLOTS.knuckleA,kp,kq);put(SLOTS.tipsA,add(kp,kq,tips),qmul(kq,whirl(0,0,fold[1]+more*1.2)));put(SLOTS.thumbA,add(wp,w,thumb),qmul(w,whirl(0,fold[2],fold[2]*.35)))
    // Law: a blade put away shrinks into the mouth of the hilt, twenty times what is left a second; any guard or blow has it out again.
    {const s=Number.isFinite(stow)?min(1,Math.max(0,stow)):0,h=turn(SLOTS.wristB);out=saber(needs(f,f.charging),dt,s);put(SLOTS.blade,add(at(SLOTS.wristB),h,MOUTH),h,out);put(SLOTS.hilt,add(at(SLOTS.wristB),h,PALM),h)}
    const P=plant(kind,B,{floor}),toes=pose.toes;for(const n of ['footA','footB','toesA','toesB']){const t=toes&&n[0]==='t'?toes[n==='toesA'?0:1]:0;put(SLOTS[n],P[n].at,t?qmul(P[n].q,whirl(t,0,0)):P[n].q)};feet=load(kind,B)
    wear(B,f,{time,pieces,full})
    T.step(B,f,{dt,legs:pose.legs??0});T.write(bones)
  }}
}
