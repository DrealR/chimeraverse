// Where a fighter wants to be. Steering only: a wish for a direction, never a push, a place or an energy.
// Measured on Harbor 16 before this: 32 to 47 % of all blows fell under water, one dive lasted 29 s, 7 % fell at a floor.
const {min,max,floor,hypot}=Math
export const FLOOR=[0,1] // the crews that fight on the ground: Motor Row and Civic Square
const maps=new WeakMap()
/** Read once from the town: how high each column stands, and for open water the nearest column that carries something. */
export function shore(grid){
 const had=maps.get(grid);if(had)return had
 const {X,Y,Z}=grid,top=new Int16Array(X*Z).fill(-1),to=new Int32Array(X*Z).fill(-1),line=[]
 for(let k=0;k<Z;k++)for(let i=0;i<X;i++)for(let y=Y-1;y>=0;y--)if(grid.get(i,y,k)){const n=k*X+i;top[n]=y;to[n]=n;line.push(n);break}
 for(let q=0;q<line.length;q++){const n=line[q],i=n%X,k=floor(n/X)
  for(const [a,b] of [[i-1,k],[i+1,k],[i,k-1],[i,k+1]])if(a>=0&&b>=0&&a<X&&b<Z&&to[b*X+a]<0){to[b*X+a]=to[n];line.push(b*X+a)}}
 const m={X,Z,cell:grid.cell,top,to};maps.set(grid,m);return m
}
const at=(m,x,z)=>{const i=min(m.X-1,max(0,floor(x/m.cell)+m.X/2)),k=min(m.Z-1,max(0,floor(z/m.cell)+m.Z/2));return k*m.X+i}
/** The height of the ground under a place, or null over open water. */
export const ground=(m,x,z)=>{const y=m.top[at(m,x,z)];return y<0?null:(y+1)*m.cell}
/** The way to the nearest ground, flat and of length one, or null when there is ground below already. */
export function inland(m,x,z){
 const n=at(m,x,z),g=m.to[n];if(m.top[n]>=0||g<0)return null
 const dx=(g%m.X-m.X/2+.5)*m.cell-x,dz=(floor(g/m.X)-m.Z/2+.5)*m.cell-z,r=hypot(dx,dz)||1
 return [dx/r,dz/r,r]
}
export function ashore(s,f,other,u,crew){
 const m=shore(s.grid),[x,y,z]=f.x,[dx,dy,dz]=u.move,home=inland(m,x,z)
 if(y<-1){ // under water: up first, and toward the shore on the way
  const h=home??[0,0];return {...u,move:[dx*.35+h[0]*.5,1,dz*.35+h[1]*.5],boost:true}
 }
 const low=other&&!other.out&&other.x[1]<-1 // nobody dives after a foe who has to come up anyway
 const up=low&&y<9?max(dy,.12*(9-y)):dy
 const l=other&&!other.out?hypot(other.x[0]-x,other.x[1]-y,other.x[2]-z):999,far=min(1,max(0,(l-25)/60)) // a foe in reach comes first
 if(home){const k=min(.75,.3+home[2]/160)*far;return {...u,move:[dx*(1-k)+home[0]*k,max(up,y<5?.35:-1),dz*(1-k)+home[1]*k]}}
 if(FLOOR.includes(crew)&&other&&!other.out&&far>.2){ // the ground crews: down to the street or the roof they are over
  const over=y-ground(m,x,z)-2.75;if(over>3)return {...u,move:[dx,min(up,max(-.8,-over*.05)),dz]}
 }
 return low?{...u,move:[dx,up,dz]}:u
}

import {wide,tall} from '../../size.mjs'
import {velocity} from '../../clash.mjs'
export function cellBlocked(grid,x,y,z){
  const {cell,X,Z,pier}=grid,i=floor(x/cell)+X/2,k=floor(z/cell)+Z/2
  if(y>=0)return grid.get(i,floor(y/cell),k)
  return y< -48||i>=0&&k>=0&&i<X&&k<Z&&(pier?.[i+k*X]||grid.get(i,0,k))
}
// Squared distance to a closed cube. Tangency alone leaves room.
function touches(p,r,x,y,z,h){
  const dx=max(0,Math.abs(p[0]-x)-h),dy=max(0,Math.abs(p[1]-y)-h),dz=max(0,Math.abs(p[2]-z)-h)
  return dx*dx+dy*dy+dz*dz<r*r
}
const free=f=>!f.out&&!(f.within>=0)&&!f.joined
export function occupied(grid,crew,n){
  const {X,Z,cell:c}=grid,x=(n%X-X/2+.5)*c,z=(floor(n/X)%Z-Z/2+.5)*c,y=(floor(n/(X*Z))+.5)*c
  return crew.some(f=>free(f)&&touches(f.x,wide(f),x,y,z,c/2))
}
function room(grid,p,r){
  const c=grid.cell,low=p.map(q=>floor((q-r)/c)),high=p.map(q=>floor((q+r)/c))
  for(let i=low[0];i<=high[0];i++)for(let j=low[1];j<=high[1];j++)for(let k=low[2];k<=high[2];k++){
    const x=(i+.5)*c,y=(j+.5)*c,z=(k+.5)*c
    if(touches(p,r,x,y,z,c/2)&&cellBlocked(grid,x,y,z))return false
  }
  return true
}
export function footing(grid,f,from){
  if(!grid.district||!free(f)||!cellBlocked(grid,...f.x))return false
  const x=f.x,c=grid.cell,r=wide(f),height=max(1.5+tall(f),r+.02),order=[1,0,2]
  let best=null,cost=Infinity,axis
  const delta=p=>p.map((v,i)=>v-x[i]),back=from&&delta(from),near=back&&hypot(...back)
  function offer(p,known=false){
    const d=delta(p),n=hypot(...d)
    if(n>=cost||p[1]<height-48||!known&&!room(grid,p,r))return
    best=p;cost=n;axis=order.reduce((a,b)=>Math.abs(d[b])>Math.abs(d[a])?b:a)
  }
  if(near&&near<=2.5*c&&!cellBlocked(grid,...from)){
    for(const i of order)if(Math.abs(back[i])>1e-6){const p=x.slice();p[i]=from[i];offer(p);if(best)break}
    if(!best)offer(from.slice(),true)
  }
  const face=(i,dir,n=0)=>(floor(x[i]/c)+(dir>0?1:0)+n*dir)*c+dir*(i===1&&dir>0?height:r+.02)
  for(let n=0;n<max(grid.X,grid.Y,grid.Z)&&n*c<=cost;n++)for(const i of order)for(const dir of [1,-1]){
    if(i===1&&dir<0&&floor(x[1]/c)<=n||best&&near&&dir*back[i]<-.03)continue
    const p=x.slice();p[i]=face(i,dir,n);offer(p)
  }
  if(cost>c*.95)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    if((!!i)+(!!j)+(!!k)<2||j<0&&floor(x[1]/c)===0)continue
    offer([i,j,k].map((dir,a)=>dir?face(a,dir):x[a]))
  }
  if(!best)return false
  f.x=best
  if(f.p[axis]*(best[axis]-x[axis])<0){f.p[axis]=0;f.v=velocity(f)}
  if(f.sea)f.sea.at=[best[0],best[1]-tall(f),best[2]]
  return true
}
