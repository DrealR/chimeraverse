// Night Run • shared rig. Each emitter is at a solved hand. The painter,
// collision tests, aerial stills and trails read this one skeleton in metres.
import {mathOf} from './rush-arithmetic.mjs'
import {footStart,handStart} from './rush-layout.mjs'
export const PI=Math.PI
export const TAU=PI*2
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const lerp=(a,b,u)=>a+(b-a)*u
export const ease=u=>{u=clamp(u);return u*u*(3-2*u)}
export const tide=(a,b,x)=>ease((x-a)/(b-a))
export const turn=x=>x-TAU*Math.floor((x+PI)/TAU)
export const p3=(x=0,y=0,z=0)=>({x,y,z})
export const set=(p,x,y,z)=>{p.x=x;p.y=y;p.z=z;return p}
export const copy=(p,q)=>set(p,q.x,q.y,q.z)
export const between=(p,a,b,u)=>set(p,lerp(a.x,b.x,u),lerp(a.y,b.y,u),lerp(a.z,b.z,u))
export const d2=(a,b)=>Math.pow((a.x-b.x),2)+Math.pow((a.y-b.y),2)+Math.pow((a.z-b.z),2)
export const gap=(a,b)=>Math.sqrt(Math.pow((a.x-b.x),2)+Math.pow((a.z-b.z),2))
export const styles=[
 {name:'Kite',tool:'Single blade',power:'Breakstep',verb:'Slip across a gap and turn back',arms:2,blades:1,reach:2.89,drive:1.14,twist:10.42,armour:112,mass:1,span:.384,delay:.231,hit:18,charge:.079,paint:0xf4472b,light:0xff6443},
 {name:'Axle',tool:'Double-ended staff',power:'Orbit',verb:'Spin both ends in a wide circle',arms:2,blades:2,reach:2.703,drive:1.02,twist:8.6,armour:122,mass:1.12,span:.474,delay:.286,hit:15.6,charge:.096,paint:0x1691bc,light:0x39eaff},
 {name:'Mica',tool:'Twin blades',power:'Crossfade',verb:'Sidestep, then return with the other hand',arms:2,blades:2,reach:2.13,drive:1.07,twist:10.1,armour:106,mass:.91,span:.456,delay:.243,hit:11.4,charge:.089,paint:0x9855ef,light:0xd88aff},
 {name:'Halo',tool:'Ten arms',power:'Full bloom',verb:'Send a wave around the entire fan',arms:10,blades:10,reach:1.91,drive:.88,twist:5.18,armour:130,mass:1.34,span:.766,delay:.48,hit:9.25,charge:.15,paint:0xe79824,light:0xffd14b}
]
export const bloomOrder=[1,6,0,5,2,7,3,8,4,9]
export const orders=[[0,3,6,9,1,4,7,2,5,8],[1,4,7,8,0,5,6,3,2,9],[8,9,6,7,4,5,2,3,0,1]]
const pair=()=>({hip:p3(),knee:p3(),ankle:p3(),toe:p3()})
const arm=()=>({base:p3(),joint:p3(),hand:p3(),upper:0,lower:0})
const edge=()=>({base:p3(),tip:p3(),from:p3(),end:p3(),lit:true,live:false,phase:-1,take:-1})
export function bones(kind){
 const s=styles[kind]
 return {belt:p3(),chest:p3(),neck:p3(),top:p3(),feet:[pair(),pair()],
   arms:Array.from({length:s.arms},arm),beams:Array.from({length:s.blades},edge),initial:false}
}
// Bend a two-link chain toward its pole, clamping the end to the reachable
// annulus. No elbow scaling. The same two lengths work through a vault.
export function chain(o,j,p,one,two,px,py,pz,memory,index,dt){
 let x=p.x-o.x,y=p.y-o.y,z=p.z-o.z
 const d=Math.sqrt(x*x+y*y+z*z)
 if(d<1e-7){x=0;y=-1;z=0}else{x/=d;y/=d;z/=d}
 const r=clamp(d,Math.abs(one-two)+.004,one+two-.004)
 const a=(r*r+one*one-two*two)/(2*r),h=Math.sqrt(Math.max(0,one*one-a*a))
 let k=px*x+py*y+pz*z
 px-=k*x;py-=k*y;pz-=k*z
 if(px*px+py*py+pz*pz<1e-8){
    if(Math.abs(x)<.9){px=0;py=-z;pz=y}else{px=z;py=0;pz=-x}
 }
 if(memory){
    // Parallel transport the elbow's last bend around the new reach axis.
    // A pole passing through that axis used to flip a joint in a single tick.
    const at=index*8+5
    if(dt>=0){
       let u=memory[at],v=memory[at+1],w=memory[at+2]
       if(dt===0){
          // A restored checkpoint already stores the solved bend.
          px=u;py=v;pz=w
       }else{
          const dot=x*u+y*v+z*w
          u-=dot*x;v-=dot*y;w-=dot*z
          const length=sqrt(u*u+v*v+w*w),norm=sqrt(px*px+py*py+pz*pz)
          if(length>.0001){
             u/=length;v/=length;w/=length
             px/=norm;py/=norm;pz/=norm
             const cost=clamp((u*px+v*py+w*pz),-1,1)
             // Cayley rotation gives a bounded step without host trig.
             const b=min(1,dt*38),limit=(1-b*b)/(1+b*b)
             if(cost<limit){
                const sign=(v*pz-w*py)*x+(w*px-u*pz)*y+(u*py-v*px)*z<0?-1:1
                const s=sign*2*b/(1+b*b)
                px=u*limit+(y*w-z*v)*s
                py=v*limit+(z*u-x*w)*s
                pz=w*limit+(x*v-y*u)*s
             }
          }
       }
    }
    if(dt!==0){memory[at]=px;memory[at+1]=py;memory[at+2]=pz}
 }
 const scale=h/Math.sqrt(px*px+py*py+pz*pz)
 set(j,o.x+x*a+px*scale,o.y+y*a+py*scale,o.z+z*a+pz*scale)
 set(p,o.x+x*r,o.y+y*r,o.z+z*r)
}
export function stroke(kind,i,mode,q,serial=0){
 if(q<0||q>=1)return -1
 if(kind===3){
    const k=mode?(serial%2?bloomOrder[i]:9-bloomOrder[i]):orders[serial%3][i]
    // Ordinary swings use four arms. Full bloom opens the entire rack.
    if(!mode&&k>=4)return -1
    const start=k*(mode?.066:.134)
    return q<start||q>=start+.397?-1:(q-start)/.397
 }
 if(kind===2)return (q-(i===serial%2?0:.317))/.679
 return q
}
const {abs,sqrt,min,max}=Math
function tip(b,x,y,z,len){
 set(b.tip,b.base.x+len*x,b.base.y+len*y,b.base.z+len*z)
}
function base(b,h,x,y,z,len){
 set(b.base,h.x+len*x,h.y+len*y,h.z+len*z)
}
function since(a,t){return (t-a.begin)/a.duration}
export function sketch(a,t,r= a.rig,legs=true){
 const {sin,cos,asin,pow}=mathOf(a)
 const u=a.motion,f=a.frame
 const S=styles[a.kind],q=since(a,t),active=q>=0&&q<1
 const strike=active?Math.pow(sin(q*PI),2):0,special=active&&a.alt,sign=a.side
 const mem=a.joints,elapsed=mem&&a.motorTime>=0?max(0,t-a.motorTime):-1
 const bank=(mem||a.smooth)?a.bankSide:sign
 const speed=sqrt(a.vx*a.vx+a.vz*a.vz)
 const dx=a.smooth?a.visualVX:a.vx,dz0=a.smooth?a.visualVZ:a.vz
 const spd=a.smooth?sqrt(dx*dx+dz0*dz0):speed
 const running=tide(.86,10.4,spd),flying=tide(17,43,spd)
 const run=running*(1-(mem?.065:.47)*flying)*(a.walk??1)
 const beat=a.gait, step=sin(beat),skate=sin(beat*.5+a.pilot*.79)
 const brace=a.brace||0,bend=(a.lean||0)+(u?u[4]*.97:0),hurt=a.smooth?a.flinch:clamp((a.stagger-t)/.145)
 const expire=clamp((t-a.out)/.55)
 const vault=a.heightAbove??clamp(a.y/1.22),liftT=clamp(a.vy*.16,-1,1)
 const size=a.size||1,scale=(a.kind===3?1.072:a.kind===2?.958:1)*size
 const at=a.yaw,sideLean=(.08*bend+.125*skate*flying+.143*vault*bank)*size
 const low=-.17*(a.settle||0)+.055*run*step*step-.142*running-.21*brace-.172*strike-.23*hurt+(f?1.023*(f.leg-1)+.989*(f.calf-1)-.296*u[3]+.052*u[11]:0)
 const hipY=(1.97+low+.025*sin(t*3.18+a.pilot*5.23)-1.69*expire)*scale
 const bodyLean=(.076+(a.flight??0)*.22+.226*running+.148*flying+.173*strike-.24*hurt+(u?u[1]*.392:0))*scale
 const twist=clamp((.45-q)*2.7,-1,1)*strike*sign*.51+.111*step*run*(1-strike)+a.sway*.12+.31*vault*bank*liftT+(u?u[2]*.73:0)
 const angle=at+twist,rx=cos(angle),rz=-sin(angle),fx=-rz,fz=rx
 const ride=spd>.1?1/spd:0
 // Backpedalling changes the direction of lean without snapping either hip around.
 const gx=fx*(1-running)+dx*ride*running,gz=fz*(1-running)+dz0*ride*running
 const baseY=a.y
 const p=set(r.belt,a.x+rx*sideLean,baseY+hipY,a.z+rz*sideLean)
 const c=set(r.chest,p.x+gx*bodyLean+(fx*.083+rx*bend*.2)*size,p.y+(.969-.168*flying-.13*strike-.145*brace-.095*hurt-.49*expire)*scale,p.z+gz*bodyLean+(fz*.083+rz*bend*.2)*size)
 set(r.neck,c.x+gx*bodyLean*.41,c.y+.322*scale,c.z+gz*bodyLean*.41)
 set(r.top,r.neck.x+sin(at)*.067*size,r.neck.y+.294*scale,r.neck.z+cos(at)*.067*size)
 r.angle=angle;r.lean=bend;r.speed=speed;r.pitch=bodyLean;r.scale=scale;r.run=run
 if(legs){
    const yaw=(a.footYaw??at)+(u?u[10]*.61:0),lx=cos(yaw),lz=-sin(yaw),mx=-lz,mz=lx
    const vx=dx*ride,vz=dz0*ride
    for(let j=0;j<2;j++){
      const l=r.feet[j],w=j?-1:1,ph=beat+j*PI,cycle=sin(ph)
      const hike=max(0,cos(ph)),leg=footStart+j*5
      let advance=w*(.394+.21*strike)*(1-run)
      advance+=flying*(w*.33-.417+.19*skate)*(mem?vault:1)+.206*strike*w*bank
      advance+=u?.[leg+2]*.413||0
      const stride=cycle*.872*run*(1-.65*flying*(mem?vault:1))*(u?1+u[9]*.461:1)
      const width=w*(.404+.234*brace+.12*strike+.093*flying)*(f?f.stance*(1+u[8]*.39):1)+(u?.[leg]*.223||0)
      set(l.hip,p.x+lx*w*.225*scale,p.y,p.z+lz*w*.225*scale)
      const toeLift=max(0,.656*run*pow(hike,1.42)+.21*flying*(mem?vault:1)+vault*(.42+.323*w*bank+.12*liftT)+(u?u[leg+1]*.45:0))*(1-expire)
      set(l.ankle,a.x+(lx*width+mx*advance+vx*stride)*scale,baseY+(.238+toeLift)*scale,a.z+(lz*width+mz*advance+vz*stride)*scale)
      if(j?a.pinR:a.pinL){
         const dist=j?Math.pow((l.ankle.x-a.rx),2)+Math.pow((l.ankle.z-a.rz),2):Math.pow((l.ankle.x-a.lx),2)+Math.pow((l.ankle.z-a.lz),2)
         const stick=(1-tide(.425,.83,dist/(size*size)))*(mem?1:1-tide(12,19,spd))
         l.ankle.x=lerp(l.ankle.x,j?a.rx:a.lx,stick)
         l.ankle.z=lerp(l.ankle.z,j?a.rz:a.lz,stick)
      }
      if(a.footStep>0){
         // Keep the ankle attached through support changes. A raised foot
         // may travel quickly while the loaded foot rolls off the ground.
         const x=j?a.priorRx:a.priorLx,y=j?a.priorRy:a.priorLy,z=j?a.priorRz:a.priorLz
         const tx=l.ankle.x-x,ty=l.ankle.y-y,tz=l.ankle.z-z
         const cap=a.footStep*(spd*(mem?1.24+1.48*hike:1)+(7.1+11*hike+vault*5+6*flying)*size)
         const w=min(1,cap/max(.00001,sqrt(tx*tx+ty*ty+tz*tz)))
         set(l.ankle,x+tx*w,y+ty*w,z+tz*w)
      }
      const pole=.21*w+(u?u[leg+3]*.94:0)
      chain(l.hip,l.knee,l.ankle,1.023*scale*(f?f.leg:1),.989*scale*(f?f.calf:1),mx+lx*pole,.16,mz+lz*pole)
      set(l.toe,l.ankle.x+.38*mx*scale,l.ankle.y-(.103+.183*run*hike+(u?u[leg+4]*.14:0))*scale,l.ankle.z+.38*mz*scale)
    }
 }
 for(const b of r.beams){
    if(r.initial){copy(b.from,b.base);copy(b.end,b.tip)}
    b.live=false;b.phase=-1
 }
 for(let i=0;i<S.arms;i++){
    const arm=r.arms[i],w=(i&1)?-1:1,wing=i>=2,staff=a.kind===1,single=a.kind===0
    if(staff&&i===1)continue
    const motor=handStart+i*8
    const bias=u?u[motor+6]*.61:0
    // A blocked edge unloads back along its own arc. The impact sample
    // itself is untouched. Either end can reverse the shared staff.
    const lock=a.precise?(staff?max(a.spent[0],a.spent[1]):a.spent[i])-2:-2
    let wrist=q
    if(lock>=0&&q>lock&&q<1){
       const delta=q-lock
       wrist=lock*(1-tide(0,max(.00001,1-lock),delta))-.08*sin(PI*clamp(delta/(1-lock)))
       wrist=max(0,wrist)
    }
    const shifted=active&&bias?wrist+wrist*(1-wrist)*bias:wrist
    const part=stroke(a.kind,i,special,shifted,a.serial)
    const live=part>=0&&part<1,phase=live?part:0
    const push=live?Math.pow(sin(PI*phase),2):0,wind=live?tide(0,.19,phase)*(1-tide(.19,.39,phase)):0
    const slash=live?tide(.203,.704,phase):0
    const easeOut=live?tide(0,.194,phase)*(1-tide(.705,1,phase)):0
    const fan=wing?((i-2)>>1):0,spread=wing?-.68+.659*fan:0
    const spin=staff&&special?sign*TAU*tide(.08,.92,wrist):0
    const sweep=w*(single?sign:1)
    const draw=clamp(1.03*push+.31*brace)
    const seat=wing?(1.06*fan/3-.591):.075
    const sx=(wing?.41+fan*.055:.537)*w*scale*(f?f.span:1)
    const back=(wing?-.382:-.021)*size
    set(arm.base,c.x+rx*sx+fx*back,c.y+seat*scale-w*.118*bend*size,c.z+rz*sx+fz*back)
    const upper=(wing?1.179:.749)*scale,lower=(wing?1.049:.792)*scale*(f?f.arm:1)
    arm.upper=upper;arm.lower=lower
    let side,dy,dz,az,tilt
    if(wing){
       const shimmer=sin(2.97*t+i*8.541)
       const open=.129+.091*shimmer-.219*strike
       const f=spread+.058*shimmer
       side=w*lerp(cos(f)*(1.75+open),.23+(1-2*slash)*.65,draw)
       dy=lerp(sin(f)*1.94-.07, -.54+.31*fan-.42*slash,draw)
       dz=lerp(.09+open,1.937,draw)
       az=lerp(w*(1.45+.12*shimmer-.59*brace),w*(1.74-2.99*slash),easeOut)
       tilt=lerp(f-.146,lerp(.18+(fan-1.5)*.199,-.25,slash),draw)
       if(a.ports&&fan===a.leadPair){
          const guard=(1-easeOut)*(.809+.191*brace)
          side=lerp(side,w*.132,guard)
          dz=lerp(dz,1.653,guard)
          dy=lerp(dy,-seat-.421+.15*w,guard)
          az=lerp(az,-w*.533,guard)
          tilt=lerp(tilt,.403+.157*w,guard)
       }
    }else if(staff){
       side=.053+(.34-.61*slash)*push*sign
       dz=.873+.29*push+.083*brace;dy=-.396+.42*push-.21*slash*push
       az=special?1.35+spin:lerp(1.35,sign*(1.44-3.07*slash),easeOut)
       // Roll the returning end over the shoulder. A flat spin would
       // send it directly through the pilot at both ends of a turn.
       if(!mem){
          const roll=1-tide(.595,.947,abs(sin(az)))
          dy=lerp(dy,.518,roll)
          tilt=lerp(.351+.13*liftWave(beat,sin)-.47*push+.097*sin(phase*PI*2),-.716*cos(az),roll)
       }else{
          tilt=.294+.09*liftWave(beat,sin)-.41*push+.073*sin(phase*PI*2)
       }
    }else if(i===1&&single){
       side=-.401-.23*push;dy=-.75+.29*strike+.423*brace
       dz=.32+.41*run*step+.29*brace-.14*strike
       az=0;tilt=0
    }else{
       side=w*(.437+.24*a.sway-.27*brace+.43*wind)+sweep*(.46-.99*slash)*push
       dy=-.643+.72*brace+.245*run*step*w+.932*wind+push*(.332+.295*(1-2*slash)*sign)
       dz=.425+.63*brace-.39*run*step*w+.766*push-.457*wind
       const rest=lerp(w*(1.56+.76*flying),w*-.67,brace)
       az=lerp(rest,sweep*(1.61-3.29*slash),easeOut)
       tilt=lerp(-.223+.177*step*run*w+.056*sin(t*4+a.pilot),1.18,brace)
       if(live)tilt=lerp(tilt,sign*(.67-.982*slash)+.106*sin(i*5.2),easeOut)
    }
    if(a.precise&&i<2&&!(single&&i===1)){
       // The neutral pose leaves a moving blade between the two torsos.
       // A guard is only credited where the actual edges meet. The
       // attacking hand opens to a high cut, low return or shoulder pass.
       const inHand=1-easeOut
       if(staff){
          const cover=brace*inHand
          dz+=cover*.32;dy-=cover*.16
          tilt=lerp(tilt,.91,cover)
       }else{
          const arc=(a.serial+2*i+a.pilot)%4
          const cover=clamp(.21+.79*brace)
          const walk=clamp(.89*flying-.48*brace)
          side=lerp(side,w*(.05-.61*cover),inHand)
          dy=lerp(dy,-.64+.053*cover+.102*run*w*step,inHand)
          dz=lerp(dz,.802+.467*cover-.33*walk,inHand)
          const cross=-w*(.141+.612*cover)
          const ready=lerp(cross,w*1.615,walk)
          const raise=lerp(.573+.585*cover,-.239,walk)
          const pass=arc===1?1:arc===2?-1:0
          const reach=sweep*(1.27-2.586*slash)
          az=lerp(ready,reach,easeOut)
          tilt=lerp(raise,(pass||sign)*(.528-1.03*slash)+.055+.09*i+(arc===3?-.197:arc===0?.177:0),easeOut)
          dy+=push*(arc===3?-.118:arc===0?.11:0)
          dz+=.137*push
       }
    }
    if(a.glide&&i<2){
       // Split the line of the shoulders. Lead arm reaches for the next
       // opening while its partner sweeps aft. Keep both hands on a staff.
       const m=a.glide,k=m.armed*(1-easeOut),lead=staff?.17:w*m.lead
       const swing=m.thrust*(lead+.22*m.bank)+.13*m.wave*w
       dy+=k*(.19+.63*swing+.24*m.fold)
       dz+=k*(.83*swing-.37*m.thrust+.31*m.brake)
       side+=k*(w*.22*m.thrust-m.skid*.33)
    }
    const bendOut=u?u[motor+5]*.73:0
    if(u){
       const other=staff?motor+8:motor
       const hand=(j)=>staff?(u[motor+j]+u[other+j])*.5:u[motor+j]
       side+=.713*hand(0)
       dy+=.934*hand(1)+.41*u[11]+.51*u[22]+(a.altitude||0)*.63
       dz+=.788*hand(2)
       az+=1.26*hand(3)
       tilt+=.911*hand(4)+.38*u[22]+.456*(a.altitude||0)
       if(staff){
          az+=.49*(u[motor]-u[other])+.39*(u[other+2]-u[motor+2])
          tilt+=.33*(u[motor+1]-u[other+1])
       }
       if(!staff&&i<r.beams.length){
          const minHeight=(.095*size-arm.base.y)/scale
          dy=max(minHeight,dy)
       }
    }
    if(mem){
       // Limit the motion the AI asks of each motor, in the rotating
       // shoulder frame. The solved arm drives collision and rendering.
       const j=i*8
       if(elapsed===0){
          side=mem[j];dy=mem[j+1];dz=mem[j+2];az=mem[j+3];tilt=mem[j+4]
       }else{
          if(elapsed>0){
             const x=side-mem[j],y=dy-mem[j+1],z=dz-mem[j+2]
             const roll=turn(az-mem[j+3]),pitch=tilt-mem[j+4]
             const linear=(wing?152:staff?98:104)*elapsed
             const w=min(1,linear/max(.000001,sqrt(x*x+y*y+z*z)))
             const angleStep=(staff?90:wing?154:143)*elapsed
             const k=min(1,angleStep/max(.000001,sqrt(roll*roll+pitch*pitch)))
             side=mem[j]+x*w;dy=mem[j+1]+y*w;dz=mem[j+2]+z*w
             az=mem[j+3]+roll*k;tilt=mem[j+4]+pitch*k
          }
          mem[j]=side;mem[j+1]=dy;mem[j+2]=dz;mem[j+3]=az;mem[j+4]=tilt
       }
    }
    if(mem&&staff){
       // Lift the grip as the *solved* shaft lines up with the pilot.
       // Both ends pass over the crown even on a reversal or a late guard.
       const line=abs(az-PI*Math.floor(az/PI+.5))
       const face=cos(az),roll=1-tide(.406,1.328,line)
       dy=lerp(dy,.547,roll)
       tilt=lerp(tilt,-.708*face,roll)
    }
    set(arm.hand,arm.base.x+(rx*side+fx*dz)*scale,arm.base.y+dy*scale,arm.base.z+(rz*side+fz*dz)*scale)
    if(!staff||!mem)chain(arm.base,arm.joint,arm.hand,upper,lower,rx*w*(.725+bendOut)-fx*.496,wing?sin(spread)*.73+.095+bendOut:-.899+bendOut*.62,rz*w*(.725+bendOut)-fz*.496,mem,i,elapsed)
    if(i>=r.beams.length)continue
    const b=r.beams[i]
    if((wing||(mem||u)&&!staff)&&a.alive){
       // The low pair skims over the road. As Halo crouches, they articulate
       // at the wrists rather than digging the tips through the surface.
       const safe=clamp(((a.smooth?(a.groundY??(a.y-12)):0)+.126*size-arm.hand.y)/((.219+S.reach*(wing?.926:1))*size),-.99,.99)
       if(sin(tilt)<safe)tilt=asin(safe)
    }
    if(staff&&(mem||u)&&a.alive){
       // The two ends share a pivot. Intersect both allowed pitch ranges.
       // The grip may be shortened toward its centre by the reach solve.
       const floor=c.y+seat*scale+min(0,dy*size)-.084*size-(a.smooth?(a.groundY??(a.y-12)):0)
       const angleMax=asin(clamp(floor/((S.reach+.629)*size),0,.9999))
       tilt=clamp(tilt,-angleMax,angleMax)
    }
    const ax=sin(angle+az)*cos(tilt),ay=sin(tilt),az0=cos(angle+az)*cos(tilt)
    const lit=!a.gone&&(a.ports?(!a.broken[i]&&a.ports[i*4+1]<=t||a.ports[i*4+2]===t):!a.broken[i])&&(!u||u[motor+7]<.56)
    b.lit=lit;b.phase=part;b.live=live&&part>=(special&&staff?.136:.234)&&part<=(special&&staff?.859:.705)&&lit
    b.take=a.serial
    if(staff){
       const other=r.arms[1],b1=r.beams[1]
       set(other.base,c.x-rx*sx,c.y+seat*scale+.118*bend*size,c.z-rz*sx)
       other.upper=upper;other.lower=lower
       // Put the middle of the grip in the shared reach of both arms.
       // The centre stays inside a sphere about the shoulder midpoint,
       // leaving a half-grip's clearance for even the reversed posture.
       const centreX=c.x-rz*dz*scale+rx*side*size,centreY=c.y+seat*scale+dy*size,centreZ=c.z+rx*dz*scale+rz*side*size
       let len=1
       for(let j=0;j<2;j++){
         const dir=j?-1:1,o=j?other.base:arm.base
         const x=c.x+dir*.259*ax*size-o.x,y=c.y+seat*scale+dir*.259*ay*size-o.y,z=c.z+dir*.259*az0*size-o.z
         const u=centreX-c.x,v=dy*size,h=centreZ-c.z
         const root=x*u+y*v+z*h,d=max(1e-8,u*u+v*v+h*h)
         const lim=Math.pow((upper+lower-.005),2)-(x*x+y*y+z*z)
         len=min(len,(sqrt(max(0,root*root+d*lim))-root)/d)
       }
       const hx=lerp(c.x,centreX,len),hy=lerp(c.y+seat*scale,centreY,len),hz=lerp(c.z,centreZ,len)
       set(arm.hand,hx+.259*ax*size,hy+.259*ay*size,hz+.259*az0*size)
       set(other.hand,hx-.259*ax*size,hy-.259*ay*size,hz-.259*az0*size)
       chain(arm.base,arm.joint,arm.hand,upper,lower,rx*(.66+bendOut)-fx*.31,-.692,rz*(.66+bendOut)-fz*.31,mem,0,elapsed)
       const out=.66+(u?u[motor+13]*.73:0)
       chain(other.base,other.joint,other.hand,upper,lower,-rx*out-fx*.31,-.692,-rz*out-fz*.31,mem,1,elapsed)
       // One rigid shaft. The carried grip stays at its midpoint, both
       // luminous ends are always collinear with that same axis.
       const h=arm.hand
       base(b,h,ax,ay,az0,.37*size);tip(b,ax,ay,az0,S.reach*size)
       base(b1,h,-ax,-ay,-az0,.86*size);tip(b1,-ax,-ay,-az0,S.reach*size)
       b1.take=b.take;b1.live=b.live&&(!u||u[motor+15]<.56);b1.lit=lit&&(!u||u[motor+15]<.56);b1.phase=part
    }else{
       base(b,arm.hand,ax,ay,az0,.219*size)
       tip(b,ax,ay,az0,S.reach*size*(wing?.926:1))
    }
 }
 if(mem)a.motorTime=t
 if(!r.initial){for(const b of r.beams){copy(b.from,b.base);copy(b.end,b.tip)}r.initial=true}
 return r
}
function liftWave(t,sin){return sin(t*.51)*.6}
