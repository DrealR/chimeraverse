// Mei's skyline meets Switchyard's actual lots. Place one district high
// point, then spread the remaining crowns across the inner and outer ring.
// The graphics, camera, collisions, debris and road map read the same cells.
import {SPIRES,ROSTER,profileOf} from './sections.mjs'
import {avenue} from './boulevard-rule/laws.mjs'
const {abs,min,max,hypot,round,floor}=Math
const landmarks={...SPIRES,breakwater:{name:'The Harbor Light',height:552}}
const byTown={breakwater:[1,-2],spark:[-1,1],bell:[-1,-2],lantern:[1,1]}
const roadBand=i=>{
 const q=(i%12+12)%12
 return min(q,11-q)
}
export const street=(x,z)=>!!avenue(roadBand(x),roadBand(z))
const square=(a,b)=>Math.pow((a.i-b.i),2)+Math.pow((a.j-b.j),2)
export function skyline(town,lots,cell){
 const out=new Map(),[a,b]=byTown[town]??byTown.breakwater
 // Keep the six upper entrances clear. The middle square and the docks
 // are never in lots. Fights can move through and around the tall buildings.
 const open=lots.filter(t=>!(t.i<=-2&&t.i>=-4&&t.j>0))
 const spire=landmarks[town]??landmarks.breakwater
 for(const part of ROSTER){
   let lot=null,score=-Infinity
   for(const q of open){
     if(out.has(q.id))continue
     const r=hypot(q.i,q.j)
     const near=part.ring==='inner'
     let d=64
     for(const {t} of out.values())d=min(d,square(t,q))
     const fits=near?r<=3.25:r>3.25
     const value=part.beacon?-square({i:a,j:b},q):
         (fits?100:0)+min(16,d)*2-.7*abs(r-(near?2.6:4.6))+.08*(q.w+q.d)
     if(value>score){score=value;lot=q}
   }
   if(!lot)throw Error('Not enough open blocks for the skyline')
   const height=part.beacon?spire.height:part.height
   const bands=profileOf(height,part.halfW,part.role)
   const levels=max(1,round(height/cell)-1)
   // On a coarse grid keep every setback visible. One voxel for the
   // lantern, wider shoulders below it, then the base on the old lot.
   const floors=[]
   for(let y=1;y<=levels;y++){
     const band=bands.find(l=>(y-.5)*cell<l.y1)??bands.at(-1)
     const rim=band.band==='plinth'
     const limit=band.band==='spire'?1:band.band==='crown'?2:
        max(2,round(3.3*band.r/cell))
     const w=rim?lot.w:min(lot.w,limit),d=rim?lot.d:min(lot.d,limit)
     floors.push({y,w,d,x:lot.x+floor((lot.w-w)/2),z:lot.z+floor((lot.d-d)/2),band:band.band})
   }
   out.set(lot.id,{t:lot,floors,role:part.role,beacon:part.beacon,height:(levels+1)*cell,
     name:part.beacon?spire.name:null})
 }
 return out
}
export function raise(landmark,tile,finish,paints,town){
 const {floors,beacon,t}=landmark
 const [glass,trim,frame,light]=finish
 for(const [k,{x,z,w,d,y,band}] of floors.entries()){
    const top=k===floors.length-1,step=floors[k+1]?.band!==band
    const bands=(y+t.theme)%8===1
    for(let i=0;i<w;i++)for(let j=0;j<d;j++){
       if(street(x+i,z+j))throw Error('A landmark entered a driving lane')
       const corner=(i===0||i===w-1)&&(j===0||j===d-1)
       let id=band==='plinth'?frame:corner?frame:bands?trim:glass
       if(step)id=trim
       if(beacon){
         if(town==='breakwater'&&y>5&&y%12<2)id=paints.cedarRed
         if(town==='lantern'&&y>3&&y%6===0)id=paints.cedarDark
         if(band==='crown')id=light
         if(band==='spire')id=paints.steel
       }
       if(top)id=beacon?paints.beacon:light
       tile(x+i,y,z+j,id)
    }
 }
}
