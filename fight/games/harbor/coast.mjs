// This is the original Breakwater town plan, cropped to a tile of the
// tournament's voxel store. The six metre bays, stepped crowns and gaps
// are shared by the district painter, physics, streets and camera.
import {makeGrid} from '../../law.mjs'
import {ashore} from '../ashore/law.mjs'
import {X,Y,Z,paints as P} from '../../city.mjs'
import {cell,block,district} from './breakwater-blocks.mjs'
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
export function coast(town){
 const grid=makeGrid(X,Y,Z,cell),palette=palettes[town]??palettes.breakwater
 const {cells,at}=grid
 const tile=(x,y,z,id)=>{cells[at(x+X/2,y,z+Z/2)]=id}
 const wrap=t=>abs(((t%block+block)%block)-block/2)
 const island=(x,z)=>abs(x)<=384&&z>=-384&&z<=198&&hypot(x,z)<483
 // Two sea drives across the ports and a long bridge between them.
 // Every lane has at least 12 m clear on either side of the centre line.
 const solid=(x,z)=>island(x,z)||abs(abs(x)-180)<=15&&z>=186&&z<=342||
     abs(x)<264&&z>=306&&z<=342||abs(abs(x)-222)<=42&&z>=294&&z<=373||
     abs(x)<57&&z>=312&&z<=366||abs(x)>282&&abs(x)<360&&z>=192&&z<=258
 for(let z=-Z/2;z<Z/2;z++)for(let x=-X/2;x<X/2;x++){
    const a=(x+.5)*cell,b=(z+.5)*cell
    if(!solid(a,b))continue
    const road=min(wrap(a),wrap(b))<=12&&(island(a,b)||abs(abs(a)-180)<13||abs(b-324)<13)
    tile(x,0,z,road?P.slab:P.pier)
 }
 // Leave the middle square and the docks open. Each city keeps its own
 // silhouette, built on the same roads, so route knowledge carries over.
 let buildings=0,high=0
 for(const t of plan.towers){
    const {i,j,w,d,seed,theme}=t
    if(abs(i)>5||j< -5||j>2||(!i&&!j)||hypot(i,j)>5.99)continue
    if(town==='lantern'&&abs(i)===3&&j%2===0||town==='bell'&&j===-3&&i%2===0||town==='spark'&&i===-2&&j!==2)continue
    if(![-.5,w-.5].every(l=>[-.5,d-.5].every(k=>island((t.x+l)*cell,(t.z+k)*cell))))continue
    buildings++
    const [glass,trim,frame,light]=facades[palette[theme]]
    const height=town==='breakwater'?1:town==='bell'?1.32:town==='spark'?.92:.76
    const tall=i===1&&j===-2?47:i===-3&&j===1?36:0
    for(let u=0;u<w;u++)for(let v=0;v<d;v++){
       const x=t.x+u,z=t.z+v,edge=min(u,v,w-1-u,d-1-v)
       const old=plan.heights[(z+128)*256+x+128]
       const H=tall?tall-(edge===0?12:edge===1?6:0):max(4,Math.round(old*height))
       const corner=(u===0||u===w-1)&&(v===0||v===d-1)
       for(let y=1;y<=H;y++){
          const roof=y===H,belt=y%7===0||y===2||y===H-1
          tile(x,y,z,roof?trim:corner?frame:y<2?P.steel:belt?trim:glass)
       }
       high=max(high,(H+1)*cell)
       if(u===floor(w/2)&&v===floor(d/2)&&(tall||seed%7===0)){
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
 return Object.assign(grid,{district:true,town,buildings,high,pier:grid.cells.slice(0,X*Z)})
}
export const radius=t=>472-(472-46)*min(1,max(0,(t-32)/95))
export const ceiling=t=>1360-(1360-64.5)*min(1,max(0,(t-28)/82))
export const lanes=[
 ['Motor Row',3,4,5,6,7,16],
 ['Civic Square',2,12,13,14,15,8],
 ['Tide Basin',9,10,11,17,18,19],
 ['Upper City',20,21,22,23,24,25],
 ['Orbit',0,26,27,1,28,29]
]
const bands=[]
for(const [z,lane] of lanes.entries())for(const i of lane.slice(1))bands[i]=z
export const zone=i=>bands[i]??-1
export const crewOf=i=>{
 const lane=lanes[zone(i)]
 return lane[lane.indexOf(i)<=3?1:4]
}
export function placeFor(i,seed){
 const k=zone(i),slot=lanes[k].indexOf(i)-1,wing=slot%3-1
 const sign=(slot<3?-1:1)*(seed%2?-1:1)
 switch(k){
 case 0:return [-54+sign*(138+16*abs(wing)),8.75,-180+wing*8]
 case 1:return [180+wing*8,9.2+abs(wing),36+sign*(33+16*abs(wing))]
 case 2:return [sign*(36+7*abs(wing)),2.4+abs(wing)*.3,258+wing*20]
 case 3:return [-210+sign*44,337+wing*19,104+wing*22]
 default:return [sign*54,1140+wing*23,-130+wing*19]
 }
}
// Use the original mass, movement, shield and attack rules. These are
// steering choices, never changes to a body's position, energy or damage.
export function steer(s,f,other,u){
 if(!s.grid.district||f.out||f.down>0||f.hold||f.heldBy.length||f.act?.live||!u?.move)return u
 const [x,y,z]=f.x,t=s.time,R=radius(t),H=ceiling(t),r=hypot(x,z),a=zone(f.i)
 const [dx,dy,dz]=u.move
 if(y>H-14||r>R-12){
   const inward=r>R-12,drop=y>H-14
   return {...u,move:[inward?-x/r:dx,drop?-.97:dy,inward?-z/r:dz],boost:r>R||y>H||u.boost}
 }
 if(!other||other.out||other.side===f.side||zone(other.i)!==a)return ashore(s,f,other,u,a)
 if(a===2&&t<13&&y>=-1&&abs(x)<144&&z>210&&z<302){ // over the harbour, not in it
    const depth=8+(f.i%3)*3
    return {...u,move:[dx,max(-.72,min(.72,.18*(depth-y)+dy*.18)),dz]}
 }
 if(a===0&&t<8&&abs(z+180)<15&&abs(x+54)<178&&y<19){
    return {...u,move:[dx,max(-.55,min(.32,.48*(8.65-y))),max(-.6,min(.6,dz*.4+(-180-z)*.09))]}
 }
 if(a===1&&t<5&&abs(x-180)<15&&abs(z-36)<126&&y<17){
    return {...u,move:[max(-.7,min(.7,dx*.44+(180-x)*.065)),max(-.46,min(.46,(9-y)*.32)),dz]}
 }
 return ashore(s,f,other,u,a)
}
