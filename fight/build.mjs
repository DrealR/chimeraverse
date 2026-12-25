import {keep as keep_} from './kept.mjs'
// Shapes in metres, poured into a grid of blocks. y=0 is the water.
import {makeGrid} from './law.mjs'
import {bricks} from './trace.mjs'
const {floor,max,min,abs,sqrt,cos,sin,PI,hypot,atan2,cosh}=Math
export function dice(seed){let a=seed>>>0;return keep_(()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},()=>({set:[seed,a],held:[]}),v_=>{[seed,a]=v_})}
export function hash(x,z,s=0){let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
const fade=t=>t*t*(3-2*t)
export function noise(x,z,s=0){const i=floor(x),j=floor(z),u=fade(x-i),v=fade(z-j),a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export function hills(x,z,s=0,n=5){let v=0,a=.5,f=1;for(let k=0;k<n;k++){v+=a*noise(x*f,z*f,s+k);a*=.5;f*=2.03}return v}
export function yard({X,Y,Z,cell,x0,z0}){
  const g=makeGrid(X,Y,Z,cell,true);g.x0=x0;g.y0=0;g.z0=z0
  const {cells}=g,ix=v=>floor((v-x0)/cell),iy=v=>floor(v/cell),iz=v=>floor((v-z0)/cell)
  const put=(i,j,k,p)=>{if(p!==null&&i>=0&&j>=0&&k>=0&&i<X&&j<Y&&k<Z)cells[i+X*(k+Z*j)]=p}
  // fn(x,y,z) returns a paint, 0 to carve, or null to leave alone.
  function fill(a,b,c,d,e,f,fn){
    const i0=max(0,ix(a)),i1=min(X-1,ix(b)),j0=max(0,iy(c)),j1=min(Y-1,iy(d)),k0=max(0,iz(e)),k1=min(Z-1,iz(f))
    if(typeof fn==='number'){for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++)cells[i+X*(k+Z*j)]=fn;return}
    for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++)put(i,j,k,fn(x0+(i+.5)*cell,(j+.5)*cell,z0+(k+.5)*cell))
  }
  const ball=(x,y,z,r,p,squash=1)=>fill(x-r,x+r,y-r*squash,y+r*squash,z-r,z+r,(a,b,c)=>Math.pow((a-x),2)+Math.pow(((b-y)/squash),2)+Math.pow((c-z),2)<=r*r?typeof p==='function'?p(a,b,c):p:null)
  // A turned shape: r(h) is the outer radius at height h above the foot.
  function lathe(x,y,z,h,r,p,wall=1e9){
    let R=0;for(let i=0;i<=40;i++)R=max(R,r(h*i/40))
    fill(x-R,x+R,y,y+h,z-R,z+R,(a,b,c)=>{const d=hypot(a-x,c-z),q=r(b-y);return d<=q&&d>q-wall?typeof p==='function'?p(a,b,c,d,atan2(c-z,a-x),b-y,q):p:null})
  }
  function line(a,b,r,p){
    const n=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/(cell*.7)))
    for(let i=0;i<=n;i++){const t=i/n;dot(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,r,p,t)}
  }
  function dot(x,y,z,r,p,t=0){if(r<=cell*.75)put(ix(x),iy(y),iz(z),typeof p==='function'?p(x,y,z,t):p);else ball(x,y,z,r,typeof p==='function'?(a,b,c)=>p(a,b,c,t):p)}
  function curve(fn,n,r,p){for(let i=0;i<=n;i++){const q=fn(i/n);dot(q[0],q[1],q[2],typeof r==='function'?r(i/n):r,p,i/n)}}
  // A cord hangs in the shape cosh gives it: gravity's own curve.
  function cord(a,b,sag,r,p,each=0,hang=null){
    const L=hypot(b[0]-a[0],b[2]-a[2]),k=sag*8/(L*L),A=1/k,low=A*(cosh(L/2/A)-1),n=Math.ceil(L/(cell*.6))
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-(low-A*(cosh((t-.5)*L/A)-1)),a[2]+(b[2]-a[2])*t]
    curve(at,n,r,p)
    if(hang)for(let i=1;i<each;i++)hang(...at(i/each),i)
  }
  // A thin upright slab, turned by yaw, leaning by roll. fn(u,v) in metres.
  function pane(x,y,z,w,h,yaw,roll,thick,fn){
    const c=cos(yaw),s=sin(yaw),q=cos(roll),o=sin(roll),R=hypot(w,h)/2+thick
    fill(x-R,x+R,y-R,y+R,z-R,z+R,(a,b,d)=>{
      const X=a-x,Y=b-y,Z=d-z,U=X*c+Z*s,W=-X*s+Z*c,u=U*q+Y*o,v=-U*o+Y*q
      return abs(W)<=thick/2&&abs(u)<=w/2&&abs(v)<=h/2?fn(u,v):null
    })
  }
  const done=()=>{g.bricks=bricks(g);return g}
  return {g,fill,ball,lathe,line,curve,cord,pane,dot,done}
}
