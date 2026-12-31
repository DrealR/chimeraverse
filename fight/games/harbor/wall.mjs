// Ra • The address belongs to the voxel that actually left the wall.
// Keep it beside the break event, never in replay state or the match random stream.
const marks=new WeakMap(),walls=new WeakMap()
export function struck(event,cell){
 if(event?.type==='break'&&cell)marks.set(event,cell)
}
export function faceAt(grid,origin,c){
 if(!grid?.inside||!origin||c?.length!==3||!c.every(Number.isInteger)||!grid.inside(...c)||c[1]<2)return null
 const index=grid.at(...c),tile=origin[index]
 if(!tile||grid.cells[index])return null
 const was=(x,y,z)=>grid.inside(x,y,z)?origin[grid.at(x,y,z)]:0
 const [x,y,z]=c
 // A roof, street, projectile or lone piece of rubble cannot nominate a wall.
 if(!was(x,y-1,z)||!was(x,y+1,z))return null
 let best=null
 for(const [nx,nz] of [[0,1],[1,0],[0,-1],[-1,0]]){
   if(was(x+nx,y,z+nz))continue
   let rank=0,edges=0
   const plane=[]
   for(let v=2;v>=-2;v--)for(let u=-4;u<=4;u++){
     const X=x+u*nz,Z=z-u*nx,t=was(X,y+v,Z)
     plane.push(t)
     if(t&&Math.abs(u)+Math.abs(v)===1){rank+=3;if(grid.get(X,y+v,Z))edges++}
     if(t&&Math.abs(u)<=1)rank++
   }
   if(rank<16||edges<2)continue
   rank+=edges*4
   if(!best||rank>best.rank)best={index,tile,x,y,z,nx,nz,rank,plane,cell:grid.cell}
 }
 return best
}
export function findWall(g,e){
 if(!g?.show||g.many!==30||g.flight||e?.type!=='break'||!Number.isSafeInteger(e.by)||!g.s?.f?.[e.by]||e.tick!==g.s.tick||!Number.isFinite(g.s.time))return
 const cell=marks.get(e)
 if(!cell)return
 const face=faceAt(g.s.grid,g.a?.origin,cell)
 if(!face||face.rank<=(walls.get(g)?.rank??-1))return
 walls.set(g,Object.freeze({...face,plane:Object.freeze(face.plane),tick:e.tick,by:e.by,round:g.bout,city:g.course,second:Math.round(g.s.time*10)/10}))
}
export function wallOf(g){
 const q=walls.get(g)
 return q&&g.final?.clean&&q.round===g.final.round&&q.city===g.course?q:null
}
