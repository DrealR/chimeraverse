const {hypot,min,tan}=Math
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
