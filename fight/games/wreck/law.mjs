// A machine that falls comes apart where it was hit, and its pieces keep the momentum of the blow.
// Nothing is simulated from picture to picture: every piece knows its whole way from the first moment, so a slow picture,
// a second camera and a replay all show the same wreck.
const {abs,exp,log,min,max,sin,cos,hypot,cbrt,PI}=Math
export const G=22,BOUNCE=.34,RUB=.55,SPREAD=8,LONE=.42
export function lot(a,b,c=0){let h=Math.imul(a+1,374761393)^Math.imul(b+1,668265263)^Math.imul(c+1,1103515245);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,374761393);return((h^h>>>15)>>>0)/4294967296}
const unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)}
/** Turn v by the quaternion q. */
export const turn=(q,v)=>{const [x,y,z,w]=q,a=y*v[2]-z*v[1]+w*v[0],b=z*v[0]-x*v[2]+w*v[1],c=x*v[1]-y*v[0]+w*v[2];return [v[0]+2*(y*c-z*b),v[1]+2*(z*a-x*c),v[2]+2*(x*b-y*a)]}
/** Which big piece a part belongs to, read from where it sits on the standing machine. Works for any body, also one nobody has drawn yet. */
export function boxOf(own){const b={lo:Infinity,hi:-Infinity,l:Infinity,r:-Infinity};for(const c of own)if(c){b.lo=min(b.lo,c[1]);b.hi=max(b.hi,c[1]);b.l=min(b.l,c[0]);b.r=max(b.r,c[0])}b.mid=(b.l+b.r)/2;b.half=max(.01,(b.r-b.l)/2);b.high=max(.01,b.hi-b.lo);return b}
export function limbOf(c,b){const h=(c[1]-b.lo)/b.high,x=(c[0]-b.mid)/b.half,side=x<0?'L':'R';return h<.42?'leg'+side:abs(x)>.5?'arm'+side:h>.82?'head':'trunk'}
const fallen=(y,v,k,t)=>y+(v+G/k)*(1-exp(-k*t))/k-G*t/k
/** When a piece thrown from y with upward speed v comes down to `to`. */
export function lands(y,v,k,to){
 let a=v>0?log(1+k*v/G)/k:0,b=a+.25,n=0;if(y<=to&&v<=0)return 0
 while(fallen(y,v,k,b)>to&&n++<60)b=a+(b-a)*1.7
 for(let i=0;i<34;i++){const m=(a+b)/2;if(fallen(y,v,k,m)>to)a=m;else b=m}
 return a
}
/** own: where each part sits on the machine itself. at: where it is in the world, measured from the machine's own spot. Both may hold null for a part with no metal on it. */
export function breakUp({id,own,at,v=[0,0,0],way=[0,0,1],hard=0,floor=()=>0,lone=LONE,clusters=null}){
 const box=boxOf(own),pieces=[],named={},of=new Int16Array(own.length).fill(-1);let all=0
 own.forEach((c,j)=>{if(!c)return
  const name=clusters?.[j]??limbOf(c,box),alone=clusters?clusters[j]==null:lot(id,j)<lone;let p=alone?null:named[name]
  if(!p){p={k:pieces.length,n:0,c:[0,0,0],name,alone};pieces.push(p);if(!alone)named[name]=p}
  for(let a=0;a<3;a++)p.c[a]+=at[j][a];p.n++;all++;of[j]=p.k})
 const mid=[0,0,0],mean=[0,0,0],W=unit(way),bang=min(1,max(0,hard))
 for(const p of pieces){for(let a=0;a<3;a++){mid[a]+=p.c[a]/all;p.c[a]/=p.n}}
 const struck=mid.map((x,a)=>x-W[a]*1.4)
 for(const p of pieces){const r=a=>lot(id,p.k,a),out=unit(p.c.map((x,a)=>x-mid[a]+(r(a+1)-.5)*1.6)),s=SPREAD*(.6+.8*r(4))/Math.pow(p.n,(1/6)),near=exp(-(Math.pow((p.c[0]-struck[0]),2)+Math.pow((p.c[1]-struck[1]),2)+Math.pow((p.c[2]-struck[2]),2))/5)
  p.u=out.map((x,a)=>x*s+W[a]*near*(4+14*bang)+(a===1?1.3+3*r(5):0));for(let a=0;a<3;a++)mean[a]+=p.u[a]*p.n/all}
 let still=0
 for(const p of pieces){const r=a=>lot(id,p.k,a+10),size=p.alone?.14:.42
  p.u=p.u.map((x,a)=>v[a]+x-mean[a])
  // Air takes more from what is light and from what is fast: small plates fall behind, the trunk flies on.
  p.drag=.22+.7/cbrt(p.n)+hypot(...p.u)/110
  p.axis=unit([r(1)-.5,r(2)-.5,r(3)-.5]);p.rate=(p.alone?13:4.6)*(.5+r(4))*(r(5)<.5?-1:1)
  let q={t:0,x:[...p.c],v:[...p.u],a:0,r:1},under=floor(q.x[0],q.x[1],q.x[2]);p.legs=[q]
  while(p.legs.length<6){
   const k=p.drag,to=h=>h+min(size,max(.02,q.x[1]-h));let t=lands(q.x[1],q.v[1],k,to(under)),there=a=>q.x[a]+q.v[a]*(1-exp(-k*t))/k
   const low=floor(there(0),q.x[1]+.6,there(2));if(low<=q.x[1]&&low!==under){under=low;t=lands(q.x[1],q.v[1],k,to(under))}
   const slow=exp(-k*t),up=-((q.v[1]+G/k)*slow-G/k)*BOUNCE,next={t:q.t+t,x:[there(0),to(under),there(2)],v:[q.v[0]*slow*RUB,up,q.v[2]*slow*RUB],a:q.a+p.rate*q.r*t,r:q.r*.45}
   if(up<1.5||p.legs.length===5){next.v=[0,0,0];next.r=0;next.rest=true;p.legs.push(next);break}
   p.legs.push(next);q=next}
  still=max(still,p.legs.at(-1).t)}
 return {id,pieces,named,of,box,mid,all,still}
}
/** Where one piece is t seconds after the fall: its middle and how far it has turned. */
export function stateOf(p,t){let i=p.legs.length-1;while(i&&p.legs[i].t>t)i--
 const l=p.legs[i],lift=p.restLift?p.restLift*Math.pow(min(1,max(0,t)/max(.01,p.legs[1].t)),2):0
 if(l.rest)return {x:lift?[l.x[0],l.x[1]+lift,l.x[2]]:l.x,a:l.a}
 const u=max(0,t-l.t),k=p.drag,g=(1-exp(-k*u))/k
 return {x:[l.x[0]+l.v[0]*g,fallen(l.x[1],l.v[1],k,u)+lift,l.x[2]+l.v[2]*g],a:l.a+p.rate*l.r*u}
}
/** What the armour worn over a machine does: each plate goes with the limb it was on. */
export const wornOn=(w,own)=>Int16Array.from(own,c=>c?(w.named[limbOf(c,w.box)]??w.pieces[0]).k:-1)
/** Eight numbers for each part: the turn, then the way it went. Before the first moment every part is exactly where it was. */
export function poseInto(w,t,of,out){
 const row=w.row??=new Float32Array(w.pieces.length*7)
 for(const p of w.pieces){const s=stateOf(p,t),h=s.a/2,n=sin(h),q=[p.axis[0]*n,p.axis[1]*n,p.axis[2]*n,cos(h)],c=turn(q,p.c),o=p.k*7;row[o]=q[0];row[o+1]=q[1];row[o+2]=q[2];row[o+3]=q[3];row[o+4]=s.x[0]-c[0];row[o+5]=s.x[1]-c[1];row[o+6]=s.x[2]-c[2]}
 for(let j=0;j<of.length;j++){const e=j*8,k=of[j];if(k<0){out[e]=out[e+1]=out[e+2]=out[e+4]=out[e+5]=out[e+6]=out[e+7]=0;out[e+3]=1;continue}for(let a=0;a<7;a++)out[e+a]=row[k*7+a]}
 return out
}
