// What the skin of a district has to know about a town, read off the town itself on its first day.
// It draws the town once more, looks at the finished blocks and writes them into one small picture for the card.
// Rule: nothing here is ever asked by the match. The match reads the blocks, and this file only reads them too.
//
// One picture of 144 by 576 dots, four bytes a dot, in four equal parts:
//   the first    how high the bay was built, which house family, the house's own number, what the ground is
//   three more   one bit for every block that was built, eight storeys to a byte
// So the skin knows an arch, a gap under the eaves or a bell chamber from a hole that somebody knocked in.
import {X,Y,Z,paints as P} from '../../city.mjs'
import {district} from './breakwater-blocks.mjs'
import {coast} from './coast.mjs'
export const HOUSES=['arcade','shutter','glass','mill','loggia','brownstone','tile','civic','spire','light','ribbon','screens']
export const LAMP=64 // added to the house family where a tower ends in a light
export const GROUND={water:0,road:1,walk:2,square:3,park:4,quay:5}
export const TOWNS=Object.freeze(['breakwater','spark','bell','lantern'])
// Four quarters in every town, so that whoever flies by knows where in the city they are. city-skin.mjs asks the same question on the card.
export const quarterOf=({i,j})=>i>0&&j<0?0:i<=0&&j< -1?1:i<0?2:3
const FRONTS={
 breakwater:{all:[[3,5,1,7],[7,0,4,1],[2,10,6,8],[10,3,2,8]],mark:[[8,3,7],[8,7,4],[10,8,2],[8,10,2]]},
 spark:{all:[[6,2,10],[8,6,2],[2,10,8],[10,2,3]],mark:[[8,2],[10,8],[2,10],[8,2]]},
 bell:{all:[[0,7,4],[7,0,5],[1,0,4],[5,7,0]],mark:[[7,0],[8,7],[0,7],[7,8]]},
 lantern:{all:[[11,4],[11,1],[11,4],[11,1]],mark:[[11],[11],[11],[11]]}
}
// Neighbours never wear the same front where the quarter has another one to give.
export function houseFor(town,lot,mark,had){
 const taken=[had.get(lot.i-1+','+lot.j),had.get(lot.i+','+(lot.j-1))],kinds=FRONTS[town]??FRONTS.breakwater
 const list=(mark?kinds.mark:kinds.all)[quarterOf(lot)]
 let n=(lot.seed>>>9)%list.length
 for(let k=0;k<list.length&&taken.includes(list[n]);k++)n=(n+1)%list.length
 had.set(lot.i+','+lot.j,list[n])
 return list[n]
}
export function picture(town,grid){
 const flat=X*Z,out=new Uint8Array(flat*4*4),{cells,docks}=grid,at=(x,z)=>x+X/2+X*(z+Z/2)
 for(let i=0;i<cells.length;i++)if(cells[i]){const y=i/flat|0,k=i%flat;out[(flat*(1+(y>>5))+k)*4+(y>>3&3)]|=1<<(y&7);if(y>=out[k*4])out[k*4]=y}
 for(let k=0;k<flat;k++)out[k*4+3]=!cells[k]?GROUND.water:cells[k]===P.slab?GROUND.road:docks?.[k]?GROUND.quay:GROUND.park
 for(let x=-4;x<4;x++)for(let z=-4;z<4;z++)out[at(x,z)*4+3]=GROUND.square
 const marks=new Set((grid.landmarks??[]).map(m=>m.i+','+m.j)),had=new Map()
 for(const t of district().towers){
  if(Math.abs(t.i)>5||Math.abs(t.j)>5||!t.i&&!t.j)continue
  let any=false;for(let x=t.x;x<t.x+t.w&&!any;x++)for(let z=t.z;z<t.z+t.d;z++)if(out[at(x,z)*4]>0){any=true;break}
  if(!any)continue
  const house=houseFor(town,t,marks.has(t.i+','+t.j),had),seed=t.seed>>>4&255
  for(let x=t.i*12-4;x<t.i*12+4;x++)for(let z=t.j*12-4;z<t.j*12+4;z++)out[at(x,z)*4+3]=GROUND.walk
  for(let x=t.x;x<t.x+t.w;x++)for(let z=t.z;z<t.z+t.d;z++){const k=at(x,z)*4;out[k+1]=house+1;out[k+2]=seed}
 }
 for(let k=0;k<flat;k++){const h=out[k*4];if(!h)continue;if(!out[k*4+1]){out[k*4+1]=10;out[k*4+2]=k&255}if(cells[k+flat*h]===P.beacon)out[k*4+1]+=LAMP} // what stands on no lot is a harbour light
 return out
}
const drawn=new Map()
export const planOf=town=>{let p=drawn.get(town);if(!p)drawn.set(town,p=picture(town,coast(town)));return p}
/** The same question the card asks: was this block built? For the tests. */
export const was=(bytes,x,y,z)=>x>=0&&z>=0&&y>=0&&x<X&&z<Z&&y<Y&&!!(bytes[(X*Z*(1+(y>>5))+x+X*z)*4+(y>>3&3)]>>(y&7)&1)
