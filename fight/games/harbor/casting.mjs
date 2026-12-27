// Decode the original single-weight Harbor hull. Only the two textures and
// compact indexed metal survive on the GPU. The main game has no Three runtime.
export function unpack(key,hull,poses){
 const raw=new DataView(hull)
 const count=raw.getUint32(8,true),n=raw.getUint32(4,true),joints=raw.getUint32(12,true)
 if(raw.getUint32(0)!==0x48425231||!n||!count||count%3||joints<1||joints>255||16+n*18+count*4!==hull.byteLength)throw Error('Unknown Harbor hull')
 if(poses.byteLength!==25*joints*16)throw Error('The suit does not fit its bones')
 const source=new DataView(poses),rows=new Float32Array(25*joints*8)
 for(let i=0;i<rows.length;i++)rows[i]=source.getInt16(2*i,true)/(i%8<3?2048:i%8===3?4096:32766)
 const verts=new Uint8Array(hull,16,n*18),indices=new Uint32Array(hull.slice(16+18*n))
 for(let v=0;v<n;v++)if(raw.getUint16(16+v*18+15,true)>=joints)throw Error('Missing joint')
 if(indices.some(i=>i>=n))throw Error('Missing vertex')
 return {key,verts,indices,rows,joints}
}
import {limberAll} from '../limbs/poses.mjs'
import {wardrobe} from './outfit.mjs'
const bytes=b=>Uint8Array.fromBase64?.(b)??Uint8Array.from(atob(b),v=>v.charCodeAt(0))
export async function cast(){
 const [{hulls},{poses}]=await Promise.all([import('./hulls.mjs'),import('./poses.mjs')])
 const all={}
 for(const key of ['kestrel','vesper']){
   const stream=new Blob([bytes(hulls[key])]).stream().pipeThrough(new DecompressionStream('gzip'))
   all[key]=unpack(key,await new Response(stream).arrayBuffer(),bytes(poses[key]).buffer)
 }
 return limberAll(Object.assign(all,await wardrobe()))
}
export const clamp=x=>Math.max(0,Math.min(1,x))
// Poses are ordered in the same direction as stand, wing and reach in bake.
// Change between two vehicles through the folded intermediate joints.
export function frameAt(m,phase,step,brace,air){
 const wing=clamp(m.wing),car=clamp(m.car)
 if(wing+car>.0001){
   if(wing>0&&car>0)return [5,10,wing/(car+wing)]
   const base=wing?5:0,p=(wing||car)*5,k=Math.floor(p)
   return [k?base+k:0,Math.min(base+5,base+1+k),p-k]
 }
 if(phase>0){
   const x=clamp(phase)*4,k=Math.floor(x)
   return [k?18+k:0,Math.min(22,19+k),x-k]
 }
 if(brace)return [0,23,1]
 if(air)return [0,24,1]
 if(step<0)return [0,0,0]
 const x=(step%1)*8
 return [11+Math.floor(x),11+(Math.floor(x)+1)%8,x%1]
}
