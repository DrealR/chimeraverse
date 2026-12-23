// The canal's edge. A quay is laid by masons: straight from bend to bend, a level coping on top, stairs where it climbs, and a bridge that is a little arched.
//
// Rule: the outline of the pier's blocks is a string pulled tight between two limits, a third of a metre out and half a metre in. Where the string bends, the wall
//       bends, and nowhere else. Risers lean over the treads beside them until a stair of blocks is one slope. Nothing leaves the half metre.
// Mass: the coping (trim below): a stone for every length of wall, with a worn arris, none of them quite in line.
//
// The skin already knows walls that are not on the grid, its turning towers. A quay is told to it as one of those: a line in plan, and a place on that line for every point.
import {ALONG,nearest} from '../skin/plan.mjs'
import {TUBE} from '../skin/law.mjs'
const {floor,abs,min,max,hypot,round,sqrt}=Math,PIER=7,OUT=.21,IN=.238,LEAN=.44,RISE=.23,SIDE=-1 // every wall is walked with the land on the same hand, so out of the wall is always this side of the way
export function quay(M){
  const {X,Y,Z,S,ny,body,out,step,g}=M,{F,V,face,fcell,fdir,p,home,N,first,fan}=g,sides=[],up=(f,k)=>home[face[f*4+k]*3+1]>floor(fcell[f]/ny)
  for(let f=0;f<F;f++)if(M.kin[f]===PIER&&!M.room[f]&&fdir[f]!==2&&fdir[f]!==3)sides.push(f)
  // Points that stand over one another are one post of the outline.
  const root=new Map(),find=v=>{let r=v;while(root.get(r)!==r)r=root.get(r);root.set(v,r);return r},ends=f=>{const d=fdir[f],B=ALONG[d],l=[];for(let k=0;k<4;k++){const v=face[f*4+k],o=v*3,i=fcell[f],s=(home[o]-i%X)*B[0]+(home[o+2]-floor(i/X)%Z)*B[2];l.push([v,s,up(f,k)])}const lo=min(...l.map(e=>e[1])),w=(hi,top)=>l.find(e=>(e[1]>lo+.5)===hi&&e[2]===top)[0];return [w(false,false),w(false,true),w(true,false),w(true,true)]}
  const E=new Map();for(const f of sides){const e=ends(f);E.set(f,e);for(const v of e)if(!root.has(v))root.set(v,v);for(const [a,b] of [[0,1],[2,3]]){const r=find(e[a]),s=find(e[b]);if(r!==s)root.set(r,s)}}
  const posts=new Map(),post=v=>{const r=find(v);let c=posts.get(r);if(!c)posts.set(r,c={v:[],x:home[r*3],z:home[r*3+2],hx:home[r*3],hz:home[r*3+2],next:new Set(),last:new Set(),still:false,end:false,free:true,lim:1});return c}
  for(const v of root.keys())post(v).v.push(v)
  const stair=f=>{const i=fcell[f],o=i+step[fdir[f]]-ny;return i>=ny&&o>=0&&body[o]&&!body[i+ny]&&M.kin[M.slot(o,2)]===PIER}
  const risers=[];for(const f of sides){const e=E.get(f),a=post(e[0]),b=post(e[2]);a.next.add(b);b.last.add(a);if(stair(f)){risers.push(f);a.lim=b.lim=.4}}
  // A post stays where the grid has it when a house stands on it, when more than two walls meet there, and at a corner somebody meant: three blocks or more to either side.
  for(const c of posts.values()){if(c.next.size>1||c.last.size>1)c.still=c.end=true;for(const v of c.v)for(let e=first[v];e<first[v+1];e++){const h=fan[e];if(M.kin[h]!==PIER&&!M.room[h]&&fdir[h]!==2&&fdir[h]!==3){c.still=c.end=true;c.free=false}}
    if(!c.free){const v=c.v[c.v.length-1];c.x=p[v*3];c.z=p[v*3+2]}}
  const one=s=>s.size===1?[...s][0]:null,run=(c,way)=>{let n=0,a=c,dx=9,dz=9;for(;n<9;n++){const b=one(a[way]);if(!b||b===c)break;const x=b.hx-a.hx,z=b.hz-a.hz;if(dx<9&&(x!==dx||z!==dz))break;dx=x;dz=z;a=b}return [n,dx,dz]}
  for(const c of posts.values()){if(c.still)continue;const a=run(c,'next'),b=run(c,'last');if(!a[0]||!b[0]){c.still=true;c.end=!c.next.size||!c.last.size;continue}if(abs(a[1]*b[1]+a[2]*b[2])<.5&&a[0]>2&&b[0]>2)c.still=true}
  // Walls from end to end. One that closes on itself starts at a corner that stays, or anywhere.
  const walls=[],used=new Set(),follow=a=>{for(const b of a.next){const l=[a];let c=b;while(true){l.push(c);if(c===a||c.end||used.has(c))break;used.add(c);const n=one(c.next);if(!n)break;c=n}walls.push(l)}}
  for(const c of posts.values())if(c.end)follow(c)
  for(const c of posts.values())if(!c.end&&!used.has(c)){used.add(c);follow(c)}
  // ---- pull the string
  const seg=(c,b,x,z)=>{const ax=c.hx,az=c.hz,dx=b.hx-ax,dz=b.hz-az,t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),qx=ax+dx*t,qz=az+dz*t;return [qx,qz,hypot(x-qx,z-qz),dx,dz]}
  const tie=(c,a,b)=>{ // a: the post before, b: the one after. Seen from the water the wall runs from a to b, so land is on its right hand
    c.x=max(c.hx-.46,min(c.hx+.46,c.x));c.z=max(c.hz-.46,min(c.hz+.46,c.z));const s=seg(c,a,c.x,c.z),t=seg(c,b,c.x,c.z),q=s[2]<t[2]?s:t,back=q===s?-1:1;if(q[2]<1e-6)return
    const nx=-(q[4]*back),nz=q[3]*back,o=((c.x-q[0])*nx+(c.z-q[1])*nz)*SIDE>0?OUT:IN,k=o*c.lim;if(q[2]>k){c.x=q[0]+(c.x-q[0])*k/q[2];c.z=q[1]+(c.z-q[1])*k/q[2]}}
  const span=(a,b,c,d)=>{ // a bay one block wide, or a stub, is not to be drawn across: the middle of its end keeps the half metre too
    if((b.hx-a.hx)*(d.hx-c.hx)+(b.hz-a.hz)*(d.hz-c.hz)>-.5)return;const x=(b.x+c.x)/2,z=(b.z+c.z)/2;let q=seg(b,c,x,z);for(const [e,f] of [[a,b],[c,d]]){const s=seg(e,f,x,z);if(s[2]<q[2])q=s}if(q[2]<=.245)return;const k=1-.245/q[2],u=(q[0]-x)*k,w=(q[1]-z)*k,m=b.still?c.still?0:2:c.still?2:1;if(!b.still){b.x+=u*m;b.z+=w*m}if(!c.still){c.x+=u*m;c.z+=w*m}}
  for(const l of walls){const n=l.length,ring=l[0]===l[n-1]&&!l[0].still;if(l[0]===l[n-1]&&n<10)continue
    for(let r=0;r<260;r++)for(let j=ring?0:1;j<n-1;j++){const i=r&1?n-1-j-(ring?1:0):j,c=l[i];if(c.still)continue;const a=l[i?i-1:n-2],b=l[i+1],w=r<200?1.5:1;c.x+=((a.x+b.x)/2-c.x)*w;c.z+=((a.z+b.z)/2-c.z)*w;tie(c,a,b);span(a,c,b,l[i+2]??(ring?l[1]:b))}
    // Straight means straight: only the posts where the string really bends keep a say, the rest stand on the line between them.
    const bend=new Uint8Array(n);bend[0]=bend[n-1]=1;for(let i=1;i<n-1;i++)if(l[i].still)bend[i]=1
    const split=(a,b)=>{const A=l[a],B=l[b],dx=B.x-A.x,dz=B.z-A.z,L=hypot(dx,dz);let k=0,m=ring&&a===0&&b===n-1?-1:.035;for(let i=a+1;i<b;i++){const d=L<1e-6?hypot(l[i].x-A.x,l[i].z-A.z):abs((l[i].x-A.x)*dz-(l[i].z-A.z)*dx)/L;if(d>m){m=d;k=i}}if(k){bend[k]=1;split(a,k);split(k,b)}}
    let a=0;for(let i=1;i<n;i++)if(bend[i]){split(a,i);a=i}
    a=0;for(let i=1;i<n;i++){if(!bend[i])continue;const A=l[a],B=l[i],dx=B.x-A.x,dz=B.z-A.z,q=dx*dx+dz*dz||1;let was=0;for(let j=a+1;j<i;j++){const c=l[j],t=max(was,min(1,((c.x-A.x)*dx+(c.z-A.z)*dz)/q));was=t;c.x=A.x+dx*t;c.z=A.z+dz*t}a=i}}
  for(const c of posts.values())if(c.free)for(const v of c.v){p[v*3]=c.x;p[v*3+1]=home[v*3+1];p[v*3+2]=c.z}
  // A pavement is level, also in an alley between two houses. Its points stay on it, and those with nothing but pavement round them stay where they are.
  const level=new Set();for(let f=0;f<F;f++)if(M.kin[f]===PIER&&!M.room[f]&&fdir[f]===2)for(let k=0;k<4;k++)level.add(face[f*4+k])
  for(const v of level){let only=!root.has(v);for(let e=first[v];only&&e<first[v+1];e++)if(fdir[fan[e]]!==2)only=false;p[v*3+1]=home[v*3+1];if(only){p[v*3]=home[v*3];p[v*3+2]=home[v*3+2]}}
  // ---- tell the skin
  const T0=M.towers.length,lay0=M.lay;M.quay={walls:0,bends:0,longest:0,risers:risers.length};const owner=new Map()
  for(const l of walls){if(M.towers.length>=250)break;const P=[0];for(let i=1;i<l.length;i++)P.push(P[i-1]+hypot(l[i].x-l[i-1].x,l[i].z-l[i-1].z)*S);const L=P[P.length-1];if(L<.5||l[0]===l[l.length-1]&&l.length<10)continue
    const T={id:M.towers.length+1,quay:true,round:L,y0:0,n:1,B:0,size:[0],P,x:l.map(c=>c.x),z:l.map(c=>c.z)};M.towers.push(T);M.quay.walls++;M.quay.longest=max(M.quay.longest,L)
    for(let i=0;i<l.length;i++){const c=l[i];if(!owner.has(c))owner.set(c,[T.id,P[i],i,l]);if(i+1<l.length)(T.of??=new Map()).set(c,i)}}
  for(const [c,[id,u,i,l]] of owner){const n=l.length,ring=l[0]===l[n-1],a=l[i?i-1:ring?n-2:0],b=l[i+1]??(ring?l[1]:l[i]),w=(e,f)=>{const x=f.x-e.x,z=f.z-e.z,L=hypot(x,z);return L<1e-6?null:[-z/L*SIDE,x/L*SIDE]},s=w(a,c)??w(c,b),t=w(c,b)??s;let x=s[0]+t[0],z=s[1]+t[1];const q=hypot(x,z);if(q>.05){x/=q;z/=q}else[x,z]=s; // a wall that runs out to a point and straight back has two ways that cancel: it keeps the first
    c.way=[x,z,1/max(.62,x*s[0]+z*s[1])];if(s[0]*t[0]+s[1]*t[1]<.9995)M.quay.bends++
    if(!c.free)continue;for(const v of c.v){const o=v*3;p[o]=c.x;p[o+1]=home[o+1];p[o+2]=c.z;M.of[v]=id;M.cls[v]=1;M.set[v]=1;M.bend[v]=0;M.along[v]=u;M.way[o]=x;M.way[o+1]=0;M.way[o+2]=z}}
  M.lay=(T,y,x,z,inn,o,keep=null,upper=0,yy=y)=>{if(!T.quay)return lay0(T,y,x,z,inn,o,keep,upper,yy);const {P,x:A,z:B}=T,n=P.length;let i=0,t=0
    if(keep){const u=max(0,min(1,(keep[0]+.5+keep[1]/2)/4))*T.round;while(i<n-2&&P[i+1]<u)i++;t=(u-P[i])/(P[i+1]-P[i]||1)}
    else{let best=1e9;for(let j=0;j<n-1;j++){const dx=A[j+1]-A[j],dz=B[j+1]-B[j],s=max(0,min(1,((x-A[j])*dx+(z-B[j])*dz)/(dx*dx+dz*dz||1))),d=Math.pow((x-A[j]-dx*s),2)+Math.pow((z-B[j]-dz*s),2);if(d<best){best=d;i=j;t=s}}}
    const dx=A[i+1]-A[i],dz=B[i+1]-B[i],L=hypot(dx,dz)||1,f=(P[i]+(P[i+1]-P[i])*t)/T.round,k=min(3,floor(f*4));o[0]=A[i]+dx*t;o[1]=B[i]+dz*t;o[2]=-dz/L;o[3]=dx/L;o[4]=k;o[5]=(f*4-k-.5)*2;o[6]=f;o[7]=0;return o}
  const dirty=new Set();for(const f of sides){const e=E.get(f),a=owner.get(post(e[0])),b=owner.get(post(e[2]));if(a&&b&&a[0]===b[0]&&post(e[0]).free&&post(e[2]).free)M.turn[f]=a[0]}
  // ---- stairs: what was a riser and a tread becomes the slope through the middle of both
  const lean=new Map();for(const f of risers){const e=E.get(f),a=post(e[0]),b=post(e[2]);let x=-(b.z-a.z),z=b.x-a.x;const l=hypot(x,z);if(l<1e-6)continue;const D=[fdir[f]===0?1:fdir[f]===1?-1:0,fdir[f]===4?1:fdir[f]===5?-1:0],s=x*D[0]+z*D[1]<0?-1/l:1/l;x*=s;z*=s;for(let k=0;k<4;k++){const v=e[k],top=k&1,o=lean.get(v)??[0,0,0,0];o[top*2]+=x;o[top*2+1]+=z;lean.set(v,o)}}
  for(const [v,o] of lean){let x=0,z=0;for(const [a,b,s] of [[o[0],o[1],1],[o[2],o[3],-1]]){const l=hypot(a,b);if(l>.01){x+=a/l*s;z+=b/l*s}}p[v*3]+=x*LEAN;p[v*3+2]+=z*LEAN}
  // ---- the bridges: the deck humps a little, and what is under it is an arch
  const deck=new Uint8Array(ny);for(let k=0;k<ny;k++)if(body[k+2*ny]===30&&!body[k+ny])deck[k]=1
  const done=new Uint8Array(ny);M.quay.bridges=0;for(let k=0;k<ny;k++){if(!deck[k]||done[k])continue;const q=[k];done[k]=1;for(const j of q)for(const [ok,b] of [[j%X>0,j-1],[j%X<X-1,j+1],[j>=X,j-X],[j<ny-X,j+X]])if(ok&&deck[b]&&!done[b]){done[b]=1;q.push(b)}
    if(q.length<8)continue;let cx=0,cz=0,a=0,b=0,c=0;for(const j of q){cx+=j%X+.5;cz+=floor(j/X)+.5}cx/=q.length;cz/=q.length;for(const j of q){const u=j%X+.5-cx,w=floor(j/X)+.5-cz;a+=u*u;b+=u*w;c+=w*w}const t=.5*Math.atan2(2*b,a-c),ax=Math.cos(t),az=Math.sin(t);let L=0;for(const j of q)L=max(L,abs((j%X+.5-cx)*ax+(floor(j/X)+.5-cz)*az)+.4)
    M.quay.bridges++;const moved=new Set();for(const j of q)for(const d of [2,3]){const f=M.slot(j+2*ny,d);if(f>=0)for(let e=0;e<4;e++){const v=face[f*4+e];if(moved.has(v))continue;moved.add(v);let held=false;for(let h=first[v];h<first[v+1];h++){const c=fcell[fan[h]];if(floor(c/ny)!==2)held=true}if(held)continue;const s=((home[v*3]-cx)*ax+(home[v*3+2]-cz)*az)/L,h=max(0,1-s*s);p[v*3+1]=home[v*3+1]+(d===2?.10:RISE)*h}}}
  // ---- hold everything to the half metre, and say which way each square faces now
  const to=[0,0,0],solid=n=>body[n]!==0,air=n=>!body[n],lim=TUBE/S*.994,near=new Set(),touched=new Set([...root.keys()].filter(v=>post(v).free));for(const v of lean.keys())touched.add(v);for(const v of level)touched.add(v)
  for(let v=0;v<V;v++)if(p[v*3+1]!==home[v*3+1]&&home[v*3+1]<4){for(let e=first[v];e<first[v+1];e++)if(M.kin[fan[e]]===PIER){touched.add(v);break}}
  for(const v of touched){const o=v*3,d=nearest(M,p[o],p[o+1],p[o+2],solid,air,to);if(d>lim)for(let j=0;j<3;j++)p[o+j]=to[j]+(p[o+j]-to[j])*lim/d;for(let e=first[v];e<first[v+1];e++)near.add(fan[e])}
  for(const f of near){if(M.kin[f]!==PIER)continue;const a=face[f*4]*3,b=face[f*4+1]*3,c=face[f*4+2]*3,d=face[f*4+3]*3,ux=p[c]-p[a],uy=p[c+1]-p[a+1],uz=p[c+2]-p[a+2],vx=p[d]-p[b],vy=p[d+1]-p[b+1],vz=p[d+2]-p[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=hypot(x,y,z);if(l>1e-6){N[f*3]=x/l;N[f*3+1]=y/l;N[f*3+2]=z/l}}
  // ---- where a coping lies: on every wall with a pavement behind it, not on a stair
  const step_=new Set(risers);M.coping=new Map();for(const f of sides){const i=fcell[f],t=M.slot(i,2);if(step_.has(f)||t<0||M.room[t]||M.kin[t]!==PIER)continue;const e=E.get(f),a=post(e[0]),b=post(e[2]),x=p[e[3]*3]-p[e[1]*3],z=p[e[3]*3+2]-p[e[1]*3+2],l=hypot(x,z);if(l<.12)continue;const D=[fdir[f]===0?1:fdir[f]===1?-1:0,fdir[f]===4?1:fdir[f]===5?-1:0];let n=[-z/l,x/l];if(n[0]*D[0]+n[1]*D[1]<0)n=[-n[0],-n[1]]
    const mit=c=>{if(!c.way||c.next.size>1||c.last.size>1)return n;const s=c.way[0]*n[0]+c.way[1]*n[1];return s<.3?n:[c.way[0]/max(.62,s),c.way[1]/max(.62,s)]};M.coping.set(f,{a:e[1],b:e[3],n,m:mit(a),w:mit(b)})}
  return M
}
