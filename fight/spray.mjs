// The sea owns contact. The bright edge is a picture of the lost speed.
// Each fan starts at the announced point and inherits the incoming bearing.
import {FALL,LEAST,bowl} from './impact-laws.mjs'
import {spray} from './spray.rule.mjs'

const {min,max,exp,sin,cos,hypot,PI}=Math
const safe=p=>p?.length===3&&typeof p.every==='function'&&p.every(Number.isFinite)
const kindOf=e=>e.type==='splash'?1:e.type==='surface'?2:e.type==='skip'?3:0
export function entry(e,f){
 const kind=e&&kindOf(e)
 if(!kind||!safe(e.at)||!safe(f?.v)||!(f.mass>0)||!Number.isFinite(f.mass)||!Number.isFinite(e.speed)||e.speed<=8)return null
 const [vx,vy,vz]=f.v,l=hypot(vx,vz),speed=hypot(l,vy)
 const J=e.energy??.5*f.mass*Math.pow(e.speed,2)
 if(!Number.isFinite(J)||J<=0)return null
 const level=spray(kind,J>2e6?3:J>LEAST?2:1)
 if(!level)return null
 const b=kind===3?1:speed>1e-6?l/speed:0
 // A glance throws two low sheets forward. A plunge punches a tall hole.
 const plunge=kind===3?.045:kind===2?.25:1-.77*b*b
 const R=min(6.8,max(.48,bowl(J*plunge)))
 const dir=l>.01?[vx/l,vz/l]:[1,0]
 return {kind,level,by:e.by,at:[e.at[0],0,e.at[2]],R,dir,b,
   carry:(kind===3?1:.24+.43*b)*min(38,e.speed*.38)*b,
   lift:min(34,(kind===3?.76:kind===2?1.5:2)*Math.sqrt(FALL*R)),
   age:0,life:kind===3?.92:1.44}
}
// The slower, heavier drops fall first. A small second sheet breaks off
// the lip. Both are sampled from age, so another camera cannot advance them.
const N=108,table=Array.from({length:N},(_,i)=>{
 const u=i*.618033988749895%1,h=i*.38196601125%1
 return [2*PI*u,(i%2?1:-1)*(.48+1.22*(i*.427031%1)),.18+(i*.79376%1)*.8,h,.12*Math.pow((i*.712872%1),2)]
})
export function wakeFan(body,t,shapes,data,count,limit,phone,calm,wet){
 const {at:[x,,z],dir:[dx,dz],kind,level,b,R,lift,carry,life}=body
 if(!(t>=0&&t<life))return count
 const wash=1-Math.pow((t/life),1.55)
 const n=min(limit-count,(phone?14:28)*level)
 const foam=carry*(1-exp(-3.1*t))/3.1
 if(!wet&&(kind===3||level===1||b>.35)&&t>.03){
    shapes.push({kind:'froth',at:[x+dx*foam,0,z+dz*foam],size:R*(.55+1.1*t)+t*2,
      go:[min(1,t*11),0,t,.29],show:.75*wash})
 }
 if(wet&&kind!==1)return count
 for(let i=0;i<n;i++){
    const [ring,side,q,k,wait]=table[i],a=t-wait
    if(a<0)continue
    const turn=ring*(1-b)+side*b
    const front=cos(turn),across=sin(turn)
    const up=lift*(.39+.68*q)*(1-.25*b)*(calm?.76:1)
    const drag=1.6+k*1.25,fall=exp(-drag*a),travel=(1-fall)/drag
    const span=R*(.18+.46*k)+lift*(.22+.85*k)*travel
    const reach=front*span+carry*travel,acrossNow=across*span
    const y=wet?-.14-min(9,a*up)*(1.18-q)+.8*a*a:.15+up*travel-.5*FALL*a*a
    if(wet?y>-.05:y<.04)continue
    const j=8*count++,tail=(.22+.85*k)*lift*fall,along=front*tail+carry*fall
    data[j]=x+dx*reach-dz*acrossNow;data[j+1]=y;data[j+2]=z+dz*reach+dx*acrossNow
    data[j+3]=min(.26,.028+R*(.011+.038*q*q))
    data[j+4]=dx*along-dz*tail*across;data[j+5]=wet?-up*.42:up*fall-FALL*a;data[j+6]=dz*along+dx*tail*across
    data[j+7]=wash*(calm?.54:.9)
 }
 return count
}
export function sprayLine({calm=false,phone=false}={}){
 const line=[],capacity=phone?3:6
 const clear=()=>{line.length=0}
 function hear(events,s){
    for(const e of events){
      const h=entry(e,s.f[e?.by])
      if(!h||line.some(v=>v.by===h.by&&v.kind===h.kind&&v.age<.1))continue
      if(line.length>=capacity){
        const grade=q=>(q.R+.3*q.level)*Math.pow((1-q.age/q.life),2)
        const low=line.reduce((a,b)=>grade(a)<=grade(b)?a:b)
        if(grade(h)<grade(low))continue
        line.splice(line.indexOf(low),1)
      }
      line.push(h)
    }
 }
 function tick(dt){
    for(let i=line.length-1;i>=0;i--)if((line[i].age+=dt)>=line[i].life)line.splice(i,1)
 }
 function show(shapes,data,count,wet){
    const limit=min(data.length>>3,phone?92:264)
    for(const h of line)count=wakeFan(h,h.age,shapes,data,count,limit,phone,calm,wet)
    return count
 }
 return {clear,hear,tick,show,get size(){return line.length}}
}
