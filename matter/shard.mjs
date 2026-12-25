// The shard law: how things break. The state keeps one block. This page only says what that block is once you look closely.
// Law here is + - * / and square root, so every machine gets the same crack. Lengths in metres, weights in whole milligrams.
import {materials} from '../fight/law.mjs'
import {hides} from './shard-rattle/laws.mjs'
const {abs,min,max,floor,ceil,round,sqrt,imul}=Math

// --- small sums
const known=new Map(Object.values(materials).map(m=>[m.id,m]))
const refuse=what=>{throw new RangeError(what)}
const number=(x,cap,what)=>typeof x==='number'&&x>=-cap&&x<=cap?x+0:refuse(what)
const whole=(x,lo,hi,what)=>Number.isInteger(x)&&x>=lo&&x<=hi?x:refuse(what)
const triple=(v,cap,what)=>Array.isArray(v)&&v.length===3?v.map(x=>number(x,cap,what)):refuse(what)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>sqrt(dot(a,a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// A number from 0 to 1 out of whole numbers only. The same in any order of asking.
const stir=h=>{h=imul(h^h>>>16,0x45d9f3b);h=imul(h^h>>>16,0x45d9f3b);return h^h>>>16}
const key=(a,b)=>stir(imul(a|0,0x9e3779b1)^(b|0)+0x7f4a7c15)|0
const luck=(a,b)=>(key(a,b)>>>0)/4294967296
const root3=q=>{let x=q>1?q:1;for(let i=0;i<60;i++)x=(2*x+q/(x*x))/3;return x} // cube root by Newton's steps
// The way round a circle, 0 to 1, as a unit direction made of fractions.
const quarter=.41421356237309503
const way=u=>{u-=floor(u);const k=floor(u*4),s=(u*4-k)*2-1,t=s*quarter,d=1+t*t,c=(1-t*t)/d,n=2*t/d,r=.7071067811865476,x=(c-n)*r,y=(c+n)*r;return k===0?[x,y]:k===1?[-y,x]:k===2?[-x,-y]:[y,-x]}

// --- what each block is made of. Rule: one row of numbers for each material. Mass: the web below grows the detail out of it.
// stretch: how many times further a crack runs along the grain than across it. rays: how many cracks leave the blow.
// stout: a stone block weighs what a sheet two centimetres thick weighs, yet stands two metres deep. The fight draws it this many times thicker.
// lively: the share of what is left that throws the pieces apart. drag: seconds until the air has half stopped them.
export const made=Object.freeze({
  1:{kind:'pane',layers:2,stretch:1,rays:7,slim:1.7,powder:.05,lively:.045,drag:1.6,grain:1},
  2:{kind:'splinter',boards:8,stretch:9,rays:6,slim:1.5,powder:0,lively:.04,drag:1.1,grain:1},
  3:{kind:'scrap',layers:3,stretch:2.4,rays:6,slim:1.5,powder:0,lively:.05,drag:.35,grain:1,curl:1.9},
  4:{kind:'plate',layers:1,stretch:1.7,rays:5,slim:1.6,powder:0,lively:.03,drag:5,grain:1,curl:1.7},
  5:{kind:'plate',layers:1,stretch:1.2,rays:5,slim:1.6,powder:0,lively:.02,drag:6,grain:1,curl:1.5,bars:2},
  6:{kind:'chunk',layers:1,stretch:1.5,rays:6,slim:1.3,powder:.05,lively:.03,drag:4,grain:0,stout:20},
  7:{kind:'shard',layers:1,stretch:1,rays:6,slim:1.5,powder:.05,lively:.045,drag:3,grain:1,stout:6}
})
// How fine to cut for a near or a far look: no piece smaller than this many metres across.
export const floors=Object.freeze([9,1.15,.62,.34,.19])
const GRAINS=.0002,MOST=3000,CRUMB=.0004 // powder is grains a fifth of a millimetre across; a crumb is under four square centimetres

// Speed: a crack can outrun nothing past .38 of the speed of sound in a thin bar of the stuff (Roberts and Wells, 1954).
export const front=m=>.38*sqrt(m.young/m.density)
// Size: a piece is as large as the stretch it could not pay to tear again: cube root of 24 toughness over density and rate squared (Grady, 1982).
const grady=(m,rate)=>rate>0?root3(24*m.toughness/(m.density*rate*rate)):1e9

// --- one sheet, cut in two again and again
// A sheet is {x,y,torn}: a flat outline with a note on each edge, torn or not. Both halves share the very same new corners.
function split(s,nx,ny,d,torn=true){
  const n=s.x.length,h=new Array(n);let lo=false,hi=false;for(let i=0;i<n;i++){const q=nx*s.x[i]+ny*s.y[i]-d;h[i]=abs(q)<1e-12?0:q;if(h[i]<0)lo=true;if(h[i]>0)hi=true}
  if(!lo)return [null,s];if(!hi)return [s,null]
  const A={x:[],y:[],torn:[]},B={x:[],y:[],torn:[]},put=(o,x,y,t)=>{o.x.push(x);o.y.push(y);o.torn.push(t)}
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=h[i],b=h[j],t=s.torn[i],x=s.x[i],y=s.y[i]
    if(a<0)put(A,x,y,t);else if(a>0)put(B,x,y,t);else{put(A,x,y,b<0?t:torn);put(B,x,y,b>0?t:torn)}
    if(a*b<0){const k=a/(a-b),X=x+(s.x[j]-x)*k,Y=y+(s.y[j]-y)*k;put(A,X,Y,a<0?torn:t);put(B,X,Y,a>0?torn:t)}
  }
  return [A,B]
}
const extent=(s,r)=>{let a=0,x=0,y=0;const n=s.x.length,X=s.x[0],Y=s.y[0];for(let i=1;i<n-1;i++){const p=s.x[i]-X,q=s.y[i]-Y,u=s.x[i+1]-X,v=s.y[i+1]-Y,c=(p*v-q*u)/2;a+=c;x+=c*(p+u)/3;y+=c*(q+v)/3}return a>0?[a,X+x/a,Y+y/a]:[0,X,Y]}
// The web. It belongs to the blow, not to the block: rays leave the place that was hit, and chords join ray to ray, so blocks side by side share it.
// Every cut halves one patch of the web, and where it cuts never depends on how closely you look. A nearer look only goes on cutting.
function web(sheet,thick,seed,m,size,leaves){
  const seen=(o,r0,r1,u0,u1,c0,c1,id,powder)=>{
    if(!o)return;if(leaves.length>MOST)refuse('too many pieces')
    if(powder){leaves.push({o,c0,c1,powder});return}
    const L=r1-r0,mid=r0+L*(r0?.5:.62),W=mid*6.2832*(u1-u0),C=c1-c0,s=size(mid),a=L/m.slim,b=W,c=C*1.4
    if(max(a,b,c)<=s){leaves.push({o,c0,c1});return}
    const h=luck(id,1),A=key(id,2),B=key(id,3)
    if(c>a&&c>b){const k=c0+C*(.36+.28*h);seen(o,r0,r1,u0,u1,c0,k,A);seen(o,r0,r1,u0,u1,k,c1,B)}
    else if(b>a){const u=u0+(u1-u0)*(.34+.32*h),d=way(u),[l,r]=split(o,-d[1],d[0],0);seen(l,r0,r1,u0,u,c0,c1,A);seen(r,r0,r1,u,u1,c0,c1,B)}
    else{const r=r0+L*(.36+.28*h),[l,q]=chord(o,r,L*.24,u0,u1,id);seen(l,r0,r,u0,u1,c0,c1,A);seen(q,r,r1,u0,u1,c0,c1,B)}
  }
  const chord=(o,r,sway,u0,u1,id)=>{const p=way(u0),q=way(u1),e=r+(luck(id,4)-.5)*sway,f=r+(luck(id,5)-.5)*sway,ax=p[0]*e,ay=p[1]*e,nx=q[1]*f-ay,ny=ax-q[0]*f,l=sqrt(nx*nx+ny*ny);return split(o,nx/l,ny/l,(nx*ax+ny*ay)/l)}
  if(size(1)>1.9){leaves.push({o:sheet,c0:thick[0],c1:thick[1]});return} // too soft a blow to start a crack
  const n=m.rays,edge=[];for(let k=0;k<n;k++)edge.push((k+.62*(luck(seed,40+k)-.5)+luck(seed,39))/n);edge.push(edge[0]+1)
  for(let k=0;k<n;k++){ // the first cracks run right through, one slice of the circle at a time
    const p=way(edge[k]),q=way(edge[k+1]);let o=split(sheet,-p[1],p[0],0)[1];if(o)o=split(o,-q[1],q[0],0)[0];if(!o)continue
    const id=key(seed,k+100);if(m.bite){const [l,r]=chord(o,m.bite,m.bite*.4,edge[k],edge[k+1],id);seen(l,0,m.bite,edge[k],edge[k+1],...thick,id,true);seen(r,m.bite,SPAN,edge[k],edge[k+1],...thick,id)}
    else seen(o,0,SPAN,edge[k],edge[k+1],...thick,id)
  }
}
const SPAN=96

// Which way the grain runs on a side: up the walls, and along the top.
const along=(how,f)=>f===1?0:how.grain===0?(f===0?2:0):1
// A side of a block is named by its axis, 1 2 3 for x y z, and its sign.
const sidesOf=l=>{if(!Array.isArray(l)||l.length<1||l.length>6||new Set(l).size!==l.length)refuse('skins');return l.map(q=>whole(q,-3,3,'skins')||refuse('skins'))}
// A block, broken. Give what the fight knows: material, where it was hit in metres from its middle, and the speed the blow left it with.
export function crack(o){
  if(!o||typeof o!=='object'||Object.getPrototypeOf(o)!==Object.prototype)refuse('a blow')
  const mat=whole(o.mat,1,7,'material'),M=known.get(mat),how=made[mat]
  const push=triple(o.push??[0,0,0],3000,'push'),speed=len(push),seed=whole(o.seed??1,0,4294967295,'seed'),level=whole(o.level??3,0,4,'level')
  const mass=number(o.mass??M.density*.08,M.density*8.000001,'mass');if(!(mass>=.001))refuse('mass')
  const big=max(abs(push[0]),abs(push[1]),abs(push[2])),face=whole(o.face??(big===0||abs(push[2])===big?2:abs(push[0])===big?0:1),0,2,'face')
  const grain=whole(o.grain??along(how,face),0,2,'grain');if(grain===face)refuse('grain')
  const other=3-face-grain,hit=o.at===undefined?push.map(x=>big?-x/big:0):triple(o.at,1000,'place')
  const total=round(mass*1e6),T=mass/(M.density*4),given=.5*mass*speed*speed,front0=push[face]<0?1:-1 // it is pushed one way, so the blow came from the other
  // A bar or a pane keeps its true thickness: weight over density. Whoever pushed a block up to speed spent as much again on breaking it.
  // Stout: how many times thicker than its weight allows it is drawn. The weight, the flight and the ledger stay those of the thin sheet.
  // Skins: the block's weight is a shell on each side the open air touches, shared evenly. Told nothing, it is one shell where the blow came in.
  const stout=number(o.stout??1,100,'stout');if(!(stout>=1&&T*stout<=2))refuse('stout')
  const skin=how.bars?T/2:T*stout,k=sqrt(how.stretch),parts=[],skins=o.skins===undefined?null:sidesOf(o.skins)
  const lay=(f,s,t)=>{ // one sheet, in its own flat terms, with the blow at nought. Its name keeps its web apart from the web on the other sides.
    const g=f===face?grain:along(how,f),b=3-f-g,hx=hit[g]/k,hy=hit[b]*k,n=how.boards?level<4?1<<min(3,level):how.boards:1,to=(x,y,z)=>{const p=[0,0,0];p[g]=x;p[b]=y;p[f]=z;return p}
    for(let i=0;i<n;i++){const y0=(-1+2*i/n)*k-hy,y1=(-1+2*(i+1)/n)*k-hy;parts.push({f,g,b,hx,hy,t,to,deep:s*(1-t/2),name:f*3+s+1,sheet:{x:[-1/k-hx,1/k-hx,1/k-hx,-1/k-hx],y:[y0,y0,y1,y1],torn:[false,false,false,false]}})}}
  if(skins)for(const q of skins)lay(abs(q)-1,q<0?-1:1,skin/skins.length)
  else if(how.layers>1&&level)for(let i=0;i<how.layers;i++)lay(face,-1+2*i/(how.layers-1),skin/how.layers)
  else lay(face,front0,skin)
  // Powder: a twentieth of the blow grinds the stuff right under it. The rest of the web is cut as fine as the blow can pay for.
  const under=how.layers??1,hole=how.powder?min(.13,sqrt(how.powder*given/(M.toughness*6/GRAINS*T*2.8)),.13):0,bite=hole>.012?hole:0
  const rate=.35*speed,fine=grady(M,rate)
  let leaves,cost,ease=1
  for(let turn=0;;turn++){
    leaves=[];cost=0
    for(const part of parts){
      const {sheet,deep,t,name}=part,was=leaves.length;web(sheet,[deep-t/2,deep+t/2],key(seed,name),{...how,bite},r=>max(fine*ease,floors[level])*(.42+.75*r),leaves)
      for(let n=was;n<leaves.length;n++){const f=leaves[n],q=f.o,h=f.c1-f.c0;f.part=part;let l=0;for(let j=0;j<q.x.length;j++)if(q.torn[j]){const e=(j+1)%q.x.length,dx=(q.x[e]-q.x[j])*k,dy=(q.y[e]-q.y[j])/k;l+=sqrt(dx*dx+dy*dy)}
        const [a,x,y]=extent(q);f.area=a;f.x=x;f.y=y;f.cut=l*h/2+(h<t*(1-1e-9)?a*((f.c0>deep-t/2+1e-12)+(f.c1<deep+t/2-1e-12))/2:0);cost+=f.cut*M.toughness/stout;if(f.powder)cost+=a*h*6/GRAINS*M.toughness/stout}
    }
    if(cost<=.6*given||cost===0||turn>40)break;ease*=1.3
  }
  // Shapes: back to true lengths, each about its own middle.
  const all=[]
  for(const f of leaves){
    if(!(f.area>0))continue
    const {f:face,g:grain,b,hx,hy,to}=f.part,flip=(grain+1)%3===b?1:-1 // which way round the outline runs, seen from the front
    const n=f.o.x.length,cx=(f.x+hx)*k,cy=(f.y+hy)/k,cz=(f.c0+f.c1)/2,out=[],torn=[]
    for(let i=0;i<n;i++){const j=flip>0?i:n-1-i;out.push(to((f.o.x[j]+hx)*k,(f.o.y[j]+hy)/k,cz));torn.push(f.o.torn[flip>0?j:(j+n-1)%n])}
    all.push({kind:how.kind,outline:out,torn,thick:f.c1-f.c0,volume:f.area*(f.c1-f.c0),centre:to(cx,cy,cz),face,grain,dust:!!f.powder||f.area<CRUMB,theta:0})
  }
  // Bars: two uprights of rolled steel behind the sheet. Same weight for each metre, whatever shape they are bent to.
  for(let i=0;i<(how.bars??0);i++){
    const a=T/how.bars,q=sqrt(a/.01),w=.2*q,h=.2*q,f=.0175*q,b=(a-2*w*f)/(h-2*f)
    const c=[0,0,0];c[other]=how.bars>1?-.5+i:0;c[face]=skins?0:front0*(1-skin-h/2);all.push({kind:'beam',long:2,section:{w,h,f,b},volume:2*a,centre:c,face,grain,dust:false,theta:0})
  }
  for(const p of all)p.side=push[p.face]<0?-1:1
  // Weight: share out the block's milligrams by volume. What rounding leaves over goes to the pieces that lost most by it.
  const room=all.reduce((a,p)=>a+p.volume,0);let left=total;for(const p of all){const w=total*(p.volume/room);p.weight=floor(w);p.over=w-p.weight;left-=p.weight}
  const order=all.map((p,i)=>i).sort((a,b)=>all[b].over-all[a].over||a-b);for(let i=0;i<left;i++)all[order[i%order.length]].weight++
  const live=all.filter(p=>p.weight>0);for(const p of live)delete p.over
  // Bends: what yields folds before it flies. Folding costs the strength of the section times the angle.
  const spare=max(0,given-cost);let bends=0
  for(const p of live){p.lead=bendLine(p,hit,how);if(!how.curl||p.dust)continue
    const d=[0,1,2].map(i=>p.centre[i]-hit[i]);d[p.face]=0;const close=1/(1+dot(d,d)*.6),stiff=p.kind==='beam'?(()=>{const {w,h,f,b}=p.section;return w*f*(h-f)+b*(h-2*f)*(h-2*f)/4})():p.lead.across*p.thick*p.thick/4
    const work=M.strength*stiff,share=.45*spare*(p.weight/total)*close,most=(p.kind==='beam'?1.7:how.curl*min(1,p.lead.wide/.5))*(.55+.45*luck(seed,round(p.centre[p.grain]*1e4)+7))
    p.theta=min(most,share/work);if(p.theta<1e-6)p.theta=0;bends+=p.theta*work}
  // Flight: nearest the blow goes fastest, along it and outward. Then take away the middle's share, so the pieces add nothing to the block.
  const hat=speed?push.map(x=>x/speed):[0,0,0],raw=[]
  live.forEach((p,i)=>{
    const d=[0,1,2].map(i=>p.centre[i]-hit[i]);d[p.face]=0;const r=len(d),n=d.map(x=>x/max(r,.08)),q=1/(1+r*r*2),id=key(seed,i*7+round(p.centre[p.grain]*1e4)*31+round(p.centre[3-p.face-p.grain]*1e4)),j=[luck(id,1)-.5,luck(id,2)-.5,luck(id,3)-.5],s=p.kind==='beam'?.35:1
    raw.push({v:[0,1,2].map(i=>s*(hat[i]*q+n[i]*(.12+.5*q)+j[i]*.34)),w:cross(hat,n).map((x,i)=>s*(x*4*q*(1-q)+[luck(id,4)-.5,luck(id,5)-.5,luck(id,6)-.5][i]*1.5)*(1-.5*min(1,reachOf(p))))})
  })
  const mean=[0,1,2].map(i=>live.reduce((a,p,j)=>a+p.weight*raw[j].v[i],0)/total);let one=0
  live.forEach((p,j)=>{for(let i=0;i<3;i++)raw[j].v[i]-=mean[i];p.inertia=inertia(p);one+=.5*p.weight/1e6*dot(raw[j].v,raw[j].v)+.5*turning(p,raw[j].w)})
  const lift=one>0?sqrt(how.lively*max(0,spare-bends)/one):0,sum=[0,0,0];let heavy=live[0]
  live.forEach((p,j)=>{p.p=raw[j].v.map((x,i)=>{const q=round(x*lift*p.weight*1e3);sum[i]+=q;return q+0});p.w=raw[j].w.map(x=>x*lift);const s=len(p.w);if(s>40)p.w=p.w.map(x=>x*40/s);if(p.weight>heavy.weight)heavy=p})
  heavy.p=heavy.p.map((x,i)=>x-sum[i]+0);let fly=0,spin=0
  for(const p of live){p.v=p.p.map(x=>x/(p.weight*1e3));fly+=.5*p.weight/1e6*dot(p.v,p.v);spin+=.5*turning(p,p.w)}
  for(const p of live)halves(p)
  const dust=live.filter(p=>p.dust),pieces=live.filter(p=>!p.dust),dw=dust.reduce((a,p)=>a+p.weight,0),dp=[0,1,2].map(i=>dust.reduce((a,p)=>a+p.p[i],0)+0)
  const run=front(M),far=parts.reduce((a,q)=>max(a,len([0,1,2].map(i=>i===q.f?abs(q.deep-hit[i]):abs(hit[i])+1))),0) // to the block's far corner, however fine the cut
  // Dust flies as many motes, not as one body, so its flight counts with the motes.
  const dv=dw?dp.map(x=>x/(dw*1e3)):[0,0,0],inner=dust.reduce((a,p)=>a+.5*p.weight/1e6*dot(p.v,p.v),0)-.5*dw/1e6*dot(dv,dv);fly-=inner
  const heat=given-cost-bends-fly-spin
  return {mat,weight:total,mass,seed,level,at:hit,push,face,grain,side:-front0,pieces,drag:how.drag,front:run,through:far/run,
    dust:{weight:dw,p:dp,v:dv,centre:dw?[0,1,2].map(i=>dust.reduce((a,p)=>a+p.weight*p.centre[i],0)/dw):[...hit].map(x=>max(-1,min(1,x))),parts:dust},paid:{given,cracks:cost,bends,fly,spin,heat}}
}
const reachOf=p=>p.kind==='beam'?1:p.outline.reduce((a,q)=>max(a,len([0,1,2].map(i=>q[i]-p.centre[i]))),0)
// How hard a piece is to turn, about its own middle: the spread of its weight along each axis.
function inertia(p){
  const m=p.weight/1e6,S=[0,0,0,0,0,0];if(p.kind==='beam'){const {w,h}=p.section,o=3-p.face-p.grain;S[p.grain]=m*p.long*p.long/12;S[o]=m*w*w/9;S[p.face]=m*h*h/9;return S}
  const n=p.outline.length,o=3-p.face-p.grain,g=p.grain;let a=0,x=0,y=0,z=0;for(let i=0;i<n;i++){const u=p.outline[i],v=p.outline[(i+1)%n],X=u[g]-p.centre[g],Y=u[o]-p.centre[o],P=v[g]-p.centre[g],Q=v[o]-p.centre[o],c=abs(X*Q-Y*P);a+=c;x+=c*(X*X+X*P+P*P);y+=c*(Y*Y+Y*Q+Q*Q);z+=c*(2*X*Y+X*Q+P*Y+2*P*Q)}
  if(a>0){S[g]=m*x/(6*a);S[o]=m*y/(6*a);S[3+p.face]=m*z/(12*a)}S[p.face]=m*p.thick*p.thick/12;return S // the last three are the mixed terms, named by the axis they leave out
}
const turning=(p,w)=>{const S=p.inertia,t=S[0]+S[1]+S[2],W=dot(w,w);return max(0,t*W-S[0]*w[0]*w[0]-S[1]*w[1]*w[1]-S[2]*w[2]*w[2]-2*(S[3]*w[1]*w[2]+S[4]*w[0]*w[2]+S[5]*w[0]*w[1]))}
// The line a piece folds along: sheets peel back from the blow, bars fold where they are nearest to it.
function bendLine(p,hit){
  const e=[0,0,0],c=p.centre;if(p.kind==='beam'){e[p.grain]=1;return {e,mid:max(-.7,min(.7,hit[p.grain]-c[p.grain])),wide:.5,across:p.section.w,f:cross([0,1,2].map(i=>i===p.face?1:0),e)}}
  const d=[0,1,2].map(i=>c[i]-hit[i]);d[p.face]=0;const l=len(d);if(l>.05)for(let i=0;i<3;i++)e[i]=d[i]/l;else e[p.grain]=1
  const n=[0,0,0];n[p.face]=1;const f=cross(n,e);let a=9,b=-9,s=9,t=-9;for(const q of p.outline){const r=[0,1,2].map(i=>q[i]-c[i]),x=dot(r,e),y=dot(r,f);a=min(a,x);b=max(b,x);s=min(s,y);t=max(t,y)}
  return {e,f,mid:(a+b)/2,wide:max(.02,b-a),across:t-s}
}
// Sine and cosine for a quarter turn either way, by plain sums, so a card and a page agree.
const sine=x=>{const q=x*x;return x*(1-q/6*(1-q/20*(1-q/42*(1-q/72))))},cosine=x=>{const q=x*x;return 1-q/2*(1-q/12*(1-q/30*(1-q/56*(1-q/90))))}
// Fold a point: walk along the bent line, then step off it. The line never gets longer, so the weight stays what it was.
export function fold(p,r,theta){
  if(!theta)return r;const {e,mid,wide}=p.lead,x=dot(r,e)-mid,z=r[p.face],u=max(-.5,min(.5,x/wide)),a=theta*u,s=sine(a),c=cosine(a),R=wide/theta,X=R*s+(x-u*wide)*c,Z=R*(1-c)+(x-u*wide)*s,t=-p.side
  const w=mid+X-t*z*s,h=t*Z+z*c,q=r.map((y,i)=>i===p.face?0:y-dot(r,e)*e[i]+w*e[i]);q[p.face]=h;return q
}
// A piece as a closed shape about its own middle's place in the block: flat (0), folded (1) or on the way. More cuts make a rounder fold.
export function solid(p,bent=0,cuts=bent&&p.theta?p.kind==='beam'?24:12:1){
  if(!(number(bent,1,'bend')>=0))refuse('bend');whole(cuts,1,64,'cuts')
  const points=[],faces=[],o=3-p.face-p.grain,add=r=>{const q=fold(p,r,bent*p.theta);points.push(q.map((x,i)=>x+p.centre[i]));return points.length-1}
  if(p.kind==='beam'){
    const S=profile(p),turn=(p.grain+1)%3===o,rings=[],face=f=>faces.push(turn?f:f.reverse())
    for(let k=0;k<=cuts;k++)rings.push(S.map(([y,z])=>{const r=[0,0,0];r[p.grain]=-p.long/2+p.long*k/cuts;r[o]=y;r[p.face]=z;return add(r)}))
    for(let k=0;k<cuts;k++)for(let i=0;i<12;i++){const j=(i+1)%12;face([rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]])}
    for(const c of caps){face(c.map(i=>rings[0][i]).reverse());face(c.map(i=>rings[cuts][i]))}
    return {points,faces}
  }
  for(const s of strips(p,cuts)){
    const n=s.x.length,at=(i,z)=>{const r=p.lead.e.map((e,q)=>e*s.x[i]+p.lead.f[q]*s.y[i]);r[p.face]=z*p.thick/2;return add(r)},top=[],low=[];for(let i=0;i<n;i++){top.push(at(i,1));low.push(at(i,-1))}
    faces.push(top,[...low].reverse());for(let i=0;i<n;i++)if(s.torn[i]!==null){const j=(i+1)%n;faces.push([low[i],low[j],top[j],top[i]])}
  }
  return {points,faces}
}
const caps=[[0,1,2,11],[10,3,4,9],[8,5,6,7],[11,2,3,10],[9,4,5,8]]
const profile=p=>{const {w,h,f,b}=p.section,W=w/2,H=h/2,B=b/2,G=H-f;return [[-W,-H],[W,-H],[W,-G],[B,-G],[B,G],[W,G],[W,H],[-W,H],[-W,G],[-B,G],[-B,-G],[-W,-G]]}
// The outline in its own fold's terms, sliced across the fold. A slice's own cut is marked null: it is inside the piece, not an edge.
function strips(p,cuts){
  const {e,f,mid,wide}=p.lead,s={x:[],y:[],torn:[]},out=[];p.outline.forEach((q,i)=>{const r=[0,1,2].map(k=>q[k]-p.centre[k]);s.x.push(dot(r,e));s.y.push(dot(r,f));s.torn.push(i)})
  let rest=s;for(let k=1;k<cuts&&rest;k++){const [a,b]=split(rest,1,0,mid+wide*(k/cuts-.5),null);if(a)out.push(a);rest=b}if(rest)out.push(rest);return out
}

// --- in motion
// One clock for a whole block. From 0 to 1 the cracks run, and nothing has left yet. After 1 it counts seconds of flight.
export const after=(b,t)=>t<b.through?t/b.through:1+(t-b.through)
export const tickOn=(b,c,dt)=>{const left=c<1?(1-c)*b.through:0;return c<1&&dt<left?c+dt/b.through:max(1,c)+dt-left}
// Mending is the same clock run backwards. k is how much of the way home is left. The last eighth of the way is kept for the cracks to close in.
const KNIT=.12
export const back=(T,k)=>{k=max(0,min(1,k));return T<=1?T*k:k<KNIT?k/KNIT:1+(T-1)*(k-KNIT)/(1-KNIT)}
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
// Turns are whole circles and a rest, so a long tumble stays exact.
const TAU=6.283185307179586
const spinBy=(w,s)=>{const l=len(w);if(l*s<1e-9)return [0,0,0,1];let u=l*s/2/TAU;u-=floor(u);const k=floor(u*4+.5),a=(u-k/4)*TAU,S=sine(a),C=cosine(a),j=k%4,[x,y]=j===0?[C,S]:j===1?[-S,C]:j===2?[-C,-S]:[S,-C];return [w[0]/l*y,w[1]/l*y,w[2]/l*y,x]}
const turned=(q,v)=>{const x=2*(q[1]*v[2]-q[2]*v[1]),y=2*(q[2]*v[0]-q[0]*v[2]),z=2*(q[0]*v[1]-q[1]*v[0]);return [v[0]+q[3]*x+q[1]*z-q[2]*y,v[1]+q[3]*y+q[2]*x-q[0]*z,v[2]+q[3]*z+q[0]*y-q[1]*x]}
const joined=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const tall=(q,h)=>{let s=0;for(let i=0;i<3;i++){const a=[0,0,0];a[i]=h[i];s+=abs(turned(q,a)[1])}return s}
export const SETTLE=.25
// Where a piece is. All pieces share one slowing by the air, so the weights around the middle always cancel.
// ground: {x: the block's middle in the world, floor: height of what is under it}. The ground stops a piece and lays it on its flat side.
// A piece's room is a box even all round its middle, so at home it can stick out below its own block. That much is let be at first, or the wall would stir before it broke.
export function pose(b,p,c,ground){
  const s=max(0,c-1),o=s/(1+s/b.drag),theta=p.theta*ease(s/.06),x=[0,1,2].map(i=>p.centre[i]+p.v[i]*o+(ground?ground.x[i]:0));let q=spinBy(p.w,o),laid=0
  if(ground){const low=ground.floor-max(0,p.half[1]-1-p.centre[1])*(1-ease(s/SETTLE)),dip=low+tall(q,p.half)-x[1];if(dip>0){
    laid=ease(dip/(.35+len(p.half)));const n=[0,0,0];n[p.face]=1;const d=turned(q,n),up=d[1]<0?-1:1,f=[-up*d[2],0,up*d[0],1+up*d[1]],l=sqrt(f[0]*f[0]+f[2]*f[2]+f[3]*f[3]),t=[laid*f[0]/l,0,laid*f[2]/l,1-laid+laid*f[3]/l],m=sqrt(t[0]*t[0]+t[2]*t[2]+t[3]*t[3])
    q=joined(t.map(v=>v/m),q);x[1]=low+tall(q,p.half)}}
  return {x,q,theta,laid}
}
// One corner of a piece, given flat and about the piece's middle, put where it is: folded, held at its middle, turned, moved.
export const put=(p,o,r)=>{const t=p.theta?o.theta/p.theta:0,f=o.theta?fold(p,r,o.theta):r,s=o.theta?p.shift.map(k=>k[0]*t+k[1]*t*t):null,q=turned(o.q,s?f.map((v,i)=>v-s[i]):f);return q.map((v,i)=>v+o.x[i])}
// How far folding carries a piece's middle, measured at half and at full fold, and half the room it takes up along its own three axes.
function halves(p){
  const h=p.half=[0,0,0],o=3-p.face-p.grain;if(p.kind==='beam'){h[p.grain]=p.long/2;h[o]=p.section.w/2;h[p.face]=p.section.h/2}else{for(const q of p.outline)for(let i=0;i<3;i++)h[i]=max(h[i],abs(q[i]-p.centre[i]));h[p.face]=p.thick/2}
  if(!p.theta)return
  const {e,f,mid,wide}=p.lead,cut=p.kind==='beam'?Array.from({length:32},(_,i)=>[1,p.long*((i+.5)/32-.5),0]):strips(p,max(4,min(12,ceil(wide/.08)))).map(s=>extent(s)),half=fold2(p,p.theta/2),full=fold2(p,p.theta);let W=0;const m=[0,0,0,0,0]
  for(const [a,x,y] of cut){const u=half(x,0),v=full(x,0);W+=a;m[0]+=a*u[0];m[1]+=a*u[1];m[2]+=a*v[0];m[3]+=a*v[1];m[4]+=a*y}
  const at=(x,z,y)=>[0,1,2].map(i=>i===p.face?z/W:(e[i]*x+f[i]*y)/W),H=at(m[0],m[1],m[4]),F=at(m[2],m[3],m[4]);p.shift=[0,1,2].map(i=>[4*H[i]-F[i],2*F[i]-4*H[i]])
  const grow=(x,y,z)=>{const [w,k]=full(x,z);for(let i=0;i<3;i++)h[i]=max(h[i],abs((i===p.face?k:e[i]*w+f[i]*y)-F[i]))},t=p.kind==='beam'?p.section.h/2:p.thick/2,ends=[mid-wide/2,mid-wide/4,mid,mid+wide/4,mid+wide/2]
  if(p.kind==='beam'){for(const x of [-p.long/2,...ends,p.long/2])for(const z of [-t,t])grow(x,p.section.w/2,z),grow(x,-p.section.w/2,z)}
  else{for(const q of p.outline){const r=[0,1,2].map(i=>q[i]-p.centre[i]),x=dot(r,e),y=dot(r,f);for(const z of [-t,t])grow(x,y,z)}for(const x of ends)for(const z of [-t,t])grow(x,0,z)}
}
const fold2=(p,theta)=>{const {mid,wide}=p.lead,t=-p.side,R=wide/theta;return (X,z)=>{const x=X-mid,u=max(-.5,min(.5,x/wide)),a=theta*u,s=sine(a),c=cosine(a);return [mid+R*s+(x-u*wide)*c-t*z*s,t*(R*(1-c)+(x-u*wide)*s)+z*c]}}

// --- in the fight
// The cut to use for a look from this far away: no crack is made that would be under five dots of the screen apart.
export const levelFor=(distance,perRadian)=>{let l=0;while(l<4&&floors[l+1]*perRadian>=5*max(.01,distance))l++;return l}
const ABOUT=[1,14,42,90,220],FALL=9.8*1.7
// Reads the fight and never writes to it. Each block that comes loose is broken once, under its home's name, and forgotten when it is home again.
export function rubble({most=12000,quick=400,stout=true}={}){
  const list=new Map(),lying=new Map(),blows=[];let time=null,turn=0,count=0,named=0,cut=0,late=[]
  // One block may take a twenty-fourth of the room that is left, so the count of pieces closes in on its cap and stays under it.
  const fits=(level,sides,held)=>{while(level&&ABOUT[level]*max(1,sides)>(most-held)/24)level--;return level}
  const gone=(h,e)=>{list.delete(h);const i=e.shut?h:e.rest?.cell;if(lying.get(i)===h)lying.delete(i);count-=e.b.pieces.length}
  function step(s,{eye=[0,0,0],perRadian=1000}={}){if(time!==null&&s.time<time){list.clear();lying.clear();blows.length=0;late=[];count=0;time=null}
    const {loose:L,grid:g}=s,{X,Y,Z,cells}=g,CELL=2,dt=time===null?0:max(0,min(.1,s.time-time)),XZ=X*Z;time=s.time;turn++;cut=0
    const mid=h=>[(h%X+.5-X/2)*CELL,(floor(h/XZ)+.5)*CELL,(floor(h/X)%Z+.5-Z/2)*CELL],cell=(x,y,z)=>{const a=floor(x/CELL+X/2),b=floor(y/CELL),c=floor(z/CELL+Z/2);return a<0||b<0||c<0||a>=X||b>=Y||c>=Z?-1:a+X*(c+Z*b)}
    while(blows.length&&time-blows[0].born>.4)blows.shift()
    // Who struck? The nearest fast body or shock behind the block. Blocks struck together share one blow, so they share one web.
    const struck=(at,v)=>{
      let best=null,near=9;for(const f of s.f){const l=len(f.v),d=f.x.map((x,i)=>x-at[i]),r=len(d);if(l>20&&r<near&&dot(f.v,v)>0){near=r;best={who:'f'+f.i,at:f.x,way:f.v.map(x=>x/l)}}}
      if(!best)for(const q of s.shocks??[]){const d=at.map((x,i)=>x-q.at[i]),r=len(d);if(r<40&&dot(d,v)>0){best={who:'s'+q.born+q.at[0],at:q.at,way:null};break}}
      if(!best)return null
      if(!best.way)for(const b of blows)if(len(b.at.map((x,i)=>x-best.at[i]))<2)return b // the ring a body made is still that body's blow
      for(const b of blows)if(b.who===best.who){const d=at.map((x,i)=>x-b.at[i]),k=b.way?dot(d,b.way):0;if(!b.way||k>-6&&len(d.map((x,i)=>x-b.way[i]*k))<10)return b}
      const b={...best,at:[...best.at],id:++named,born:time,seed:key(named,round(best.at[0]*16)+round(best.at[1]*16)*31+round(best.at[2]*16)*961)>>>0};blows.push(b);return b}
    const open=(n,h)=>{
      const j=n*3,at=[L.x[j],L.x[j+1],L.x[j+2]],v=L.mode[n]===1?[0,0,0]:[0,1,2].map(i=>max(-1500,min(1500,L.v[j+i]))),b=len(v)>.01?struck(at,v):null
      // The sheet faces the open air. Cells that stood a moment ago still count as wall, so blocks that go together do not take each other for open air.
      const i=cell(...at),wall=q=>q>=0&&q<cells.length&&hides(cells[q]?1:list.has(q)?2:fresh.has(q)?3:0,list.has(q)?min(255,round((time-list.get(q).born)*120)):0),skins=i<0?[]:[[-1,i-1],[1,i+1],[-2,i<XZ?-1:i-XZ],[2,i+XZ],[-3,i-X],[3,i+X]].filter(([q,c])=>c<0?q!==-2:!wall(c)).map(q=>q[0]),bare=f=>skins.filter(q=>abs(q)===f+1).length,top=max(bare(0),bare(1),bare(2));let face=2,big=-1;for(const f of [2,0,1])if(bare(f)===top&&abs(v[f])>big){big=abs(v[f]);face=f}
      const about=l=>ABOUT[l]*max(1,skins.length),level=fits(levelFor(len(at.map((x,i)=>x-eye[i])),perRadian),skins.length,count)
      const mat=L.id[n]&7,how={mat,push:v,stout:stout&&made[mat].stout||1,seed:b?.seed??key(h,5)>>>0,face,level,...(skins.length?{skins}:null),...(b?{at:b.at.map((x,i)=>x-at[i])}:null)},first=cut+about(level)>quick?0:level,broken=crack({...how,level:first});cut+=broken.pieces.length
      if(first<level)late.push([h,how])
      const e={b:broken,how,born:time,want:level,cut:turn,air:0,id:L.id[n],blow:b?.id??0,c:0,x:at,from:{x:at,floor:under(at[0],at[1]-.01,at[2])},sink:0,fall:0,floor:0,steps:null,drop:0,rest:null,home:null,seen:0};list.set(h,e);count+=broken.pieces.length;return e}
    const under=(x,y,z)=>{for(let k=0,i=cell(x,y,z);i>=0&&k<8;k++,i-=XZ)if(cells[i]&&!lying.has(i))return (floor(i/XZ)+1)*CELL;return y<8*CELL?0:-1e6}
    // What had to wait is cut finer now. The web is the same one, so the cracks that are there stay and new ones join them.
    if(late.length){const wait=[];for(const [h,how] of late){const e=list.get(h);if(!e||e.how!==how||e.shut||e.home)continue;how.level=fits(how.level,how.skins?.length??1,count-e.b.pieces.length);if(!how.level)continue;if(cut&&cut+ABOUT[how.level]*(how.skins?.length??1)>quick){wait.push([h,how]);continue}count-=e.b.pieces.length;e.b=crack(how);e.cut=turn;count+=e.b.pieces.length;cut+=e.b.pieces.length}late=wait}
    const fresh=new Set();for(let n=0;n<L.n;n++)if(!list.has(L.home[n]))fresh.add(L.home[n])
    for(let n=0;n<L.n;n++){
      const h=L.home[n],j=n*3;if(list.get(h)?.shut)gone(h,list.get(h));const e=list.get(h)??open(n,h),mode=L.mode[n];e.seen=turn
      if(e.rest){lying.delete(e.rest.cell);e.rest=null;e.fall=0}
      if(mode===1){const m=mid(h),d=len([0,1,2].map(i=>L.x[j+i]-m[i]));e.home??={T:e.c,d:max(d,.4),k:1,sink:e.sink,drop:e.drop,air:e.air};const w=e.home;w.k=min(w.k,max(0,(d-KNIT)/(w.d-KNIT)));e.c=back(w.T,w.k);e.sink=w.sink*w.k;e.drop=w.drop*w.k;e.air=w.air*w.k}
      else{e.home=null;if(e.c>=1)e.air+=dt;e.c=mode?max(e.c,min(1.22,tickOn(e.b,e.c,dt))):tickOn(e.b,e.c,dt);e.sink*=max(0,1-6*dt);e.drop*=max(0,1-6*dt)}
      e.x=[L.x[j],L.x[j+1]-e.sink,L.x[j+2]];e.floor=under(L.x[j],L.x[j+1]-.01,L.x[j+2])
    }
    for(const [h,e] of list)if(e.seen!==turn){
      if(e.shut){ // Back in its own place: what is still open closes before the whole block is shown.
        if(!cells[h]||e.shut.k<=0){gone(h,e);continue}
        const w=e.shut,m=mid(h);w.k=max(0,w.k-dt/w.time);e.c=back(w.T,w.k);e.sink=w.sink*w.k;e.drop=w.drop*w.k;e.air=w.air*w.k;e.x=m.map((x,i)=>x+(w.x[i]-x)*w.k);e.x[1]-=e.sink;continue}
      if(e.rest){ // It lies still. The parts that were above it go on falling until each has met the ground.
        if(!cells[e.rest.cell]){gone(h,e);continue}
        e.air+=dt
        if(e.x[1]>e.floor-e.rest.top||e.drop<e.rest.deep){e.fall+=FALL*dt;const d=e.fall*dt;e.drop+=d;if(e.x[1]>e.floor-e.rest.top){e.sink+=d;e.x[1]-=d}}continue}
      if(cells[h]&&(e.home||cell(e.x[0],e.x[1]+e.sink,e.x[2])===h)){e.shut={T:e.c,k:1,time:e.c<1?.12:.45,sink:e.sink,drop:e.drop,air:e.air,x:[e.x[0],e.x[1]+e.sink,e.x[2]]};lying.set(h,h);continue}
      const [x,y,z]=[e.x[0],e.x[1]+e.sink,e.x[2]];let spot=-1,near=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const i=cell(x+a*CELL,y+b*CELL,z+c*CELL);if(i>=0&&cells[i]===e.id&&!lying.has(i)&&i!==h){const m=mid(i),d=len([m[0]-x,m[1]-y,m[2]-z]);if(d<near){near=d;spot=i}}}
      if(spot<0){gone(h,e);continue}
      lying.set(spot,h);const s=max(0,e.c-1),o=s/(1+s/e.b.drag);e.floor=under(x,y-.01,z);e.drop=0
      // Pieces that came down past a ledge, or where the wall below is gone, have further to fall than the block had.
      e.steps=Float32Array.from(e.b.pieces,p=>max(-200,min(0,under(x+p.centre[0]+p.v[0]*o,y-.01,z+p.centre[2]+p.v[2]*o)-e.floor)));const deep=-min(0,...e.steps)
      e.rest={cell:spot,deep,top:1.5+deep+e.b.pieces.reduce((a,p)=>max(a,p.centre[1]+p.v[1]*o),0)}
    }
  }
  return {list,lying,step,get pieces(){return count},get cut(){return cut},get waiting(){return late.length}}
}

// --- for the graphics card
// Rule: the shape never changes after the break, so it is sent once. Mass: each corner is 16 bytes, each piece one row of numbers, and the card moves them.
// A corner: place about the piece's middle and distance to the nearest torn edge (1/8192 m), which way it faces, which side it is on, whose piece.
export const VERTEX=16,TEXELS=8,NONE=65535,UNIT=8192
// Sides of a piece: 0 the old skin, 1 a fresh break, 2 a rolled bar.
export function mesh(b,near=b.level>2){
  let data=new ArrayBuffer(3<<14),v=new DataView(data),o=0
  const put1=(piece,n,part,r,rim)=>{for(let k=0;k<3;k++){v.setInt16(o+k*2,round(r[k]*UNIT),true);v.setInt8(o+8+k,round(n[k]*127))}v.setUint16(o+6,rim,true);v.setUint8(o+11,part);v.setUint32(o+12,piece,true);o+=VERTEX}
  const push=(piece,n,part,a,b,c)=>{if(o+3*VERTEX>data.byteLength){const d=new ArrayBuffer(data.byteLength*2);new Uint8Array(d).set(new Uint8Array(data));data=d;v=new DataView(d)}put1(piece,n,part,a[0],a[1]);put1(piece,n,part,b[0],b[1]);put1(piece,n,part,c[0],c[1])}
  b.pieces.forEach((p,piece)=>{
    const other=3-p.face-p.grain,axis=[0,0,0];axis[p.face]=1
    if(p.kind==='beam'){
      const S=near?profile(p):(()=>{const {w,h}=p.section;return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]})(),ends=near?caps:[[0,1,2,3]],turn=(p.grain+1)%3===other,cuts=p.theta?near?12:3:1,n=S.length
      const at=([y,z],k)=>{const r=[0,0,0];r[p.grain]=-p.long/2+p.long*k/cuts;r[other]=y;r[p.face]=z;return r},quad=(N,q)=>{q=turn?q:q.reverse();for(let i=1;i<q.length-1;i++)push(piece,N,2,[q[0],NONE],[q[i],NONE],[q[i+1],NONE])}
      for(let i=0;i<n;i++){const j=(i+1)%n,N=[0,0,0],y=S[j][0]-S[i][0],z=S[j][1]-S[i][1],l=sqrt(y*y+z*z);N[other]=z/l;N[p.face]=-y/l;for(let k=0;k<cuts;k++)quad(N,[at(S[i],k),at(S[j],k),at(S[j],k+1),at(S[i],k+1)])}
      for(const c of ends){const N=[0,0,0];N[p.grain]=-1;quad(N,c.map(i=>at(S[i],0)).reverse());quad(N.map(x=>-x+0),c.map(i=>at(S[i],cuts)))}
      return
    }
    const folds=near?max(1,min(6,round(min(p.theta/.3,p.lead.wide/.12)))):p.theta>.6&&p.lead.wide>.5?2:1 // no more folds than the piece is big enough to show
    for(const s of strips(p,folds)){
      const n=s.x.length,at=(x,y,z)=>{const r=p.lead.e.map((e,q)=>e*x+p.lead.f[q]*y);r[p.face]=z*p.thick/2;return r},[a,cx,cy]=extent(s);if(!(a>0))continue
      for(let i=0;i<n;i++){
        const j=(i+1)%n,x=s.x[j]-s.x[i],y=s.y[j]-s.y[i],l=sqrt(x*x+y*y);if(l<1e-6)continue;const cut=s.torn[i]!==null&&p.torn[s.torn[i]],rim=cut?0:NONE,mid=cut?max(1,min(NONE-1,round(abs(x*(cy-s.y[i])-y*(cx-s.x[i]))/l*UNIT))):NONE
        push(piece,axis,0,[at(cx,cy,1),mid],[at(s.x[i],s.y[i],1),rim],[at(s.x[j],s.y[j],1),rim]);if(!near)continue
        push(piece,axis.map(x=>-x+0),0,[at(cx,cy,-1),mid],[at(s.x[j],s.y[j],-1),rim],[at(s.x[i],s.y[i],-1),rim]);if(s.torn[i]===null)continue
        const N=p.lead.e.map((e,q)=>(e*y-p.lead.f[q]*x)/l),A=at(s.x[i],s.y[i],-1),B=at(s.x[j],s.y[j],-1),C=at(s.x[j],s.y[j],1),D=at(s.x[i],s.y[i],1);push(piece,N,1,[A,NONE],[B,NONE],[C,NONE]);push(piece,N,1,[A,NONE],[C,NONE],[D,NONE])
      }
    }
  })
  const rows=new Float32Array(b.pieces.length*TEXELS*4)
  b.pieces.forEach((p,i)=>{const s=p.shift??[[0,0],[0,0],[0,0]];rows.set([...p.centre,p.theta,...p.v,p.lead.mid,...p.w,p.lead.wide,...p.half,p.face,...p.lead.e,-p.side,...s.map(k=>k[0]),0,...s.map(k=>k[1]),0,p.weight/1e6,p.kind==='beam'?1:0,0,0],i*TEXELS*4)})
  return {vertices:o/VERTEX,data:data.slice(0,o),rows}
}
// Room for many blocks in one buffer. take(n) finds the first gap that fits, or says -1. used() is what must be drawn, joined where it touches.
export function shelves(size){
  whole(size,1,1e9,'size');let gaps=[[0,size]],left=size
  return {size,free:()=>left,
    take(n){whole(n,1,1e9,'length');const i=gaps.findIndex(g=>g[1]>=n);if(i<0)return -1;const g=gaps[i],at=g[0];if(g[1]===n)gaps.splice(i,1);else gaps[i]=[at+n,g[1]-n];left-=n;return at},
    give(at,n){whole(n,1,1e9,'length');whole(at,0,size-n,'place');let i=0;while(i<gaps.length&&gaps[i][0]<at)i++;if(i&&gaps[i-1][0]+gaps[i-1][1]>at||i<gaps.length&&at+n>gaps[i][0])throw new RangeError('that room is free already');gaps.splice(i,0,[at,n]);left+=n;if(i+1<gaps.length&&at+n===gaps[i+1][0]){gaps[i][1]+=gaps[i+1][1];gaps.splice(i+1,1)}if(i&&gaps[i-1][0]+gaps[i-1][1]===at){gaps[i-1][1]+=gaps[i][1];gaps.splice(i,1)}},
    used(){const out=[];let at=0;for(const [a,n] of gaps){if(a>at)out.push([at,a-at]);at=a+n}if(at<size)out.push([at,size-at]);return out}}
}

// --- dust
// What was ground to powder. The air stops it at once, then it hangs, sinks slowly, spreads and thins. Its weight stays in the block's sum all along.
// A tenth of the powder is taken to be fine enough to hang, in motes of 30 micrometres; much less of glass and ice, which break clean. Those shares are choices, not measurements.
const HANGS={1:.012,7:.03},MOTE=3e-5,TINT={1:[.86,.95,.95],2:[.62,.42,.27],3:[.92,.88,.80],4:[.45,.40,.30],5:[.50,.48,.46],6:[.74,.68,.60],7:[.92,.97,1]}
// A stand-in for the air law's air, which has every cloud under five metres (air-rattle, painter). When the air is in, hand it b.dust.weight and leave this out, or the cloud is painted twice.
// One entry of rubble().list in, drawn puffs out: [x,y,z,size, red,green,blue, how much light it stops].
export function puffs(e){
  const d=e.b.dust;if(!(d.weight>0)||!(e.air>0)||e.c<1)return []
  const t=e.air,from=e.from,m=known.get(e.b.mat),sink=.03*t,size=.3+1.5*sqrt(t)/(1+.1*sqrt(t)),cover=3*d.weight/1e6*(HANGS[e.b.mat]??.1)/(2*m.density*MOTE),n=6,tint=TINT[e.b.mat],out=[]
  for(let i=0;i<n;i++){const id=key(e.b.seed^round(d.weight),i+900),j=[1,2,3].map(k=>luck(id,k)-.5),r=size*(.75+.5*luck(id,4)),a=min(.92,cover/n/(3.14*r*r*.3));if(a<.004)continue
    const at=[0,1,2].map(k=>from.x[k]+d.centre[k]+max(-2.5,min(2.5,d.v[k]*.1+e.b.push[k]*.06))*t/(t+.12)+j[k]*size*1.3);at[1]=max(from.floor+r*.35,at[1]+.25*size-sink);out.push([...at,r,...tint,a])}
  return out
}
// The height under one piece of a block. Pieces past a ledge go on down after the block itself has landed.
export const floorOf=(e,i)=>e.floor+max(e.steps?.[i]??0,-e.drop)
