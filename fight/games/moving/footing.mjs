// The Games Keeper. The sea stops at the ORIGINAL shoreline. A crater is
// navigable, but does not turn an inland street into an entrance to the sea.
import {tall,wide} from '../../size.mjs'
import {velocity} from '../../clash.mjs'
const {floor,abs,max,hypot}=Math
const distance=[1,0,2]
const signs=[1,-1]
const below=(grid,i,k)=>grid.pier?.[i+grid.X*k]||grid.get(i,0,k)
export function cellBlocked(grid,x,y,z){
 const c=grid.cell,i=floor(x/c)+grid.X/2,k=floor(z/c)+grid.Z/2
 if(y<0)return y< -48||i>=0&&i<grid.X&&k>=0&&k<grid.Z&&below(grid,i,k)||0
 return grid.get(i,floor(y/c),k)
}
// Test only cells that intersect the round collision body. Do not require
// a standing person's full height in a tunnel designed for the actual body.
export function fits(grid,x,y,z,r){
 const c=grid.cell,hx=grid.X/2,hz=grid.Z/2
 for(let u=floor((x-r)/c);u<=floor((x+r)/c);u++){
  const dx=max(0,abs(x-(u+.5)*c)-c*.5)
  for(let v=floor((z-r)/c);v<=floor((z+r)/c);v++){
   const dz=max(0,abs(z-(v+.5)*c)-c*.5),flat=dx*dx+dz*dz
   if(flat>=r*r)continue
   for(let b=floor((y-r)/c);b<=floor((y+r)/c);b++){
    const dy=max(0,abs(y-(b+.5)*c)-c*.5)
    if(flat+dy*dy>=r*r)continue
    if(b<0?cellBlocked(grid,(u+.5)*c,(b+.5)*c,(v+.5)*c):grid.get(u+hx,b,v+hz))return false
   }
  }
 }
 return true
}
// Contacts can carry a second body AFTER its own sweep. Resolve a centre
// already inside masonry by the nearest empty face, without adding energy,
// moving a bystander, removing matter, or crossing from one side to another.
export function footing(grid,f,from=null){
 if(!grid.district||f.out||f.within>=0||f.joined)return false
 const c=grid.cell,x=f.x
 if(!cellBlocked(grid,...x))return false
 const r=wide(f),standing=max(r+.02,1.5+tall(f)),cells=x.map(v=>floor(v/c))
 let best=null,cost=Infinity
 const behind=from&&[from[0]-x[0],from[1]-x[1],from[2]-x[2]]
 const near=behind&&hypot(...behind)
 if(near>0&&near<=c*2.5&&!cellBlocked(grid,...from)){
    // When a grip or a wall drives a body through the skin, resolve on
    // the side it came from. The start of this tick was outside the wall.
    // Preserve tangential motion when the natural slide still fits.
    const clamped=x.slice()
    for(const k of distance)if(abs(behind[k])>.000001){
      clamped[k]=from[k]
      if(!cellBlocked(grid,...clamped)&&fits(grid,...clamped,r)){
        best={a:k,sign:Math.sign(behind[k]),p:clamped.slice()};cost=hypot(...clamped.map((v,i)=>v-x[i]));break
      }
      clamped[k]=x[k]
    }
    if(!best){
    const a=distance.reduce((m,v)=>abs(behind[v])>abs(behind[m])?v:m,1)
    best={a,sign:Math.sign(behind[a]),p:from.slice()};cost=near
    }
 }
 for(let n=0;n<max(grid.X,grid.Y,grid.Z)&&n*c<=cost;n++){
  for(const a of distance)for(const sign of signs){
    if(a===1&&sign<0&&cells[1]-n<=0)continue
    const p=x.slice()
    p[a]=(cells[a]+(sign>0?1:0)+sign*n)*c+sign*(a===1&&sign>0?standing:r+.02)
    const d=abs(p[a]-x[a])
    if(best&&near&&behind[a]*sign<-.03)continue
    if(d>=cost||p[1]<-48+standing||!fits(grid,...p,r))continue
    // A compacted body inside the bottom street layer cannot exit through
    // its underside. Prefer a free surface on its own side of the quay.
    cost=d;best={a,sign,p}
  }
 }
 if(best&&cost>c*.95){
   // A corner never justifies tunnelling through the rest of a building.
   // Inspect the 26 adjacent bays for a shorter clear diagonal as well.
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
     const offset=[j,k,l]
     if((!!j)+(!!k)+(!!l)<2||k<0&&cells[1]===0)continue
     const p=x.map((v,a)=>offset[a]?(cells[a]+(offset[a]>0?1:0))*c+offset[a]*(a===1&&offset[a]>0?standing:r+.02):v)
     const d=hypot(p[0]-x[0],p[1]-x[1],p[2]-x[2])
     if(d>=cost||!fits(grid,...p,r)||p[1]<-48+standing)continue
     const a=distance.reduce((m,v)=>abs(p[v]-x[v])>abs(p[m]-x[m])?v:m,1)
     best={a,sign:offset[a],p};cost=d
   }
 }
 if(!best)return false
 const {a,sign,p}=best
 f.x=p
 if(f.p[a]*sign<0){f.p[a]=0;f.v=velocity(f)}
 if(f.sea)f.sea.at=[p[0],p[1]-tall(f),p[2]]
 return true
}
// A falling or returning brick stays loose while its final cell is occupied.
// In a busy street do cheap rejections before testing the actual sphere.
export function occupied(grid,crew,i){
 const c=grid.cell,half=c*.5,x=(i%grid.X+.5-grid.X/2)*c,
   z=(floor(i/grid.X)%grid.Z+.5-grid.Z/2)*c,y=(floor(i/(grid.X*grid.Z))+.5)*c
 for(const f of crew){
   if(f.out||f.within>=0||f.joined)continue
   const r=wide(f),dx=abs(f.x[0]-x)-half
   if(dx>=r)continue
   const dz=abs(f.x[2]-z)-half
   if(dz>=r)continue
   const dy=abs(f.x[1]-y)-half
   if(dy>=r)continue
   if(Math.pow(max(dx,0),2)+Math.pow(max(dy,0),2)+Math.pow(max(dz,0),2)<r*r)return true
 }
 return false
}
