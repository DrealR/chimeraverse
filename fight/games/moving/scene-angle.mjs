// A device-independent lens, tied to live heads and the court line. The
// angular offsets reverse within one half-plane to keep eyelines legible.
import {clear} from '../harbor/angles.mjs'
import {sceneAt,onFilm} from './exchange-scene.mjs'
const {hypot,min,max,abs}=Math
const y=[0,1,0],add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k)
const sub=(a,b)=>add(a,b,-1),norm=(p,alt=[0,0,1])=>{const n=hypot(...p);return n>.001?p.map(x=>x/n):alt}
const valid=p=>p?.length===3&&p.every(Number.isFinite)
const flat=v=>norm([v[0],0,v[2]])
const side=v=>[-v[2],0,v[0]]
const heads=new WeakMap()
export function marks(g,at,harbor,actors=[]){
 if(!g||g.seat>=0||g.takeover!==3)return
 const map=new Map()
 for(const o of harbor??[]){
    const h=o.rush?.rig?.top,p=at[o.i]
    if(!h||!valid(p))continue
    const offset=sub([h.x,h.y,h.z],p)
    if(valid(offset)&&hypot(...offset)<4)map.set(o.i,{offset,suit:true})
 }
 // People and suits use different pivots. Rotate the eye height by the
 // actual neck quaternion, keeping the local offset across interpolation.
 for(const a of actors){
    const i=a.i,h=a.p?.head,root=at[i]
    if(map.has(i)||i<0||!valid(root)||!valid(h?.at)||h.q?.length!==4)continue
    const [x,Y,z,w]=h.q,u=h.up??.608
    const vertical=[2*(x*Y-w*z),1-2*(x*x+z*z),2*(Y*z+w*x)]
    const offset=sub(add(h.at,vertical,u),root)
    if(valid(offset)&&hypot(...offset)<4)map.set(i,{offset,suit:false})
 }
 heads.set(g,{map,t:g.s.time})
}
function head(g,i,p){
 const last=heads.get(g),mark=last&&g.s.time>=last.t&&g.s.time-last.t<.19?last.map.get(i):null
 return {look:add(p,mark?.offset??[0,1.04,0]),suit:mark?.suit}
}
function lens(base,eye,to,fov,shot,focus,cut){
 const f=norm(sub(to,eye)),r=norm(side(f),[1,0,0])
 return {...base,eye,f,r,fov,mode:shot,far:hypot(...sub(to,eye)),cut,ray:false,contest:false,actor:focus}
}
export function coverage(){
 const previous=new WeakMap()
 return function scene(role,{g,i,a,at,base,solid,aspect}){
   if(role!=='kick')return null
   const beat=sceneAt(g,i)
   onFilm(g,role,i,null)
   if(!beat)return null
   const center=j=>typeof at==='function'?at(j):j===i?a:g.s.f[j]?.x
   const old=previous.get(g),changed=old?.shot!==beat.shot||old?.i!==i||old?.by!==beat.by
   const seen=view=>{onFilm(g,role,i,beat);previous.set(g,{...beat,i});return view}
   // Both the flight of the beam and the moment of contact are wordless.
   if(beat.by==null)return seen(null)
   const j=beat.by,actor=g.s.f[j],p=center(j),rival=center(beat.first===j?beat.other:beat.first)
   if(!valid(p)||!valid(rival)||!valid(actor?.face)||actor.out||actor.down>.03||
      actor.within>=0||p[1]<0||g.stats?.[j]?.morph?.car>.25)return null
   const n=flat(actor.face),over=side(n)
   const {look:focal,suit}=head(g,j,p),answer=beat.shot==='answer'
   if(beat.shot==='street'){
     const way=flat(sub(rival,p)),cross=side(way)
     const eye=add(add(add(p,way,-4.7),cross,1.35),y,-1.64+.36*beat.u)
     const target=add(add(p,way,3.7),y,-.07)
     if(eye[1]>.16&&!solid(eye)&&clear(eye,target,solid,.12))return seen(lens(base,eye,target,.93,'street',j,changed))
     return seen(null)
   }
   // Move in a few centimetres over the line. The other angle looks
   // back across the same street. A blocked portrait falls back to the pair.
   const sign=answer?-1:1,near=(aspect<1?1.24:1)*(suit===false?1.12:1)
   for(const k of [1,-1]){
     const sideward=k*sign,angle=sideward*(suit===false?2.58-.26*beat.u:answer?1.22:1.58)
     const eye=add(add(add(focal,n,near*(2.65-.29*beat.u)),over,angle),y,suit===false?2.22-.35*beat.u:answer?.26:-.34)
     const aim=add(add(focal,over,-sideward*(answer?.36:.30)),y,suit===false?-.03:-.12)
     if(solid(eye)||!clear(eye,focal,solid,.12))continue
     return seen(lens(base,eye,aim,suit===false?.62:answer?.53:.61,beat.shot,j,changed))
   }
   return seen(null)
 }
}
