// The shot follows the actual two fighters through a broken guard.
// Derive their identities from the running front. Never write to a fighter,
// a hand or the field clock. The same helper works for all three lenses.
import {street} from '../../clash/open-street.mjs'
import {clear} from '../harbor/angles.mjs'
import {entryAt} from '../harbor/sea-picture.mjs'
const {hypot,min,max,tan,exp,abs}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const plus=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=(v,f=[1,0,0])=>{const h=hypot(...v);return h>.0001?v.map(x=>x/h):f}
const mix=(a,b,t)=>plus(a,sub(b,a),t)
const good=a=>a?.length===3&&a.every(Number.isFinite)
const Y=[0,1,0]
export function subject(g,i){
 if(![2,3].includes(g?.takeover)||!g.show||g.many!==30||g.seat>=0||g.result||g.flight||g.travel?.active)return null
 const s=g.s,f=s?.f?.[i]
 if(!f||f.out||f.within>=0)return null
 const free=j=>j>=0&&s.f[j]&&!s.f[j].out&&!(s.f[j].within>=0)
 for(const q of s.seams??[]){
    if(!q.fight||q.gone||q.it?.s?.over)continue
    const r=q.fight.run
    if(r){
       if(r.lower!=null)continue
       const t=r.targets.find(t=>t.id===i)
       const other=t?r.by:r.sources.some(a=>a.id===i)?r.targets.find(t=>free(t.id))?.id:-1
       if(free(other)&&other!==i)return {other,q,run:r}
    }else if(f.seam===q){
       const hands=q.it.s.lean
       const m=hands.find(l=>l.on&&l.id===i)
       const opposite=m&&hands.find(l=>l.on&&m.side!==l.side&&free(l.id)&&s.f[l.id].seam===q)
       if(opposite)return {other:opposite.id,q,run:null}
    }
 }
 return null
}
function compose(eye,aim,fov,near,base,mode){
 const f=unit(aim),r=unit([-f[2],0,f[0]])
 return {...base,eye,f,r,fov,mode,far:hypot(...sub(near,eye)),cut:false,ray:true,contest:mode==='clash'}
}
export function fits(o,a,aspect,pad=0){
 const v=sub(a,o.eye),z=dot(o.f,v),x=dot(o.r,v),y=Math.sqrt(max(0,dot(v,v)-z*z-x*x))
 const h=z*tan(o.fov*.5)
 return z>1.25&&abs(x)+pad<h*aspect*.94&&y+pad<h*.89
}
function two(eye,A,B,base,aspect,fov){
 const u=unit(sub(A,eye)),v=unit(sub(B,eye))
 const look=compose(eye,mix(u,v,.47),fov,A,base,'clash')
 return fits(look,A,aspect,1.45)&&fits(look,B,aspect,1.45)?look:null
}
// Keep the face of the plate and the far side in one shot, on the same
// side of the action as the approach. The wide desk keeps both bodies.
export function crossing(role,{g,pair,i,a,b,aspect,base,solid,was}){
 const r=pair?.run,t=r?.targets.find(t=>t.exit&&(t.id===i||r.by===i&&t.id===pair.other))
 if(!t||r.phase!=='drive'||r.lower!=null||role==='first-person'||r.elapsed<t.exit.delay-.048)return
 const receiving=t.id===i,p=receiving?a:b,h=t.exit.source!=null&&t.exit.source!==r.by?g.s.f[t.exit.source]?.x:receiving?b:a
 if(!good(p)||!good(h))return
 const v=unit(sub(p,h)),normal=unit([-v[2],0,v[0]])
 const same=was?.q===pair.q&&was.cross
 const sign=same?was.sign:dot(normal,sub(was?.view?.eye??base.eye,p))<0?-1:1
 const target=plus(p,Y,.57),low=role==='x'?-.54:-.13
 const drift=min(1,r.elapsed/r.span),away=(role==='x'?7.6:10.5)+drift*1.7
 for(const [turn,height,d] of [[1,low,away],[1,2.6,away*.79],[-1,1.3,away]]){
   const side=sign*turn
   const eye=plus(plus(plus(p,normal,side*d),Y,height),v,away*.36)
   if(solid(eye)||!clear(target,eye,solid,.16))continue
   const aim=plus(target,v,min(.91,aspect*.47))
   const view=compose(eye,sub(aim,eye),aspect<1?.94:.70,p,base,'pierce')
   if(!fits(view,p,aspect,1.55))continue
   view.cut=!same;view.contest=true
   return {q:pair.q,other:pair.other,sign:side,view,offset:sub(eye,p),cross:true,receiver:t.id}
 }
}
export function throughLens(){
 const memory=new Map()
 return function finish(role,{g,i,a,b,base,pair,dt,aspect,solid}){
   const time=g.s.time,prior=memory.get(role)
   const was=prior?.g===g&&prior.i===i&&prior.time<=time&&time-prior.time<.28?prior:null
   const stop=()=>{memory.delete(role);return null}
   if(g.seat>=0||g.result||g.flight||g.travel?.active||!good(a)||![2,3].includes(g.takeover))return stop()
   const hit=crossing(role,{g,pair,i,a,b,aspect,base,solid,was})
   if(hit){memory.set(role,{g,i,time,...hit});return hit.view}
   const h=entryAt(g,i)
   if(!pair&&was?.cross){
      // Follow the struck fighter for a breath. A deliberate cut at
      // release avoids moving the eye all the way back through the block.
      const p=g.s.f[was.receiver],released=was.released??time
      if(!h&&time-released<.77&&p&&!p.out&&!(p.within>=0)&&good(p.x)){
         const t=(time-released)/.77
         const eye=plus(p.x,was.offset,1+.34*t*t)
         const aim=plus(p.x,Y,.54)
         if(!solid(eye)&&clear(eye,aim,solid,.12)){
           const view=compose(eye,sub(aim,eye),was.view.fov,p.x,base,'fall')
           memory.set(role,{...was,time,view,released});return view
         }
      }
      memory.delete(role)
      if(!h)return {...base,cut:true}
   }
   if(!pair&&h&&time-h.t>=0&&time-h.t<(good(base.f)?.65:.5)){
      // Let the crown break before going underwater. Keep the point of entry
      // fixed on the surface, independent of the depth of the falling body.
      const side=was?.hit===h?was.side:unit([base.eye[0]-a[0],0,base.eye[2]-a[2]])
      const away=was?.hit===h?was.away:min(23,max(13,hypot(...sub(base.eye,a))))
      const t=min(1,max(0,(time-h.t-.20)/.45)),dive=t*t*(3-2*t)
      const point=plus(h.p,Y,.85),p=mix(point,a,max(dive,.19))
      const above=plus(plus(point,side,away),Y,min(7,away*.32))
      const eye=mix(above,base.eye,dive)
      if(solid(eye)||!clear(eye,p,solid,.15))return stop()
      const view=compose(eye,good(base.f)?mix(unit(sub(p,eye)),base.f,dive):unit(sub(a,eye)),base.fov,a,base,'water')
      if(!fits(view,a,aspect,.25))return stop()
      memory.set(role,{g,i,hit:h,side,away,time,view})
      return view
   }
   if(!pair||!good(b)){
      if(good(base.f)&&was?.q&&was.q.gone&&was.q.gone<.16){
        const t=min(1,was.q.gone/.16)
        const eye=mix(plus(a,was.offset),base.eye,t)
        if(!solid(eye)){
           const v=compose(eye,mix(was.view.f,base.f,t),base.fov,a,base,'release')
           if(fits(v,a,aspect,1.1))return v
        }
      }
      return stop()
   }
   const A=plus(a,Y,.16),B=plus(b,Y,.16),d=sub(B,A),gap=hypot(...d)
   if(!(gap>2.6&&gap<340))return stop()
   const forward=unit(d),right=unit([-d[2],0,d[0]])
   const same=was?.q===pair.q&&was.other===pair.other
   const sign=same?was.sign:dot(right,sub(base.eye,A))>=0?1:-1
   const back=aspect<1?18:role==='first-person'?12:10
   const wing=(role==='kick'?13:role==='first-person'?15:11)*min(1,aspect)
   const fov=max(.94,base.fov)
   // A near three-quarter angle keeps a real, legible body at the front of
   // the frame even when the far hand is more than a block away.
   const spring=1-exp(-min(.10,max(0,dt||0))*12)
   let fallback=null
   for(const [turn,rise,narrow] of [[1,2.3,1],[1,5,.78],[1,1,.52],[-1,3,.85],[-1,7,.62]]){
      let offset=plus(plus([0,rise,0],right,turn*sign*wing*narrow),forward,-back)
      if(same)offset=mix(was.flat??was.offset,offset,spring)
      const eye=plus(A,offset)
      if(solid(eye))continue
      const view=two(eye,A,B,base,aspect,fov)
      if(!view)continue
      const next={g,i,time,other:pair.other,q:pair.q,view,offset,turn,sign,narrow}
      fallback??=next
      if(same||clear(A,eye,solid,.12)&&clear(B,eye,solid,.12)){fallback=next;break}
   }
   if(!fallback)return stop()
   if(!pair.run&&good(pair.q.it?.s?.at)&&!g.calm&&g.s.grid?.district){
      fallback=street(fallback,same?was:null,{me:a,foe:b,at:pair.q.it.s.at},solid,dt,
         eye=>{
            const shot=two(eye,A,B,base,aspect,fov)
            return shot&&fits(shot,pair.q.it.s.at,aspect)?shot:null
         })
   }
   memory.set(role,fallback)
   return fallback.view
 }
}
