import {manner} from '../harbor/carriage.mjs'
// The Games Keeper. Dynamic weight for the articulated Breakwater rigs.
// Inputs come from the last physical step. Output lives only in pose space.
import {tuck_free} from './flight-check/laws.mjs'
import {chain,tide,clamp} from '../harbor/rush-motion.mjs'
const {min,max,sin,cos,exp,hypot,atan2,abs}=Math
const roll=x=>atan2(sin(x),cos(x))
const blend=(v,w,k)=>v+(w-v)*k
const limit=(x,w)=>clamp(x,-w,w)
const spring=(old,next,step,cap)=>old+limit((next-old)*step,cap)
const gear=[
 // Recovery rate, lead shoulder, length of the trailing leg, forward pitch.
 [21,.47,1.73,.54],[17,.26,1.68,.46],[23,.39,1.86,.59],[15,.21,1.61,.40]
]
// Compact the body on a stop. Carry velocity through a turn, keeping a
// different leading knee when the fighter changes its outside shoulder.
export function approach(a,f,b,calm=false){
 const [rate,reach,stretch,attitude]=gear[a.kind]
 const pose=manner(f,b,calm),k=pose?.strength??0
 const t=b.t,dt=b.dt,fx=sin(b.yaw),fz=cos(b.yaw)
 const speed=hypot(b.vx,b.vz),run=max(9,speed),along=(b.vx*fx+b.vz*fz)/run,across=(b.vx*fz-b.vz*fx)/run
 const stop=!!(f.down>.05||f.heldBy?.length||f.within>=0||f.out)
 const fresh=b.reset||!a.glide
 const m=fresh?{speed,pitch:0,roll:0,draw:0,brake:0,thrust:0,lead:0,bank:0,lean:0,fold:0,
   struck:false,skid:0,shift:[0,0,0],body:null}:a.glide
 const quick=fresh?1:1-exp(-dt*rate),slow=fresh?1:1-exp(-dt*rate*.55)
 const air=b.flight*(calm?.5:1),able=stop?0:air
 const drop=limit(-b.vy/(speed+11),1),dash=tide(7,36,speed)
 const wind=f.act?.kind==='strike'?(f.act.live?1:clamp((f.act.age||0)/max(.05,f.act.ready||.26))):0
 const hurt=f.struck?.time??-4
 const pre=1-.72*max(wind,b.reach*.75)-.36*b.brace
 const free=able*max(.09,pre)*(1-.86*b.hit)
 const decel=clamp((m.speed-speed)/max(.8,dt*250))
 const brake=max(decel,clamp((-along-.12)*dash),b.load)
 m.speed=speed
 m.brake=blend(m.brake,brake,brake>m.brake?quick:slow)
 const drive=free*dash*(1-.5*m.brake)
 // Robots lead with the torso when diving, square up to fight and tuck
 // for a side slip. Do not make a fallen pilot steer back into a dive.
 const bankAngle=drive*((pose?blend(attitude,pose.lean,k):attitude)+drop*.42)
 m.pitch=blend(m.pitch,bankAngle*along-.27*m.brake*able,quick)
 m.roll=blend(m.roll,-bankAngle*across*(pose?blend(1,pose.bank,k):1)-.21*b.bank*free+(pose?.roll??0)*k*free,quick)
 m.thrust=blend(m.thrust,drive,slow)
 m.bank=blend(m.bank,b.bank*free,slow)
 m.skid=blend(m.skid,across*drive,slow)
 m.draw=blend(m.draw,max(wind*.9,b.reach),quick)
 const defaultSide=(a.pilot&1)?-1:1
 const outside=clamp(b.bank*1.48+defaultSide*.34,-1,1)
 const line=m.draw>.21?a.side:abs(outside)>.54?outside:defaultSide*.79
 m.lead=blend(m.lead,a.fore?abs(line):pose?blend(line,pose.side,k):line,slow) // fore: one hand holds what they fight with, and that hand goes ahead
 m.lean=blend(m.lean,along,slow)
 const fold=clamp(.78*m.brake+.35*wind+.24*b.hit+.43*max(0,-drop))
 m.fold=blend(m.fold,pose?blend(fold,pose.fold,k):fold,quick)
 m.wave=sin(t*(3.07+.095*a.kind)+a.pilot*.89)
 if(pose)m.wave=blend(m.wave,pose.wave,k)
 m.armed=free*(pose?blend(reach,pose.reach,k):reach)
 m.stretch=stretch
 m.free=free
 m.inAir=able
 m.struck=t-hurt>=0&&t-hurt<.11
 m.calm=calm
 m.recover=stop
 a.glide=m
 return m
}
// Fold the inside leg and let the back boot trail. Use the original leg
// lengths to solve each knee rather than stretching the shin to the mark.
export function tuck(a,b){
 const r=a.rig,m=a.glide
 const locks=(a.pinR?1:0)|(a.pinL?2:0)|(b.floor!=null&&b.y-b.floor<3.12?4:0)
 if(!tuck_free(Math.floor(100*clamp(m.inAir)),locks))return
 const fy=b.footYaw,fx=sin(fy),fz=cos(fy),scale=r.scale
 const amount=tide(.13,.83,m.inAir)
 for(let i=0;i<2;i++){
   const leg=r.feet[i],w=i?-1:1,j=leg.ankle,o=leg.hip
   const lead=(w*m.lead+1)*.5
   const side=w*(.24+.21*m.fold)-m.skid*.34+.044*m.wave
   const high=lead*(.72+.30*m.fold)
   const fall=-m.stretch+high+.38*m.fold+.13*m.thrust+.094*w*m.wave
   const back=.15*lead+.25*m.fold+.19*w*m.wave-m.thrust*(.42+.37*(1-lead))*m.lean-.09
   j.x=blend(j.x,o.x+(fx*back+fz*side)*scale,amount)
   j.y=blend(j.y,o.y+fall*scale,amount)
   j.z=blend(j.z,o.z+(fz*back-fx*side)*scale,amount)
   const pole=w*(.22+.16*m.fold)+.20*m.bank
   chain(o,leg.knee,j,1.023*scale,.989*scale,fx+fz*pole,.2,fz-fx*pole)
   leg.toe.x=j.x+fx*.38*scale
   leg.toe.y=j.y-(.108+.25*m.thrust+.04*w*m.wave)*scale
   leg.toe.z=j.z+fz*.38*scale
 }
}
export function loaded(m,b,q){
 // A turn through pi is a continuous tumble even if the knockdown
 // finishes between two pictures. Never wind backwards by a full turn.
 const dt=b.dt,pitch=q.pitch+q.turn+m.pitch,bank=q.roll+m.roll
 const rate=m.struck?52:m.recover?34:24,step=b.reset?1:1-exp(-dt*rate)
 const w=dt*(m.struck?14:m.recover?11:8)
 m.p=b.reset||m.p==null?pitch:m.p+limit(roll(pitch-m.p)*step,w)
 m.r=b.reset||m.r==null?bank:m.r+limit(roll(bank-m.r)*step,w)
 for(let i=0;i<3;i++)m.shift[i]=b.reset?q.shift[i]:spring(m.shift[i],q.shift[i],step,dt*(m.struck?11:7.2))
 return {pitch:m.p,turn:0,roll:m.r,shift:m.shift}
}

// When the aim crosses the pilot during a knockdown, a local yaw with
// a large pitch can spin the head 180 degrees even though each motor
// moved a little. Limit the last bit of the turn in world space. Carry
// all the joints around the pelvis, then fit the grip to the receipt.
export function carry(a,b,at){
 const r=a.rig,m=a.glide,o=r.belt,dt=b.dt
 let dx=r.top.x-o.x,dy=r.top.y-o.y,dz=r.top.z-o.z
 const len=hypot(dx,dy,dz)||1
 dx/=len;dy/=len;dz/=len
 let last=m.body
 const x=o.x-at[0],y=o.y-at[1],z=o.z-at[2]
 if(!last||b.reset||!dt){
   m.body={x,y,z,dx,dy,dz};return
 }
 const px=last.x-x,py=last.y-y,pz=last.z-z
 const size=hypot(px,py,pz)
 const slow=max(0,1-dt*(m.struck?9:6)/max(.00001,size))
 const planted=a.pinL||a.pinR||b.flight<.2
 const drag=planted?0:max(slow,exp(-dt*(m.struck?48:30)))
 const tx=px*drag,ty=py*drag,tz=pz*drag
 let u=dy*last.dz-dz*last.dy,v=dz*last.dx-dx*last.dz,w=dx*last.dy-dy*last.dx
 let h=hypot(u,v,w)
 const dot=clamp(dx*last.dx+dy*last.dy+dz*last.dz,-1,1)
 const turn=atan2(h,dot)
 const keep=max(turn*exp(-dt*(m.struck?45:29)),turn-dt*(m.struck?13:m.recover?10:8.2))
 if(h<1e-7){
   if(dot<0){
     if(abs(dx)<.76){u=0;v=dz;w=-dy}else{u=-dz;v=0;w=dx}
     h=hypot(u,v,w)
   }else{u=0;v=1;w=0;h=1}
 }
 u/=h;v/=h;w/=h
 const c=cos(keep),j=1-c,s=sin(keep)
 const xx=c+j*u*u,xy=j*u*v-s*w,xz=j*u*w+s*v
 const yx=j*v*u+s*w,yy=c+j*v*v,yz=j*v*w-s*u
 const zx=j*w*u-s*v,zy=j*w*v+s*u,zz=c+j*w*w
 function move(p){
   const a=p.x-o.x,b=p.y-o.y,d=p.z-o.z
   p.x=o.x+tx+xx*a+xy*b+xz*d
   p.y=o.y+ty+yx*a+yy*b+yz*d
   p.z=o.z+tz+zx*a+zy*b+zz*d
 }
 move(r.chest);move(r.neck);move(r.top)
 if(!planted)for(const leg of r.feet){move(leg.hip);move(leg.knee);move(leg.ankle);move(leg.toe)}
 for(const arm of r.arms){move(arm.base);move(arm.joint);move(arm.hand)}
 for(const beam of r.beams){move(beam.base);move(beam.tip)}
 o.x+=tx;o.y+=ty;o.z+=tz
 last.x=x+tx;last.y=y+ty;last.z=z+tz
 last.dx=(r.top.x-o.x)/len;last.dy=(r.top.y-o.y)/len;last.dz=(r.top.z-o.z)/len
}
