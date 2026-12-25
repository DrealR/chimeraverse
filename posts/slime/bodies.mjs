// A town of blocks, asked where its slimes are.
//
// Rule: the fight keeps its cells. Here every cell belongs to one slime, a slime is what lies nearest to its middle, and it is as large as the
//       cells it holds. The skin stands where the matter is half there. It swells over the middle of a slime and draws in where two meet.
// Nothing here has a clock. How full a cell is, 0 to 1, is told from outside (thread.mjs), so a hit can flow instead of blink.
import {tintOf,lit} from './tints.mjs'
const {floor,min,max,sqrt,cbrt,abs,exp,hypot}=Math
export const PITCH=5,SWELL=.13,ISO=.5,OPEN=7,HOLD=.74 // how many cells across a slime is on the way in, how far it swells, where the skin is, how far a broken wall lets the inside run out
const near6=(X,Z)=>[1,-1,X,-X,X*Z,-X*Z]

// The inside of a house: air that nothing reaches from the street. A slime is full, so there it is jelly and light, until a wall is opened.
export function insides(cells,{X,Y,Z}){
  const N=X*Y*Z,out=new Uint8Array(N),q=new Int32Array(N);let n=0;const go=i=>{if(!out[i]&&!cells[i]){out[i]=1;q[n++]=i}}
  for(let y=0;y<Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(x===0||z===0||x===X-1||z===Z-1||y===Y-1)go(x+X*(z+Z*y))
  for(let h=0;h<n;h++){const i=q[h],y=floor(i/(X*Z)),r=i-y*X*Z,z=floor(r/X),x=r-z*X;if(x)go(i-1);if(x<X-1)go(i+1);if(z)go(i-X);if(z<Z-1)go(i+X);if(y)go(i-X*Z);if(y<Y-1)go(i+X*Z)}
  const core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=!cells[i]&&!out[i]?1:0;return core
}

// Who is whose. Middles start on an even lattice and then settle: every cell goes to the nearest middle of its own kind of colour, every middle moves to the middle of its cells.
export function settle(cells,core,{X,Y,Z},{pitch=PITCH,rounds=6}={}){
  const N=X*Y*Z,own=new Int32Array(N).fill(-1),full=[];for(let i=0;i<N;i++)if(cells[i]||core[i])full.push(i)
  const KIND=3.2,kind=new Map(),of=id=>{let k=kind.get(id);if(!k){const c=tintOf(id)[0],l=lit(id)?.9:0;kind.set(id,k=[c[0]*KIND,c[1]*KIND,c[2]*KIND,l*KIND])}return k}
  const M=full.length,px=new Float32Array(M),py=new Float32Array(M),pz=new Float32Array(M);for(let j=0;j<M;j++){const i=full[j],y=floor(i/(X*Z)),r=i-y*X*Z,z=floor(r/X);px[j]=r-z*X+.5;py[j]=y+.5;pz[j]=z+.5}
  // The first middles stand like fruit in a bowl and not like bricks: every second layer is moved half a step, and about one in four is left out, so some slimes grow large.
  const luck=(a,b,c)=>{let h=Math.imul(a*73856093^b*19349663^c*83492791,2654435761);h^=h>>>15;return (h>>>0)/4294967296}
  let S=[];const first=new Map();for(let j=0;j<M;j++){const ly=floor(py[j]/pitch*1.12),sx=(ly&1)*pitch*.5+ly*1.7,lz=floor((pz[j]+(ly&1)*pitch*.5)/pitch),lx=floor((px[j]+sx+(lz&1)*pitch*.5)/pitch),k=lx+64*(lz+64*ly);if(luck(lx,ly,lz)<.24)continue;let s=first.get(k);if(!s)first.set(k,s={x:0,y:0,z:0,n:0,k:[0,0,0,0],kn:0});s.x+=px[j];s.y+=py[j];s.z+=pz[j];s.n++;const id=cells[full[j]];if(id){const c=of(id);for(let q=0;q<4;q++)s.k[q]+=c[q];s.kn++}}
  const mean=s=>{s.x/=s.n;s.y/=s.n;s.z/=s.n;if(s.kn)for(let q=0;q<4;q++)s.k[q]/=s.kn;return s};S=[...first.values()].filter(s=>s.n>2).map(mean)
  const G=pitch,GX=floor(X/G)+1,GZ=floor(Z/G)+1,GY=floor(Y/G)+1
  for(let round=0;round<rounds;round++){
    const grid=Array.from({length:GX*GY*GZ},()=>null);S.forEach((s,i)=>{const g=floor(s.x/G)+GX*(floor(s.z/G)+GZ*floor(s.y/G));(grid[g]??=[]).push(i)})
    const T=S.map(()=>({x:0,y:0,z:0,n:0,k:[0,0,0,0],kn:0}))
    for(let j=0;j<M;j++){const x=px[j],y=py[j],z=pz[j],id=cells[full[j]],c=id?of(id):null,gx=floor(x/G),gy=floor(y/G),gz=floor(z/G);let best=-1,bd=1e9
      for(let reach=1;reach<4&&best<0;reach++)for(let b=max(0,gy-reach);b<=min(GY-1,gy+reach);b++)for(let e=max(0,gz-reach);e<=min(GZ-1,gz+reach);e++)for(let a=max(0,gx-reach);a<=min(GX-1,gx+reach);a++){const l=grid[a+GX*(e+GZ*b)];if(l)for(const s of l){const o=S[s],dx=o.x-x,dy=(o.y-y)*.86,dz=o.z-z;let d=dx*dx+dy*dy+dz*dz;if(d>=bd)continue;if(c&&o.kn)for(let q=0;q<4;q++){const v=o.k[q]-c[q];d+=v*v}if(d<bd||d===bd&&s<best){bd=d;best=s}}}
      own[full[j]]=best;if(best<0)continue;const t=T[best];t.x+=x;t.y+=y;t.z+=z;t.n++;if(c){for(let q=0;q<4;q++)t.k[q]+=c[q];t.kn++}}
    if(round===rounds-1){S=T.map((t,i)=>t.n?mean(t):{...S[i],n:0});break}
    const keep=T.map(t=>t.n>(round>1?12:3));S=T.filter((_,i)=>keep[i]).map(mean)
  }
  return {own,mids:S.map(s=>({x:s.x,y:s.y,z:s.z,n:s.n}))}
}

// Everything the skin needs to know about a town, as it was built and as it is now.
export function makeTown(cells,{X,Y,Z},look,known=null){
  const size={X,Y,Z},N=X*Y*Z,first=cells.slice(),core=known?.core??insides(first,size),{own,mids}=known??settle(first,core,size),S=mids.map(m=>({...m,r:max(.8,cbrt(m.n*.2387)),tint:[0,0,0],glow:[0,0,0],k:0,g:0}))
  const paint=(s,id)=>{const [c,g]=tintOf(id,look);for(let q=0;q<3;q++){s.tint[q]+=c[q];s.glow[q]+=g[q]}s.k++;if(lit(id))s.g++}
  for(let i=0;i<N;i++)if(first[i]&&own[i]>=0)paint(S[own[i]],first[i])
  for(const s of S)if(s.k){for(let q=0;q<3;q++){s.tint[q]/=s.k;s.glow[q]/=s.k}const m=min(1,.35+sqrt(s.k/30));for(let q=0;q<3;q++)s.glow[q]*=m}else{s.tint=[.7,.66,.8];s.glow=[.3,.22,.3]}
  const to=new Uint8Array(N),now=new Float32Array(N);for(let i=0;i<N;i++)now[i]=to[i]=first[i]||core[i]?1:0
  return {...size,N,first,cells:first.slice(),core,own,S,to,now,look,heaps:new Map()}
}
// A block that lies where no wall ever was: a small pool of its own, one for every 3 cells each way.
function heap(W,i,id){const {X,Z}=W,y=floor(i/(X*Z)),r=i-y*X*Z,z=floor(r/X),x=r-z*X,k=floor(x/3)+64*(floor(z/3)+64*floor(y/3));let s=W.heaps.get(k);if(s===undefined){const h=Math.imul(k+77,2654435761)>>>0,j=b=>((h>>b&255)/255-.5)*1.2,[t,g]=tintOf(id,W.look);W.heaps.set(k,s=W.S.length);W.S.push({x:floor(x/3)*3+1.5+j(0),y:floor(y/3)*3+1.1+j(8)*.5,z:floor(z/3)*3+1.5+j(16),n:9,r:1.5,tint:[...t],glow:g.map(v=>v*.6),k:1,g:0,heap:true})}return s}
// The fight says what changed: `at` places, `to` what is there now, 0 for nothing. Returns the box of cells the change reaches, or null.
export function tell(W,at,to){
  const {X,Y,Z,core,cells}=W,B=[1e9,1e9,1e9,-1,-1,-1];let any=false
  const put=(i,v)=>{if(W.to[i]===v)return;W.to[i]=v;any=true;const y=floor(i/(X*Z)),r=i-y*X*Z,z=floor(r/X),x=r-z*X;B[0]=min(B[0],x);B[1]=min(B[1],y);B[2]=min(B[2],z);B[3]=max(B[3],x+1);B[4]=max(B[4],y+1);B[5]=max(B[5],z+1)}
  const seeds=[];for(let k=0;k<at.length;k++){const i=at[k];cells[i]=to[k];if(to[k]&&W.own[i]<0)W.own[i]=heap(W,i,to[k]);if(!core[i])put(i,to[k]?1:0);else if(to[k])put(i,1);seeds.push(i)}
  // The inside near a missing wall runs out, and comes back when the wall does.
  const lo=[1e9,1e9,1e9],hi=[-1,-1,-1];for(const i of seeds){const y=floor(i/(X*Z)),r=i-y*X*Z,z=floor(r/X),x=r-z*X,p=[x,y,z];for(let q=0;q<3;q++){lo[q]=min(lo[q],p[q]-OPEN);hi[q]=max(hi[q],p[q]+OPEN+1)}}
  const L=[X,Y,Z];for(let q=0;q<3;q++){lo[q]=max(0,lo[q]);hi[q]=min(L[q],hi[q])}
  const w=[0,1,2].map(q=>[max(0,lo[q]-OPEN),min(L[q],hi[q]+OPEN)]),far=new Map();let edge=[];for(let y=w[1][0];y<w[1][1];y++)for(let z=w[2][0];z<w[2][1];z++)for(let x=w[0][0];x<w[0][1];x++){const i=x+X*(z+Z*y);if(W.first[i]&&!cells[i])edge.push(i)}
  const S6=near6(X,Z);for(let step=1;step<=OPEN&&edge.length;step++){const next=[];for(const i of edge)for(const d of S6){const j=i+d;if(j>=0&&j<W.N&&core[j]&&!cells[j]&&!far.has(j)){far.set(j,step);next.push(j)}}edge=next}
  for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++)for(let x=lo[0];x<hi[0];x++){const i=x+X*(z+Z*y);if(core[i]&&!cells[i])put(i,far.has(i)?0:1)}
  return any?B:null
}
// Lets the matter flow for dt seconds inside a box: quickly out, slowly back. True while it still moves.
export function flow(W,B,dt){const {X,Z}=W,out=1-exp(-dt*13),in_=1-exp(-dt*5.5);let moves=false;for(let y=B[1];y<B[4];y++)for(let z=B[2];z<B[5];z++)for(let x=B[0];x<B[3];x++){const i=x+X*(z+Z*y),d=W.to[i]-W.now[i];if(!d)continue;if(abs(d)<.02){W.now[i]=W.to[i];moves=true;continue}W.now[i]+=d*(d<0?out:in_);moves=true}return moves}

const pool=[];const room=(k,n)=>{if(!pool[k]||pool[k].length<n)pool[k]=new Float32Array(n);return pool[k]}
const PAD=3
// One smoothing step, 1 2 1, along each way of a box of numbers.
function soften(a,w,h,d,t){ // x fastest, then z (w, d), then y (h)
  const run=(n,step,count,other,oStep)=>{for(let o=0;o<other;o++){const base=oStep(o);let p=a[base];for(let i=0,j=base;i<count;i++,j+=step){const c=a[j],nx=i<count-1?a[j+step]:c;a[j]=(p+c+c+nx)*.25;p=c}}}
  run(0,1,w,h*d,o=>o*w);run(0,w,d,h*w,o=>(o%w)+floor(o/w)*w*d);run(0,w*d,h,w*d,o=>o)
}
// What the card keeps of a box of cells: colour and how full, light and how open the sky is, and where the middle of the slime is.
export function volumes(W,B,open=null){
  const {X,Y,Z,own,now,S}=W,w=B[3]-B[0],h=B[4]-B[1],d=B[5]-B[2],pw=w+2,ph=h+2,pd=d+2,n=pw*ph*pd,t=[0,1,2,3,4,5,6].map(k=>room(20+k,n))
  for(let y=0,j=0;y<ph;y++)for(let z=0;z<pd;z++)for(let x=0;x<pw;x++,j++){const a=x+B[0]-1,b=max(0,y+B[1]-1),c=z+B[2]-1;for(const q of t)q[j]=0;if(a<0||c<0||a>=X||c>=Z||b>=Y)continue;const i=a+X*(c+Z*b),v=now[i];if(v<=0||own[i]<0)continue
    const s=S[own[i]],id=W.cells?.[i]??0,w_=id&&lit(id)?tintOf(id,W.look)[1]:null,dx=a+.5-s.x,dy=b+.5-s.y,dz=c+.5-s.z,e=exp(-(dx*dx+dy*dy+dz*dz)/(s.r*s.r*.62));t[0][j]=v;for(let q=0;q<3;q++){t[1+q][j]=v*s.tint[q];t[4+q][j]=v*(s.glow[q]*(.03+.30*e)+(w_?w_[q]*1.25:0))}}
  for(const q of t)soften(q,pw,ph,pd)
  const A=new Uint8Array(w*h*d*4),L=new Uint8Array(w*h*d*4),M=new Uint8Array(w*h*d*4),byte=v=>v<=0?0:v>=1?255:v*255+.5|0
  for(let y=0,o=0;y<h;y++)for(let z=0;z<d;z++)for(let x=0;x<w;x++,o+=4){const j=x+1+pw*(z+1+pd*(y+1)),f=t[0][j],a=x+B[0],b=y+B[1],c=z+B[2],i=a+X*(c+Z*b)
    if(f>.004){for(let q=0;q<3;q++){A[o+q]=byte(sqrt(t[1+q][j]/f));L[o+q]=byte(sqrt(t[4+q][j]*.16))}A[o+3]=byte(f)}
    L[o+3]=byte(open?open(a,b,c):1);const s=own[i]>=0&&now[i]>.05?S[own[i]]:null;if(s){M[o]=byte((s.x-a-.5)/12+.5);M[o+1]=byte((s.y-b-.5)/12+.5);M[o+2]=byte((s.z-c-.5)/12+.5);M[o+3]=byte(min(1,now[i])*min(1,s.r/3))}}
  return {box:[...B],a:A,b:L,c:M}
}

// The skin over a box of cells. fine: how many steps a cell is cut into, 1 or 2. Positions are in cells, from the corner of the town.
export const STRIDE=24
export function skin(W,B,fine=2,V=null){
  const {X,Y,Z,own,now,S}=W,w=B[3]-B[0],h=B[4]-B[1],d=B[5]-B[2],low=B[1]===0?2:0,pw=w+2*PAD,ph=h+2*PAD+low,pd=d+2*PAD,F=room(0,pw*ph*pd);let some=false,every=true
  for(let y=0,j=0;y<ph;y++)for(let z=0;z<pd;z++)for(let x=0;x<pw;x++,j++){const a=x+B[0]-PAD,b=max(0,y+B[1]-PAD-low),c=z+B[2]-PAD;let v=0;if(a>=0&&c>=0&&a<X&&c<Z&&b<Y){v=now[a+X*(c+Z*b)];if(v>0){some=true}}if(v<1)every=false;F[j]=v}
  if(!some||every)return null
  // Thin things would melt away in the smoothing: a pole, a rope, a slanting arm. Each cell is asked how much of it would be left, and holds that much more.
  const N_=pw*ph*pd,H=room(5,N_);H.set(F.length>N_?F.subarray(0,N_):F);soften(H,pw,ph,pd);for(let j=0;j<N_;j++)if(F[j]>0&&H[j]<HOLD)F[j]*=min(2.9,HOLD/max(.02,H[j]*(2-F[j])))
  soften(F,pw,ph,pd)
  // Between the cells: a curve through them and not a line, so no edge of a cell is left.
  const nx=w*fine+5,ny=(h+low)*fine+5,nz=d*fine+5,at=(i)=>{const g=i-2,c=floor(g/fine),odd=fine===2&&(g&1);return odd?[c+PAD-1,.125,.75,.125]:[c+PAD-1,.5,.5,0]}
  const G1=room(1,nx*ph*pd),G2=room(2,nx*ph*nz),G=room(3,nx*ny*nz)
  for(let i=0;i<nx;i++){const [c,p,q,r]=at(i);for(let k=0;k<ph*pd;k++){const b=k*pw+c;G1[k*nx+i]=F[b]*p+F[b+1]*q+(r?F[b+2]*r:0)}}
  for(let i=0;i<nz;i++){const [c,p,q,r]=at(i);for(let y=0;y<ph;y++)for(let x=0;x<nx;x++){const b=x+nx*(c+pd*y);G2[x+nx*(i+nz*y)]=G1[b]*p+G1[b+nx]*q+(r?G1[b+2*nx]*r:0)}}
  for(let i=0;i<ny;i++){const [c,p,q,r]=at(i),s=nx*nz;for(let k=0;k<s;k++){const b=c*s+k;G[i*s+k]=G2[b]*p+G2[b+s]*q+(r?G2[b+2*s]*r:0)}}
  // Swell over the middle, draw in where two meet.
  const K=room(4,nx*ny*nz),seen=new Int32Array(27)
  for(let y=0,j=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++,j++){K[j]=.6;const f=G[j];if(f<.06||f>1.02)continue
    const u=B[0]+(x-2)/fine,v=B[1]-low+(y-2)/fine,e=B[2]+(z-2)/fine,a0=floor(u-1),b0=floor(v-1),c0=floor(e-1);let m=0,d1=9,d2=9
    for(let b=b0;b<b0+3;b++)for(let c=c0;c<c0+3;c++)for(let a=a0;a<a0+3;a++){if(a<0||c<0||a>=X||c>=Z||b>=Y)continue;const i=a+X*(c+Z*max(0,b));if(now[i]<.15)continue;const o=own[i];if(o<0)continue;let k=0;for(;k<m&&seen[k]!==o;k++);if(k<m)continue;seen[m++]=o;const s=S[o],t=sqrt(Math.pow((s.x-u),2)+Math.pow((s.y-v),2)+Math.pow((s.z-e),2))/s.r;if(t<d1){d2=d1;d1=t}else if(t<d2)d2=t}
    if(m){const t=m>1?min(1,(d2-d1)/.62):1,k=t*t*(3-2*t);K[j]=k*max(.35,min(1,1.75-d1*.72));G[j]=f+SWELL*(K[j]-.56)}}
  // Where the skin goes through, one point to each small box, in the middle of its crossings.
  const cx=nx-3,cy=ny-3,cz=nz-3,id=new Int32Array(cx*cy*cz).fill(-1),P=[],sx=1,sz=nx,sy=nx*nz;let count=0 // small boxes from -1 to n-1
  for(let y=0;y<cy;y++)for(let z=0;z<cz;z++)for(let x=0;x<cx;x++){const j=x+1+nx*(z+1+nz*(y+1)),g=[G[j],G[j+sx],G[j+sz],G[j+sz+sx],G[j+sy],G[j+sy+sx],G[j+sy+sz],G[j+sy+sz+sx]];let mask=0;for(let k=0;k<8;k++)if(g[k]>ISO)mask|=1<<k;if(!mask||mask===255)continue
    let ax=0,ay=0,az=0,n=0;const cut=(p,q,kx,ky,kz,way)=>{if((g[p]>ISO)===(g[q]>ISO))return;const t=(ISO-g[p])/(g[q]-g[p]);ax+=kx+(way===0?t:0);ay+=ky+(way===1?t:0);az+=kz+(way===2?t:0);n++}
    cut(0,1,0,0,0,0);cut(2,3,0,0,1,0);cut(4,5,0,1,0,0);cut(6,7,0,1,1,0);cut(0,2,0,0,0,2);cut(1,3,1,0,0,2);cut(4,6,0,1,0,2);cut(5,7,1,1,0,2);cut(0,4,0,0,0,1);cut(1,5,1,0,0,1);cut(2,6,0,0,1,1);cut(3,7,1,0,1,1)
    ax/=n;ay/=n;az/=n;id[x+cx*(z+cz*y)]=count++
    let gx=0,gy=0,gz=0,k_=0;for(let k=0;k<8;k++){const wx=k&1?ax:1-ax,wz=k&2?az:1-az,wy=k&4?ay:1-ay,q=wx*wy*wz,b=j+(k&1?sx:0)+(k&2?sz:0)+(k&4?sy:0);gx+=(G[b+sx]-G[b-sx])*q;gy+=(G[b+sy]-G[b-sy])*q;gz+=(G[b+sz]-G[b-sz])*q;k_+=K[b]*q}
    const l=hypot(gx,gy,gz)||1;P.push(B[0]+(x-1+ax)/fine,B[1]-low+(y-1+ay)/fine,B[2]+(z-1+az)/fine,-gx/l,-gy/l,-gz/l,k_)}
  if(!count)return null
  const I=[],quad=(a,b,c,e,flip)=>{if(flip)I.push(a,c,b,b,c,e);else I.push(a,b,c,c,b,e)},C=(x,y,z)=>id[x+cx*(z+cz*y)]
  const ex=B[3]===X?cx:cx-1,ey=B[4]===Y?cy:cy-1,ez=B[5]===Z?cz:cz-1 // the strip two chunks share is drawn by the later one alone
  for(let y=1;y<ey;y++)for(let z=1;z<ez;z++)for(let x=1;x<ex;x++){const j=x+1+nx*(z+1+nz*(y+1)),a=G[j]>ISO
    if((G[j+sx]>ISO)!==a)quad(C(x,y-1,z-1),C(x,y,z-1),C(x,y-1,z),C(x,y,z),!a)
    if((G[j+sy]>ISO)!==a)quad(C(x-1,y,z-1),C(x-1,y,z),C(x,y,z-1),C(x,y,z),!a)
    if((G[j+sz]>ISO)!==a)quad(C(x-1,y-1,z),C(x,y-1,z),C(x-1,y,z),C(x,y,z),!a)}
  if(!I.length)return null
  // Colour, light and how thick the body is behind this point: a small phone draws from these alone.
  const data=new ArrayBuffer(count*STRIDE),f=new Float32Array(data),b8=new Int8Array(data),u8=new Uint8Array(data),byte=v=>v<=0?0:v>=1?255:v*255+.5|0,peek=(x,y,z)=>{const a=floor(x),b=max(0,floor(y)),c=floor(z);return a<0||c<0||a>=X||c>=Z||b>=Y?-1:a+X*(c+Z*b)}
  for(let v=0;v<count;v++){const p=v*7,o=v*STRIDE,x=P[p],y=P[p+1],z=P[p+2],nx_=P[p+3],ny_=P[p+4],nz_=P[p+5];f[o>>2]=x;f[(o>>2)+1]=y;f[(o>>2)+2]=z;b8[o+12]=nx_*127;b8[o+13]=ny_*127;b8[o+14]=nz_*127;u8[o+15]=byte(P[p+6])
    let r=0,g=0,b=0,R=0,GG=0,BB=0,n=0,deep=0;for(let k=0;k<4;k++){const t=.5+k*1.1,i=peek(x-nx_*t,y-ny_*t,z-nz_*t);if(i>=0){deep+=min(1,now[i]);if(k<3&&own[i]>=0&&now[i]>.05){const s=S[own[i]],q=now[i];r+=s.tint[0]*q;g+=s.tint[1]*q;b+=s.tint[2]*q;const e=q*.7*exp(-(Math.pow((s.x-x+nx_*t),2)+Math.pow((s.y-y+ny_*t),2)+Math.pow((s.z-z+nz_*t),2))/(s.r*s.r*.9));R+=s.glow[0]*e;GG+=s.glow[1]*e;BB+=s.glow[2]*e;const id=W.cells?.[i]??0;if(id&&lit(id)){const w=tintOf(id,W.look)[1];R+=w[0]*q*1.2;GG+=w[1]*q*1.2;BB+=w[2]*q*1.2}n+=q}}}
    if(!n){const i=peek(x,y,z),s=i>=0&&own[i]>=0?S[own[i]]:null;r=s?.tint[0]??.7;g=s?.tint[1]??.7;b=s?.tint[2]??.8;n=1}
    u8[o+16]=byte(sqrt(r/n));u8[o+17]=byte(sqrt(g/n));u8[o+18]=byte(sqrt(b/n));u8[o+19]=byte(deep/4);u8[o+20]=byte(sqrt(R/n*.16));u8[o+21]=byte(sqrt(GG/n*.16));u8[o+22]=byte(sqrt(BB/n*.16));u8[o+23]=0}
  return {data,index:count<65536?Uint16Array.from(I):Uint32Array.from(I),count,tris:I.length/3}
}
