// The Games Keeper. A clear ray to a chest still allows a parapet to
// cover a face or a pair of legs. Test the body at the candidate angle.
// All coordinates are local. A lens never changes the collision grid.
import {clear} from '../harbor/angles.mjs'
const {hypot,max,min}=Math
export function openFigure(a,eye,solid,scale=1){
 if(!solid)return true
 const x=eye[0]-a[0],z=eye[2]-a[2],d=hypot(x,z)
 if(d<.001)return false
 const k=max(.55,min(2,scale)),w=.83*k/d
 for(let i=0;i<5;i++){
   const side=i<3?0:i===3?-w:w
   const p=[a[0]+z*side,a[1]+(i===0?1.09:i===1?-1.13:i===2?-1.85:.03)*k,a[2]-x*side]
   if(solid(p)||!clear(p,eye,solid,.05))return false
 }
 return true
}
import {Y} from '../../city.mjs'
// A presentation origin, like the existing voyage renderer. Keep live poses,
// other winners, orientation, camera motion and the city in a single pass.
// Never touch a body, grid, score, input, or the other channel's picture.
export function showcase(p,lens){
 if(!lens?.sky||!lens.portrait||!p.grid?.district||!p.base||!p.eye)return p
 const lift=Y*p.grid.cell+32-(p.eye[1]-p.base[1]-lens.offset[1])
 if(!Number.isFinite(lift))return p
 const up=point=>[point[0],point[1]+lift,point[2]]
 const centre=p.eye.map((n,k)=>n-p.base[k]-lens.offset[k])
 const light=(side,y,z,power,color)=>({power,color,at:centre.map((v,k)=>v+lens.r[k]*side+(k===1?y:0)-lens.f[k]*z)})
 const lamps=[light(-2.1,3,3,18,[1,.81,.61]),light(2.7,1,-2.4,24,[.43,.83,1]),...(p.lamps||[])]
 return {...p,eye:up(p.eye),base:up(p.base),lamps,see:[],bends:[],lens:[],blur:0,roll:0,wet:false}
}

const ceremony=new WeakMap()
// For a confined finish, draw the title holders in separate pools of light.
// One arrangement shared by the three lenses. Only the stage's interpolated
// drawing coordinates change. All saved, measured and scored bodies stay put.
export function lineup(g,at,group,wall,playing=false){
 if(!group||playing||!g?.result||g.seat>=0||!g.show||g.many!==30||!g.s.grid?.district)return null
 const ids=[...new Set(Object.values(group))]
 if(!ids.length||ids.some(i=>!at[i]?.every(Number.isFinite)||!g.final?.winners?.includes(i)))return null
 let card=ceremony.get(g)
 if(!card||card.result!==g.result||card.key!==ids.join()){
    card={result:g.result,key:ids.join(),sky:false}
    ceremony.set(g,card)
 }
 if(!card.sky){
    for(let j=0;j<ids.length&&!card.sky;j++){
       const [x,y,z]=at[ids[j]]
       if(y<2*g.s.grid.cell){card.sky=true;break}
       for(let k=0;k<j;k++){
         const other=at[ids[k]]
         if(hypot(x-other[0],y-other[1],z-other[2])<8){card.sky=true;break}
       }
       for(const [u,v,w] of [[0,0,0],[0,-2,0],[0,2,0],[1.9,0,0],[-1.9,0,0],[0,0,1.9],[0,0,-1.9]]){
          if(wall(x+u,y+v,z+w)){card.sky=true;break}
       }
    }
 }
 if(!card.sky)return null
 if(!card.spots){
    const grid=g.s.grid,c=grid.cell
    card.spots=ids.map((i,j)=>{
       // Above the actual roofs, keeping the harbor and horizon in view.
       const x=[15,96,-96][j],z=[-10,36,42][j]
       let roof=0
       const ix=Math.floor(x/c)+grid.X/2,iz=Math.floor(z/c)+grid.Z/2,b=Math.ceil(25/c)
       for(let dx=-b;dx<=b;dx++)for(let dz=-b;dz<=b;dz++){
         for(let k=grid.Y-1;k>=roof;k--)if(grid.get(ix+dx,k,iz+dz)){roof=k+1;break}
       }
       return [x,max(83,roof*c+17),z]
    })
 }
 const places=at.slice()
 ids.forEach((i,j)=>places[i]=card.spots[j].slice())
 return {places,ids}
}
// A pair of thin broken rings and a warm key under the feet, drawn in depth.
export function laurels(view,group,lamps,t){
 if(!group||!view.glow)return
 for(const i of group.ids){
   const [x,y,z]=group.places[i]
   lamps.push({at:[x-2,y+3,z+3],power:18,color:[1,.85,.66]},{at:[x+2,y+1,z-3],power:24,color:[.47,.85,1]})
   for(let j=0;j<40;j++){
     const a=j*Math.PI/20+t*.15
     const r=j%10===0?2.05:1.93,b=a+Math.PI*(j%10===9?.021:.0495)
     const p=v=>[x+r*Math.cos(v),y-2.19,z+r*Math.sin(v)]
     view.glow(p(a),p(b),j%10===0?.049:.018,9,1.4,.77,.21,.83)
   }
 }
}
