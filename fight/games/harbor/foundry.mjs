// In the tournament, athletes retain their own chassis and controls. A
// Foundry blueprint supplies art at regulation size, never a second driver.
import {kits} from './kits.mjs'
import {mountFrame} from './rush-mounts.mjs'
import {bytes as read} from '../../join-field/bytes.mjs'
export function uniformFor(p){
 if(p?.chassis)return p.chassis
 if(!p||p.pilot!=='Breakwater'||p.own||!Object.hasOwn(kits,p.name))return null
 return kits[p.name]
}
export function uniforms(a,t,scratch){
 const k=a.kit
 if(!k)return 0
 const frame=mountFrame(a,t,{design:k.design}),r=a.rig
 let i=0
 for(const name of k.joint){
   const g=frame[name]
   if(!g)return 0
   const s=name==='staff'?g.d/1.241:r.scale
   const w=s*(g.wide||1),d=s*(g.ys||1)
   scratch[i++]=g.xx*w;scratch[i++]=g.xy*w;scratch[i++]=g.xz*w;scratch[i++]=g.x
   scratch[i++]=g.yx*d;scratch[i++]=g.yy*d;scratch[i++]=g.yz*d;scratch[i++]=g.y
   scratch[i++]=g.zx*s;scratch[i++]=g.zy*s;scratch[i++]=g.zz*s;scratch[i++]=g.z
 }
 for(let j=0;j<i;j++)if(!Number.isFinite(scratch[j]))return 0
 return i
}
export async function unpack(k){
 const {default:content}=await k.load()
 const bin=read(content)
 const stream=new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))
 const a=new Uint8Array(await new Response(stream).arrayBuffer())
 const n=k.n,bytes=n*16
 if(a.length!==bytes+k.triangles*6)throw Error('Invalid Foundry packet')
 const vertices=new Uint8Array(bytes)
 for(let col=0;col<16;col++)for(let j=0;j<n;j++)vertices[j*16+col]=a[col*n+j]
 const indices=new Uint16Array(a.buffer,bytes,k.triangles*3)
 let prev=0
 for(let i=0;i<indices.length;i++){
   prev=(prev+indices[i])&65535
   if(prev>=n)throw Error('Invalid Foundry element')
   indices[i]=prev
 }
 return {vertices,indices}
}
