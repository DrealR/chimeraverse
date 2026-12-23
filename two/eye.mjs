// One lens for two people.
//
// Rule: it stands over the water and looks at the city, always the same way, so left on the stick is left on the glass for both.
//       It keeps every person inside the picture at every moment. It moves out fast and comes in slowly.
//       It never stands nearer than NEAR. Nearer, a fast flight sweeps the windows, lamps and sparks past the glass quickly enough to flash.
// How: whoever has to be seen lies between four planes through the lens. The nearest place where they all do is worked out exactly.
//       The lens glides toward that place with room to spare, and is held to it with a little less room, so it can never be late.
import {opening} from '../fight/voyage.mjs'
const {sin,cos,tan,exp,min,max,hypot,PI}=Math,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],clamp=(v,a,b)=>max(a,min(b,v))
export const YAW=PI,TILT=-.30,NEAR=55,EASY=.72,SLACK=.35,HARD=.93,OVER=.46,ROOF=.70,FAR=150
const soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
export function makeEye(){
  let at=null,tilt=TILT,shut=0,wide=0
  const basis=()=>{const f=[sin(YAW)*cos(tilt),sin(tilt),-cos(YAW)*cos(tilt)],r=[cos(YAW),0,sin(YAW)];return {f,r,u:[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]}}
  // Where the lens has to stand for all of them to be within m of the edge, and within o of the top, where the bars are.
  function fit(ps,B,tx,ty,m,o){let a=1e9,b=-1e9,c=1e9,d=-1e9,n=1e9;for(const p of ps){const x=dot(p,B.r),y=dot(p,B.u),z=dot(p,B.f);a=min(a,x+tx*m*z);b=max(b,x-tx*m*z);c=min(c,y+ty*m*z);d=max(d,y-ty*o*z);n=min(n,z)}return {x:(a+b)/2,y:z=>(c+d+ty*(o-m)*z)/2,z:min((a-b)/(2*tx*m),(c-d)/(ty*(m+o))),a,b,c,d,n}}
  return {
    cut(){at=null},get tilt(){return tilt},
    look(must,nice,dt,{aspect=16/9,solid=null,kick=0,near=NEAR}={}){
      const {fov,tx,ty}=opening(.15,aspect,kick)
      // A wall between them and the lens: it climbs until it can look over.
      if(solid&&at&&must.length){const B=basis(),e=world(at,B),c=[0,1,2].map(k=>must.reduce((n,p)=>n+p[k],0)/must.length);let n=0;for(let i=0;i<14;i++){const t=(i+.5)/14;if(solid([e[0]+(c[0]-e[0])*t,e[1]+(c[1]-e[1])*t,e[2]+(c[2]-e[2])*t]))n++}shut+=(min(1,n/3)-shut)*(1-exp(-dt*(n?3.5:.8)))}else shut*=exp(-dt)
      const goal=TILT-.42*soft(shut);tilt+=(goal-tilt)*(1-exp(-dt*3))
      const B=basis(),mid=[0,1,2].map(k=>must.reduce((n,p)=>n+p[k],0)/max(1,must.length))
      // The others count the more the nearer they are to somebody who has to be seen.
      const all=[...must];for(const p of nice){let l=1e9;for(const q of must)l=min(l,hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));const k=1-soft((l-55)/60);if(k>0)all.push(mid.map((v,i)=>v+(p[i]-v)*k))}
      const g=fit(all,B,tx,ty,EASY,OVER);g.z=max(min(g.z,g.n-near),dot(mid,B.f)-FAR)
      if(!at)at=[g.x,g.y(g.z),g.z]
      else{ // It moves only as far as it must, so the city behind them stands still to be read: out at once, in only when there is much room to spare.
        const deep=dot(mid,B.f)-at[2],spare=g.z-at[2]-deep*SLACK,z=g.z<at[2]?at[2]+(g.z-at[2])*(1-exp(-dt*6)):spare>0?at[2]+spare*(1-exp(-dt*1.5)):at[2],w=tx*EASY*z
        const near=(v,lo,hi,mean)=>{const goal=lo>hi?(lo+hi)/2:clamp(v+(mean-v)*(1-exp(-dt*.25)),lo,hi);return v+(goal-v)*(1-exp(-dt*7))}
        at=[near(at[0],g.b+w,g.a-w,g.x),near(at[1],g.d+ty*OVER*z,g.c-ty*EASY*z,g.y(z)),z]}
      // Whatever else it wants, nobody who has to be seen is ever outside.
      const h=fit(must,B,tx,ty,HARD,ROOF);at[2]=min(at[2],h.z,h.n-near*.55);at[0]=clamp(at[0],h.b+tx*HARD*at[2],h.a-tx*HARD*at[2]);at[1]=clamp(at[1],h.d+ty*ROOF*at[2],h.c-ty*HARD*at[2])
      const eye=world(at,B);if(eye[1]<1.4){eye[1]=1.4}
      return {eye,f:B.f,r:B.r,fov,tx,ty,dist:dot(mid,B.f)-at[2]}
    }}
  function world(a,B){return [0,1,2].map(k=>B.r[k]*a[0]+B.u[k]*a[1]+B.f[k]*a[2])}
}
