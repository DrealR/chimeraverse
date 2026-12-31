// The Games Keeper. A photograph of the decision, never part of the decision.
// Only signed-off results. A draw, timeout or a booked player still owns its view.
import {here,bodyOf} from '../../say/crossing.mjs'
import {openFigure} from './framing.mjs'
import {uniformFor} from '../harbor/foundry.mjs'
import {clear} from '../harbor/angles.mjs'
const {sin,cos,hypot,atan2,min,max,PI}=Math
const good=p=>p?.length===3&&p.every(Number.isFinite)
const valid=f=>here(f)&&good(f.x)
const plates=new WeakMap()
export function podium(g){
 if(!g?.result||!g.show||g.many!==30||g.seat>=0||!g.final?.winners?.length)return null
 const f=g.s.f,ids=[...new Set(g.final.winners.filter(i=>Number.isInteger(i)&&i>=0&&i<30).map(i=>bodyOf(g.s,i)?.i).filter(i=>valid(f[i])))]
 if(!ids.length)return null
 // Prefer winners above the waterline.
 const above=ids.filter(i=>f[i].x[1]>=.5)
 const group=above.length?above:ids,was=plates.get(g)
 if(was&&was.final===g.final&&was.group.length===group.length&&group.every((id,k)=>id===was.group[k]))return was.record
 const [a,b=a,c=a]=group
 const record=Object.freeze({kick:a,x:b,'first-person':c})
 plates.set(g,{final:g.final,record,group})
 return record
}
const plus=(a,b,t=1)=>a.map((v,k)=>v+b[k]*t)
const toward=(p,q)=>{
 const v=q.map((n,k)=>n-p[k]),length=hypot(...v)
 return {v:v.map(n=>n/length),length}
}
// The actor is just above the title. Each channel arcs across a different
// side of the body. Keep a stable horizon even when its pilot is tumbling.
export function portrait(role,{g,i,a,base,face,solid,old,dt}){
 if(!good(a)||!good(base)||podium(g)?.[role]!==i)return null
 const time=g.bell?.kind==='break'?1-max(0,min(1,g.bell.fraction)):0
 const wet=a[1]<-.35,high=role==='first-person',near=role==='x',curve=time*time*(3-2*time)
 const kit=uniformFor(g.people?.[i]),fan=kit?.kind==='rush'&&kit.index===3
 const rush=kit?.kind==='rush'
 const radius=max(1,min(3,g.s.f[i]?.size||1))*(fan?(near?2.42:high?1.96:2.18):rush?(near?1.38:high?1.06:1.135):i>=2&&i<=5?(near?1.25:1.12):1)
 const fov=high?.86:near?.8:.845
 const person=!!g.people?.[i]&&!kit
 const range=(high?9:near?6.7:7.8)*radius*(person?(near?1.23:1.09):1)*(1.08-.16*curve)
 const rise=wet?.08:person?(high?.19:near?-.045:.045):high?.40:near?.02:.145
 const start=good(face)&&hypot(face[0],face[2])>.01?atan2(face[0],face[2]):0
 const prev=old?.portrait&&Number.isFinite(old.heading)?old.heading:start
 const error=atan2(sin(start-prev),cos(start-prev))
 const heading=prev+error*(1-Math.exp(-min(.16,max(0,dt||0))*2.4))
 const turn=heading+(person?(high?.75-curve*.45:near?-.59+.49*curve:-.23+.59*curve):(high?1.17-curve*.82:near?-.91+.54*curve:.14+.62*curve))
 const blocked=p=>(wet?p[1]>-.58||p[1]<-46.5:p[1]<.54)||!!solid?.(p)
 const form=(eye,yaw)=>{
    const aim=plus(a,[0,-1,0],range*(fan?.074:rush?.107:high?.124:.142))
    const {v:f,length:far}=toward(eye,aim),d=hypot(f[0],f[2])
    if(!(d>.01))return null
    const r=[-f[2]/d,0,f[0]/d]
    return {f,r,eye:plus(eye,base),fov,far,mode:'podium',whole:false,cut:!old?.portrait,
      portrait:true,heading,turn:yaw,offset:eye.map((n,k)=>n-a[k]),aside:null,together:false}
 }
 // A second winner can fly between the lens and the first. A clear road
 // does not guarantee a clear face. Leave space around the near plane.
 const companions=g.s.f.filter(b=>valid(b)&&b!==g.s.f[i]&&
    hypot(b.x[0]-a[0],b.x[1]-a[1],b.x[2]-a[2])<range+7)
 const crowded=eye=>{
    const dx=eye[0]-a[0],dy=eye[1]-a[1],dz=eye[2]-a[2],d=dx*dx+dy*dy+dz*dz
    for(const b of companions){
      const size=max(1,min(3,b.size||1))
      const x=b.x[0]-a[0],y=b.x[1]+.42*size-a[1],z=b.x[2]-a[2]
      const t=min(1,(x*dx+y*dy+z*dz)/d)
      if(t>.085&&hypot(x-dx*t,y-dy*t,z-dz*t)<(1.75*size+.3*t))return true
    }
    return false
 }
 const prefer=(eye)=>openFigure(a,eye,solid,g.s.f[i]?.size||1)
 const usable=eye=>!blocked(eye)&&!crowded(eye)&&clear(a,eye,blocked,.26)
 let partial=null
 // Try the previous open side first. Do not trace every building every frame.
 const prior=old?.portrait&&Number.isFinite(old.turn)?old.turn:0
 // If a returning block cuts across every shot, hold a broadcast portrait
 // for the rest of the ceremony. The fighter and camera keep their distance.
 const skyShot=()=>{
    const angle=high?.355:near?.12:.225
    let first=null
    for(const alt of new Set([prior,0,.76,-.76,1.57,-1.57,PI])){
       const yaw=turn+alt
       const eye=plus(a,[sin(yaw)*cos(angle),sin(angle),cos(yaw)*cos(angle)],range)
       const shot=form(eye,alt)
       if(!shot)continue
       shot.sky=true
       shot.cut=!old?.sky||alt!==prior
       first??=shot
       if(!crowded(eye))return shot
    }
    return first
 }
 if(old?.sky&&g.s.grid?.district)return skyShot()
 for(const alt of new Set([prior,0,.76,-.76,1.57,-1.57,PI])){
   for(const pitch of [rise,wet?-.32:.50,wet?.46:.95]){
      const yaw=turn+alt,dir=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)]
      const end=plus(a,dir,range)
      if(!usable(end))continue
      if(!prefer(end)){partial??=form(end,alt);continue}
      if(old?.portrait&&dt>0&&dt<.35&&good(old.offset)){
         const eased=plus(a,old.offset.map((n,k)=>n+(dir[k]*range-n)*(1-Math.exp(-dt*6))))
         if(hypot(...eased.map((n,k)=>n-a[k]))>range*.84&&usable(eased)&&prefer(eased))return form(eased,alt)
      }
      const q=form(end,alt)
      if(q&&alt!==prior)q.cut=true
      return q
   }
 }
 if(g.s.grid?.district)return skyShot()
 return partial
}
