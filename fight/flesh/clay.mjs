// Shapes as distances in metres, and the net that is drawn tight over them.
// Rule: a body is a short list of muscles and bones; every point of the skin is where their distance is zero.
// Mass: the net is only fine where the eye rests, because its grid lines may sit closer together there.
const {hypot,abs,min,max,sqrt,floor,ceil}=Math
export const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// Law: two soft bodies pressed together share a fillet no wider than k, and never lose volume.
export const join=(a,b,k)=>{const h=max(0,k-abs(a-b));return min(a,b)-h*h/(4*k)}
export const meet=(a,b,k)=>-join(-a,-b,k)
// One muscle: a line from a to b, thick r0 and r1 at its ends and `belly` more in the middle. `flat` squeezes it along x, y or z.
export const muscle=(a,b,r0,r1,belly=0,k=.05,flat=null,carve=false)=>{const d=b.map((v,i)=>v-a[i]),l=d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1e-9,f=flat??[1,1,1],c=a.map((v,i)=>(v+b[i])/2),R=max(r0,r1)+belly;return {round:false,a,d,l,r0,r1,belly,k,f,c,R:hypot(...d)/2+R/min(...f),carve}}
export const ball=(c,r,k=.05,carve=false)=>{const R=Array.isArray(r)?r:[r,r,r];return {round:true,a:c,d:[0,0,0],l:1,r0:R[0],r1:R[1],belly:R[2],k,f:[1,1,1],c,R:max(...R),carve}}
export function near(p,x,y,z){
  let u=x-p.a[0],v=y-p.a[1],w=z-p.a[2]
  if(p.round){const a=u/p.r0,b=v/p.r1,c=w/p.belly,k0=sqrt(a*a+b*b+c*c),e=a/p.r0,f=b/p.r1,g=c/p.belly,k1=sqrt(e*e+f*f+g*g);return k1>1e-9?k0*(k0-1)/k1:-min(p.r0,p.r1,p.belly)}
  const t=max(0,min(1,(u*p.d[0]+v*p.d[1]+w*p.d[2])/p.l));u=(u-p.d[0]*t)*p.f[0];v=(v-p.d[1]*t)*p.f[1];w=(w-p.d[2]*t)*p.f[2]
  return sqrt(u*u+v*v+w*w)-p.r0-(p.r1-p.r0)*t-p.belly*4*t*(1-t)
}
// The whole list as one distance. Far things are passed over by the ball that holds them, so the answer is the same and cheaper.
export function clay(list){
  const add=list.filter(p=>!p.carve),cut=list.filter(p=>p.carve),n=add.length,m=cut.length
  return (x,y,z)=>{
    let d=1e9;for(let i=0;i<n;i++){const p=add[i],u=x-p.c[0],v=y-p.c[1],w=z-p.c[2],far=sqrt(u*u+v*v+w*w)-p.R;if(far>d+p.k)continue;d=d>1e8?near(p,x,y,z):join(d,near(p,x,y,z),p.k)}
    for(let i=0;i<m;i++){const p=cut[i],u=x-p.c[0],v=y-p.c[1],w=z-p.c[2];if(sqrt(u*u+v*v+w*w)-p.R>p.k-d&&d>-p.k*4&&sqrt(u*u+v*v+w*w)-p.R>p.k)continue;d=meet(d,-near(p,x,y,z),p.k)}
    return d
  }
}
// Grid lines from a to b, `fine` apart inside [lo,hi] and `coarse` apart away from it.
export function lines(a,b,fine,coarse=fine,lo=a,hi=b,ease=.12){const o=[a];let x=a;while(x<b){const out=max(0,lo-x,x-hi),s=fine+(coarse-fine)*min(1,out/ease);x+=s;o.push(x)}return Float64Array.from(o)}
const EPS=[1,-1,-1,-1,-1,1,-1,1,-1,1,1,1]
export function slope(d,x,y,z,e,out){let a=0,b=0,c=0;for(let k=0;k<12;k+=3){const v=d(x+EPS[k]*e,y+EPS[k+1]*e,z+EPS[k+2]*e);a+=EPS[k]*v;b+=EPS[k+1]*v;c+=EPS[k+2]*v}out[0]=a/(4*e);out[1]=b/(4*e);out[2]=c/(4*e);return out}
// Surface nets (S. Gibson, 1998): one point in every cell the skin passes through, then each point is let fall onto the skin itself.
// `steep` is how fast d may change along a metre; a coarse look skips the empty blocks.
export function net(d,xs,ys,zs,{steep=2.2,fall=3}={}){
  const X=xs.length,Y=ys.length,Z=zs.length,at=(i,j,k)=>i+X*(j+Y*k),val=new Float32Array(X*Y*Z).fill(NaN),B=4,todo=[]
  for(let k=0;k<Z-1;k+=B)for(let j=0;j<Y-1;j+=B)for(let i=0;i<X-1;i+=B){const i1=min(X-1,i+B),j1=min(Y-1,j+B),k1=min(Z-1,k+B),a=xs[i1]-xs[i],b=ys[j1]-ys[j],c=zs[k1]-zs[k],R=sqrt(a*a+b*b+c*c)/2
    if(abs(d((xs[i]+xs[i1])/2,(ys[j]+ys[j1])/2,(zs[k]+zs[k1])/2))>R*steep)continue;todo.push([i,j,k,i1,j1,k1])
    for(let w=k;w<=k1;w++)for(let v=j;v<=j1;v++)for(let u=i;u<=i1;u++){const q=at(u,v,w);if(val[q]!==val[q])val[q]=d(xs[u],ys[v],zs[w])}}
  const cell=new Int32Array(X*Y*Z).fill(-1),P=[],size=[],edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],V=new Float64Array(8)
  for(const [i0,j0,k0,i1,j1,k1] of todo)for(let k=k0;k<k1;k++)for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
    let mask=0;for(let c=0;c<8;c++){const v=val[at(i+(c&1),j+(c>>1&1),k+(c>>2))];V[c]=v;if(v<0)mask|=1<<c}if(!mask||mask===255)continue
    let x=0,y=0,z=0,n=0;for(const [a,b] of edges){if((V[a]<0)===(V[b]<0))continue;const t=V[a]/(V[a]-V[b]),u=(a&1)+((b&1)-(a&1))*t,v=(a>>1&1)+((b>>1&1)-(a>>1&1))*t,w=(a>>2)+((b>>2)-(a>>2))*t;x+=u;y+=v;z+=w;n++}
    x/=n;y/=n;z/=n;cell[at(i,j,k)]=P.length/3;P.push(xs[i]+(xs[i+1]-xs[i])*x,ys[j]+(ys[j+1]-ys[j])*y,zs[k]+(zs[k+1]-zs[k])*z);size.push(min(xs[i+1]-xs[i],ys[j+1]-ys[j],zs[k+1]-zs[k]))}
  const pos=Float64Array.from(P),count=size.length,nor=new Float64Array(count*3),g=[0,0,0]
  for(let v=0;v<count;v++){const s=size[v],o=v*3;let x=pos[o],y=pos[o+1],z=pos[o+2],moved=0
    for(let r=0;r<fall;r++){const h=d(x,y,z);slope(d,x,y,z,s*.3,g);const l=g[0]*g[0]+g[1]*g[1]+g[2]*g[2];if(l<1e-6)break;let t=h/l,q=abs(t)*sqrt(l);const room=s*.9-moved;if(q>room){t*=room/q;q=room}x-=g[0]*t;y-=g[1]*t;z-=g[2]*t;moved+=q;if(abs(h)<1e-5||room<=0)break}
    pos[o]=x;pos[o+1]=y;pos[o+2]=z;slope(d,x,y,z,s*.45,g);const l=hypot(...g)||1;nor[o]=g[0]/l;nor[o+1]=g[1]/l;nor[o+2]=g[2]/l}
  const index=[],far=(a,b)=>Math.pow((pos[a*3]-pos[b*3]),2)+Math.pow((pos[a*3+1]-pos[b*3+1]),2)+Math.pow((pos[a*3+2]-pos[b*3+2]),2)
  const quad=(a,b,c,e,turn)=>{if(a<0||b<0||c<0||e<0)return;if(turn)[b,e]=[e,b];if(far(a,c)<=far(b,e))index.push(a,b,c,a,c,e);else index.push(a,b,e,b,c,e)}
  const seen=new Uint8Array(X*Y*Z)
  for(const [i0,j0,k0,i1,j1,k1] of todo)for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=at(i,j,k);if(seen[q])continue;seen[q]=1;const a=val[q]<0
    if(i<X-1&&j&&k){const b=val[at(i+1,j,k)];if(b===b&&a!==b<0)quad(cell[at(i,j-1,k-1)],cell[at(i,j,k-1)],cell[at(i,j,k)],cell[at(i,j-1,k)],!a)}
    if(j<Y-1&&i&&k){const b=val[at(i,j+1,k)];if(b===b&&a!==b<0)quad(cell[at(i-1,j,k-1)],cell[at(i-1,j,k)],cell[at(i,j,k)],cell[at(i,j,k-1)],!a)}
    if(k<Z-1&&i&&j){const b=val[at(i,j,k+1)];if(b===b&&a!==b<0)quad(cell[at(i-1,j-1,k)],cell[at(i,j-1,k)],cell[at(i,j,k)],cell[at(i-1,j,k)],!a)}}
  return {pos,nor,size,index:Uint32Array.from(index),count}
}
// A thin plate is one skin, cut where `edge` is zero (above zero there is plate), with a rounded rim that turns down `deep` metres.
// Rule: a wall thinner than a grid cell falls through the grid; a cut skin cannot. Corners near the outline are drawn onto it first, so no sliver is left.
// Rule: between a lip's foot and its crest every corner is drawn level onto the middle line, so the shade runs along the lip and never steps. A scrap smaller than a sixteenth of its plate is not forged.
export function plate(top,edge,xs,ys,zs,{steep=3,deep=.02,rows=3,lift=null,bead=.007,weld=.0012,ramps=[]}={}){
  const n=net(top,xs,ys,zs,{steep}),P=[],N=[],E=[],g=[0,0,0],h=[0,0,0],index=[],down=(q,k=3)=>{for(let r=0;r<k;r++){const d=top(...q);slope(top,...q,.004,g);const l=Math.pow(g[0],2)+Math.pow(g[1],2)+Math.pow(g[2],2)||1;for(let j=0;j<3;j++)q[j]-=g[j]*d/l}return q}
  const add=(q,e,m=null)=>{if(!m){let to=0;for(const [lo,hi] of ramps)if(abs(q[1]-lo)<.0031)to=-.008;else if(abs(q[1]-hi)<.0031)to=.008;if(to)slope(top,q[0],q[1]+to,q[2],.005,g);else slope(top,...q,.008,g);const l=hypot(...g)||1;m=[g[0]/l,g[1]/l,g[2]/l]}P.push(...q);N.push(...m);E.push(e);return E.length-1},at=v=>[P[v*3],P[v*3+1],P[v*3+2]],up=v=>[N[v*3],N[v*3+1],N[v*3+2]]
  const level=(q,s)=>{for(const [lo,hi] of ramps)if(q[1]>lo+.003&&q[1]<hi-.003){const y=(lo+hi)/2,o=[q[0],y,q[2]];for(let r=0;r<6;r++){const d=top(...o);slope(top,...o,.003,g);const l=Math.pow(g[0],2)+Math.pow(g[2],2);if(l<.05)return q;o[0]-=g[0]*d/l;o[2]-=g[2]*d/l}return hypot(o[0]-q[0],o[2]-q[2])<s*1.6&&abs(top(...o))<.0006?o:q}return q}
  for(let v=0;v<n.count;v++){let q=[n.pos[v*3],n.pos[v*3+1],n.pos[v*3+2]],e=edge(...q);const s=n.size[v];if(e>s*.4){const o=level(q,max(s,.02));if(edge(...o)>s*.4){q=o;e=edge(...q)}}if(abs(e)<s*.36){const o=[...q];for(let r=0;r<5&&abs(e)>2e-4;r++){slope(edge,...q,.003,h);const m=[n.nor[v*3],n.nor[v*3+1],n.nor[v*3+2]],a=h[0]*m[0]+h[1]*m[1]+h[2]*m[2],t=h.map((x,k)=>x-m[k]*a),l=Math.pow(t[0],2)+Math.pow(t[1],2)+Math.pow(t[2],2);if(l<.02)break;q=down(q.map((x,k)=>x-t[k]*e/l*.95),1);e=edge(...q)}if(abs(e)<1.5e-3&&hypot(q[0]-o[0],q[1]-o[1],q[2]-o[2])<s*.75)e=0;else{q=o;e=edge(...q)}}add(q,e)}
  const cuts=new Map(),cut=(u,v)=>{const k=u<v?u*Math.pow(2,24)+v:v*Math.pow(2,24)+u;if(cuts.has(k))return cuts.get(k);const a=at(u),b=at(v),mid=t=>down(a.map((x,j)=>x+(b[j]-x)*t),2);let lo=0,hi=1;for(let r=0;r<9;r++){const t=(lo+hi)/2;if(edge(...mid(t))>0===E[u]>0)lo=t;else hi=t}const c=add(mid((lo+hi)/2),0);cuts.set(k,c);return c}
  for(let k=0;k<n.index.length;k+=3){const t=[n.index[k],n.index[k+1],n.index[k+2]],o=[];if(t.every(v=>E[v]<=0)){if(t.some(v=>E[v]<0)||edge(...[0,1,2].map(j=>(P[t[0]*3+j]+P[t[1]*3+j]+P[t[2]*3+j])/3))<=0)continue}for(let j=0;j<3;j++){const u=t[j],v=t[(j+1)%3];if(E[u]>=0)o.push(u);if(E[u]*E[v]<0)o.push(cut(u,v))}for(let j=1;j<o.length-1;j++)index.push(o[0],o[j],o[j+1])}
  // corners that fell on the same spot become one, and a triangle with no area, or two back to back, goes
  {const spot=new Map(),same=new Int32Array(E.length),q=v=>P.slice(v*3,v*3+3).map(x=>Math.round(x/weld));for(let v=0;v<E.length;v++){const c=q(v);let f=-1;for(let a=-1;a<2&&f<0;a++)for(let b=-1;b<2&&f<0;b++)for(let d=-1;d<2&&f<0;d++)for(const u of spot.get((c[0]+a)+','+(c[1]+b)+','+(c[2]+d))??[])if(hypot(P[u*3]-P[v*3],P[u*3+1]-P[v*3+1],P[u*3+2]-P[v*3+2])<weld){f=u;break}same[v]=f<0?v:f;if(f<0){const k=c.join();spot.has(k)?spot.get(k).push(v):spot.set(k,[v])}}
    // Law: an edge crossed twice the same way is a fold; its two ends become one corner.
    let live,folded=true;for(let r=0;r<6&&folded;r++){live=new Map();folded=false;for(let k=0;k<index.length;k+=3){const t=[same[index[k]],same[index[k+1]],same[index[k+2]]];if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;const m=t.indexOf(min(...t)),r=[t[m],t[(m+1)%3],t[(m+2)%3]],back=[r[0],r[2],r[1]].join();if(live.has(back))live.delete(back);else live.set(r.join(),r)}
      const once=new Set();for(const t of live.values())for(let j=0;j<3&&!folded;j++){const a=t[j],b=t[(j+1)%3],k=a*Math.pow(2,24)+b;if(once.has(k)){folded=true;const lo=min(a,b),hi=max(a,b);for(let v=0;v<same.length;v++)if(same[v]===hi)same[v]=lo}once.add(k)}}
    const all=[...live.values()],home=Int32Array.from(all,(_,v)=>v),find=v=>{while(home[v]!==v)v=home[v]=home[home[v]];return v},area=new Map(),side=new Map();all.forEach((r,t)=>{for(let j=0;j<3;j++){const a=r[j],b=r[(j+1)%3],k=a<b?a*Math.pow(2,24)+b:b*Math.pow(2,24)+a;if(side.has(k))home[find(t)]=find(side.get(k));else side.set(k,t)}})
    all.forEach(([a,b,c],t)=>{const p=at(a),u=at(b).map((x,j)=>x-p[j]),w=at(c).map((x,j)=>x-p[j]),r=find(t);area.set(r,(area.get(r)??0)+hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]))})
    const least=max(...area.values())/16;index.length=0;all.forEach((r,t)=>{if(area.get(find(t))>least)index.push(...r)})}
  if(lift)for(let v=0;v<E.length;v++)P.splice(v*3,3,...lift(at(v),.0065))
  // where two outlines touch at one corner, each side gets a corner of its own, so each has its own rim
  {const fan=new Map(),outs=new Map(),dir=new Set();for(let k=0;k<index.length;k+=3)for(let j=0;j<3;j++)dir.add(index[k+j]*Math.pow(2,24)+index[k+(j+1)%3]);for(const k of dir){const u=floor(k/Math.pow(2,24)),v=k%Math.pow(2,24);if(!dir.has(v*Math.pow(2,24)+u))outs.set(u,(outs.get(u)??0)+1)}
    for(let k=0;k<index.length;k++)if(outs.get(index[k])>1){const w=index[k];fan.has(w)?fan.get(w).push(k):fan.set(w,[k])}
    for(const [w,at_] of fan){let left=at_.map(k=>{const o=k-k%3,j=k%3;return {k,a:index[o+(j+1)%3],b:index[o+(j+2)%3]}}),first=true;while(left.length){const mine=[left.shift()];for(let i=0;i<mine.length;i++)left=left.filter(t=>{if(t.a===mine[i].b||t.b===mine[i].a){mine.push(t);return false}return true});if(!first){const c=add(at(w),E[w],up(w));for(const t of mine)index[t.k]=c}first=false}}}
  // the rim: outward along the skin, round, then down to the cloth
  const twin=new Set(),open=[],out=new Map();for(let k=0;k<index.length;k+=3)for(let j=0;j<3;j++)twin.add(index[k+j]*Math.pow(2,24)+index[k+(j+1)%3]);for(const k of twin){const u=Math.floor(k/Math.pow(2,24)),v=k%Math.pow(2,24);if(!twin.has(v*Math.pow(2,24)+u))open.push([u,v])}
  for(const [u,v] of open){const a=at(u),b=at(v),d=b.map((x,j)=>x-a[j]);for(const w of [u,v]){const m=up(w),c=[d[1]*m[2]-d[2]*m[1],d[2]*m[0]-d[0]*m[2],d[0]*m[1]-d[1]*m[0]],s=out.get(w)??[0,0,0];out.set(w,s.map((x,j)=>x+c[j]))}}
  const ring=new Map();for(const [w,c] of out){const l=hypot(...c)||1,B=c.map(x=>x/l),m=up(w),a=at(w);ring.set(w,Array.from({length:rows},(_,r)=>{const t=(r+1)/rows,o=bead*Math.sin(Math.PI*min(1,t*.85+.15*0)),f=t*t*.6+t*.4,tilt=min(1,t*1.5),k=m.map((x,j)=>x*(1-tilt)+B[j]*tilt-(t>.67?m[j]*(t-.67)*1.2:0)),z=hypot(...k)||1;const p=a.map((x,j)=>x-m[j]*deep*f+B[j]*o);return add(lift?lift(p,.004):p,0,k.map(x=>x/z))}))}
  for(const [u,v] of open){let a=u,b=v;const U=ring.get(u),V=ring.get(v);for(let r=0;r<rows;r++){index.push(b,a,U[r],b,U[r],V[r]);a=U[r];b=V[r]}}
  const use=new Int32Array(E.length).fill(-1),pos=[],nor=[],hem=[],keep=[];for(const v of index){if(use[v]<0){use[v]=hem.length;pos.push(...at(v));nor.push(...up(v));hem.push(E[v])}keep.push(use[v])}
  return {pos,nor,hem,index:keep,count:hem.length}
}
// Law: a skin that narrows along its path leans toward the tip by as much as it narrows for each metre of path.
// Law: where an edge folds shut the skin faces the way it did a hair before the fold; a true point looks along the path.
// A shape drawn along a line: horns, rays, blades, locks of hair. `at(t)` is the middle, `rim(t,a)` how far out the edge is, in the frame of the path.
export function sweep({steps,sides,at,rim,up=[0,0,1],cap=true}){
  const pos=[],nor=[],tan=[],uv=[],index=[],P=Array.from({length:steps+1},(_,i)=>at(i/steps)),unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const out=(t,u)=>{const [x1,y1]=rim(t,u+1e-3),[x0,y0]=rim(t,u-1e-3),l=hypot(x1-x0,y1-y0);return l>1e-9?[(y1-y0)/l,(x0-x1)/l]:null}
  let U=up
  for(let i=0;i<=steps;i++){const a=P[max(0,i-1)],b=P[min(steps,i+1)],T=unit(b.map((v,k)=>v-a[k]));U=unit(U.map((v,k)=>v-T[k]*dot(U,T)));const S=cross(U,T),t0=max(0,i/steps-2e-3),t1=min(1,i/steps+2e-3),p0=at(t0),p1=at(t1),run=hypot(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2])||1
    for(let j=0;j<=sides;j++){const u=j/sides,[x,y]=rim(i/steps,u),n=out(i/steps,u)??out(i/steps+(2*i<steps?2e-3:-2e-3),u)??[0,0],r0=rim(t0,u),r1=rim(t1,u),lean=((r1[0]-r0[0])*n[0]+(r1[1]-r0[1])*n[1])/run;pos.push(...P[i].map((v,k)=>v+S[k]*x+U[k]*y));nor.push(...unit(S.map((v,k)=>v*n[0]+U[k]*n[1]-T[k]*(n[0]||n[1]?lean:2*i<steps?1:-1))));tan.push(...T);uv.push(u,i/steps)}}
  const row=sides+1;for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){const a=i*row+j,b=a+1,c=a+row,e=c+1;index.push(a,b,e,a,e,c)}
  if(cap)for(const [i,s] of [[0,1],[steps,-1]]){const o=pos.length/3,a=P[max(0,i-1)],b=P[min(steps,i+1)],T=unit(b.map((v,k)=>(v-a[k])*-s));for(let j=0;j<sides;j++){const q=(i*row+j)*3;pos.push(pos[q],pos[q+1],pos[q+2]);nor.push(...T);tan.push(...unit(P[min(steps,1)].map((v,k)=>v-P[0][k])));uv.push(j/sides,i/steps)}for(let j=1;j<sides-1;j++)s>0?index.push(o,o+j+1,o+j):index.push(o,o+j,o+j+1)}
  return {pos,nor,tan,uv,index,count:pos.length/3}
}
// Law: the space inside a closed skin is a sixth of the sum of its corners' boxes (the divergence theorem).
export function volume(pos,index){let v=0;for(let k=0;k<index.length;k+=3){const a=index[k]*3,b=index[k+1]*3,c=index[k+2]*3;v+=pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1])-pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c])+pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c])}return v/6}
