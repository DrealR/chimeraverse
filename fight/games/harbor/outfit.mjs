// The Games Keeper. A Switchyard skin owns transforms and colour. It cannot
// create a hit, change a collision shape, or advance the fight clock.
import {ownDrake} from '../../own-bodies/drake.mjs'
import {burn} from './engine-fire.mjs'
import {bytes as read} from '../../join-field/bytes.mjs'
export const names=Object.freeze(['keel','manta','gantry','caldera','surge-drake','wren','porter','tender','derrick'])
export function outfit(key,data){
  const v=new DataView(data)
  const n=v.getUint32(4,true),count=v.getUint32(8,true),joints=v.getUint32(12,true)
  const p=16+18*n,t=p+count*4
  if(v.getUint32(0,true)!==0x46544c32||!n||!count||count%3||joints<1||joints>255||t+25*joints*24!==v.byteLength)
    throw Error('Unknown Breakwater kit '+key)
  const verts=new Uint8Array(data,16,n*18),indices=new Uint32Array(data.slice(p,t)),rows=new Float32Array(25*joints*12)
  for(let j=0;j<n;j++)if(v.getUint16(16+j*18+15,true)>=joints)throw Error('Loose plate '+key)
  if(indices.some(i=>i>=n))throw Error('Loose triangle '+key)
  for(let i=0;i<rows.length;i++)rows[i]=v.getInt16(t+i*2,true)/(i%4===3?256:4096)
  return {key,verts,indices,rows,joints,matrix:true}
}
export async function suit(key){
  if(!names.includes(key))throw Error('Unknown suit')
  const {default:text}=await import('./'+key+'.mjs')
  const bytes=read(text)
  const b=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return outfit(key,await new Response(b).arrayBuffer())
}
export async function wardrobe(){
  const results={}
  // A missing optional kit must not hide any of the standard chassis.
  for(const k of names){
    try{results[k]=await suit(k)}
    catch(e){console.warn('Could not fit '+k,e.message)}
  }
  return results
}
export const kits=['','','keel','manta','gantry','caldera']
export const machinePaint=[[.97,.52,.19],[.08,.91,.78],[1,.49,.07],[.47,.24,1]]
const between=(p,n,offset=0)=>{
  const k=p*n,i=Math.floor(k)%n
  return [i+offset,(i+1)%n+offset,k-Math.floor(k)]
}
export function drake(list,view,f,x,time,hull=null,calm=false){
  const v=Math.hypot(...f.v),fly=f.x[1]>4.5||v>24
  const d=v>8&&fly?f.v:f.face
  let yaw=Math.atan2(d[0],d[2]);const pitch=fly?-Math.asin(Math.min(1,Math.max(-1,d[1]/(Math.hypot(...d)||1)))):0
  const frame=fly?between(time*1.55,12,9):f.draw?[21,24,.9]:between(time*Math.min(2.4,.2+v*.2),8)
  const heat=f.out?0:f.draw||f.seam?1:Math.min(.8,v/130)
  const own=ownDrake(f,x,time,{fly,frame,o:hull,calm}) // it carries itself: wings, neck, tail (own-bodies)
  if(own){const {yaw:y,...rest}=own;yaw=y;list.push({i:f.i,rig:'surge-drake',scale:.94,tint:[.18,.76,1],heat,...rest})}
  else list.push({i:f.i,x,rig:'surge-drake',angles:[pitch,yaw,f.out?1.48:0],pivot:fly?1.1:1.32,scale:.94,frame,tint:[.18,.76,1],heat})
  if(f.out||!fly||v<39)return
  for(const side of [-1,1]){
     const a=[x[0]+Math.cos(yaw)*side*2,x[1]+.1,x[2]-Math.sin(yaw)*side*2]
     burn(view,{f,side,from:a,to:a.map((u,k)=>u-f.v[k]*.038),ahead:f.v.map(q=>q/v),hue:[.14,.8,1.3],time})
  }
}
const water=[.11,.84,.89],steel=[.98,.62,.19],mint=[.31,1,.76]
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
// The crane and launch work outside the fighting ring. Wren tends the
// latest casualty and follows the actual return of their armour at Mend.
// No work crew changes the leaderboard, revives a fighter or claims a seat.
export function harborHelp(g,at,eye,view,list,phone,available){
 const t=g.s.time
 const add=(rig,x,yaw,frame,scale,tint,heat=0,pitch=0)=>{
   if(!available[rig])return
   list.push({i:-1,rig,x,angles:[pitch,yaw,0],pivot:0,scale,frame,tint,heat})
 }
 const pos=[-152,0,8],away=distance(eye,pos)
 if(away<(phone?112:285)){
   const swell=t*.19
   const n=Math.sin(swell),d=Math.cos(swell),w=.5-.5*Math.cos(t*.4)
   add('derrick',pos,-Math.PI/2,between(w,24),1,steel)
   add('porter',[-143,2.02,7],Math.PI/2,between(t*.21,24),2.35,mint,.3)
   add('tender',[-166+8*n,.15*Math.sin(t*1.4),8+38*d],Math.atan2(8*d,-38*n),between(.5-.5*Math.cos(t*.65),24),1,water,.12,.02*Math.sin(t))
 }
 const i=g.falls.at(-1)?.i
 if(!Number.isInteger(i)||!available.wren||!at[i])return
 const p=at[i],active=g.s.phase==='mend',elapsed=Math.max(0,t-g.falls.at(-1).at)
 const r=Math.min(1,elapsed/1.25),angle=(i%11)*.74+t*.65
 const x=[p[0]+(2.25+8*(1-r))*Math.cos(angle),p[1]+2.8+.32*Math.sin(angle*4)+7*(1-r),p[2]+(2.25+8*(1-r))*Math.sin(angle)]
 if(distance(eye,x)>(phone?66:160))return
 // Abandon the approach if the patient is behind a wall.
 const occupied=a=>g.s.grid.get(Math.floor(a[0]/2+72),Math.floor(a[1]/2),Math.floor(a[2]/2+72))
 for(let n=0;n<7;n++)if(occupied(x.map((a,k)=>a+(p[k]-a)*n/7)))return
 add('wren',x,Math.atan2(p[0]-x[0],p[2]-x[2]),r<.5?[0,8,r*2]:between(t*.74,16,8),1.68,mint,active?.9:.45)
 if(r===1&&active)view.glow(x,p,.075,9,.14,1.18,.85,.74)
}
