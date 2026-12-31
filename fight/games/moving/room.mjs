// The Games Keeper. Test the scenery around a body before the cutaway
// takes out a window. A crosshair alone can see out of a very small hole.
import {find_room} from './room-check/laws.mjs'
const corners=[[-.66,.48],[.66,.48],[-.66,-.48],[.66,-.48],[-.87,0],[.87,0],[0,.67],[0,-.67]]
const stops=[.12,.32,.52,.73,.88]
const {hypot,min,max,abs,round,tan}=Math
// The blade fan and the lead hand can fill the frame even when a
// pinhole protects the centre. Open the spectator corridor around the
// actual projected body. Keep the far side of the target solid.
export function silhouetteRoom(fan,distance,half,stuck){
 if(!Number.isFinite(distance)||!Number.isFinite(half)||distance<=9||half<=0)return 0
 const radius=max(distance*half*.62,fan?min(6.85,.81*distance*half):0)
 const widen=min(1,max(0,((stuck||0)-.067)/.19))
 return min(13,max(radius,distance*half*(.62+(fan?.295:.205)*widen)))
}
export function filled(view,A,solid){
 const {f,r,eye}=view
 const x=A[0]-eye[0],y=A[1]-eye[1],z=A[2]-eye[2]
 const span=tan(view.fov*.5)*hypot(x,y,z)
 const upX=r[1]*f[2]-r[2]*f[1],upY=r[2]*f[0]-r[0]*f[2],upZ=r[0]*f[1]-r[1]*f[0]
 const p=[0,0,0]
 let n=0
 for(const [i,j] of corners){
    const a=x+span*(i*r[0]+j*upX),b=y+span*(i*r[1]+j*upY),c=z+span*(i*r[2]+j*upZ)
    for(const t of stops){
      p[0]=eye[0]+a*t;p[1]=eye[1]+b*t;p[2]=eye[2]+c*t
      if(solid(p)){n++;break}
    }
 }
 return n
}
export function costOf(view,A,solid,covered){
 return covered?8:filled(view,A,solid)
}
// Search around the current shoulder. Respect the existing eye, padding,
// body framing and rival projection tests, including a large blade fan.
export function moreRoom({view,A,solid,dt,previous,covered,candidate}){
 const occupied=costOf(view,A,solid,covered)
 const stuck=occupied>=5?min(.8,(previous?.stuck??0)+min(dt,.05)):0
 const cool=max(0,(previous?.cool??0)-min(dt,.05))
 // Do not let an immediate move back to the wide shot cause a second
 // cut. Once in the gap, ride that angle while it remains unobstructed.
 if(cool>0&&previous?.short){
   const pocket=candidate(0,0,1,true)
   if(pocket&&filled(pocket,A,solid)<5)
     return {view:{...pocket,cut:false},stuck:0,cool,short:true}
 }
 const keep={view,stuck,cool,short:false}
 if(cool>0||!find_room(occupied,round(stuck*120)))return keep
 let best=view,score=occupied,short=false
 for(const [yaw,pitch,near] of [[0,0,1],[0,-.19,1],[0,.19,1],[-.16,-.1,1],[.16,-.1,1],[0,.19],[-.19,.07],[.19,.07],[0,-.19],[0,.3,1]]){
   const next=candidate(yaw,pitch,near)
   if(!next)continue
   const v=filled(next,A,solid)+abs(yaw)*1.1+abs(pitch)
   if(v>=score)continue
   best=next;score=v;short=!!near
   if(score<=1.2)break
 }
 if(best===view||score>occupied-1.8)return {...keep,cool:.096}
 return {view:{...best,cut:true},stuck:0,cool:.38,short}
}

import {flight_blocked} from './flight-room-check/laws.mjs'
const tenths=d=>min(255,Math.floor(d*10))
// Fly the existing shoulder in the pilot's local coordinates. The city's
// window test cannot see the other five bodies crossing a clear patch of sky.
// Never move a fighter or discard a visible rig to clear a lens.
export function flightRoom({g,i,at,a,view,pose}){
 const crew=[]
 for(const q of g.s?.f??[]){
    if(q.i===i||q.within>=0||g.flight.coasting&&q.out)continue
    const x=at?.(q.i)??q.x
    if(!x||x.length!==3||!x.every(Number.isFinite))continue
    crew.push([x[0]-a[0],x[1]-a[1],x[2]-a[2]])
 }
 if(!crew.length)return view
 function risk(o){
    const x=o.eye[0]-a[0],y=o.eye[1]-a[1],z=o.eye[2]-a[2],d=hypot(x,y,z)
    let score=0
    for(const p of crew){
        const dx=x-p[0],dy=y-p[1],dz=z-p[2],r=hypot(dx,dy,dz)
        const u=(x*p[0]+y*p[1]+z*p[2])/d
        // A genuine grapple near the lead is part of the exchange.
        const m=u<2.12||u>d?9:hypot(p[0]-x*u/d,p[1]-y*u/d,p[2]-z*u/d)
        score+=flight_blocked(tenths(r),tenths(m))*3+18*max(0,2.9-r)+1.1*max(0,3.5-r)+6*max(0,1.2-m)+.48*max(0,1.6-m)
    }
    return score
 }
 let best=view,low=risk(view)
 if(low<=.01)return view
 const test=(q,cost)=>{
    if(!q)return
    const v=risk(q)+cost
    if(v<low){low=v;best=q}
 }
 // Prefer a small, level adjustment. When the eye itself would be
 // inside a body, a little more length can keep the horizon unchanged.
 for(const d of [1.25,2.6,4.2])test(pose(0,0,d),d*.14)
 const axes=[[1,0],[-1,0],[0,1],[0,-1],[.72,.72],[-.72,.72],[.72,-.72],[-.72,-.72]]
 for(const k of [.56,1.08,1.67,2.38,3.4]){
    if(low<k*.15)break
    for(const [u,v] of axes)test(pose(0,0,0,k*u,k*v),k*.15)
 }
 for(const r of [.046,.083,.126,.145,.168,.245,.33,.48]){
    for(const [u,v] of axes){
       test(pose(r*u,r*v,0),r*3.5+(r>.145?3.1:r>.126?1.9:0))
    }
    if(low<r*2.8+.025)break
    if(r===.126&&low>1.25){
       for(const h of [.084,.125])for(const [u,v] of axes)
          test(pose(h*u,h*v,0,u*2.4,v*2.4),1.22+h)
    }
 }
 return best
}

// The same well, viewed from another shoulder. play.mjs already gives
// approaching wells room, eases a fast sweep and caps the projected ring.
// Each director needs its own history, with all distances local to this sky.
import {aside,hole} from '../../clearing.mjs'
import {makeLinger} from '../../hush.mjs'
export function wellRoom(){
 const cameras=new Map()
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 return (id,{i,eye,f,r,fov,cut,folk,dt,wells,s,bends})=>{
   const raw=wells.lenses(s,eye)
   let prior=cameras.get(id)
   const reset=!prior||i!==prior.i||cut||!(dt>0&&dt<.47)
   if(reset)prior={i,fold:makeLinger()}
   const fresh=raw.concat(bends).slice(0,2)
   if(!fresh.length&&(reset||!prior.visible)){cameras.delete(id);return fresh}
   const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
   const ray=at=>at.map((x,k)=>x-eye[k])
   const way=at=>{
      const d=ray(at),l=hypot(...d)||1
      return [r,u,f].map(axis=>dot(axis,d)/l)
   }
   const folds=prior.fold(fresh,min(.12,dt>0?dt:1/30),(at,size)=>aside(at,size,eye,folk),way,reset)
   prior.visible=folds.length>0
   cameras.set(id,prior)
   const ty=tan(fov/2)
   return folds.slice(0,2).map(w=>({...w,full:w.size,size:hole(w.show,dot(ray(w.at),f),ty)*w.ease}))
 }
}
// A director receives only what its own camera just saw. Keep this
// outside the simulation and the replay state. Different view budgets
// can change the edit but never a control input or a result.
const eyes=new WeakMap()
export function screened(g,role,i,gap,room){
 if(!g?.show||g.many!==30||g.seat>=0||g.result||g.flight||!Number.isFinite(g.s?.time))return
 let r=eyes.get(g)
 if(!r){r=Object.create(null);eyes.set(g,r)}
 r[role]=gap>=55&&room?.stuck>=.3?{i,at:g.s.time,round:g.bout}:null
}
export function cutIn(g,role,i,age,options,opponent,live){
 const observed=eyes.get(g)?.[role],s=g.s,t=s.time
 if(!observed||i!==observed.i||observed.round!==g.bout||t<observed.at||t-observed.at>.26||
    age<2.6||g.seat>=0||g.result||g.flight||!options.includes(i)||live)return null
 const a=s.f[i]
 if(!a||a.out||a.seam||a.draw||a.hold||a.heldBy?.length||a.act?.live||a.step)return null
 const dist=(a,b)=>Math.hypot(a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2])
 const other=s.f[opponent(g,i)]
 if(other&&!other.out&&dist(a,other)<55)return null
 const closer=[]
 for(const k of options){
    if(k===i)continue
    const p=s.f[k],q=s.f[opponent(g,k)]
    if(!p||p.out||!q||q.out||p.side===q.side||p.within>=0||q.within>=0)continue
    if(dist(p,q)<38)closer.push(k)
 }
 return closer.length?closer:null
}
