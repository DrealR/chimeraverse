// The town as blocks: plan in, grid out. The law of the fight stands on this grid, so what you see break is what broke.
//
// Rule: a house is round, with straight walls, eaves and a pointed roof of another colour, or a low mound, never a box. The ground rises from the sea on every side,
//       is flat under a street and under a house, and has the lie of the picture where nobody walks.
import {X,Y,Z,IDS} from './plan.mjs'
const {hypot,min,max,round,floor,ceil,sqrt,abs,PI,sin,atan2}=Math
// A slim house is a stack of roofs like a fir tree, each one smaller than the one under it. On a slim wall one wide roof would melt into a ball.
export const slim=h=>h.h>=4&&h.form!=='mound'&&h.form!=='dome'&&(h.form==='spire'||h.h>h.r*2.2)
export const tiers=h=>max(2,round(h.h/5))
// How many of its top layers are roof. A mound and a dome are all roof already.
export const roofed=h=>h.form==='mound'||h.form==='dome'||h.h<4?0:slim(h)?ceil(h.h/tiers(h)):max(2,round(min(h.h*.36,h.r*2+1)))
// How wide a house is in layer j, 1 for its widest wall: straight walls a little wider at the foot, eaves that reach past them, and a roof that comes to a point.
export function girth(h,j){
  const t=h.h>1?j/(h.h-1):0,n=roofed(h),u=j-(h.h-n);if(!n)return sqrt(max(.04,1-t*t*(h.form==='mound'?.96:.86)))
  if(slim(h)){const T=tiers(h),v=j*T/h.h,k=floor(v);return (1.22*(1-k/T)+.1)*(1-.42*(v-k))}
  return u>=0?1.2*(1-u/n)+.06:.84+.12*max(0,1-j/3)
}
// Where the colour of the roof shows: the roof, and the lip of every roof under it.
export const tiled=(h,j)=>{if(!slim(h))return j>=h.h-roofed(h);const T=tiers(h),k=floor(j*T/h.h);return k===T-1||k>0&&floor((j-1)*T/h.h)<k}
// The same floor the fight's own law makes (law.mjs). The page passes that one in.
const floor_=(X,Y,Z,cell)=>{const cells=new Uint8Array(X*Y*Z),at=(x,y,z)=>x+X*(z+Z*y),inside=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z;return {X,Y,Z,cell,cells,at,inside,get:(x,y,z)=>inside(x,y,z)?cells[at(x,y,z)]:0,set(x,y,z,v){if(inside(x,y,z))cells[at(x,y,z)]=v}}}
export function pour(p,make=floor_){
  const g=make(X,Y,Z,2),N=X*Z,top=new Float32Array(N).fill(-1),flat=new Uint8Array(N),road=new Uint8Array(N),sum=new Float32Array(N),wsum=new Float32Array(N)
  // 1. Where there is land, and how high it wants to be: everything that stands pulls on the ground near it.
  const pull=(x,z,r,h,reach,kind)=>{const R=r+reach;for(let b=max(3,floor(z-R));b<=min(Z-4,z+R);b++)for(let a=max(3,floor(x-R));a<=min(X-4,x+R);a++){const d=hypot(a-x,b-z);if(d>R)continue;const i=b*X+a,q=max(0,d-r),w=1/((q+.35)*(q+.35));sum[i]+=w*h;wsum[i]+=w;if(d<=r+(kind===2?.2:0)){if(kind===2)road[i]=1;flat[i]=max(flat[i],kind===1?2:1);if(kind===1)top[i]=h}else if(top[i]<0)top[i]=-2}}
  for(const s of p.streets)s.pts.forEach(([x,z],i)=>pull(x,z,s.half,s.hs[i]??0,2.5+(s.hs[i]??0)*.8,2))
  for(const h of p.houses)pull(h.x,h.z,h.r+.6,h.base,3.2+h.base*.8,1)
  for(const l of p.lamps)pull(l.x,l.z,1.4,l.base,3+l.base*.8,1)
  // A home stands on one round piece of land, and each of its things has its own flat floor.
  for(const t of p.things??[])pull(t.x,t.z,t.r,t.base,4,1)
  if(p.ground){const {x,z,r}=p.ground;for(let b=3;b<Z-3;b++)for(let a=3;a<X-3;a++){const d=hypot(a-x,b-z),w=atan2(b-z,a-x),q=r+2.2*sin(w*3+p.seed%7)+1.3*sin(w*7+p.seed%5);if(d>q)continue;const i=b*X+a;sum[i]+=.0016;wsum[i]+=.0016;if(top[i]<0)top[i]=-2}}
  if(p.pool)for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(hypot(x-p.pool.x,z-p.pool.z)<p.pool.r){const i=z*X+x;if(!flat[i])wsum[i]=0;else if(flat[i]!==2&&!road[i])wsum[i]=0}
  // 2. How far each piece of land is from the water, so that it can come up out of it.
  const dry=new Uint8Array(N);let edge=[];for(let i=0;i<N;i++)if(wsum[i]>0)dry[i]=255;for(let i=0;i<N;i++)if(dry[i]){const x=i%X,z=(i-x)/X;if(!wsum[i-1]||!wsum[i+1]||!wsum[i-X]||!wsum[i+X]){dry[i]=1;edge.push(i)}}
  while(edge.length){const next=[];for(const i of edge)for(const j of [i-1,i+1,i-X,i+X])if(dry[j]>dry[i]+1){dry[j]=dry[i]+1;next.push(j)}edge=next}
  const [x0,z0,x1,z1]=p.box,hills=(x,z)=>{if(!p.light)return .5+.5*sin(x*.19+p.seed%7)*sin(z*.17+p.seed%11);const u=min(31,max(0,(x-x0)/max(1,x1-x0)*31)),v=min(31,max(0,(z-z0)/max(1,z1-z0)*31)),i=floor(u),j=floor(v),a=min(31,i+1),b=min(31,j+1),f=u-i,e=v-j,q=p.light;return (q[j*32+i]*(1-f)+q[j*32+a]*f)*(1-e)+(q[b*32+i]*(1-f)+q[b*32+a]*f)*e}
  const ground=new Int8Array(N).fill(-1)
  for(let i=0;i<N;i++)if(wsum[i]>0){const x=i%X,z=(i-x)/X;let h=sum[i]/wsum[i];if(!flat[i])h+=(p.light?3.4:1.6)*(hills(x,z)-(p.light?.25:.35));h=round(h);if(flat[i]!==2)h=min(h,dry[i]-1+(road[i]?1:0));ground[i]=max(0,min(20,h));if(flat[i]===2&&top[i]>=0)ground[i]=top[i]}
  for(let i=0;i<N;i++){const h=ground[i];if(h<0)continue;for(let y=0;y<=h;y++)g.cells[i+N*y]=y<h-1?IDS.deep:y<h?IDS.land2:road[i]?IDS.street:dry[i]<=2&&h===0?IDS.shore:(i*7+floor(i/X)*5)%11<4?IDS.land2:IDS.land}
  // 3. The houses, each on its own foot, and the lamps.
  const put=(x,y,z,id,over=true)=>{if(x>2&&z>2&&x<X-3&&z<Z-3&&y>0&&y<Y-3){const i=x+X*(z+Z*y);if(over||!g.cells[i])g.cells[i]=id}}
  for(const h of p.houses){const foot=ground[h.z*X+h.x],own=IDS.house.indexOf(h.paint),tile=IDS.house[own<0?(h.x*3+h.z)%6:(own+2)%6],eaves=h.h-roofed(h)
    for(let j=0;j<h.h;j++){const [sx,sz]=h.shift[j],cx=h.x+sx,cz=h.z+sz,R=max(j===h.h-1||slim(h)?1:h.r>2?1.35:1.1,(h.r+.35)*girth(h,j)),y=foot+1+j
      for(let b=floor(cz-R);b<=cz+R+1;b++)for(let a=floor(cx-R);a<=cx+R+1;a++){const d=hypot(a-cx,b-cz);if(d>R)continue;const rim=d>R-1.2,lit=h.lit&&rim&&j>1&&j<min(eaves,h.h-1)&&j%5===3&&(round((Math.atan2(b-cz,a-cx)+PI)*h.r)%4)<2;put(a,y,b,lit?IDS.lit:!rim&&R>2.4?IDS.jam:tiled(h,j)?tile:h.paint)}
      if(j===0)for(let b=floor(cz-R);b<=cz+R+1;b++)for(let a=floor(cx-R);a<=cx+R+1;a++)if(hypot(a-cx,b-cz)<=R)for(let y_=max(1,ground[b*X+a]+1);y_<=foot;y_++)put(a,y_,b,IDS.land,false)}}
  // The things of a home, as they were grown. A pool without a floor goes down to where nothing is.
  for(const t of p.things??[]){for(const [i,id] of t.all){const y=floor(i/N);if(y>0&&y<Y-3&&!(g.cells[i]&&y<=ground[i%N]))g.cells[i]=id}
    if(t.hole)for(let b=floor(t.z-t.hole);b<=t.z+t.hole;b++)for(let a=floor(t.x-t.hole);a<=t.x+t.hole;a++)if(hypot(a-t.x,b-t.z)<=t.hole)for(let y=0;y<=20;y++)g.cells[a+X*(b+Z*y)]=0}
  for(const l of p.lamps){const foot=ground[l.z*X+l.x];for(let j=0;j<l.h;j++){put(l.x,foot+1+j,l.z,j<l.h-1?IDS.shore:IDS.lamp,false);if(j===l.h-1)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],...(l.cap>1?[[1,1],[-1,1],[1,-1],[-1,-1]]:[])])put(l.x+a,foot+1+j,l.z+b,IDS.lamp,false)}}
  return g
}
