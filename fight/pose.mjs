import {FRAMES as KIN_FRAMES,WAYS as KIN_WAYS} from './flesh/kin.mjs'
// How a body carries itself. Nothing here decides a fight. It reads what the
// fight already did to a fighter (speed, push, wind-up, stun) and answers with
// sixteen bones, so a figure, a ghost or a friend can be hung on them.
//
// Rule: thrust, twist, inertia and a hinge set where every bone goes.
// Mass: the stances, the breath and the point of a toe, chosen for the eye.
import {lieOf,dropOf,lay,headingOf,tipped} from './down-pose.mjs'
import {swimIn,swimTip} from './swim.pose.mjs'
import {headlong} from './ahead.mjs' // nobody dives lying on their back
import {handStance,wear,planted} from './fists.pose.mjs'
export const BONES=Object.freeze(['pelvis','chest','head','shoulderA','elbowA','wristA','shoulderB','elbowB','wristB','hipA','kneeA','ankleA','hipB','kneeB','ankleB','back'])
export const LINKS=Object.freeze({pelvis:null,chest:'pelvis',head:'chest',shoulderA:'chest',elbowA:'shoulderA',wristA:'elbowA',shoulderB:'chest',elbowB:'shoulderB',wristB:'elbowB',hipA:'pelvis',kneeA:'hipA',ankleA:'kneeA',hipB:'pelvis',kneeB:'hipB',ankleB:'kneeB',back:'chest'})
const {sin,cos,sqrt,hypot,min,max,abs,exp,atan2,acos,PI,ceil,floor}=Math
// A side is -x, B side is +x and holds the blade. Metres, as drawn.
const build=({waist,neck,span,high,arm,fore,hips,drop,thigh,shin,back})=>({pelvis:[0,-.26,0],chest:[0,waist,0],head:[0,neck,.02],shoulderA:[-span,high,0],elbowA:[0,-arm,0],wristA:[0,-fore,0],shoulderB:[span,high,0],elbowB:[0,-arm,0],wristB:[0,-fore,0],hipA:[-hips,-drop,0],kneeA:[0,-thigh,0],ankleA:[0,-shin,0],hipB:[hips,-drop,0],kneeB:[0,-thigh,0],ankleB:[0,-shin,0],back})
const frames={
  aster:build({waist:.22,neck:1.10,span:.74,high:.84,arm:.68,fore:.66,hips:.27,drop:.18,thigh:.88,shin:.90,back:[0,.72,-.34]}),
  oro:build({waist:.20,neck:1.12,span:.98,high:.78,arm:.72,fore:.76,hips:.36,drop:.16,thigh:.74,shin:.80,back:[0,.62,-.52]}),
  ...Object.fromEntries(Object.entries(KIN_FRAMES).map(([k,v])=>{const [e,w]=v.lean??[0,0];return [k,{...build(v),...(v.root===undefined?null:{pelvis:[0,v.root,0]}),elbowA:[-e,-v.arm,0],elbowB:[e,-v.arm,0],wristA:[-w,-v.fore,0],wristB:[w,-v.fore,0]}]}))
}
export const kindOf=k=>typeof k==='string'&&Object.hasOwn(frames,k)?k:'aster'
export const kinds=Object.freeze(Object.keys(frames))
export function rest(kind){const f=frames[kindOf(kind)],o={};for(const b of BONES)o[b]={at:[...f[b]],length:hypot(...f[b])};return o}
export const PALM=.17,BLADE=3.4,LEND=.75

// ------------------------------------------------------------- small maths
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=hypot(a[0],a[1],a[2]);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]}
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
export const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
export const whirl=(x,y,z)=>{const a=hypot(x,y,z);if(a<1e-9)return [0,0,0,1];const s=sin(a/2)/a;return [x*s,y*s,z*s,cos(a/2)]} // a turn, written as axis times angle
const back=q=>[-q[0],-q[1],-q[2],q[3]],round=q=>{const l=hypot(...q)||1;return [q[0]/l,q[1]/l,q[2]/l,q[3]/l]}
export const frame=(x,y,z)=>{const t=x[0]+y[1]+z[2];let s;if(t>0){s=sqrt(t+1)*2;return round([(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4])}if(x[0]>y[1]&&x[0]>z[2]){s=sqrt(1+x[0]-y[1]-z[2])*2;return round([s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s])}if(y[1]>z[2]){s=sqrt(1+y[1]-x[0]-z[2])*2;return round([(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s])}s=sqrt(1+z[2]-x[0]-y[1])*2;return round([(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s])}
const slerp=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;return round([a[0]+(b[0]*s-a[0])*t,a[1]+(b[1]*s-a[1])*t,a[2]+(b[2]*s-a[2])*t,a[3]+(b[3]*s-a[3])*t])}
const num=(v,lo,hi,or=0)=>typeof v==='number'&&v===v?v<lo?lo:v>hi?hi:v:or
const vec=(v,cap,or)=>{if(!Array.isArray(v)||v.length<3||![v[0],v[1],v[2]].every(Number.isFinite))return or;const l=hypot(v[0],v[1],v[2]);return l>cap?l<Infinity?[v[0]/l*cap,v[1]/l*cap,v[2]/l*cap]:or:[v[0],v[1],v[2]]}
const own=(o,k)=>{try{return o!==null&&typeof o==='object'?o[k]:undefined}catch{return undefined}} // a field that throws is a field that is not there

// ------------------------------------------------------------- the laws
const SWERVE=1.1 // how far, in radians, a swing may be tilted to meet its mark
export const LEAN=1.15,G=16.7,DRAG=.0023 // the fight's own gravity, and the air a body has to push through
// Thrust holds the weight, pushes the air aside and changes the speed. A body points its head along it.
export function leanOf(v,a,face=[0,0,1]){
  const s=hypot(v[0],v[1],v[2])*DRAG,t=[v[0]*s+a[0],G+v[1]*s+a[1],v[2]*s+a[2]],flat=hypot(t[0],t[2]),angle=min(LEAN,flat<1e-6&&t[1]>=0?0:atan2(flat,t[1])),way=headlong(t,flat,face)
  return {angle,up:[way[0]*sin(angle),cos(angle),way[2]*sin(angle)]}
}
// No ground to push on: the chest turns one way, the hips the other, each by the other's share of the inertia.
export const ACROSS=Object.freeze({above:26,below:20})
export const coil=t=>({chest:t*ACROSS.below/(ACROSS.above+ACROSS.below),hips:-t*ACROSS.above/(ACROSS.above+ACROSS.below),...ACROSS})
// A push that lands off the centre turns the body: turning = arm of the push x change of speed / (height squared / 12).
const ARM=[.03,.10,0],ROUND=16*4/12/4,MOST=16
const knock=(q,dv)=>{const w=cross(spin(q,ARM),dv).map(x=>x/ROUND),l=hypot(...w);return l>MOST?w.map(x=>x*MOST/l):w}
// A limb is a rod on a hinge: when the trunk is thrown, the rod is left behind. 3/2 of the speed over its length.
const lag=(rod,length,dv)=>cross(rod,dv).map(x=>-1.5*x/length)

// ------------------------------------------------------------- the stances
// Each joint is a turn (axis times angle, radians). Limbs hang down at zero. Forward is -x, a knee and an elbow count their own fold.
const J=['chest','neck','armA','foldA','handA','armB','foldB','handB','legA','bendA','footA','legB','bendB','footB','twist'],SLOT=Object.fromEntries(J.map((n,k)=>[n,k*3])),SIZE=J.length*3
const stance=(o,base)=>{const t=base?base.slice():new Float64Array(SIZE);for(const k in o){const v=o[k];if(typeof v==='number')t[SLOT[k]]=v;else t.set(v,SLOT[k])}return t}
const S={aster:{},oro:{}}
S.aster.hover=stance({twist:.5,chest:[.05,0,0],armA:[-.38,0,-.42],foldA:1.05,handA:[-.1,0,0],armB:[.22,0,.52],foldB:.80,handB:[.25,0,0],legA:[-.62,0,-.10],bendA:1.10,footA:[.55,0,0],legB:[.20,0,.13],bendB:.34,footB:[.80,0,0]})
S.oro.hover=stance({twist:-.12,chest:[.10,0,0],armA:[-.16,0,-.56],foldA:.86,armB:[-.10,0,.60],foldB:.78,handB:[.2,0,0],legA:[-.34,0,-.27],bendA:.62,footA:[-.05,0,0],legB:[-.04,0,.29],bendB:.42,footB:[-.10,0,0]}) // a heavy one stands on the air, flat
S.aster.fly=stance({twist:.1,chest:[-.12,0,0],armA:[.72,0,-.40],foldA:.22,armB:[.80,0,.40],foldB:.18,handB:[1.2,0,0],legA:[.10,0,-.05],bendA:.16,footA:[1.05,0,0],legB:[-.22,0,.07],bendB:.62,footB:[1.05,0,0]})
S.oro.fly=stance({twist:.35,chest:[-.06,0,0],armA:[-2.35,0,-.25],foldA:.45,armB:[.62,0,.46],foldB:.40,handB:[1.1,0,0],legA:[.14,0,-.12],bendA:.30,footA:[.95,0,0],legB:[-.10,0,.13],bendB:.55,footB:[.95,0,0]})
for(const [k,v] of Object.entries(KIN_WAYS))S[k]={hover:stance(v.hover),fly:stance(v.fly)}
const tuck={legA:[-1.0,0,-.10],bendA:1.45,footA:[.5,0,0],legB:[-.25,0,.14],bendB:1.0,footB:[.7,0,0]},lunge={legA:[-1.05,0,-.12],bendA:1.25,footA:[.4,0,0],legB:[.62,0,.12],bendB:.22,footB:[1.0,0,0]},away={armA:[.85,0,-.45],foldA:1.0}
const hurt_=stance({twist:.35,chest:[.60,0,-.10],armA:[-.50,.25,.62],foldA:1.95,armB:[.10,0,.30],foldB:.35,handB:[.9,0,0],legA:[-.75,0,-.06],bendA:1.30,footA:[.7,0,0],legB:[-.12,0,.12],bendB:.62,footB:[.8,0,0]}) // folded over what it lost, the free arm across, the blade hanging
const tended=stance({twist:0,chest:[.16,0,0],armA:[.12,0,-.80],foldA:.38,handA:[-.3,0,0],armB:[.12,0,.80],foldB:.38,handB:[.5,0,0]}) // open, so that a friend can reach
const grasp={...lunge,twist:.9,chest:[.12,0,0],armA:[-1.3,0,-.10],foldA:.25,armB:[.85,0,.55],foldB:.9,handB:[1.1,0,0]} // one open hand goes out, the blade goes back
const haul={twist:0,chest:[-.06,0,0],armA:[-2.80,0,-.10],foldA:.30,handA:[-.5,0,0],armB:[-2.80,0,.10],foldB:.30,handB:[-.5,0,0],legA:[-.42,0,-.20],bendA:.62,footA:[.5,0,0],legB:[.06,0,.20],bendB:.50,footB:[.6,0,0]} // something over the head on two flat hands
const guard={twist:0,chest:[.24,0,0],armA:[-1.12,.12,.10],foldA:1.72,handA:[0,0,0],armB:[-1.22,-.12,-.10],foldB:1.62,handB:[0,-1.35,0],legA:[-.95,0,-.06],bendA:1.40,footA:[.5,0,0],legB:[-.45,0,.10],bendB:1.15,footB:[.6,0,0]}
// A cut: where it is wound to, where it meets, where it runs on to, and the way it travels (side, up, ahead).
const met=(twist,side)=>({...lunge,...away,twist,chest:[.10,0,0],armB:[-1.42,0,side],foldB:.06,handB:[1.34,0,0]})
const cuts={
  down:{way:[-.2,-.8,.55],wound:{...tuck,twist:.7,chest:[-.28,0,0],armA:[-.80,0,-.30],foldA:.95,armB:[-2.55,0,.42],foldB:1.35,handB:[.15,0,0]},met:met(-.5,-.05),past:{...lunge,...away,twist:-.9,chest:[.50,0,0],armB:[-.42,0,-.52],foldB:.22,handB:[1.3,0,0]}},
  up:{way:[0,.85,.5],wound:{...tuck,twist:.7,chest:[.42,0,0],armA:[-.95,0,-.25],foldA:.9,armB:[.04,0,.10],foldB:.05,handB:[1.1,0,0]},met:met(-.5,.05),past:{...lunge,...away,twist:-.8,chest:[-.30,0,0],armB:[-2.40,0,.30],foldB:.12,handB:[1.3,0,0]}},
  right:{way:[.85,.1,.5],wound:{...tuck,twist:-1.5,chest:[.16,0,0],armA:[.35,0,-.35],foldA:1.1,armB:[-1.05,0,-1.05],foldB:1.25,handB:[.2,-.9,0]},met:met(.1,.10),past:{...lunge,...away,twist:1.5,chest:[0,0,0],armB:[-.55,0,1.50],foldB:.10,handB:[1.3,0,0]}},
  left:{way:[-.85,.1,.5],wound:{...tuck,twist:1.6,chest:[.06,0,0],armA:[-.95,0,-.1],foldA:1.0,armB:[.10,0,1.40],foldB:.80,handB:[1.65,.85,0]},met:met(-.1,-.05),past:{...lunge,...away,twist:-1.6,chest:[.12,0,0],armB:[-1.15,0,-1.15],foldB:.55,handB:[1.2,0,0]}},
  thrust:{way:[0,0,1],wound:{...tuck,twist:1.3,chest:[.05,0,0],armA:[-1.05,0,-.05],foldA:.5,armB:[.85,0,.45],foldB:1.95,handB:[1.1,0,0]},met:met(-1.0,-.05),past:{...lunge,...away,twist:-1.3,chest:[.16,0,0],armB:[-1.50,0,-.12],foldB:.02,handB:[1.45,0,0]}}
}
const order={up:['up'],down:['down'],right:['right'],left:['left'],circle:['left'],triangle:['down','right','up'],zed:['right','left'],tap:['thrust'],square:['thrust']}
const cutOf=(shape,left)=>{const l=typeof shape==='string'&&Object.hasOwn(order,shape)?order[shape]:order.tap;return cuts[l[max(0,min(l.length-1,l.length-floor(num(left,1,9,1))))]]}
export const wayOf=(shape,left=1)=>[...cutOf(shape,left).way]
// What a power looks like as it leaves: one open hand, two wide arms, or everything lifted and thrown.
const casts={beam:{...lunge,twist:1.2,chest:[.02,0,0],armA:[-1.5,0,.02],foldA:.04,handA:[-1.3,0,0],armB:[.8,0,.5],foldB:1.5},well:{twist:0,chest:[-.32,0,0],armA:[-1.2,0,-1.15],foldA:.30,handA:[-.7,0,0],armB:[-1.2,0,1.15],foldB:.30,handB:[-.7,0,0],legA:[-.35,0,-.3],bendA:.6,legB:[.1,0,.3],bendB:.5},hurl:{...tuck,twist:0,chest:[-.25,0,0],armA:[-2.6,0,-.35],foldA:.35,handA:[-.4,0,0],armB:[-2.6,0,.35],foldB:.35,handB:[-.4,0,0]}}
for(const k of Object.keys(S))for(const [n,b] of [['guard',guard],['grasp',grasp],['haul',haul],...Object.entries(casts)])S[k][n]=stance(b,S[k].hover)
for(const c of Object.values(cuts))for(const n of ['wound','met','past'])c[n]=Object.fromEntries(Object.keys(S).map(k=>[k,stance(c[n],S[k].hover)]))
Object.assign(S.oro.guard.subarray(SLOT.armA),[-1.25,.1,.22]);Object.assign(S.oro.guard.subarray(SLOT.armB),[-1.32,-.1,-.22]) // broad shoulders close further in

const RODS=[['armA',[0,-1,0],1.4],['armB',[0,-1,0],1.4],['legA',[0,-1,0],1.8],['legB',[0,-1,0],1.8],['neck',[0,1,0],1.1],['chest',[0,1,0],2.4]]
const H=1/240,FEET={foldA:2.55,foldB:2.55,bendA:2.45,bendB:2.45},REACHES={chest:.9,neck:1.15,handA:1.9,handB:1.9,footA:1.25,footB:1.25,armA:3.05,armB:3.05,legA:1.9,legB:1.9,twist:2}

export function makePose(kind){
  const who=kindOf(kind),F=frames[who],own_=S[who],aim=new Float64Array(SIZE),now=own_.hover.slice(),go=new Float64Array(SIZE)
  const bone=new Float64Array(BONES.length*7),hand=[0,0,0],tip=[0,0,0],grip=[0,0,0]
  let most=0
  let sunk=0,heads=null // how far the hips are down, and which way it lies (down-pose.mjs)
  // What a body has lost, by its own count of blocks: nothing gone 0, nearly half gone 1.
  const lost=armour=>{const c=own(armour,'cells');if(!ArrayBuffer.isView(c)||!(c.length<=4096))return 0;let n=0;for(let i=0;i<c.length;i++)if(c[i]>0)n++;most=max(most,n);return most?min(1,2.2*(1-n/most)):0}
  let q=null,cutting=false,w=[0,0,0],wasV=null,push=[0,0,0],muscle=1,t=0,lastAct=null,after=0,ran=null,missed=false,cast=null,castFor=0,charge=null,down=0,drive=0,driveV=0,struck=0,blow=[0,0,0],reachA=0,reachB=0,palm=0,mark=null,middle=null,aimed=0,goalA=null,goalB=null,X=[0,0,0],lefty=false
  const Q=new Array(BONES.length).fill(null).map(()=>[0,0,0,1]),P=new Array(BONES.length).fill(null).map(()=>[0,0,0])
  const mix=(to,k)=>{for(let j=0;j<SIZE;j++)aim[j]+=(to[j]-aim[j])*k}
  // The same stance with the blade in the other hand: both arms trade places, and the back turns the other way.
  const swapped=()=>{for(const n of ['arm','hand']){const a=SLOT[n+'A'],b=SLOT[n+'B'];for(let i=0;i<3;i++){const s=i?-1:1,v=aim[a+i];aim[a+i]=aim[b+i]*s;aim[b+i]=v*s}}const a=SLOT.foldA,b=SLOT.foldB,v=aim[a];aim[a]=aim[b];aim[b]=v;aim[SLOT.twist]*=-1;aim[SLOT.chest+1]*=-1;aim[SLOT.chest+2]*=-1}
  const joint=n=>{const j=SLOT[n];return whirl(now[j],now[j+1],now[j+2])}
  const hang=(b,parent,turn)=>{const at=F[BONES[b]],o=spin(Q[parent],at);for(let k=0;k<3;k++)P[b][k]=P[parent][k]+o[k];Q[b]=qmul(Q[parent],turn)}
  // Two bones and a target make a triangle. The elbow goes to the outside.
  function send(side,goal,k){
    const s=side?6:3,b=F[BONES[s+1]][1],c=F[BONES[s+2]][1]-PALM,a1=-b,b1=-c,d=[goal[0]-P[s][0],goal[1]-P[s][1],goal[2]-P[s][2]],l=max(abs(a1-b1)+.05,min(a1+b1-1e-4,hypot(...d))),n=unit(d)
    const pole=spin(Q[1],[side?.55:-.55,-1,-.45]),out=unit(pole.map((v,i)=>v-n[i]*dot(pole,n))),c1=max(-1,min(1,(a1*a1+l*l-b1*b1)/(2*a1*l))),s1=sqrt(1-c1*c1),u=[0,1,2].map(i=>n[i]*c1+out[i]*s1),fold=PI-acos(max(-1,min(1,(a1*a1+b1*b1-l*l)/(2*a1*b1))))
    const f=[0,1,2].map(i=>n[i]*l-u[i]*a1),y=u.map(v=>-v),z0=f.map((v,i)=>v-u[i]*dot(f,u)),z=hypot(...z0)>1e-7?unit(z0):unit(cross(cross(y,spin(Q[1],[0,0,1])),y)),j=SLOT[side?'foldB':'foldA'],bent=now[j]+(fold-now[j])*k
    Q[s]=slerp(Q[s],frame(cross(y,z),y,z),k);const e=spin(Q[s],F[BONES[s+1]]);for(let i=0;i<3;i++)P[s+1][i]=P[s][i]+e[i];Q[s+1]=qmul(Q[s],whirl(-bent,0,0));shown[side]=bent
    const h=spin(Q[s+1],F[BONES[s+2]]);for(let i=0;i<3;i++)P[s+2][i]=P[s+1][i]+h[i];Q[s+2]=slerp(Q[s+2],Q[s+1],k)
  }
  // What an arm cannot reach, the back turns toward: just far enough to bring the shoulder within an arm's length.
  function lend(side,goal,k){
    const b=side?6:3,s=spin(Q[1],F[BONES[b]]),g=[0,1,2].map(i=>goal[i]-P[1][i]),l=hypot(...s),far=hypot(...g),arm=.97*(PALM-F[BONES[b+1]][1]-F[BONES[b+2]][1]);if(far<1e-6||hypot(goal[0]-P[1][0]-s[0],goal[1]-P[1][1]-s[1],goal[2]-P[1][2]-s[2])<=arm)return
    const apart=acos(max(-1,min(1,dot(s,g)/(l*far)))),near=acos(max(-1,min(1,(far*far+l*l-arm*arm)/(2*far*l)))),a=min(LEND,max(0,apart-near))*k,n=unit(cross(s,g));Q[1]=qmul(whirl(n[0]*a,n[1]*a,n[2]*a),Q[1])
  }
  // A cut is aimed: the whole swing is tilted so that where it is meant to meet, the point of the blade lies on the line from the shoulder to the middle of the other one.
  function steer(){
    const m=mark.met[who],turn=n=>whirl(m[SLOT[n]],m[SLOT[n]+1],m[SLOT[n]+2]),c=qmul(qmul(q,whirl(0,coil(m[SLOT.twist]).chest,0)),turn('chest')),a=qmul(c,turn('armB')),e=qmul(a,whirl(-m[SLOT.foldB],0,0)),h=qmul(e,turn('handB')),s=spin(c,F.shoulderB),u=[spin(a,F.elbowB),spin(e,F.wristB),spin(h,[0,-PALM,BLADE])].reduce((x,y)=>x.map((v,k)=>v+y[k])),d=[0,1,2].map(k=>middle[k]-P[1][k]-s[k])
    if(hypot(...d)<.3)return [0,0,0];const n=unit(u),g=unit(d),axis=cross(n,g),l=hypot(...axis),turnBy=min(SWERVE,atan2(l,dot(n,g)));return l<1e-6?[0,0,0]:axis.map(v=>v/l*turnBy)
  }
  const shown=[0,0];let plant=0
  function place(){ // from the hips outward
    const c=coil(now[SLOT.twist]);P[0]=spin(q,F.pelvis);P[0][1]-=sunk;Q[0]=qmul(q,whirl(0,c.hips,0))
    const o=spin(q,F.chest);for(let k=0;k<3;k++)P[1][k]=P[0][k]+o[k];Q[1]=qmul(qmul(q,whirl(0,c.chest,0)),joint('chest'));const eyes=qmul(Q[1],joint('neck'))
    if(reachA>1e-3&&goalA)lend(0,goalA,min(1,reachA*1.0005));if(reachB>1e-3&&goalB)lend(1,goalB,min(1,reachB*1.0005))
    hang(2,1,joint('neck'));Q[2]=eyes;hang(15,1,[0,0,0,1])
    for(const [s,n] of [[3,'A'],[6,'B']]){hang(s,1,joint('arm'+n));hang(s+1,s,whirl(-now[SLOT['fold'+n]],0,0));hang(s+2,s+1,joint('hand'+n));shown[s===6?1:0]=now[SLOT['fold'+n]]}
    if(aimed>1e-3&&mark&&middle){const r=steer(),R=whirl(...r.map(v=>v*aimed)),s=P[6];for(const b of [7,8]){const o=spin(R,[0,1,2].map(k=>P[b][k]-s[k]));P[b]=o.map((v,k)=>v+s[k])}for(const b of [6,7,8])Q[b]=qmul(R,Q[b])}
    for(const [s,n] of [[9,'A'],[12,'B']]){hang(s,0,joint('leg'+n));hang(s+1,s,whirl(now[SLOT['bend'+n]],0,0));hang(s+2,s+1,joint('foot'+n))}
    if(reachA>1e-3&&goalA)send(0,goalA,min(1,reachA*1.0005));if(reachB>1e-3&&goalB)send(1,goalB,min(1,reachB*1.0005))
    if(plant>1e-3){const up=planted(P[11][1],P[14][1])*plant;for(const p of P)p[1]+=up} // the lower foot is on the floor
    for(let b=0;b<BONES.length;b++){const j=b*7;bone[j]=P[b][0];bone[j+1]=P[b][1];bone[j+2]=P[b][2];for(let k=0;k<4;k++)bone[j+3+k]=Q[b][k]}
    const g=spin(Q[5],[0,-PALM,0]),h=spin(Q[8],[0,-PALM,0]),z=spin(Q[lefty?5:8],[0,0,BLADE]);for(let k=0;k<3;k++){grip[k]=P[5][k]+g[k];hand[k]=lefty?grip[k]:P[8][k]+h[k];tip[k]=hand[k]+z[k]}
  }
  const self={kind:who,bone,hand,tip,grip,get q(){return q},get drive(){return drive},get spin(){return hypot(...w)},get limp(){return 1-muscle},get charge(){return charge??0},get cutting(){return cutting},get open(){return palm},get time(){return t},
    fold:n=>n==='elbowA'?shown[0]:n==='elbowB'?shown[1]:now[SLOT[n==='kneeA'?'bendA':'bendB']],
    step(f,opts){
      const dt=num(own(opts,'dt'),0,.1,0),x=vec(own(f,'x'),1e7,X),v=vec(own(f,'v'),1200,[0,0,0]),face=unit(vec(own(f,'face'),1,[0,0,1])),act=own(f,'act'),foe=vec(own(own(opts,'foe'),'x'),1e7,null),foeV=vec(own(own(opts,'foe'),'v'),1200,[0,0,0])
      const stun=num(own(f,'down'),0,9,0),guarding=num(own(f,'guard'),-1,99,-1)>=0,wait=num(own(f,'wait'),0,9,0),full=num(own(f,'charge'),0,1e12,0),reach=own(opts,'reach'),brace=num(own(opts,'brace'),0,2,0),load=num(own(opts,'load'),0,1,0),speed=hypot(...v)
      X=x;t+=dt;lefty=own(opts,'left')===true;if(!q){q=[0,0,0,1];const p=unit([face[0],0,face[2]]);q=frame(cross([0,1,0],p),[0,1,0],p);wasV=v}
      const dv=[v[0]-wasV[0],v[1]-wasV[1],v[2]-wasV[2]],hit=stun>down+.05&&stun>.12;wasV=v;struck=hit?.10:max(0,struck-dt)
      if(dt>0){const k=1-exp(-dt/.12);for(let j=0;j<3;j++)push[j]+=(max(-3e3,min(3e3,dv[j]/dt))*.06-push[j])*k}
      // ---- what is it doing?
      const laid=lieOf(f),limp=stun>.12&&!(laid>.04),to=foe?unit([foe[0]-x[0],foe[1]-x[1],foe[2]-x[2]]):face,ahead=spin(back(q),to),hands=own(act,'kind')==='grab',on=act!==null&&typeof act==='object'&&!hands,live=on&&own(act,'live')===true,left=num(own(act,'left'),1,9,1)
      if(lastAct&&(lastAct.live&&!live||!on&&wait>lastAct.wait+.05||on&&left<lastAct.left)){after=on?.05:wait>.3?.46:.32;ran=lastAct.cut;missed=!on&&wait>.3;if(!missed&&!lefty){const past=ran.past[who];for(const n of ['armB','chest'])for(let i=0,j=SLOT[n];i<3;i++)go[j+i]+=(past[j+i]-now[j+i])*9;go[SLOT.twist]+=(past[SLOT.twist]-now[SLOT.twist])*9} // the blade was moving when it met, so the arm runs on
        if(missed){const on=spin(q,[-ran.way[1]*6,ran.way[0]*9,0]);w=w.map((s,k)=>s+on[k])}} // nothing stopped the blade, so it takes the body with it
      lastAct=on?{live,left,wait,cut:cutOf(own(act,'shape'),left)}:null
      const spent=charge===null?0:charge*4e7-full;if(spent>4e6){cast=spent>12.5e6?'beam':spent>9e6?'well':spent>6e6?'hurl':null;castFor=cast?.42:0;driveV=max(driveV,14)}
      charge=min(1,full/4e7);after=max(0,after-dt);castFor=max(0,castFor-dt)
      const fast=max(0,min(1,(speed-45)/130)),easy=fast*fast*(3-2*fast),step_=own(f,'step');aim.set(own_.hover);if(!limp)mix(own_.fly,step_?1:easy)
      const lift=atan2(ahead[1],max(.05,hypot(ahead[0],ahead[2]))) // where the other one is, once the body itself has leaned
      let stiff=15,hard=.8,raised=0,only=null;cutting=false
      if(limp){ // the wind has it: every limb streams back along the way it flies
        const u=spin(back(q),speed>1?v.map(s=>-s/speed):[0,1,0]);stiff=5+min(9,speed*.06);hard=.35
        for(const [n,rod,most] of [['armA',1,2.2],['armB',1,2.2],['legA',.8,1.25],['legB',.8,1.25]]){const a=min(most,acos(max(-1,min(1,-u[1])))*rod),l=hypot(u[2],u[0])||1,j=SLOT[n];aim[j]=-u[2]/l*a;aim[j+1]=0;aim[j+2]=u[0]/l*a+(n.endsWith('A')?-.22:.22)}
        aim[SLOT.bendA]=1.45;aim[SLOT.bendB]=.55;aim[SLOT.footA]=1.0;aim[SLOT.footB]=.85;aim[SLOT.foldA]=.45;aim[SLOT.foldB]=.30;aim[SLOT.chest]=u[2]*.30;aim[SLOT.twist]=.4
        if(hit){const l=hypot(...dv);blow=l>1?spin(back(q),dv).map(s=>s/l):[0,0,-1]}
        if(struck>0){ // the instant of the blow: the middle goes first, so the trunk folds over it and both arms are flung wide
          stiff=46;hard=.75;aim[SLOT.chest]=-blow[2]*.5+.28*abs(blow[1]);aim[SLOT.chest+2]=blow[0]*.5;aim[SLOT.twist]=blow[0]*.9
          for(const [n,s] of [['A',-1],['B',1]]){aim.set([blow[2]*.45,0,s*1.45],SLOT['arm'+n]);aim[SLOT['fold'+n]]=.25;aim.set([blow[2]*(s<0?1.0:.35),0,s*.38],SLOT['leg'+n]);aim[SLOT['bend'+n]]=s<0?.9:.3}
        }
      }else if(guarding){aim.set(own_.guard);stiff=34;raised=1}
      else if(lastAct&&(live||after<=0)){const c=lastAct.cut;if(!live){aim.set(c.wound[who]);stiff=20}
        else{const gap=foe?hypot(foe[0]-x[0],foe[1]-x[1],foe[2]-x[2])-4.6:0,closing=foe?-(dot([foeV[0]-v[0],foeV[1]-v[1],foeV[2]-v[2]],to)):0,near=!foe||gap<=max(3,closing*.05);aim.set(near?c.met[who]:c.wound[who]);if(foe){mark=c;middle=[foe[0]-x[0],foe[1]-x[1],foe[2]-x[2]]}if(near){stiff=44;cutting=true}else{mix(own_.fly,.35);only='legs'}}}
      else if(after>0&&ran){cutting=true;aim.set(ran.past[who]);stiff=missed?16:30;hard=.5}
      else if(hands){aim.set(own_.grasp);stiff=26;hard=.7;raised=1}
      else if(load>0&&!on){ // held up: the heavier it is the further the knees go, the back gives and the arms shake
        const k=load*load*(3-2*load);aim.set(own_.haul);stiff=20+14*k;hard=.8
        aim[SLOT.chest]-=.16*k;aim[SLOT.legA]-=.62*k;aim[SLOT.bendA]+=.95*k;aim[SLOT.legB]-=.30*k;aim[SLOT.bendB]+=.85*k;aim[SLOT.foldA]+=.55*k;aim[SLOT.foldB]+=.55*k
        const shake=.075*k*k;aim[SLOT.armA+2]+=shake*sin(t*53);aim[SLOT.armB+2]+=shake*sin(t*47+1);aim[SLOT.bendA]+=shake*1.6*sin(t*41+2);aim[SLOT.bendB]+=shake*1.6*sin(t*37)}
      else if(brace>0&&!on){ // both feet set and one hand open: first the light is drawn in to the chest, then it is pushed for as long as it is held
        const k=min(1,brace),heavy=max(0,brace-1);aim.set(own_.beam);stiff=22+12*k;hard=.7;raised=k
        aim[SLOT.foldA]+=1.75*(1-k);aim[SLOT.armA]+=1.05*(1-k)-.42*heavy;aim[SLOT.chest]+=-.24*(1-k)+.34*heavy;aim[SLOT.twist]*=.55+.45*k;aim[SLOT.bendA]+=.25*heavy;aim[SLOT.armA+2]+=.03*heavy*sin(t*47)}
      else if(castFor>0){aim.set(own_[cast]);stiff=30;hard=.6;raised=1}
      if(raised){for(const n of ['armA','armB']){const j=SLOT[n];if(aim[j]<-.7)aim[j]=max(-3,aim[j]-lift*raised)}}
      if(!limp){ // the head keeps looking at the other one
        const a=spin(back(Q[1]),to),j=SLOT.neck;aim[j]=-max(-.55,min(1.05,atan2(a[1],hypot(a[0],a[2]))));aim[j+1]=max(-1.05,min(1.05,atan2(a[0],a[2])))}
      const help=limp||on||guarding?0:num(own(opts,'tended'),0,1,0);if(!limp&&!on&&!hands&&!guarding&&after<=0&&castFor<=0&&!(brace>0)){const pain=num(own(opts,'hurt'),0,1,lost(own(f,'armour')))*(1-.7*easy);if(pain>0)mix(hurt_,pain)}if(help>0){const n=aim.slice(SLOT.neck,SLOT.neck+3),legs=aim.slice(SLOT.legA,SLOT.twist);mix(tended,help);aim.set(n,SLOT.neck);aim.set(legs,SLOT.legA)}
      const calm=(1-easy)*(1-.8*help),b=sin(t*1.7+(who==='oro'?1:0))*calm;if(!limp&&!lastAct&&!guarding&&after<=0){aim[SLOT.chest]+=.025*b;aim[SLOT.armA+2]-=.035*b;aim[SLOT.armB+2]+=.035*b;aim[SLOT.legA]+=.05*sin(t*1.1)*calm;aim[SLOT.legB]-=.05*sin(t*1.1+.6)*calm;aim[SLOT.bendB]+=.07*sin(t*1.1)*calm}
      if(own(f,'onFoot')&&!limp&&!on&&!hands&&!guarding){
        const stride=own(f,'stride'),phase=num(own(stride,'distance'),-1e9,1e9,0)*2.22,steps_=stride?min(1,hypot(v[0],v[2])/1.2):0 // who stands has no step half done
        for(const n of ['A','B']){
          const q=n==='A'?1:-1, swing=steps_*q*sin(phase), lift=steps_*max(0,q*cos(phase))
          aim[SLOT['leg'+n]]=-.08-.48*swing-.34*lift
          aim[SLOT['leg'+n]+2]=-.055*q
          aim[SLOT['bend'+n]]=.15+.66*lift
          aim[SLOT['foot'+n]]=.04+.24*swing-.26*lift
          const go_=own(opts,'going')||0,hard_=min(1,go_*1.5),wake_=max(0,go_*3-2);aim[SLOT['arm'+n]]=(-.13+(.40+.55*hard_)*swing)*(1-wake_)+1.05*wake_
          aim[SLOT['fold'+n]]=(.43+.22*lift+.75*hard_)*(1-wake_)+.25*wake_
        }
        aim[SLOT.chest]=-.04;stiff=32
      }
      const swum=own(f,'swim')&&!limp&&!on&&!hands&&!guarding&&!(laid>.04)&&!(f.fist?.move||f.fist?.reel>0)?f.swim:null;if(swum){swimIn(aim,SLOT,swum,t);stiff=swum.haul>0?30:13;hard=.8}
      if(own(f,'seated')===1&&!limp){for(const n of ['A','B']){const k=n==='A'?1:-1;aim[SLOT['leg'+n]]=-1.42;aim[SLOT['leg'+n]+2]=-.10*k;aim[SLOT['bend'+n]]=1.22+.20*sin(t*1.5+(k>0?0:2.4));aim[SLOT['foot'+n]]=.12;aim[SLOT['arm'+n]]=.12;aim[SLOT['arm'+n]+2]=-.30*k;aim[SLOT['fold'+n]]=.22}aim[SLOT.chest]=.03;stiff=26}
      if(laid>.04)lay(aim,SLOT,laid);if(own(f,'fist')){const h=limp||on||hands?null:handStance(f,{armed:own(opts,'armed')===true||(f.arms?.holds?.[0]??-1)>=0,foe:own(opts,'foe'),guarding});if(h){wear(aim,SLOT,h);stiff=h.stiff;hard=h.hard};plant+=((f.onFoot&&!limp?1:0)-plant)*(1-exp(-dt*(f.onFoot&&!limp?14:22)))}
      if(lefty&&!limp)swapped()
      // ---- pushes: the trunk is thrown and the rest is left behind
      const jolt=hypot(...dv);if(hit||limp&&jolt>30){const n=knock(q,dv);w=w.map((s,k)=>s+n[k]);const l=hypot(...w);if(l>MOST)w=w.map(s=>s*MOST/l)}
      if(jolt>1){const u=spin(back(q),dv),k=hit||limp?.12:.03;for(const [n,rod,length] of RODS){const g=lag(rod,length,u).map(s=>s*k*(n==='chest'?.5:1)),l=hypot(...g),m=l>13?13/l:1,j=SLOT[n];for(let i=0;i<3;i++)go[j+i]+=g[i]*m}}
      down=stun
      if(laid>.04)heads??=headingOf(v,face);else heads=null;const tip=heads?tipped(heads,laid):swum?swimTip(swum,face):null;const lean=leanOf(v,push,face),up=tip?tip.up:guarding?unit([lean.up[0]*.3,1,lean.up[2]*.3]):lean.up,fz=unit(to.map((s,k)=>s-up[k]*dot(to,up))),flat=tip?tip.ahead:abs(dot(to,up))>.995?unit(face.map((s,k)=>s-up[k]*dot(face,up))):fz,goal=frame(cross(up,flat),up,flat)
      const want=limp||guarding?0:max(on&&!live?.35+.65*num(own(act,'tip'),0,200,0)/200:live?.45:0,num(own(opts,'glowing'),0,1,0),num(own(f,'charging'),0,1,0),castFor>.2||brace>0?1:0)
      const A=own(reach,'a')??(hands&&own(act,'live')===true?foe:null),B=own(reach,'b'),ga=vec(A,1e7,null),gb=vec(B,1e7,null);if(ga)goalA=ga.map((s,k)=>s-x[k]);if(gb)goalB=gb.map((s,k)=>s-x[k])
      const n=max(1,ceil(dt/H-1e-6)),h=dt/n
      if(dt>0)for(let s=0;s<n;s++){
        muscle+=((limp?0:missed&&after>0?.35:1)-muscle)*(1-exp(-h/(limp?.02:.10)))
        let e=qmul(goal,back(q));if(e[3]<0)e=e.map(s=>-s);const a=2*atan2(hypot(e[0],e[1],e[2]),e[3]),r=hypot(e[0],e[1],e[2])||1,k=170*muscle,c=.5+22*muscle
        for(let i=0;i<3;i++)w[i]+=(e[i]/r*a*k-w[i]*c)*h
        q=round(qmul(whirl(w[0]*h,w[1]*h,w[2]*h),q))
        const kk=stiff*stiff,cc=2*hard*stiff;for(let j=0;j<SIZE;j++){const leg=only&&j>=SLOT.legA&&j<SLOT.twist?.6:1;go[j]+=((aim[j]-now[j])*kk*leg-go[j]*cc)*h;now[j]+=go[j]*h}
        for(const n in FEET){const j=SLOT[n];if(now[j]<0){now[j]=0;go[j]=max(0,go[j])}else if(now[j]>FEET[n]){now[j]=FEET[n];go[j]=min(0,go[j])}}
        for(const n in REACHES){const j=SLOT[n],l=hypot(now[j],now[j+1],now[j+2]);if(l>REACHES[n]){const m=REACHES[n]/l;for(let i=0;i<3;i++){now[j+i]*=m;go[j+i]*=.9}}}
        const ks=guarding?30:18;driveV+=((want-drive)*ks*ks-driveV*1.3*ks)*h;drive+=driveV*h;if(drive<0){drive=0;driveV=max(0,driveV)}else if(drive>1.25){drive=1.25;driveV=min(0,driveV)}
        aimed+=((!limp&&!lefty&&(live||after>0)?1:0)-aimed)*(1-exp(-h*(live?24:10)))
        reachA+=((ga&&!limp?1:0)-reachA)*(1-exp(-h*12));reachB+=((gb&&!limp?1:0)-reachB)*(1-exp(-h*12));palm+=(((ga||hands||help>0)&&!limp?1:0)-palm)*(1-exp(-h*14))
      }
      sunk+=(dropOf(laid)-sunk)*(1-exp(-dt*16));place();return self
    }}
  q=null;self.step({v:[0,0,0],face:[0,0,1]},{dt:0});q=null;t=0;charge=null
  return self
}
