// These facades belong to Spark City (voyage seed 4). The paint is a skin.
// Break its stones and the light goes with them. It never lays a new block.
import {CELL,X,Z} from '../city.mjs'
import {square} from './sight.mjs'

// Centre of the ink strip as a fraction of the wall height from the crown.
export const rowAt=(n,i)=>(n===1?324:i===0?273:431)/768
export const atWall=({at:[x,y,z],face:[a,b]},right=0,up=0,out=0)=>
  [x+b*right+a*out,y+up,z-a*right+b*out]

export const strip=(w,n,i)=>atWall(w,0,w.height*(.5-rowAt(n,i)))

function wall(name,x,y,z,a,b,high=false,width=high?18:14){
  // The masonry carries the whole mounting. Inside it the ink keeps a
  // seven-to-six aspect, even on the narrow houses by the stairs.
  const height=high?16:12,across=Math.min(width-.5,(high?14:10)*7/6)
  const w={name,at:[x+.1*a,y,z+.1*b],face:[a,b],width:across,height:across*6/7,high,cells:[]}
  for(let r=1-width/2;r<width/2;r+=CELL)for(let h=1-height/2;h<height/2;h+=CELL){
    const [u,v,t]=atWall(w,r,h,-1)
    w.cells.push(Math.floor(u/CELL+X/2)+X*(Math.floor(t/CELL+Z/2)+Z*Math.floor(v/CELL)))
  }
  return Object.freeze(w)
}
export const WALLS=Object.freeze([
  wall('Spark Gap',-5,8,-52,0,1),
  wall('Tide Wheel',50,8,-9,-1,0),
  wall('Five Spires',-5,8,52,0,-1,false,10),
  wall('Long Stair',-39,8,-32,0,1,false,10),
  wall('East glass',51,44,38,0,-1,true),
  wall('West glass',-69,34,-60,0,1,true)
])
export const intact=(g,w)=>w.cells.every(i=>g.cells[i])
export function where(g,p){
  let best=-1,near=Infinity
  for(const [i,w] of WALLS.entries()){
    const d=square(w.at,p)
    if(!w.high&&d<near&&intact(g,w)){best=i;near=d}
  }
  return best
}
