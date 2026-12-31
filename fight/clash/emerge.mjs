// Light reaches the same stop as the simulation. Only the first few
// centimetres start at the moving chest plate, to bury the join in the rig.
import {add,sub,length,unit} from './takeover.law.mjs'
const {cos,sin,min,max,exp,sqrt}=Math
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export function emerge(pen,exit,plate,hue,k,calm){
 if(!(k>.002&&exit?.distance>.48)||!exit.tip)return
 const v=sub(exit.tip,plate),d=unit(v),long=length(v)
 if(long<=.48)return
 const t=exit.age,flash=exp(-t*9)
 const light=k*min(1,t*72),w=.086+.16*sqrt(exit.fraction),tip=exit.tip
 const hot=hue.map(c=>min(1,.23+.93*c)),white=hot.map(c=>(.68+.62*c)*light)
 const lit=pen.light?.({kind:'held',fine:true,from:plate,dir:d,a:0,b:long,
    w,hue:hot,k:min(.93,light*.92),open:1,head:false})
 if(!lit){
   pen.glow(plate,tip,w*1.92,0,...hue.map(c=>c*.23*light))
   pen.glow(plate,tip,w,8,...hot.map(c=>c*light),light)
   pen.glow(plate,tip,w*.34,8,...white,light)
 }
 const throat=add(plate,d,min(.87,long))
 pen.glow(throat,throat,.20+flash*.17,0,...white.map(c=>c*(.42+flash*.46)))
 pen.lamp?.(throat,(4+6*flash)*light,hue)
 if(exit.block!=='air'){
    pen.glow(tip,tip,.25,0,...white)
    pen.lamp?.(tip,7*light,hue)
 }
 if(calm||long<1.12)return
 const side=unit(cross(d,Math.abs(d[1])<.85?[0,1,0]:[1,0,0])),up=cross(d,side)
 // The filament opens at the back plate, then winds back into the core.
 // Bounded detail even for a screen-sized exit.
 const span=min(6.8,long-.8)
 const coil=s=>{
    const u=(s-.8)/span,a=3.6*s-22*t,r=w*(2.1-1.52*u)+.07*flash
    return add(add(add(plate,d,s),side,r*cos(a)),up,r*sin(a))
 }
 let p=coil(.8)
 const count=Math.ceil(span*5)
 for(let i=1;i<=count;i++){
   const u=i/count,b=coil(.8+span*u)
   pen.glow(p,b,.034-.019*u,0,...hot.map(c=>c*light*(.92-.46*u)))
   p=b
 }
}
