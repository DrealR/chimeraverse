// The Games Keeper. Motion for the picture. Never write to the simulation.
// Use metres between samples for stride, not elapsed match time times speed.
// An outfit is bound to the body, so other cameras share the same pose.
import {landingIn} from '../harbor/runner.mjs'
import {walking} from './gait-check/laws.mjs'
import {course,eager} from '../../own-bodies/first.mjs'
const {max,min,abs,atan2,sin,cos,hypot,PI,floor,exp}=Math
const tau=PI*2,cap=(x,k=1)=>min(k,max(-k,x)),follow=(a,b,k)=>a+(b-a)*k
const arc=v=>atan2(sin(v),cos(v))
const followTurn=(a,b,k,limit)=>a+cap(arc(b-a)*k,limit)
const rigs=new WeakMap()
export function surface(grid,at,f){
 if(!grid?.district)return f.onFoot?at[1]-2.05:null
 const c=grid.cell,i=floor(at[0]/c)+grid.X/2,k=floor(at[2]/c)+grid.Z/2
 if(at[1]<0||at[1]>grid.Y*c+6)return null
 const j=floor(at[1]/c)-1
 if(j<0||!grid.get(i,j,k))return null
 return (j+1)*c
}
export function motion(f,x,t,grid,m,kind=0){
 let b=rigs.get(f)
 const e=eager(f),ex=e.v[0],ey=e.v[1],ez=e.v[2] // the body answers to what it is about to do
 const vx=f.v[0],vy=f.v[1],vz=f.v[2],run=hypot(vx,vz),car=m?.car??0,wing=m?.wing??0
 const shift=car+wing,travel=shift>.25&&run>.42,dx=travel?ex:e.face[0],dz=travel?ez:e.face[2]
 const goal=hypot(dx,dz)>.002?atan2(dx,dz)+(travel?0:course(f,t,atan2(dx,dz))):b?.yaw??0 // who flies fast points along the path, only the head stays with the foe
 const sp=surface(grid,x,f),up=sp==null?Infinity:x[1]-sp
 const supported=up<3.16&&up>=0&&abs(vy)<7&&!m?.hover
 const thwarted=!!(f.out||f.heldBy?.length||f.down>.05||f.within>=0)
 const walkingNow=walking((supported?1:0)|(thwarted?2:0)|(shift>.025?4:0),min(255,floor(run*4)))
 const fresh=!b||t<b.t||t-b.t>.28||hypot(x[0]-b.x,x[1]-b.y,x[2]-b.z)>max(28,1.8*max(run,abs(vy))*(t-b.t)+7)
 if(fresh){
   b={t,x:x[0],y:x[1],z:x[2],yaw:goal,footYaw:goal,bank:0,lean:0,brace:0,
    pitch:0,roll:0,vx,vz,vy,fall:vy,dist:0,gait:0,pulse:0,load:0,flight:supported?0:1,
    foot:walkingNow,hit:0,ang:0,walk:false,
    reach:0,pressed:0,lastAct:null,drift:0,axis:0,drag:0}
   rigs.set(f,b)
 }else if(b.t===t)return b
 const dt=max(0,min(.15,t-b.t)),slow=1-exp(-dt*9),quick=1-exp(-dt*23)
 const distance=hypot(x[0]-b.x,x[2]-b.z)
 const landed=supported&&b.flight>.45&&b.fall< -3
 const last=b.yaw,advance=dt*(wing>0?6.5:car>.35?4.8:f.act?.live?21:12)
 b.yaw=followTurn(last,goal,1-exp(-dt*(f.act?.live?38:15)),advance)
 b.footYaw=followTurn(b.footYaw,b.yaw,slow,dt*9)
 b.ang=follow(b.ang,cap((b.yaw-last)/(dt||1),6),slow)
 b.flight=follow(b.flight,supported?0:1,quick)
 b.load=landed?min(1,-b.fall*.035):b.load*exp(-dt*10)
 b.vx=follow(b.vx,ex,quick);b.vz=follow(b.vz,ez,quick);b.fall=follow(b.fall,vy,quick);b.vy=e===f?b.fall:follow(b.vy,ey,quick)
 b.brace=follow(b.brace,f.guard>=0?1:0,quick)
 const speed=hypot(b.vx,b.vz),cut=cap((b.vx*cos(b.yaw)-b.vz*sin(b.yaw))/max(6,speed))
 const along=(b.vx*sin(b.yaw)+b.vz*cos(b.yaw))/max(8,speed)
 const turn=cap(b.ang/4)*min(1,speed/12)
 b.bank=follow(b.bank,cap(turn+.43*cut),slow)
 b.lean=follow(b.lean,cap(cut*.77+turn*.54),quick)
 b.foot=follow(b.foot,walkingNow,quick)
 if(!walkingNow&&b.foot<.01)b.foot=0
 b.walk=!!walkingNow
 // A long move can be a throw or a blink. Never play it as a hundred steps.
 if(walkingNow){
   const stride=kind===3?5.65:kind===2?4.82:5.22
   const step=min(distance/stride,dt*(m?3.7:3.18))
   b.gait=(b.gait+step*tau)%(tau*2)
   b.dist+=distance
 }
 // Fold a punch back into this body, including a real miss or a parry.
 // An input can be recorded on the same step as the hit. If we
 // sampled the wind-up only, finish the extension over the next two frames.
 const q=f.act
 if(q){
   const ready=max(.02,q.ready??.28),wind=min(1,(q.age??0)/ready)
   const target=q.live?.84+.16*(1-exp(-8*max(0,(q.age??0)-ready))):.82*wind*wind*(3-2*wind)
   b.reach=follow(b.reach,target,q.live?1-exp(-dt*48):quick)
   b.pressed=t
 }else if(b.lastAct&&b.reach>.48&&f.down<=0){
   b.reach=min(1,b.reach+.22)
 }else{
   b.reach*=exp(-dt*(t-b.pressed<.055?3:15))
 }
 b.lastAct=q
 const breath=sin(3.4*t+f.i*2.29)
 // Drag lags behind the instantaneous direction of flight. Critically
 // damped return after a dive, sidestep or sharp change of direction.
 const target=cap((ex-b.vx)*cos(b.yaw)-(ez-b.vz)*sin(b.yaw),11)/11
 const spring=16,delta=b.drift-target,c=b.axis+spring*delta,u=exp(-dt*spring)
 b.drift=target+(delta+dt*c)*u;b.axis=(b.axis-dt*spring*c)*u
 b.lean+=.25*b.drift
 b.pitch=follow(b.pitch,-atan2(b.vy,max(run,.8))*wing+(1-shift)*(.093*along-.085*cap(b.vy/17)+.085*b.load+.018*breath),quick)
 b.roll=follow(b.roll,-(b.bank+.33*b.drift)*(.63*wing+.055*car+.19*(1-shift)),quick)
 b.pulse=breath
 b.hit=follow(b.hit,thwarted?1:0,thwarted?quick:slow)
 b.landing=!m&&!thwarted&&vy< -12?landingIn(grid,x,f.v):Infinity
 b.t=t;b.x=x[0];b.y=x[1];b.z=x[2];b.dt=dt;b.floor=sp;b.reset=fresh
 return b
}

export function sole(a,b,t){
 // Use the previous solved foot as a temporary contact, only for the
 // loaded half of a supported stride. Let go on a leap or a teleport.
 const feet=a.rig.feet
 a.footStep=b.reset||!b.walk||b.flight>.25?0:b.dt
 for(let i=0;i<2;i++){
   const key=i?'pinR':'pinL',ankle=feet[i].ankle
   if(!a.footStep){a[key]=false;continue}
   const support=cos(b.gait+i*PI)<-.035
   if(support&&!a[key]){
      if(i){a.rx=ankle.x;a.rz=ankle.z}
      else {a.lx=ankle.x;a.lz=ankle.z}
   }
   a[key]=support
   if(i){a.priorRx=ankle.x;a.priorRy=ankle.y;a.priorRz=ankle.z}
   else {a.priorLx=ankle.x;a.priorLy=ankle.y;a.priorLz=ankle.z}
 }
}
export function movingFrame(b,f,m,frameAt){
 if(m.wing+m.car>.0001)return frameAt(m,0,-1,false,false)
 if(b.reach>.018)return frameAt(m,b.reach,-1,false,false)
 if(b.brace>.06)return [0,23,b.brace]
 if(b.flight>.08)return [0,24,min(1,b.flight*(.85+.097*b.pulse+.087*cap(-b.vy/16)))]
 if(b.foot<.045)return [0,0,0]
 const cycle=b.gait/tau
 const walk=frameAt(m,0,cycle,false,false)
 return b.foot>.91?walk:[0,walk[2]<.5?walk[0]:walk[1],b.foot]
}
// Roll and pitch the metal around the body, not the origin at its feet.
// A turn at speed should not pull the centre of mass off the collision path.
export function centreOf(centre,pivot,pitch,yaw,roll,lift=0){
 const dx=-pivot*sin(roll),z=pivot*cos(roll)*sin(pitch)
 return [centre[0]-dx*cos(yaw)-z*sin(yaw),centre[1]+pivot*(1-cos(roll)*cos(pitch))+lift,centre[2]+dx*sin(yaw)-z*cos(yaw)]
}
