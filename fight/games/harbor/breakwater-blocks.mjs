// Breakwater, Switchyard src/rise-city.mjs. Original blocks, crowns and addresses.
import {V,hash} from './rise-vector.mjs'
const {floor,abs,min,max}=Math
export const cell=6,block=72,radius=7
const address=(x,z)=>(z+128)*256+x+128
export const key=(x,y,z)=>y*65536+address(x,z)
export const centre=(x,y,z)=>V((x+.5)*cell,(y+.5)*cell,(z+.5)*cell)
export function decode(id){return {x:(id&255)-128,y:id>>>16,z:(id>>>8&255)-128}}
export function district(){
 const columns=new Int16Array(65536),heights=new Int8Array(65536),towers=[]
 columns.fill(-1)
 for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
    const seed=hash(751+Math.imul(i,37597)+Math.imul(j,9049))
    const origin=i===0&&j===0
    if(!origin&&seed%19===0&&abs(i)+abs(j)>2)continue
    const w=origin?8:5+seed%4,d=origin?8:5+(seed>>>4)%4
    const x=i*12-floor(w/2),z=j*12-floor(d/2)
    const h=origin?10:(abs(i)+abs(j)===1?(i?14:11):4+(seed>>>8)%24)
    const crown=origin?0:seed%3===1?2:0
    const t={id:towers.length,i,j,x,z,w,d,h,seed,crown,theme:origin?0:(seed>>>6)%6}
    towers.push(t)
    for(let X=x;X<x+w;X++)for(let Z=z;Z<z+d;Z++){
       const k=address(X,Z)
       heights[k]=h-(crown&&(X===x||X===x+w-1||Z===z||Z===z+d-1)?crown:0)
       columns[k]=t.id
    }
 }
 return {columns,heights,towers}
}
