// This is the original Breakwater town plan, cropped to a tile of the
// tournament's voxel store. The original addresses in eight metre bays, stepped crowns and gaps
// are shared by the district painter, physics, streets and camera.
import {shape,buildLot} from './quarters.mjs'
import {makeGrid} from '../../law.mjs'
import {ashore} from '../ashore/law.mjs'
import {X,Y,Z,paints as P} from '../../city.mjs'
import {cell as base,district} from './breakwater-blocks.mjs'
import {skyline,street,raise} from './skyline.mjs'
const cell=8,scale=cell/base
const {min,max,abs,floor,hypot}=Math
const plan=district()
export const cityScale=cell
export const homeTown='breakwater'
const facades=[
 [P.glassDeep,P.patina,P.bronze,P.glassWarm],
 [P.steel,P.screen,P.slab,P.beacon],
 [P.glassWarm,P.glassRose,P.cedarDark,P.paperLit],
 [P.stone,P.sand,P.bronze,P.bell],
 [P.glassEdge,P.steel,P.glassDeep,P.strip],
 [P.patina,P.cedarDark,P.cedarRed,P.paperLit]
]
const palettes={breakwater:[0,1,4,0,1,3],spark:[0,4,1,4,3,0],bell:[3,3,5,0,1,3],lantern:[2,5,2,3,0,5]}
function originalCoast(town){
 const grid=makeGrid(X,Y,Z,cell),palette=palettes[town]??palettes.breakwater
 const {cells,at}=grid
 const tile=(x,y,z,id)=>{cells[at(x+X/2,y,z+Z/2)]=id}
 // Breakwater streets have the same addresses on every planet.
 const island=(x,z)=>abs(x)<=384&&z>=-384&&z<=198&&hypot(x,z)<483
 // Two sea drives across the ports and a long bridge between them.
 // Every lane has at least 16 m clear on either side of the centre line.
 const solid=(x,z)=>island(x,z)||abs(abs(x)-180)<=15&&z>=186&&z<=342||
     abs(x)<264&&z>=306&&z<=342||abs(abs(x)-222)<=42&&z>=294&&z<=373||
     abs(x)<57&&z>=312&&z<=366||abs(x)>282&&abs(x)<360&&z>=192&&z<=258
 for(let z=-Z/2;z<Z/2;z++)for(let x=-X/2;x<X/2;x++){
    const a=(x+.5)*base,b=(z+.5)*base
    if(!solid(a,b))continue
    const road=street(x,z)&&(island(a,b)||abs(abs(a)-180)<13||abs(b-324)<13)
    tile(x,0,z,road?P.slab:P.pier)
 }
 // Leave the middle square and the docks open. Each city keeps its own
 // silhouette, built on the same roads, so route knowledge carries over.
 const lots=plan.towers.filter(t=>{
    const {i,j,w,d}=t
    if(abs(i)>5||j< -5||j>2||(!i&&!j)||hypot(i,j)>5.99)return false
    if(town==='lantern'&&abs(i)===3&&j%2===0||town==='bell'&&j===-3&&i%2===0||town==='spark'&&i===-2&&j!==2)return false
    return [-.5,w-.5].every(l=>[-.5,d-.5].every(k=>island((t.x+l)*base,(t.z+k)*base)))
 })
 const marks=skyline(town,lots,cell)
 let buildings=0,high=0
 for(const t of lots){
    const {i,j,w,d,seed,theme}=t
    buildings++
    const finish=facades[palette[theme]],landmark=marks.get(t.id)
    if(landmark){
       raise(landmark,tile,finish,P,town)
       high=max(high,landmark.height)
       continue
    }
    const [glass,trim,frame,light]=finish
    const height=town==='breakwater'?1:town==='bell'?1.32:town==='spark'?.92:.76
    for(let u=0;u<w;u++)for(let v=0;v<d;v++){
       const x=t.x+u,z=t.z+v
       const old=plan.heights[(z+128)*256+x+128]
       const H=max(4,Math.round(old*height))
       const corner=(u===0||u===w-1)&&(v===0||v===d-1)
       for(let y=1;y<=H;y++){
          const roof=y===H,belt=y%7===0||y===2||y===H-1
          tile(x,y,z,roof?trim:corner?frame:y<2?P.steel:belt?trim:glass)
       }
       high=max(high,(H+1)*cell)
       if(u===floor(w/2)&&v===floor(d/2)&&seed%7===0){
          tile(x,H+1,z,frame);tile(x,H+2,z,light)
          high=max(high,(H+3)*cell)
       }
    }
 }
 // Paired harbour lights. The water between them has no false floor.
 for(const x of [-38,37,-6,5])for(const z of [58]){
    for(let y=1;y<6;y++)tile(x,y,z,y&1?P.sand:P.cedarRed)
    tile(x,6,z,P.beacon)
 }
 return Object.assign(grid,{district:true,town,buildings,high,landmarks:[...marks.values()].map(({t,name,height,role})=>({name,height,role,i:t.i,j:t.j,x:(t.x+t.w/2)*cell,z:(t.z+t.d/2)*cell,r:hypot(t.w,t.d)*cell/2})),pier:grid.cells.slice(0,X*Z),
  // 1 where there is ground that is not the island: the sea drives, the long bridge and the ports
  docks:Uint8Array.from({length:X*Z},(_,k)=>{const a=(k%X-X/2+.5)*base,b=(floor(k/X)-Z/2+.5)*base;return solid(a,b)&&!island(a,b)?1:0})})
}
export function coast(town,quarters=1){
 if(quarters===0)return originalCoast(town)
 if(quarters!==1)throw RangeError("Unknown city revision")
 const grid=makeGrid(X,Y,Z,cell),palette=palettes[town]??palettes.breakwater
 const {cells,at}=grid
 const tile=(x,y,z,id)=>{cells[at(x+X/2,y,z+Z/2)]=id}
 // Breakwater streets have the same addresses on every planet.
 const island=(x,z)=>abs(x)<=384&&z>=-384&&z<=198&&hypot(x,z)<483
 // Two sea drives across the ports and a long bridge between them.
 // Every lane has at least 16 m clear on either side of the centre line.
 const solid=(x,z)=>island(x,z)||abs(abs(x)-180)<=15&&z>=186&&z<=342||
     abs(x)<264&&z>=306&&z<=342||abs(abs(x)-222)<=42&&z>=294&&z<=373||
     abs(x)<57&&z>=312&&z<=366||abs(x)>282&&abs(x)<360&&z>=192&&z<=258
 for(let z=-Z/2;z<Z/2;z++)for(let x=-X/2;x<X/2;x++){
    const a=(x+.5)*base,b=(z+.5)*base
    if(!solid(a,b))continue
    const road=street(x,z)&&(island(a,b)||abs(abs(a)-180)<13||abs(b-324)<13)
    tile(x,0,z,road?P.slab:P.pier)
 }
 // Leave the middle square and the docks open. Each city keeps its own
 // silhouette, built on the same roads, so route knowledge carries over.
 const lots=plan.towers.filter(t=>{
    const {i,j,w,d}=t
    if(abs(i)>5||j< -5||j>2||(!i&&!j)||hypot(i,j)>5.99)return false
    if(town==='lantern'&&abs(i)===3&&j%2===0||town==='bell'&&j===-3&&i%2===0||town==='spark'&&i===-2&&j!==2)return false
    return [-.5,w-.5].every(l=>[-.5,d-.5].every(k=>island((t.x+l)*base,(t.z+k)*base)))
 })
 const marks=skyline(town,lots,cell)
 const passages=[]
 let buildings=0,high=0
 for(const t of lots){
    const {i,j,w,d,seed,theme}=t
    buildings++
    const finish=facades[palette[theme]],landmark=marks.get(t.id)
    if(landmark){
       const band=shape(landmark,town,P)
       raise(landmark,(x,y,z,id)=>{const v=band(x,y,z,id);if(v)tile(x,y,z,v)},finish,P,town)
       high=max(high,landmark.height)
       continue
    }
    const lot=buildLot(town,t,tile,P,finish,cell)
    if(lot.passage)passages.push(lot.passage)
    high=max(high,lot.height)
 }
 // Paired harbour lights. The water between them has no false floor.
 for(const x of [-38,37,-6,5])for(const z of [58]){
    for(let y=1;y<6;y++)tile(x,y,z,y&1?P.sand:P.cedarRed)
    tile(x,6,z,P.beacon)
 }
 return Object.assign(grid,{district:true,town,buildings,high,quarters:1,passages,landmarks:[...marks.values()].map(({t,name,height,role})=>({name,height,role,i:t.i,j:t.j,x:(t.x+t.w/2)*cell,z:(t.z+t.d/2)*cell,r:hypot(t.w,t.d)*cell/2})),pier:grid.cells.slice(0,X*Z),
  // 1 where there is ground that is not the island: the sea drives, the long bridge and the ports
  docks:Uint8Array.from({length:X*Z},(_,k)=>{const a=(k%X-X/2+.5)*base,b=(floor(k/X)-Z/2+.5)*base;return solid(a,b)&&!island(a,b)?1:0})})
}
const edge=472*scale
// Restore the very next district before touchdown. The same grid and GPU
// chunks continue into play. Keep its clean cells private until the bell,
// even if a renderer mutates a block. No roster, seed, or match clock here.
const prepared=new WeakMap()
export function readyCoast(town,grid,quarters=1){
 const plan=prepared.get(grid)
 if(!plan||plan.town!==town||(plan.quarters??0)!==quarters){if(grid)prepared.delete(grid);return coast(town,quarters)}
 prepared.delete(grid)
 return plan
}
export function revealCoast(town,land,planet,view,quarters=1){
 const plan=coast(town,quarters),reuse=land?.district&&land.town===town&&land.cell===plan.cell&&land.cells.length===plan.cells.length
 const grid=reuse?land:plan
 if(reuse){
    const changed=new Set(),{cells}=grid
    for(let i=0;i<cells.length;i++)if(cells[i]!==plan.cells[i]){cells[i]=plan.cells[i];changed.add(i)}
    Object.assign(grid,{buildings:plan.buildings,high:plan.high,quarters,passages:plan.passages,landmarks:plan.landmarks,pier:plan.pier.slice()})
    view.mark(grid,changed)
 }else view.dawn?.(grid,planet)
 prepared.set(grid,reuse?plan:{...plan,cells:plan.cells.slice(),pier:plan.pier.slice()})
 return grid
}

export const radius=t=>edge-(edge-46)*min(1,max(0,(t-32)/95))
export const ceiling=t=>1360-(1360-64.5)*min(1,max(0,(t-28)/82))
export const lanes=[
 ['Motor Row',3,4,5,6,7,16],
 ['Civic Square',2,12,13,14,15,8],
 ['Tide Basin',9,10,11,17,18,19],
 ['Upper City',20,21,22,23,24,25],
 ['Orbit',0,26,27,1,28,29]
]
export const landings=[
 ['Motor Row',27,16,7,25,3,10],['Civic Square',13,24,2,14,23,8],
 ['Tide Basin',19,6,26,9,12,22],['Upper City',5,20,29,18,11,17],['Orbit',28,21,0,15,4,1]]
const feetBands=[]
for(const [z,v] of landings.entries())for(const i of v.slice(1))feetBands[i]=z
const bands=[]
for(const [z,lane] of lanes.entries())for(const i of lane.slice(1))bands[i]=z
export const zone=(i,ground=0)=>(ground?feetBands:bands)[i]??-1
export const crewOf=(i,ground=0)=>{
 const lane=(ground?landings:lanes)[zone(i,ground)]
 return lane[lane.indexOf(i)<=3?1:4]
}
export function placeFor(i,seed,ground=0){
 const k=zone(i,ground),slot=(ground?landings:lanes)[k].indexOf(i)-1,wing=slot%3-1
 const sign=(slot<3?-1:1)*(seed%2?-1:1)
 switch(k){
 case 0:return [(ground?(-54+sign*(77+16*abs(wing))):(-54+sign*(138+16*abs(wing))))*scale,cell+2.75,(-180+wing*8)*scale]
 case 1:return [(180+wing*8)*scale,cell+3.2+abs(wing),(ground?(36+sign*(23+12*abs(wing))):(36+sign*(33+16*abs(wing))))*scale]
 case 2:if(ground)return [sign*(24+7*abs(wing))*scale,cell+2.75,(330+8*wing)*scale];return [sign*(36+7*abs(wing))*scale,2.4+abs(wing)*.3,(258+wing*20)*scale]
 case 3:return [(ground?(-210+sign*28):(-210+sign*44))*scale,337+wing*19,(104+wing*22)*scale]
 default:return [sign*(ground?34:54),1140+wing*23,-130+wing*19]
 }
}
// Use the original mass, movement, shield and attack rules. These are
// steering choices, never changes to a body's position, energy or damage.
export function steer(s,f,other,u,ground=0){
 if(!s.grid.district||u?.liftout||f.out||f.down>0||f.hold||f.heldBy.length||f.act?.live||!u?.move)return u
 const [x,y,z]=f.x,t=s.time,R=radius(t),H=ceiling(t),r=hypot(x,z),a=zone(f.i,ground)
 const [dx,dy,dz]=u.move
 if(y>H-14||r>R-12){
   const inward=r>R-12,drop=y>H-14
   return {...u,move:[inward?-x/r:dx,drop?-.97:dy,inward?-z/r:dz],boost:r>R||y>H||u.boost}
 }
 if(!other||other.out||other.side===f.side||zone(other.i,ground)!==a)return ashore(s,f,other,u,a)
 if(a===2&&t<13&&y>=-1&&abs(x)<144*scale&&z>210*scale&&z<302*scale){ // over the harbour, not in it
    const depth=8+(f.i%3)*3
    return {...u,move:[dx,max(-.72,min(.72,.18*(depth-y)+dy*.18)),dz]}
 }
 if(a===0&&t<8&&abs(z+180*scale)<15*scale&&abs(x+54*scale)<178*scale&&y<cell+13){
    return {...u,move:[dx,max(-.55,min(.32,.48*(cell+2.65-y))),max(-.6,min(.6,dz*.4+(-180*scale-z)*.09))]}
 }
 if(a===1&&t<5&&abs(x-180*scale)<15*scale&&abs(z-36*scale)<126*scale&&y<cell+11){
    return {...u,move:[max(-.7,min(.7,dx*.44+(180*scale-x)*.065)),max(-.46,min(.46,(cell+3-y)*.32)),dz]}
 }
 return ashore(s,f,other,u,a)
}
