// Things that stand about in a town: a bus, small cars, lamps with a paper head, signs. Anybody can pick one up and throw it.
//
// Rule: a thing is made of the same blocks as the walls, and it weighs what they weigh (law.mjs, pane). Nothing else is said about it: it can be
//       cut, blown over and broken, and when the town mends, its blocks go home and it stands there again.
// Rule: it stands on the ground and is not grown together with it. So lifting one tears nothing, and costs only the work of moving it. A bus is slow to leave
//       your hand because a throw gives a set amount of light, not a set speed (arena.mjs, FLING).
// Mass: how long each one is, where they stand, and how hard a weight looks to be (heft).
import {CELL,paints} from './city.mjs'
import {dice} from './build.mjs'
import {materialOf} from './law.mjs'
const {floor,hypot,min,max}=Math,P=paints
// Blocks as [along, up, paint]. One block is two metres.
const row=(n,up,paint)=>Array.from({length:n},(_,i)=>[i,up,Array.isArray(paint)?paint[i%paint.length]:paint])
export const SHAPES=Object.freeze({
  bus:Object.freeze([...row(5,0,[P.strip,P.slab,P.slab,P.slab,P.strip]),...row(5,1,[P.glassEdge,P.glassWarm])]),
  car:Object.freeze([[0,0,P.patina],[1,0,P.glassEdge]]),
  cart:Object.freeze([[0,0,P.cedarRed],[1,0,P.cedarRed],[0,1,P.paperLit]]),
  lamp:Object.freeze([[0,0,P.cedarDark],[0,1,P.cedarDark],[0,2,P.lantern]]),
  sign:Object.freeze([[0,0,P.steel],[2,0,P.steel],...row(3,1,P.screen),...row(3,2,P.paperLit)]),
  tank:Object.freeze([...row(2,0,P.cedarDark),...row(2,1,P.cedarRed),...row(2,2,P.bronze)]),
})
export const COUNT=Object.freeze({bus:5,car:14,cart:8,lamp:16,sign:9,tank:9}),HIGH=new Set(['sign','tank']) // of each in a town, and which stand on roofs
export const WIDE=56,APART=6,WHOLE=.6,HAND=6.5,FULL_HEFT=6.6e4 // cells from the middle; cells between two; the share of it that must still stand there; m a hand reaches for one; N that bend a back as far as it goes
export const OVER=3.3,LIFTS=13 // m over the middle of the body where its lowest blocks are carried, and m/s it is brought there
// How hard a weight is to hold up: 0 for a chair, 1 for a bus. The pull down is the one of arena.mjs.
export const heft=kg=>Number.isFinite(kg)&&kg>0?min(1,Math.pow((kg*9.8*1.7/FULL_HEFT),.6)):0
/** Puts them down where there is room: on the ground, or on a flat roof. The same seed puts them in the same places. Gives back what it put where. */
export function furnish(grid,seed=1,{count=COUNT}={}){
  const {X,Y,Z,cells}=grid,r=dice((seed^0x7a11)>>>0),at=(x,y,z)=>x+X*(z+Z*y),out=[],top=new Int16Array(X*Z).fill(-1)
  for(let q=0;q<X*Z;q++)for(let y=Y-1;y>=0;y--)if(cells[q+X*Z*y]){top[q]=y;break}
  const floor_=(x,z)=>x<0||z<0||x>=X||z>=Z?99:top[x+X*z],spot=(x,z,k,turn)=>turn?[x,z+k]:[x+k,z]
  // Level under the whole of it, and nothing higher beside it, so that a hand gets round it.
  const fits=(x,z,long,turn,high)=>{const y=floor_(x,z);if(high?y<6||y>Y-8:y!==0)return -1
    for(let k=-1;k<=long;k++)for(let side=-1;side<=1;side++){const [a,c]=turn?[x+side,z+k]:[x+k,z+side],h=floor_(a,c);if(h>y||side===0&&k>=0&&k<long&&h!==y)return -1}return y}
  for(const kind of Object.keys(SHAPES)){
    const shape=SHAPES[kind],long=max(...shape.map(b=>b[0]))+1,room=[]
    for(let z=floor(Z/2)-WIDE;z<Z/2+WIDE;z++)for(let x=floor(X/2)-WIDE;x<X/2+WIDE;x++)for(const turn of [false,true])if(!(hypot(x+(turn?0:(long-1)/2)+.5-X/2,z+(turn?(long-1)/2:0)+.5-Z/2)<(grid.free??0)+long/2)&&fits(x,z,long,turn,HIGH.has(kind))>=0)room.push([x,z,turn])
    for(let n=count[kind]??0;n>0&&room.length;){
      const k=floor(r()*room.length),[x,z,turn]=room[k];room[k]=room.at(-1);room.pop()
      if(out.some(t=>hypot(t.cell[0]-x,t.cell[2]-z)<APART+(t.long+long)/2))continue
      const y=fits(x,z,long,turn,HIGH.has(kind));if(y<0)continue
      const put=shape.map(([k,up,paint])=>{const [a,c]=spot(x,z,k,turn),i=at(a,y+1+up,c);cells[i]=paint;return {i,id:paint}}),[a,c]=spot(x,z,(long-1)/2,turn);for(const [k,up] of shape){const [a,c]=spot(x,z,k,turn);top[a+X*c]=max(top[a+X*c],y+1+up)}
      out.push(Object.freeze({n:out.length,kind,long,turn,mass:shape.reduce((m,b)=>m+materialOf(b[2]&7).density*CELL*CELL*.02,0),cell:[x,y+1,z],cells:put,at:[(a+.5-X/2)*CELL,(y+1.5)*CELL,(c+.5-Z/2)*CELL]}));n--
    }
  }
  return out
}
// What is left of it where it stood.
export const standing=(t,grid)=>t.cells.filter(c=>grid.cells[c.i]===c.id)
export const whole=(t,grid)=>standing(t,grid).length>=t.cells.length*WHOLE
/** What a machine does with one in its hands: up and nearer, and away with it as soon as the way is free. */
export function carry({f,o,solid}){
  const d=[0,1,2].map(k=>o.x[k]-f.x[k]),l=hypot(...d)||1,age=f.hold.age;let free=l>12&&l<150;for(let k=1;k<8&&free;k++)if(solid([0,1,2].map(n=>f.x[n]+(n===1?3:0)+d[n]*k/8)))free=false
  return {move:unit3([d[0]/l*.45,.9,d[2]/l*.45]),boost:true,throw:age>.45&&free||age>1.5?true:null}
}
const unit3=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}
// The nearest one a hand reaches from x, or null. Measured to its nearest block.
export function near(list,grid,x,mid,far=HAND){
  let best=null,least=far;for(const t of list){if(Math.abs(t.at[0]-x[0])>far+12||Math.abs(t.at[2]-x[2])>far+12||Math.abs(t.at[1]-x[1])>far+8)continue
    const left=standing(t,grid);if(left.length<t.cells.length*WHOLE)continue
    for(const c of left){const m=mid(c.i),l=hypot(m[0]-x[0],m[1]-x[1],m[2]-x[2]);if(l<least){least=l;best=t}}}
  return best
}
/** Which way to push something that already moves with v, so that it meets who is d away and flies with w. push: the speed the arm gives it. drop: half of what pulls it down.
 *  The soonest meeting there is, or null when it cannot get there in 4 s. A bus is slow, so this is not the way to them, it is the way to where they will be. */
export function lead(d,w,v,push,drop=0){
  if(!(push>0))return null
  for(let t=.06;t<4;t+=.03){const way=[0,1,2].map(k=>d[k]/t+w[k]-v[k]+(k===1?drop*t:0));if(hypot(...way)<=push)return unit3(way)}
  return null
}
