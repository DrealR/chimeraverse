const REST=2.2
const {abs,floor,min,max,hypot}=Math
export function supported(g,x,z,h){
  const u=floor(x/g.cell+g.X/2),v=floor(z/g.cell+g.Z/2),j=Math.round(h/g.cell)-1
  return !!g.get(u,j,v)&&!g.get(u,j+1,v)&&!g.get(u,j+2,v)
}
// Find a real quay or roof with enough width for feet, and several steps of
// level ground. Never treat open water, an open doorway or a missing tile as land.
export function landing(g,p,way,skip=[]){
  const u=floor(p[0]/g.cell+g.X/2),v=floor(p[2]/g.cell+g.Z/2)
  // A person caught under a ceiling can already be standing in a room.
  // Prefer an accessible floor under their feet over flying through its roof.
  const height=floor(p[1]/g.cell)
  let under=false
  for(let y=height+1;y<g.Y;y++)if(g.get(u,y,v)){under=true;break}
  if(under){
    for(let reach=0;reach<=5;reach++)for(let dx=-reach;dx<=reach;dx++)for(let dz=-reach;dz<=reach;dz++){
      if(abs(dx)!==reach&&abs(dz)!==reach)continue
      const a=u+dx,b=v+dz,x=(a+.5-g.X/2)*g.cell,z=(b+.5-g.Z/2)*g.cell
      if(hypot(x,z+46)>72||skip.some(t=>hypot(x-t.x,z-t.z)<4))continue
      let j=height
      while(j&&!g.get(a,j-1,b))j--
      if(!j||height-j>12)continue
      // An empty destination in the next building is not a path. The
      // approach moves level across a room before descending inside it.
      // If the room is deeper than a single landing, reject corridors
      // with a wall through the level part of the approach.
      const n=Math.max(1,Math.ceil(hypot(x-p[0],z-p[2])/(g.cell*.4)))
      let reachable=true
      for(let k=1;k<=n&&reachable;k++){
        const i=floor((p[0]+(x-p[0])*k/n)/g.cell+g.X/2)
        const l=floor((p[2]+(z-p[2])*k/n)/g.cell+g.Z/2)
        if(g.get(i,height,l)||g.get(i,height+1,l))reachable=false
      }
      if(!reachable&&height-j>4)continue
      for(const [ex,ez] of [[way,0],[-way,0],[0,way],[0,-way]]){
        let ok=true
        for(let i=-1;i<=5&&ok;i++)for(let k=-1;k<=1;k++){
          const s=a+ex*i-ez*k,t=b+ez*i+ex*k
          if((k===0&&i>=0&&i<=4&&!g.get(s,j-1,t))||g.get(s,j,t)||g.get(s,j+1,t)||g.get(s,j+2,t)){ok=false;break}
        }
        if(ok&&hypot(x+ex*8,z+ez*8+46)<71)return {x,z,h:j*g.cell,ex,ez,inside:true}
      }
    }
  }
  const tops=new Map()
  const top=(x,z)=>{
    if(x<0||z<0||x>=g.X||z>=g.Z)return 0
    const key=x+z*g.X
    if(!tops.has(key)){let j=g.Y;while(j&&!g.get(x,j-1,z))j--;tops.set(key,j)}
    return tops.get(key)
  }
  let best=null,score=Infinity
  for(let r=0;r<=68&&r*g.cell<=score+4;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
    if(abs(dx)!==r&&abs(dz)!==r)continue
    const a=u+dx,b=v+dz,h=top(a,b)*g.cell
    if(!h||h>100)continue
    const x=(a+.5-g.X/2)*g.cell,z=(b+.5-g.Z/2)*g.cell
    if(hypot(x,z+46)>64||skip.some(t=>hypot(x-t.x,z-t.z)<9))continue
    const d=hypot(x-p[0],z-p[2])+h*.45+max(0,h+REST-p[1])*2
    if(d>=score)continue
    for(const [ex,ez] of [[way,0],[-way,0],[0,way],[0,-way]]){
      let ok=true
      for(let k=-1;k<=5&&ok;k++)for(let j=-1;j<=1;j++)if(top(a+k*ex-j*ez,b+k*ez+j*ex)*g.cell!==h){ok=false;break}
      if(ok&&hypot(x+ex*10,z+ez*10+46)<68){score=d;best={x,z,h,ex,ez};break}
    }
  }
  return best
}
