// The Camera Keeper. The tournament grid has larger blocks than the town.
// A lens reads the same walls as the fight, including holes that just opened.
import {eyes,spot,look,fresh,watch,NOBODY} from './law.mjs'
const keys=new WeakMap()
function room(grid){
 if(!keys.has(grid))keys.set(grid,Symbol())
 return keys.get(grid)
}
function wall(grid){
 const {cell,X,Y,Z}=grid
 return ([x,y,z])=>{
   const i=Math.floor(x/cell+X/2),j=Math.floor(y/cell),k=Math.floor(z/cell+Z/2)
   return i>=0&&i<X&&j>=0&&j<Y&&k>=0&&k<Z&&grid.get(i,j,k)!==0
 }
}
export function districtLook(view,viewer,time,grid,eye,f){
 // Several different stories borrow the side camera in the same draw.
 // Let each main lens keep its own trail. The borrowed target writes none.
 if(viewer==='side'||viewer==='opponent')return NOBODY
 const all=view.gazes??=new Map()
 let s=all.get(viewer)
 if(!grid?.district){
   if(s?.district)all.delete(viewer)
   return watch(view,viewer,time,grid?.cells??null,eye,f)
 }
 const district=room(grid)
 if(s?.district!==district||s.town!==grid.town||s.t>time){
    s={...fresh(),district,town:grid.town}
    all.set(viewer,s)
 }
 if(s.t!==time&&Number.isFinite(time)){
   const p=eye[1]<0?null:spot(wall(grid),eye,eyes(f))
   look(s,p,time)
 }
 return s.here
}
