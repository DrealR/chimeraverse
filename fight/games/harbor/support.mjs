// The Games Keeper. The same solved legs feed every camera. Work in the
// frame of the hip for flight and the frame of the street on support.
// No changes to centre of mass, contacts, controller state or match time.
import {runner} from './runner.mjs'
import {anchor_heel} from './sole-check/laws.mjs'
import {chain,clamp,tide} from './rush-motion.mjs'
const {min,max,abs,hypot,sin,cos,exp,PI,atan2}=Math
const mix=(x,y,k)=>x+(y-x)*k
const focus=new WeakMap()
const newBoot=()=>({lock:false,yaw:null,floor:null,valid:false})
const wrap=x=>atan2(sin(x),cos(x))

export function transfer(a,b){
 const r=a.rig,m=a.glide,s=r.scale
 const x=b.vx,z=b.vz,v=hypot(x,z),now=hypot(a.vx,a.vz),dt=b.dt
 const ground=b.floor,clear=ground==null?Infinity:b.y-ground
 const surface=clear>=0&&clear<3.16&&abs(a.vy)<7&&b.flight<.25
 const firm=surface&&!m.struck&&a.flinch<.35&&a.alive
 const nx=x/max(1,v),nz=z/max(1,v)
 let q=focus.get(r)
 const reset=!q||b.reset||!dt||dt>.116
 if(reset){q={pair:[newBoot(),newBoot()],boost:0,coast:0};focus.set(r,q)}
 const skim=firm?tide(13.5,21,now):0
 const scale=reset?1:1-exp(-dt*(skim?26:13))
 q.boost=mix(q.boost,skim,scale)
 const boost=q.boost
 q.coast=mix(q.coast,m.free*tide(18,54,v),reset?1:1-exp(-dt*13))
 const thrust=clamp(max(boost,q.coast))*(1-.65*b.hit)
 const alive=anchor_heel((firm?0:1)|(boost<.51?0:2),min(255,Math.floor(4*now)))
 const fx=sin(b.footYaw),fz=cos(b.footYaw)
 const poleX=fx*(1-.36*boost)+nx*.36*boost,poleZ=fz*(1-.36*boost)+nz*.36*boost
 const raw=(a.vx-x)*fz-(a.vz-z)*fx
 const bank=clamp(raw/36,-1,1)
 const speed=m.struck?10:9.7
 r.jets=m.struck||a.flinch>.32||!a.alive?0:max(thrust,firm?0:.34*m.free) // staying up costs push too, even without going anywhere
 for(let j=0;j<2;j++){
   const leg=r.feet[j],heel=leg.ankle,hip=leg.hip,toe=leg.toe,last=q.pair[j],side=j?-1:1
   const footTurn=atan2(toe.x-heel.x,toe.z-heel.z)
   const dip=clamp((heel.y-toe.y)/s,.103,.49)
   let bend=dip,angle=footTurn
   const phases=cos(b.gait+PI*j)
   const step=alive&&b.walk&&v>=3.6&&boost<.14&&dt<.116&&a.kind!=null?
     runner(a,b,j,hip,s,nx,nz,fx,fz):null
   const releasing=step&&last.lock&&last.floor===ground&&
      ((last.px-hip.x)*nx+(last.pz-hip.z)*nz<-.7*s||last.lift)
   // The first loaded heel can start behind the hip while at rest.
   // Release it as soon as the hip passes. Do not drag it to the next arc.
   last.lift=!!(step&&step.down&&(releasing||last.lift))
   const loaded=step?step.down&&!last.lift:alive&&(!b.walk&&now<.75||b.walk&&phases<-.035)
   let tx=heel.x,ty=heel.y,tz=heel.z
   // High-speed ground contact is a powered coast. Lead with one tucked
   // knee and sweep the other leg into the wake. No running in place.
   if(boost>.002){
     const front=.5+.5*side*m.lead
     const trail=.16-.95*(1-front)-.20*thrust+.28*m.brake
     const wide=.31*side-.28*m.skid
     tx=mix(tx,hip.x+s*(nx*trail+fz*wide),boost)
     tz=mix(tz,hip.z+s*(nz*trail-fx*wide),boost)
     ty=mix(ty,max(hip.y-s*(1.37-.25*front),ground==null?-Infinity:ground+s*(.53+.14*front)),boost)
     bend=mix(bend,.17+.14*(1-front),boost)
     angle+=wrap(b.footYaw-angle)*boost
   }
   // Carry inertia into the trailing heel as a bank begins. Never move
   // the hands to buy range and never defer the physical knockback.
   if(q.coast&&a.alive){
     const tail=(1-.67*side*m.lead)*q.coast*s
     tx-=tail*(.22*bank*fz+.13*nx)
     tz-=tail*(-.22*bank*fx+.13*nz)
     ty+=tail*.12*m.brake
   }
   if(last.valid){
     const previousX=hip.x+last.dx,previousY=hip.y+last.dy,previousZ=hip.z+last.dz
     const h=hypot(tx-previousX,ty-previousY,tz-previousZ)
     const follow=firm&&!boost?1:1-exp(-dt*(m.struck?33:27))
     const step=min(follow,dt*s*(firm?13:speed)/max(.0001,h))
     tx=mix(previousX,tx,step);ty=mix(previousY,ty,step);tz=mix(previousZ,tz,step)
     angle=last.yaw+clamp(wrap(angle-last.yaw),-14*dt,14*dt)
     bend=mix(last.dip,bend,1-exp(-dt*27))
   }
   if(step){
     tx=step.x;ty=step.y;tz=step.z;bend=step.bend
     if(last.lift){
       tx=last.x+nx*min(.16*s,v*dt*.55);tz=last.z+nz*min(.16*s,v*dt*.55)
       ty=max(ty,ground+s*.242+min(.27*s,s*dt*5+max(0,hip.y+last.dy-ground-.242*s)))
     }
   }
   if(loaded){
     const floor=ground+.242*s
     if(!last.lock||last.floor!==ground){
       const old=!step&&last.valid&&last.floor===ground&&hypot(last.x-tx,last.z-tz)<.52*s
       last.px=old?last.x:tx;last.pz=old?last.z:tz
       last.face=last.yaw??b.footYaw
     }
     // Hold the world-space anchor until the toe must roll off. The foot
     // slips only as far as the fixed shin and thigh actually require.
     const room=Math.sqrt(max(0,Math.pow((1.966*s),2)-Math.pow((hip.y-floor),2)))
     const gap=hypot(last.px-hip.x,last.pz-hip.z)
     const k=min(1,room/max(.0001,gap))
     tx=hip.x+(last.px-hip.x)*k;tz=hip.z+(last.pz-hip.z)*k
     // Pivot in place at the heel. Once the shin is more than 30 degrees
     // into a turn, a boot can no longer point into the old street.
     const turn=wrap(b.footYaw-last.face)
     if(abs(turn)>.52)last.face+=clamp(turn,-dt*11,dt*11)
     // Finish the landing instead of snapping a lifted foot to the
     // contact plane in one picture when its booster cuts out.
     ty=last.valid&&!step?max(floor,hip.y+last.dy-10*s*dt):floor
     bend=.103;angle=last.face
   }else if(firm){
     ty=max(ty,ground+s*(.242+.9*(bend-.103)))
   }
   // Distance alone is misleading near full extension. The last few
   // centimetres can fold a long knee by half a metre. Limit the bend
   // angle during flight, with no delayed contact on reaching a street.
   const vx=tx-hip.x,vy=ty-hip.y,vz=tz-hip.z
   const d=hypot(vx,vy,vz)/s
   const angleOfKnee=Math.acos(clamp((d*d-Math.pow(1.023,2)-Math.pow(.989,2))/(2*1.023*.989),-1,1))
   const flex=!last.valid?angleOfKnee:last.flex+clamp(angleOfKnee-last.flex,-dt*(firm?12:8),dt*(firm?12:8))
   last.flex=flex
   const ratio=flex===angleOfKnee||d<.001?1:Math.sqrt(Math.pow(1.023,2)+Math.pow(.989,2)+2*1.023*.989*cos(flex))/d
   heel.x=hip.x+vx*ratio;heel.y=hip.y+vy*ratio;heel.z=hip.z+vz*ratio
   // A stagger breaks a step but does not break the pavement. Deflect
   // a trailing toe above the deck even during a horizontal knockback.
   if(surface||ground!=null&&clear>=0&&clear<3.16)heel.y=max(heel.y,ground+s*(.242+bend-.103))
   const hx=leg.knee.x-hip.x,hy=leg.knee.y-hip.y,hz=leg.knee.z-hip.z
   const use=firm?1:.1
   chain(hip,leg.knee,heel,1.023*s,.989*s,mix(hx,poleX+side*.24*fz,use),mix(hy,.16,use),mix(hz,poleZ-side*.24*fx,use))
   toe.x=heel.x+sin(angle)*.38*s;toe.z=heel.z+cos(angle)*.38*s;toe.y=heel.y-bend*s
   leg.soleYaw=angle
   leg.grounded=firm
   last.valid=true;last.lock=loaded;last.floor=ground
   last.dx=heel.x-hip.x;last.dy=heel.y-hip.y;last.dz=heel.z-hip.z
   last.x=heel.x;last.z=heel.z;last.yaw=angle;last.dip=bend
 }
}

// One close-up pair of exhausts uses the actual foot that left the ground.
// What pushes a robot through the air is plasma out of its feet. It blows against the force it has to make: the weight, and the air that
// grows with the square of the speed. So a flame under somebody who hovers points down, and it lies back the faster they go.
export function push(vx,vy,vz){
 const v=hypot(vx,vy,vz),k=v/3600,x=-vx*k,y=-vy*k-1,z=-vz*k,n=hypot(x,y,z)||1 // at 60 metres a second the air asks for as much as the weight
 return [x/n,y/n,z/n]
}
// A jet that leaves faster than sound does not burn evenly: it swells and pinches in even steps, bright at every pinch. White hot at the root,
// the fighter's own colour in the middle, plain fire where the air cools it.
export function exhaust(view,a,hue,distance,phone,calm,time=0){
 const r=a.rig,p=r.jets??0
 if(typeof view?.glow!=='function'||!(p>.12)||calm||distance>(phone?32:110))return
 const s=r.scale,d=push(a.visualVX,a.vy,a.visualVZ),fast=min(1,hypot(a.visualVX,a.vy,a.visualVZ)/120),n=phone?1:distance>45?4:9
 for(const [side,leg] of r.feet.entries()){
   const o=leg.ankle,t=leg.soleYaw,flick=1+.10*sin(time*61+side*2.1)+.07*sin(time*97+side*4.4),len=(.35+1.5*p+1.3*p*fast)*s*flick
   let q=[o.x-.16*sin(t)*s,o.y-.098*s,o.z-.16*cos(t)*s]
   for(let i=0;i<n;i++){
     const u=(i+1)/n,m=(i+.5)/n,sway=.055*m*m*len*sin(time*43-m*9+side*1.7)
     const e=[o.x-.16*sin(t)*s+d[0]*len*u+cos(t)*sway,o.y-.098*s+d[1]*len*u,o.z-.16*cos(t)*s+d[2]*len*u-sin(t)*sway]
     const swell=1+.34*cos(m*25.1),wide=(.15+.20*p)*s*(.6+1.1*m)*Math.pow((1-m),.6)*swell,warm=m*m*(3-2*m),own=1-warm,root=Math.pow((1-m),3),k=p*(1-.7*m)*(.8+.2*swell)
     view.glow(q,e,max(.012*s,wide),2,.35*root+hue[0]*own*.9+1.7*warm,.6*root+hue[1]*own*.9+.6*warm,1.1*root+hue[2]*own*.8+.06*warm,min(.85,.9*k))
     if(n>1&&m<.55)view.glow(q,e,max(.008*s,wide*.3*(1-m)),9,.8,1.15,1.7,min(.85,.9*k)) // the white hot heart ends half way
     q=e
   }
 }
}

// Eyes lead a turn. The pilot already chose whom to fight. This reader
// may look at that target but cannot tell the pilot about a hidden foe.
export function watch(a,b,target,aimPitch){
 const t=a.rig.top,dt=b.dt
 let yaw=0,pitch=0
 if(a.alive&&target&&t){
   const x=target[0]-t.x,y=target[1]+.9*a.rig.scale-t.y,z=target[2]-t.z
   const h=hypot(x,z)
   if(Number.isFinite(y+h)&&hypot(h,y)>.12){
     const across=wrap(atan2(x,z)-a.yaw)
     const alert=(1-.8*clamp(a.flinch))*(a.glide?.struck ? .14 : 1)
     // A target crossing directly behind the spine must not snap the
     // helmet from the left shoulder to the right in one picture.
     yaw=alert*clamp(across,-.91,.91)*(1-tide(2.34,PI,abs(across)))*tide(.14,1,h)
     pitch=-alert*clamp(atan2(y,max(.75,h)),-.52,.57)
   }
 }
 const snap=b.reset||!dt||dt>.116||a.lookYaw==null
 const steer=(q,d,speed)=>snap?d:q+clamp((d-q)*(1-exp(-dt*19)),-dt*speed,dt*speed)
 a.lookYaw=steer(a.lookYaw,yaw,7.1)
 a.lookPitch=steer(a.lookPitch,aimPitch?aimPitch(a,b,pitch):pitch,5.5)
}
