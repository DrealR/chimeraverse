// The witness keeps a cut of the real street, not a growing list of frames.
// Distances and joints are metres. The two roof lines and the floor are samples
// of the breakable city on this exact step. No live grid, puppet or beam escapes.
import {pose as stand,ACTS,REST,wears,WIDE} from '../people/pose.mjs'
import {hash} from '../build.mjs'
import {sizeOf} from '../size.mjs'
import {point,square,saw,clear} from './sight.mjs'
const {floor,min,hypot}=Math
export const ACROSS=31

function roofs(g,at,x,z,back){
  const strip=[],stride=g.X*g.Z
  for(let j=0;j<ACROSS;j++){
    const side=(j-ACROSS/2+.5)*(back>22?2.45:1.27)
    const u=floor((at[0]+x*back-z*side)/g.cell+g.X/2)
    const v=floor((at[2]+z*back+x*side)/g.cell+g.Z/2)
    const index=g.inside(u,0,v)?u+g.X*v:-1
    let y=g.Y,paint=0
    if(index>=0)while(y>0&&!(paint=g.cells[index+(y-1)*stride]))y--
    strip.push({index,paint,height:index>=0?g.cell*y:0})
  }
  return strip
}

// A seven-bay rubbing of the plane through the chosen pane. Only marks on
// this side of the house that the writer could see get into the impression.
function facade(g,w,{pane,at,reach}){
  const {i,normal:[a,b],cells,on}=pane,{X,Z,cell}=g
  const x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z,cut=[]
  for(let u=-3;u<=3;u++)for(let v=-4;v<=4;v++){
    const rx=x+u*b,ry=y+v,rz=z-u*a,paint=g.get(rx,ry,rz)
    if(!paint||!ry||!saw(g,w,[at[0]+u*b*cell,at[1]+v*cell,at[2]-u*a*cell],reach))continue
    const j=g.at(rx,ry,rz),glass=cells.includes(j)
    cut.push({i:j,u,v,paint,glass,lit:glass&&paint===on})
  }
  return cut
}

// The street measures capsules from the feet. Take their endpoints in the
// order of the arena's skeleton, relative to the point one metre above ground.
const ends=[0,4,20,48,52,68,56,60,76,96,100,116,104,108,124,8]
function streetBones(p,scale){
  const row=new Float32Array(WIDE*4)
  const style=wears(k=>hash(p.i*31+k,p.count+k),p)
  stand({...p,x:0,y:-1,z:0,style,q:ACTS[p.act]??REST,seed:hash(p.i,77),
    aim:[0,0],wind:[0,0],drag:[0,0]},p.time,row,0)
  const points=[]
  for(const start of ends)for(let j=0;j<3;j++)points.push(Math.fround(row[start+j]/scale))
  return points
}

function sitter(a,scene){
  const i=a.id[0]==='f'?+a.id.slice(1):-1
  const old=scene.cast?.find(b=>b.id===a.id),pose=scene.rigs?.[i]?.pose
  const scale=i>=0?sizeOf(scene.bodies?.[i]):.52*(a.walk?.tall??1)
  let joints=old?.joints??(a.walk?streetBones(a.walk,scale):null)
  if(!joints&&pose?.bone?.length===112){
    joints=new Array(48)
    for(let j=0;j<16;j++)for(let k=0;k<3;k++)joints[3*j+k]=Math.fround(pose.bone[7*j+k])
  }
  return {id:a.id,name:a.name,kind:old?.kind??pose?.kind??a.name.toLowerCase(),x:[...a.x],v:[...a.v],
    face:a.face&&[...a.face],scale,joints}
}

// Once a wall breaks away its stones are absent from the grid. Use the
// arena's own rotation about the foot of this slab. A tall spire may have
// thousands of stones, so take a bounded sample from end to end.
function masonry(g,w,{kind,blocks,by,at,reach},{slabs,spot,bodies}){
  if(!spot||!blocks||kind!=='tear'&&kind!=='topple')return
  const f=bodies?.[by]
  const slab=kind==='tear'?f?.grip?.piece??f?.hold?.piece:
    slabs?.find(s=>!s.torn&&s.full===blocks&&square(s.at,at)<g.cell*g.cell)
  if(slab?.full!==blocks||slab.age>.1||square(slab.at,at)>Math.pow(slab.tall,2))return
  const stones=[],last=slab.blocks.length-1,n=min(48,last+1)
  for(let j=0;j<n;j++){
    const b=slab.blocks[Math.round(j*last/(n-1||1))],x=spot(slab,b.o)
    if(saw(g,w,x,reach))stones.push({x,paint:b.id})
  }
  if(stones.length)return stones
}

export function record(grid,story,w,scene={}){
  const {at,reach,tick,kind}=story
  if(!saw(grid,w,at,reach)||story.subjects.some(a=>!saw(grid,w,a.x,reach)))return null
  const front=story.pane&&facade(grid,w,story)
  if(front&&!front.some(a=>a.i===story.pane.i))return null
  const dx=at[0]-w.eye[0],dz=at[2]-w.eye[2],length=hypot(dx,dz)
  const x=length?dx/length:0,z=length?dz/length:-1
  const horizon=roofs(grid,at,x,z,33),near=roofs(grid,at,x,z,12)
  const cast=story.subjects.map(a=>sitter(a,scene))
  if(!front)for(const f of scene.bodies??[]){
    if(cast.length>=3)break
    if(!f.name||f.out||f.within>=0||!point(f.x)||!point(f.v)||square(f.x,at)>Math.pow(12,2)||
      cast.some(a=>a.id==='f'+f.i)||!saw(grid,w,f.x,reach))continue
    cast.push(sitter({...f,id:'f'+f.i},scene))
  }
  const beams=[]
  for(const b of scene.beams??[]){
    if(beams.length>=2)break
    if(!point(b.from)||!point(b.dir)||!Number.isFinite(b.head)||b.head<0||!saw(grid,w,b.from,reach))continue
    const head=min(reach,b.head),end=b.from.map((a,i)=>a+head*b.dir[i])
    if(square(b.from,at)>Math.pow(24,2)&&square(end,at)>Math.pow(24,2)||!saw(grid,w,end,reach)||!clear(grid,b.from,end))continue
    beams.push({by:b.by,from:[...b.from],dir:[...b.dir],head})
  }
  const gx=floor(at[0]/grid.cell+grid.X/2),gz=floor(at[2]/grid.cell+grid.Z/2)
  let floorY=min(grid.Y,floor(at[1]/grid.cell))
  while(floorY>0&&!grid.get(gx,floorY-1,gz))floorY--
  const stones=masonry(grid,w,story,scene)
  return {by:w.id,tick,kind,eye:[...w.eye],at:[...at],way:[x,z],horizon,near,ground:floorY*grid.cell,
    ...(stones?{stones,cell:grid.cell}:null),
    rain:kind==='storm'||!!scene.rain,cast,beams,front}
}
