// Let a planted pair of feet and the belt support the upper body.
// All measurements come from this picture's joints and the field clock.
// Only a real arrival may move the receiving pose. Never edit the fighter.
const {min,max,hypot,cos,sin,exp}=Math
const xyz=p=>p&&[p.x,p.y,p.z]
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const plus=(a,b,t)=>a.map((v,i)=>v+b[i]*t)
const valid=a=>a?.length===3&&a.every(Number.isFinite)
const clamp=x=>min(1,max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const unit=v=>{const m=hypot(...v);return m>1e-6?v.map(x=>x/m):null}

export function pressure(s,i,calm=false){
 for(const q of s?.seams??[]){
   const r=q?.fight?.run
   if(!r||r.phase!=='drive'||q.gone>=.15||!r.targets.some(t=>t.id===i))continue
   const from=s.f[r.by]?.x,to=s.f[i]?.x
   if(!valid(from)||!valid(to))continue
   const d=sub(to,from),v=unit([d[0],0,d[2]])
   if(!v)continue
   // Immediate compression, shoulder rebound, then sustained pressure.
   // The release eases off under the body's existing flight and fall.
   const t=max(0,r.elapsed??0),end=1-smooth(((r.used??0)-.68)/.32)
   const arc=(.33+.39*exp(-t*8)*sin(23*t+.18))*smooth((t+.016)/.050)*end
   return {v,angle:arc*(calm?.45:1)*(1-smooth((q.gone||0)/.15))}
 }
 return null
}

export function kickBack(r,load){
 if(!load||!(load.angle>.00001)||!r?.belt)return
 const {v,angle}=load,p=xyz(r.belt)
 if(!valid(p))return
 const objects=new Set(),c=cos(angle),s=sin(angle)
 function rotate(o){
   if(!o||objects.has(o))return
   const a=xyz(o)
   if(!valid(a))return
   objects.add(o)
   const x=o.x-p[0],y=o.y-p[1],z=o.z-p[2],h=x*v[0]+z*v[2]
   const d=h*(c-1)+y*s
   o.x+=v[0]*d;o.z+=v[2]*d;o.y=p[1]+y*c-h*s
 }
 for(const k of ['chest','neck','top'])rotate(r[k])
 for(const a of r.arms??[]){rotate(a.base);rotate(a.joint);rotate(a.hand)}
 for(const b of r.beams??[]){rotate(b.base);rotate(b.tip);rotate(b.from);rotate(b.end)}
}
export function bankBack(old,load,yaw){
 if(!load)return old
 const [x,,z]=load.v,a=load.angle
 return {...old,pitch:old.pitch+a*(x*sin(yaw)+z*cos(yaw)),roll:old.roll-a*(x*cos(yaw)-z*sin(yaw))}
}

// To the front of the breastplate. Plain bodies use the upper part of
// the existing collision envelope. A missing target stays a miss.
export function plate(harbor,at,i,from){
 const center=at[i]
 if(!valid(center))return null
 const actor=harbor?.find(o=>o.i===i),r=actor?.rush?.rig,p=xyz(r?.chest)
 const torso=valid(p)&&hypot(...sub(p,center))<3.9?p:plus(center,[0,1,0],actor?.rig ? .18 : .36)
 const n=valid(from)&&unit(sub(from,torso))
 return n?plus(torso,n,r?.chest?.x!=null ? .36 : .16):torso
}
