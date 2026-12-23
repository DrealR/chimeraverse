// The director. One lens that keeps both fighters in clear sight, in open air,
// and only cuts when it has a reason.
//   const eye=makeDirector({calm}); const solid=solidOf(arena); const safe=safeOf({width,height,kind})
//   shot=eye.fight({x,v},{x,v},dt,{solid,aspect,play,safe,events,phase,pace,ahead})
//   ahead=scout.follow(arena) while machines fight, with const scout=makeScout(()=>the same arena). Leave it out and the director guesses.
// It takes the page eye's place: the same calls and the same shot, plus cut, why and style.
//
// Rule: a lens is a body. Its place, its aim and its opening each ride three equal
// lags, so a blow can change where it is going but never jerk it there.
// Mass: the look is laid by hand. Five kinds of shot, how full each one is, how long
// one is held, and how much more it wants two whole fighters than a large one.
import {CELL,X,Y,Z} from './city.mjs'
import {STEP} from './arena.mjs'
import {TALL} from './look.mjs'
import {forward,lens,turn} from './voyage.mjs'
const {hypot,floor,abs,min,max,sqrt,exp,log,sin,cos,tan,atan,atan2,asin,sign,PI}=Math
export const styles=Object.freeze(['wide','close','shoulder','street','orbit'])
// Why a picture may change at once: the first one, a wall, a hidden fighter, a blow, a win, a new round, or a shot that has said its piece.
export const reasons=Object.freeze(['open','wall','sight','hit','win','ready','apart','turn'])
const BROAD=2.24,TIGHT=-1.35,LOOSE=.85,TOP=Y*CELL+6
// How full each kind of shot is, and the lens it likes, in vertical degrees.
const KIND={wide:{fill:.68,deg:50},close:{fill:.90,deg:34},shoulder:{fill:.88,deg:58},street:{fill:.82,deg:52},orbit:{fill:.80,deg:28}}
export const BIG=4.5e6 // joules: about one blow in five is this heavy
export const BEAT=1.2 // seconds a shot is held before anything but a wall may end it
// The hand: how quickly the lens answers and what it cares about. Tuned on cities 1 to 12, measured on others.
export const HAND=Object.freeze({move:6,turn:8,wider:13,closer:3.2,tighten:10,brace:.25,every:6,rubble:.25,order:1,steep:.2,easy:.75,size:.6,bulk:.4,dark:.72,one:.6,better:.12,gain:1.2,long:7,beat:BEAT,try:16,near:.5,reach:60,glides:12,stir:.4,swap:4,over:1,wrong:5,cover:.6,clear:1.5,swing:.65,track:8.6,bump:5,last:3,full:1.3,again:.6,reel:7.6,draw:6,lookon:.25,lean:.1,arms:12,settle:.12,lost:.35,worthy:.3,sure:.6,hurry:4,clearly:8,ahead:.5})
const real=(v,other=0,most=1e5)=>typeof v==='number'&&v>-most&&v<most?v:other
const point=(p,other)=>Array.isArray(p)&&p.length===3&&p.every(v=>typeof v==='number'&&abs(v)<1e5)?p:other

// Everything that is not the standing city, a block at a time: rubble, falling pieces now and shortly, and the cells the city is about to refill.
function stray(s,times,put,home){
  const L=s.loose,back=s.phase!=='fight';for(let n=0,j=0;n<L.n;n++,j+=3){put(L.x[j],L.x[j+1],L.x[j+2],1);if(back)home(L.home[n])}
  for(const q of s.slabs)for(const t of times){const g=q.angle+q.spin*t,c=cos(g),d=sin(g),w=q.way,e=q.axis,ax=q.at[0]+q.v[0]*t,ay=q.at[1]+q.v[1]*t,az=q.at[2]+q.v[2]*t
    for(const b of q.blocks){const o=b.o,up=o[1],out=o[0]*w[0]+o[2]*w[2],side=o[0]*e[0]+o[1]*e[1]+o[2]*e[2],h=out*c+up*d;put(ax+w[0]*h+e[0]*side,ay+up*c-out*d+e[1]*side,az+w[2]*h+e[2]*side,t?2:3);if(back&&!t)home(b.home)}}
}
const spot=(x,y,z)=>{const i=floor(x/CELL+X/2),j=floor(y/CELL),k=floor(z/CELL+Z/2);return i<0||j<0||k<0||i>=X||j>=Y||k>=Z?-1:i+X*(k+Z*j)}
// What the lens may not enter and what light may not pass: 1 stops light, 2 stops the lens, 3 is a wall.
export function solidOf(a){
  const s=a.s,cells=s.grid.cells,mark=new Uint32Array(cells.length);let now=0
  const add=(i,bits)=>{if(i>=0&&i<mark.length)mark[i]=(mark[i]>>>2===now?mark[i]:now<<2>>>0)|bits},put=(x,y,z,bits)=>add(spot(x,y,z),bits),home=i=>add(i,2)
  const at=(x,y,z)=>{if(y<0)return 3;if(x<0||z<0||x>=X||y>=Y||z>=Z)return 0;const i=x+X*(z+Z*y);if(cells[i])return 3;const m=mark[i];return m>>>2===now?m&3:0}
  const solid=p=>(at(floor(p[0]/CELL+X/2),floor(p[1]/CELL),floor(p[2]/CELL+Z/2))&2)!==0
  solid.at=at;solid.refresh=()=>{now=(now+1)%1e9;stray(s,[0,.1,.2],put,home)}
  return solid
}
// The part of the picture the page's own words leave free, as -1 to 1 each way.
export function safeOf({width,height,kind='page'}={}){
  const w=max(200,min(8192,real(width,1280))),h=max(200,min(8192,real(height,720))),low=w<600?(h>700?240:142):124,edge=kind==='stream'?.05*w:14,head=kind==='stream'?max(74,.05*h):74
  return {left:-1+2*edge/w,right:1-2*edge/w,top:1-2*head/h,bottom:-1+2*low/h}
}
// Rule: three equal lags in a row. Error falls as (a + bt + ct^2)e^(-wt), solved exactly, so any picture rate gives the same path.
const lag=()=>{let x=0,v=0,a=0;const at=(g,gv,w,t)=>{const p=x-g,q=v-gv,b=q+w*p,c=(a+2*w*q+w*w*p)/2;return g+gv*t+(p+(b+c*t)*t)*exp(-w*t)};return {get x(){return x},get v(){return v},at,set(n,m=0){x=n;v=m;a=0},step(g,gv,w,t){const p=x-g,q=v-gv,b=q+w*p,c=(a+2*w*q+w*w*p)/2,e=exp(-w*t),s=p+(b+c*t)*t,s1=b+2*c*t,s2=2*c;x=g+gv*t+s*e;v=gv+(s1-w*s)*e;a=(s2-2*w*s1+w*w*s)*e;return x}}}

const CORNERS=[[1,1],[1,-1],[-1,1],[-1,-1]],BESIDE=[[1,0],[-1,0],[0,1],[0,-1]],WAYS=[[.3,0,1],[-.3,0,1],[.75,0,1],[-.75,0,1],[0,-.3,1],[0,.25,1],[0,-.6,1.1],[0,0,.72],[0,0,1.4],[.4,-.35,1],[-.4,-.35,1]]
const EVERY=12,MARK=252
// Rule: the arena is a pure function of its seed. Nobody playing, a twin run a second ahead is the future, not a guess.
// follow(a) keeps the twin ahead and checks every fighter against what it said. One wrong number and it is never believed again.
export function makeScout(make,{ahead=2}={}){
  const RIDE=48,N=Math.ceil(max(.1,min(3,real(ahead,2)))/STEP),FAR=N+RIDE+2,L=FAR+256,at=new Float64Array(L*6),ride=new Float64Array(L*3),when=new Int32Array(L).fill(-1),news=[],twin=make(),size=twin.s.grid.cells.length;let lost=false,now=0
  const shots=Array.from({length:Math.ceil(FAR/EVERY)+2},()=>{const c=new Uint8Array(size);return {tick:-1,c,at:(x,y,z)=>{if(y<0)return 3;if(x<0||z<0||x>=X||y>=Y||z>=Z)return 0;const v=c[x+X*(z+Z*y)];return v?v<MARK?3:v-MARK:0}}})
  // The whole city, photographed every tenth of a second: a copy of the cells with the strays drawn in as MARK plus their bits.
  const photo=t=>{const q=shots[t/EVERY%shots.length],c=q.c,add=(i,b)=>{if(i<0||i>=size)return;const v=c[i];if(!v)c[i]=MARK+b;else if(v>=MARK)c[i]=MARK+(v-MARK|b)};c.set(twin.s.grid.cells);q.tick=t;stray(twin.s,[0],(x,y,z,b)=>add(spot(x,y,z),b),i=>add(i,2))}
  // Rule: a running average with soft ends. The middle of the pair, .4 s of past and .4 s of future in it, so a blow bends its path and never breaks it.
  const bell=Array.from({length:2*RIDE+1},(_,i)=>(1+cos(PI*(i-RIDE)/(RIDE+1)))/2),whole=bell.reduce((a,b)=>a+b)
  const smooth=t=>{const j=(t%L)*3;for(let i=0;i<3;i++){let n=0;for(let k=-RIDE;k<=RIDE;k++){const q=max(0,t+k)%L*6;n+=bell[k+RIDE]*(at[q+i]+at[q+i+3])}ride[j+i]=n/whole/2}}
  const keep=()=>{const t=twin.s.tick,j=t%L;if(t%EVERY===0)photo(t);when[j]=t;for(let i=0;i<3;i++){at[j*6+i]=twin.s.f[0].x[i];at[j*6+i+3]=twin.s.f[1].x[i]}if(t>=RIDE)smooth(t-RIDE);for(const e of twin.s.events){const E=real(e.energy,0,1e12);if(e.type==='win'||e.type==='ready'||(e.type==='hit'||e.type==='soak'||e.type==='spring'||e.type==='collapse')&&E>=BIG)news.push({what:e.type==='win'||e.type==='ready'?e.type:'hit',tick:t,energy:E})}}
  const read=(from,w,t,out)=>{const u=max(max(0,floor(now)-200),min(now+N,now+t/STEP)),n=floor(u),k=u-n,a=n%L*w,b=(n+1)%L*w;for(let i=0;i<w;i++)out[i]=k?from[a+i]+(from[b+i]-from[a+i])*k:from[a+i];return out},one=new Float64Array(6),two=new Float64Array(3)
  keep();const seer={
    // Both fighters t seconds from now, hero then rival, and the smooth middle of the pair. The answer is overwritten by the next call.
    at:t=>read(at,6,t,one),mid:t=>read(ride,3,t,two),
    // The first big thing inside the next t seconds, and how long until it lands.
    news(t){for(const n of news)if(n.tick>now&&n.tick<=now+t/STEP)return {what:n.what,energy:n.energy,left:(n.tick-now)*STEP};return null},
    // What stands and what flies t seconds from now, asked the way solidOf().at is asked. Null when no photograph is near enough.
    city(t){const n=Math.round((now+t/STEP)/EVERY)*EVERY,q=shots[n/EVERY%shots.length];return q.tick===n?q.at:null},get tick(){return now},ahead:N*STEP}
  // late is how far the picture is behind the last step, in steps, for a page that draws between them.
  return {get lost(){return lost},follow(a,most=24,late=0){
    if(lost)return null;const t=a.s.tick;for(let n=0;n<most&&twin.s.tick<t+FAR;n++){twin.step([]);keep()}while(news.length&&news[0].tick<=t)news.shift()
    if(twin.s.tick<t+FAR)return null;const j=t%L,f=a.s.f;if(when[j]!==t||[0,1,2].some(i=>at[j*6+i]!==f[0].x[i]||at[j*6+i+3]!==f[1].x[i])){lost=true;return null}
    now=t-max(0,min(1,real(late,0)));return seer}}
}
export function makeDirector({calm=false,hand}={}){
  const h_={...HAND,...hand},E=[lag(),lag(),lag()],yaw=lag(),tilt=lag(),open=lag()
  // Calm viewers get a slower hand.
  const soft=calm?.72:1,WE=h_.move*soft,WC=h_.track*soft,WD=h_.reel*soft,WA=h_.turn*soft,WO=h_.wider*soft,WI=h_.closer*soft,LEAD=3/WA
  const goal=[0,0,0],go=[0,0,0],mid=[0,0,0],vm=[0,0,0];let style='wide',why='open',started=false,taken=null,since=0,tick=0,order=0,breath=0,push=0,rest=9,beat=null,good=null,asked=null,last=null,shown=null
  // Everything the scoring needs, laid out flat once per plan: both fighters now and at later moments.
  const T=[0,.12,.3,.55,.85],TW=[.28,.27,.22,.14,.09],P=T.map(()=>new Float64Array(6));let seer=null,live=null,riding=false,H,R,VH,VR,look,aspect,safe,play,m,tyMin,tyMax,sw,sh,sx,sy
  const reachOf=t=>.6*(1-exp(-t/.6)) // speeds here last about half a second
  const rode=[0,0,0,0,0,0,0],Q=[0,0,0],F={fit:0,ty:0,small:0,large:0,cx:0,cy:0,near:0,apart:9,way:0,one:[0,0,0,0],f:[0,0,0],r:[0,0,0],u:[0,0,0]}
  // Rule: light walks from block to block. A wall stops it and rubble only dims it. Returns 1 clear, 0 hidden.
  // With far set it returns how many metres it got instead.
  let DUST=1e9
  function light(ax,ay,az,bx,by,bz,bits,short,far){
    const dx=bx-ax,dy=by-ay,dz=bz-az,l=hypot(dx,dy,dz);if(l<1e-6)return far?0:1
    const gx=ax/CELL+X/2,gy=ay/CELL,gz=az/CELL+Z/2,ix=dx>0?1:-1,iy=dy>0?1:-1,iz=dz>0?1:-1,qx=dx?CELL*l/abs(dx):1/0,qy=dy?CELL*l/abs(dy):1/0,qz=dz?CELL*l/abs(dz):1/0;let x=floor(gx),y=floor(gy),z=floor(gz)
    let nx=dx?(dx>0?x+1-gx:gx-x)*qx:1/0,ny=dy?(dy>0?y+1-gy:gy-y)*qy:1/0,nz=dz?(dz>0?z+1-gz:gz-z)*qz:1/0,t=0,dim=1;const end=l-short;DUST=1e9
    for(let n=0;t<end&&n<400;n++){const b=look(x,y,z);if(b){if((b&bits)===bits){if(t>1||!far)return far?t:0}else if(b&1){dim=h_.rubble;if(t>1.5&&t<DUST)DUST=t}}if(far&&(y>=Y||x<0||z<0||x>=X||z>=Z))return l;if(nx<ny&&nx<nz){t=nx;nx+=qx;x+=ix}else if(ny<nz){t=ny;ny+=qy;y+=iy}else{t=nz;nz+=qz;z+=iz}}
    return far?l:dim
  }
  const clear=(ax,ay,az,bx,by,bz)=>light(ax,ay,az,bx,by,bz,2,0)>0
  const cell=(x,y,z)=>look(floor(x/CELL+X/2),floor(y/CELL),floor(z/CELL+Z/2))&2
  const roomy=(x,y,z,d)=>y>1.6+d*.2&&!(cell(x,y,z)||cell(x+d,y,z)||cell(x-d,y,z)||cell(x,y+d,z)||cell(x,y,z+d)||cell(x,y,z-d)||cell(x,max(.1,y-d),z))
  // Rule: a lens of half height ty shows a body of height h, z metres away, as h/(2 ty z) of the picture.
  function frame(ex,ey,ez,p,fill){
    const a0=p[0]-ex,a1=p[1]-ey,a2=p[2]-ez,b0=p[3]-ex,b1=p[4]-ey,b2=p[5]-ez,la=max(.5,hypot(a0,a1,a2)),lb=max(.5,hypot(b0,b1,b2));let f0=a0/la+b0/lb,f1=a1/la+b1/lb,f2=a2/la+b2/lb;const lf=hypot(f0,f1,f2);if(lf<.7){F.ty=F.fit=99;F.small=F.large=0;return F}
    f0/=lf;f1/=lf;f2/=lf;const ch=max(1e-6,hypot(f0,f2)),r0=-f2/ch,r2=f0/ch,u0=-r2*f1,u1=r2*f0-r0*f2,u2=r0*f1,za=a0*f0+a1*f1+a2*f2,zb=b0*f0+b1*f1+b2*f2
    const xa=(a0*r0+a2*r2)/za,xb=(b0*r0+b2*r2)/zb,ya=(a0*u0+a1*u1+a2*u2)/za,yb=(b0*u0+b1*u1+b2*u2)/zb,wa=BROAD/2/za,wb=BROAD/2/zb,ha=TALL/2/za,hb=TALL/2/zb
    const x0=min(xa-wa,xb-wb),x1=max(xa+wa,xb+wb),y0=min(ya-ha,yb-hb),y1=max(ya+ha,yb+hb),zn=min(za,zb),zf=max(za,zb)
    const fit=max((x1-x0)/2/(aspect*sw),(y1-y0)/2/sh,TALL/(2*zn*.62))/fill,ty=max(tyMin,fit);F.fit=fit;F.ty=ty;F.near=zn;F.way=(xb-xa)/(wa+wb);F.apart=max(abs(F.way),abs(ya-yb)/(ha+hb));F.small=TALL/(2*ty*zf);F.large=TALL/(2*ty*zn);F.cx=(x0+x1)/2;F.cy=(y0+y1)/2;const n=za<=zb;F.one[0]=n?xa:xb;F.one[1]=n?ya:yb;F.one[2]=n?wa:wb;F.one[3]=n?ha:hb;F.f[0]=f0;F.f[1]=f1;F.f[2]=f2;F.r[0]=r0;F.r[1]=0;F.r[2]=r2;F.u[0]=u0;F.u[1]=u1;F.u[2]=u2;return F
  }
  // What a picture is worth: two whole fighters first. Size only counts for what can be seen.
  function value(q,a,b,p,ex,ey,ez){
    const both=min(a,b),steep=abs(asin(max(-1,min(1,q.f[1]))))
    let v=both*(1+(armed?h_.bulk:h_.size)*min(1.15,max(0,log(max(1e-4,q.small)/.014)/2.2))+.12*min(1,q.large/.3))+h_.one*max(a,b)-h_.steep*max(0,steep-h_.easy)-(q.fit>tyMax?.5*min(1.4,q.fit/tyMax-1)+.15:0)-(q.near<8?.05*(8-q.near):0)
    if(q.apart<h_.clear)v-=h_.cover*(1-q.apart/h_.clear) // one body in front of the other
    return v
  }
  let sight=0,lasts=0
  function worth(ex,ey,ez,i,fill){
    const p=P[i],q=frame(ex,ey,ez,p,fill);if(q.ty>=99)return -1
    let a=light(ex,ey,ez,p[0],p[1],p[2],3,.8),b=a>0?light(ex,ey,ez,p[3],p[4],p[5],3,.8):0
    if(i<2&&a>0&&b>0){a=(a+light(ex,ey,ez,p[0],p[1]+TALL*.4,p[2],3,.8)+light(ex,ey,ez,p[0],p[1]-TALL*.4,p[2],3,.8))/3;b=(b+light(ex,ey,ez,p[3],p[4]+TALL*.4,p[5],3,.8)+light(ex,ey,ez,p[3],p[4]-TALL*.4,p[5],3,.8))/3}
    sight+=TW[i]*min(a,b);return value(q,a,b,p,ex,ey,ez)
  }
  // How much of the picture a near wall fills, from nine looks.
  function shut(ex,ey,ez,p,fill){const q=frame(ex,ey,ez,p,fill),ty=min(tyMax,q.ty),tx=ty*aspect;let n=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=i*.8*tx,b=j*.8*ty;if(light(ex,ey,ez,ex+10*(q.f[0]+q.r[0]*a+q.u[0]*b),ey+10*(q.f[1]+q.u[1]*b),ez+10*(q.f[2]+q.r[2]*a+q.u[2]*b),3,0)===0)n++}return n/9}
  // Left stays left. A new lens may not swap the fighters over.
  // Rule: the rival is on the right when (rival x hero) . up is positive, both seen from the lens. Turning on the spot hardly changes it. Moving does.
  const swaps=()=>order!==0&&abs(F.way)>1&&sign(F.way)!==order
  const seenFrom=(x,y,z,p,yw,tl)=>{const a0=p[0]-x,a1=p[1]-y,a2=p[2]-z,b0=p[3]-x,b1=p[4]-y,b2=p[5]-z,s=sin(tl);return -sin(yw)*s*(b1*a2-b2*a1)+cos(tl)*(b2*a0-b0*a2)+cos(yw)*s*(b0*a1-b1*a0)}
  // The same in widths of a body, for the two as they stand now. Nothing when one of them is behind the lens.
  const wayFrom=(x,y,z,yw,tl)=>{const f=forward(yw,tl),za=(H[0]-x)*f[0]+(H[1]-y)*f[1]+(H[2]-z)*f[2],zb=(R[0]-x)*f[0]+(R[1]-y)*f[1]+(R[2]-z)*f[2];return za>1&&zb>1?seenFrom(x,y,z,[...H,...R],yw,tl)/(BROAD*(za+zb)/2):0}
  // Walk one way of filming through the next second. Where is it blocked, what does it show?
  // Rule: stop when even a perfect rest could not beat the best way so far. The answer is the same and most walks end early.
  const REST=TW.map((_,i)=>TW.slice(i+1).reduce((a,b)=>a+b,0))
  function walk(at,fill,glide,need=-1e9){
    const most=1+(armed?h_.bulk:h_.size)*1.15+.12+h_.one
    let v=0,px=0,py=0,pz=0;sight=lasts=0
    for(let i=0;i<T.length;i++){at(T[i]);const x=Q[0],y=Q[1],z=Q[2]
      if(i&&!glide||i){if(!roomy(x,y,z,i<2?1.7:1.1)||!clear(px,py,pz,x,y,z)){v-=armed?h_.bump*(1.1-T[i]):i===1?2.4:i===2?1.1:TW[i]*3;break}} // past a wall there is nothing to see
      else if(!glide&&!roomy(x,y,z,2.1))return -9
      v+=TW[i]*worth(x,y,z,i,fill);if(swaps()){if(!glide&&i===0&&h_.order)return -9;if(sign(seenFrom(E[0].x,E[1].x,E[2].x,P[i],yaw.x,tilt.x))===order)v-=.7*TW[i]}
      if(i===1)v-=.5*shut(x,y,z,P[i],fill);px=x;py=y;pz=z;lasts=i+1;if(v+most*REST[i]<need)break}
    return v
  }
  const follow=(g,u,fill,need)=>walk(t=>{for(let i=0;i<3;i++)Q[i]=E[i].at(g[i],u[i],WE,t)},fill,true,need)
  const stand=(e,kk,fill,need)=>walk(t=>{for(let i=0;i<3;i++)Q[i]=e[i]+vm[i]*kk*t},fill,false,need)

  // Rule: light runs both ways. Each fighter is a lamp. Where both lamps shine, a lens sees both.
  // How far each lamp reaches in 720 directions, once. After that a place costs two looks in a table.
  const NY=40,NT=18,LOWEST=-1.25,SPAN=(PI/2-LOWEST)/NT,FAR=100,lamps=[0,1,2,3].map(()=>new Float32Array(NY*NT))
  function shine(){for(let q=0;q<2;q++){const p=P[1],x=p[q*3],y=p[q*3+1],z=p[q*3+2];for(let j=0;j<NT;j++){const e=LOWEST+(j+.5)*SPAN,c=cos(e)*FAR,g=sin(e)*FAR;for(let i=0;i<NY;i++){const a=(i+.5)/NY*2*PI;lamps[q][i+NY*j]=light(x,y,z,x+sin(a)*c,y+g,z-cos(a)*c,3,0,true);lamps[q+2][i+NY*j]=DUST}}}}
  // How well lit a place is, counting the directions beside it: a gap one block wide is not a place to stand.
  function lit(q,ex,ey,ez){const p=P[1],d0=ex-p[q*3],d1=ey-p[q*3+1],d2=ez-p[q*3+2],l=hypot(d0,d1,d2),a=atan2(d0,-d2),i=floor((a<0?a+2*PI:a)/(2*PI)*NY)%NY,j=min(NT-1,floor((asin(max(-1,min(1,d1/max(1e-6,l))))-LOWEST)/SPAN)),D=lamps[q];if(j<0)return 0;let n=0;const w=min(l,FAR-1)-1
    if(D[i+NY*j]<w)return 0;for(const [u,v] of BESIDE){const jj=j+v;if(jj<0||jj>=NT){n++;continue}if(D[(i+u+NY)%NY+NY*jj]>=w)n++}return (.4+.6*n/BESIDE.length)*(lamps[q+2][i+NY*j]<w?h_.rubble:1)}
  const at3=(y,t,l)=>{const c=cos(t);return [mid[0]-sin(y)*c*l,mid[1]-sin(t)*l,mid[2]+cos(y)*c*l]}
  // How far back a lens must stand to hold the pair at one angle.
  function back(y,t,deg,fill,p=P[0]){const d0=p[3]-p[0],d1=p[4]-p[1],d2=p[5]-p[2],f=forward(y,t),r0=cos(y),r2=sin(y),u0=-r2*f[1],u1=r2*f[0]-r0*f[2],u2=r0*f[1],ty=tan(deg*PI/360)*m,hx=abs(d0*r0+d2*r2)/2+1.1,hy=abs(d0*u0+d1*u1+d2*u2)/2+2.1,hz=abs(d0*f[0]+d1*f[1]+d2*f[2])/2;return max(9,max(hx/(aspect*sw*ty),hy/(sh*ty))/fill)+hz}
  // The five kinds of shot, as places to stand around the pair.
  function places(only){
    const out=[],add=(s,e,deg)=>{if(e[1]>2.6&&e[1]<420)out.push({style:s,e,v:0})},p=P[0],d0=p[3]-p[0],d1=p[4]-p[1],d2=p[5]-p[2],gap=hypot(d0,d1,d2),axis=gap>1&&hypot(d0,d2)>.5?atan2(d0,-d2):yaw.x,want=n=>!only||only===n
    const N=24;for(let i=0;i<N;i++){const y=axis+PI*2*(i+.5)/N
      if(want('wide'))for(const t of [-.1,-.32,-.55,-.78])add('wide',at3(y,t,back(y,t,KIND.wide.deg,KIND.wide.fill)))
      if(want('close')&&(only||gap<90))for(const t of [.2,-.05,-.28,-.5,-.72])for(const d of only?[34]:[34,60])add('close',at3(y,t,back(y,t,d,KIND.close.fill)))
      if(want('orbit'))for(const t of [-.95,-1.13,-1.32])for(const d of only?[28]:[28,50]){const l=back(y,t,d,KIND.orbit.fill);add('orbit',at3(y,t,only?max(140,l):l))}
      if(want('street')&&mid[1]>14&&(only||mid[1]<110))for(const l of [18,34,55])add('street',[mid[0]-sin(y)*l,4.4,mid[2]+cos(y)*l])}
    if(want('shoulder')&&gap>7&&(only||gap<90)){const h=max(1e-6,hypot(d0,d2)),q=h>gap*.2?[-d2/h,d0/h]:[cos(yaw.x),sin(yaw.x)];for(const n of [1,-1])for(const s of [1,-1])for(const u of [.6,2.4,4.6])for(const l of [6.5,9]){const o=n>0?0:3;add('shoulder',[p[o]-d0/gap*n*l+q[0]*s*3,p[o+1]-d1/gap*n*l+u,p[o+2]-d2/gap*n*l+q[1]*s*3])}}
    return out
  }
  // Every place, ranked by the lamps alone.
  function rank(only,mood){
    const p=P[1],out=[];for(const c of places(only)){
      const q=frame(c.e[0],c.e[1],c.e[2],p,KIND[c.style].fill);if(q.ty>=99||h_.order&&swaps())continue
      const plain=value(q,1,1,p,...c.e)-1.12+(c.style===style?-.05:0)+(mood?.[c.style]??0)
      for(const kk of [.5,0,1]){const t=T[1]*kk,x=c.e[0]+vm[0]*t,y=c.e[1]+vm[1]*t,z=c.e[2]+vm[2]*t,a=lit(0,x,y,z),both=a>0?min(a,lit(1,x,y,z)):0;if(both>0)out.push({style:c.style,e:c.e,k:kk,v:both*(1+plain)+(both>.8?.1:0)})}}
    return out.sort((a,b)=>b.v-a.v)
  }
  // The place that is worth most when looked at properly. A cut that hardly moves looks like a mistake.
  function find(list,mood,free){
    let best=-9,pick=null,n=0;const old=[0,1,2].map(i=>mid[i]-E[i].x),lo=max(1,hypot(...old)),tried=[]
    for(const c of list){
      const d=[0,1,2].map(i=>mid[i]-c.e[i]),l=max(1,hypot(...d));if(!free&&(d[0]*old[0]+d[1]*old[1]+d[2]*old[2])/l/lo>.9&&l>lo*.6&&l<lo*1.7)continue
      if(tried.some(o=>o[3]===c.k&&hypot(o[0]-c.e[0],o[1]-c.e[1],o[2]-c.e[2])<4.5))continue;tried.push([...c.e,c.k]);if(n++>=h_.try)break
      const extra=(c.style===style?-.05:0)+(mood?.[c.style]??0);const w=stand(c.e,c.k,KIND[c.style].fill,best-extra)+extra;if(w>best){best=w;pick={...c,v:w,sight}}
    }
    return pick
  }
  // While a person plays the lens is on an arm: it hangs behind them, looks toward the rival, and may swing, rise, drop,
  // reach or draw in. The arm turns only as the fight turns, so forward stays forward, and a wall may only shorten or tip it.
  // Rule: eye = focus - forward(yaw,tilt) x length, each of the four on its own smooth lag.
  const C=[lag(),lag(),lag()],D=lag(),G={y:0,t:-.2,d:3,c:[0,0,0],v:[0,0,0]},ARMS=[];let arm=null,armed=false,stopped=false
  for(const dy of [.3,-.3,.7,-.7,0])for(const t of [.2,-.05,-.28,-.55,-.85,-1.2])for(const deg of [36,54,74])ARMS.push({dy,t,deg})
  const armEye=(c,y,t,d)=>{const f=forward(y,t);for(let i=0;i<3;i++)Q[i]=c[i]-f[i]*d;return Q}
  // The point between them that sits in the middle of the picture: nearer the one the lens is nearer to.
  function centre(p,y,t,d,out){let k=.5;for(let n=0;n<3;n++){for(let i=0;i<3;i++)out[i]=p[i]+(p[i+3]-p[i])*k;armEye(out,y,t,d);const a=hypot(p[0]-Q[0],p[1]-Q[1],p[2]-Q[2]),b=hypot(p[3]-Q[0],p[4]-Q[1],p[5]-Q[2]);k=a/max(1e-6,a+b)}for(let i=0;i<3;i++)out[i]=p[i]+(p[i+3]-p[i])*k;return out}
  const across=(p,other)=>{const x=p[3]-p[0],z=p[5]-p[2];return hypot(x,z)>5?atan2(x,-z):other} // straight above a rival there is no heading, so keep the old one
  // Where one arm wants everything to be. Swinging round and tilting are one turn, and it has one limit.
  function reachFor(a,p,to=G,t0=tilt.x){const y=across(p,yaw.x-a.dy)+a.dy;{const dy=turn(yaw.x,y),dt=a.t-t0,k=min(1,h_.swing/max(1e-6,hypot(dy,dt)));to.y=yaw.x+dy*k;to.t=t0+dt*k}const d=a.d??back(y,a.t,a.deg,.8,p);to.d=log(d);centre(p,to.y,a.t,d,to.c)
    const ty=exp(open.x),tx=ty*aspect,f=forward(yaw.x,t0),r0=cos(yaw.x),r2=sin(yaw.x),k=(max(-1,min(1,(vm[0]*r0+vm[2]*r2)/70))*.2-sx)*tx*d,n=-sy*ty*d,near=hypot(H[0]-to.c[0],H[1]-to.c[1],H[2]-to.c[2]),far=hypot(R[0]-to.c[0],R[1]-to.c[1],R[2]-to.c[2]),q=near/max(1e-6,near+far)
    to.c[0]+=r0*k-r2*f[1]*n;to.c[1]+=(r2*f[0]-r0*f[2])*n;to.c[2]+=r2*k+r0*f[1]*n;for(let i=0;i<3;i++)to.v[i]=VH[i]*(1-q)+VR[i]*q;return to}
  const armAt=(g,t,c=C,d=D,tl=tilt)=>{for(let i=0;i<3;i++)go[i]=c[i].at(g.c[i],g.v[i],WC,t);return armEye(go,yaw.at(g.y,0,WA,t),tl.at(g.t,0,WA,t),exp(d.at(g.d,0,WD,t)))}
  // From a new place the arm at once swings to where it wants to be, so a place is judged by that swing and not as a still.
  const C2=[lag(),lag(),lag()],D2=lag(),t2=lag(),G2={y:0,t:0,d:3,c:[0,0,0],v:[0,0,0]}
  const swing=q=>{for(let i=0;i<3;i++)C2[i].set(q.c[i],vm[i]);D2.set(log(q.d));t2.set(q.t);reachFor(q.arm,[...H,...R],G2,q.t);return t=>armAt(G2,t,C2,D2,t2)}
  // Try the arms: the lamps pick a dozen, and those are walked through the next second.
  function reachOut(){
    const trial={y:0,t:0,d:0,c:[0,0,0],v:[0,0,0]},p=P[1],list=[];for(const a of ARMS){const y=across(p,yaw.x-a.dy)+a.dy,d=back(y,a.t,a.deg,.8,p);centre(p,y,a.t,d,go);const e=[...armEye(go,y,a.t,d)];if(e[1]<2.6)continue;const q=frame(e[0],e[1],e[2],p,.84);if(q.ty>=99)continue;const l=lit(0,...e),both=l>0?min(l,lit(1,...e)):0;list.push([both*(1+value(q,1,1,p,...e))-h_.lean*abs(a.dy)-.1*abs(a.t-tilt.x),a])}
    list.sort((a,b)=>b[0]-a[0]);let best=-99,pick=null,seen=0;for(const a of [arm,...list.slice(0,h_.arms).map(q=>q[1])]){if(!a)continue;const g=reachFor(a,P[0],trial),cost=h_.lean*abs(a.dy)+(a===arm?0:h_.settle),v=walk(t=>armAt(g,t),.84,true,best+cost)-cost;if(v>best){best=v;pick=a;seen=sight}}
    arm=pick??arm??ARMS[2];return {v:best,sight:seen}
  }
  // A wall is in the way: the same heading, another height or length, in one step.
  function redraw(must,than,shutAt){
    const p=P[0],y=yaw.x,list=[];for(const t of [.2,-.05,-.28,-.55,-.85,-1.2,-1.4])for(const deg of [36,54,74,99]){const d=deg===99?max(6,back(y,t,74,.8,p)*.6):back(y,t,deg,.8,p),q={t,d,c:[...centre(p,y,t,d,go)],arm:{dy:0,t,deg:min(74,deg)}};q.v=walk(swing(q),.84,false);q.see=sight;q.lasts=lasts;if(q.v>-8&&(must||q.see>than))list.push(q)}
    list.sort((a,b)=>b.v-a.v);let pick=must&&since<h_.again?null:list.find(q=>q.lasts>=h_.last&&!shutAt(swing(q)));if(!pick&&must)for(const t of [-1.4,-1.1])for(const up of [4,30])if(!pick){const c=[...mid],d=max(40,(TOP+up-c[1])/sin(-t)),q={t,d,c,arm:{dy:0,t,d,deg:54}};if(up===30&&t===-1.1||!shutAt(swing(q)))pick=q} // above every roof there is always room
    if(pick){tilt.set(pick.t);D.set(log(pick.d));for(let i=0;i<3;i++)C[i].set(pick.c[i],vm[i]);arm=pick.arm;yaw.set(yaw.x,yaw.v)}return !!pick
  }
  // Rule: too soon for another cut, so the lens stops dead where it stands and only pans after them.
  function halt(dt){const e=[...armAt(G,0)],a=mid[0]-e[0],b=mid[1]-e[1],c=mid[2]-e[2],d=max(6,hypot(a,b,c));yaw.step(yaw.x+turn(yaw.x,atan2(a,-c)),0,WA,dt);tilt.step(asin(max(-1,min(1,b/d))),0,WA,dt);D.set(log(d));const f=forward(yaw.x,tilt.x);for(let i=0;i<3;i++)C[i].set(e[i]+f[i]*d)}
  // What a seat on the ride is called.
  const named=o=>{const l=hypot(...o),t=asin(max(-1,min(1,-o[1]/max(1,l)))),e=mid[1]+o[1];return t<-.85?'orbit':t>.1&&(e<14||t>.4)?'street':l<20?'shoulder':l<40?'close':'wide'}
  function take(c,reason){if(seer){const m=seer.mid(0);for(let i=0;i<3;i++){goal[i]=c.e[i]-m[i];E[i].set(goal[i])}riding=true;style=c.style;why=reason;since=0;started=true;return}for(let i=0;i<3;i++){E[i].set(c.e[i],vm[i]*c.k);goal[i]=c.e[i];go[i]=vm[i]*c.k}style=c.style;why=reason;since=0;started=true}
  // Where the lens will be. With a scout it rides the smooth middle of the pair, and goal is a seat on that ride.
  function eyeAt(t){if(armed)return armAt(G,t);if(riding){const c=seer.mid(t);for(let i=0;i<3;i++)Q[i]=c[i]+E[i].at(goal[i],0,WE,t)}else for(let i=0;i<3;i++)Q[i]=E[i].at(goal[i],go[i],WE,t);return Q}
  // With a scout the next two seconds are known, so the film is cut the way an editor cuts it: backwards from the end.
  // 912 seats ride along with the pair. Each tenth of a second is judged once, when it first comes into sight, and kept.
  // Rule: best[k] = the most that can still be shown from k on. Bellman's rule, over 20 slices.
  const SLICES=20,TENTH=EVERY*STEP,WALL=-99,SEATS=[],seats=[];let known=null,first=0
  for(const t of [.2,0,-.2,-.4,-.6,-.8,-1,-1.25])for(const l of [14,26,48,80])for(let i=0;i<24;i++){const y=i*PI/12;SEATS.push([-sin(y)*cos(t)*l,-sin(t)*l,cos(y)*cos(t)*l])}
  for(const t of [.5,.85])for(const l of [26,48,80])for(let i=0;i<24;i++){const y=i*PI/12;SEATS.push([-sin(y)*cos(t)*l,-sin(t)*l,cos(y)*cos(t)*l])} // low, looking up
  const COUNT=SEATS.length,slices=Array.from({length:SLICES+2},()=>({n:-1,p:new Float64Array(6),worth:new Float32Array(COUNT),see:new Float32Array(COUNT),big:new Float32Array(COUNT),side:new Int8Array(COUNT),cross:new Uint8Array(COUNT)})),sliceAt=k=>slices[(first+k)%slices.length]
  const best=new Float32Array((SLICES+1)*3),who=new Int16Array((SLICES+1)*3),J={see:0,any:0,big:0,side:0}
  // How much of a fighter shows: head, middle and feet, and both shoulders when those three disagree. Three of five is a fighter you can see.
  function shows(x,y,z,a,b,c,r0,r2){
    const m=light(x,y,z,a,b,c,3,.8),u=light(x,y,z,a,b+TALL*.42,c,3,.8),d=light(x,y,z,a,b-TALL*.42,c,3,.8),low=min(m,u,d),top=max(m,u,d);if(low===1)return 1;if(top<=h_.rubble)return top
    const l=light(x,y,z,a+r0*BROAD*.4,b,c+r2*BROAD*.4,3,.8),q=light(x,y,z,a-r0*BROAD*.4,b,c-r2*BROAD*.4,3,.8),n=(m===1)+(u===1)+(d===1)+(l===1)+(q===1);return n>=3?.8+.05*(n-3):.12*n+.1*top
  }
  // One seat at one moment.
  function judge(x,y,z,p){
    J.see=J.any=J.big=J.side=0;if(!roomy(x,y,z,1.3))return WALL;const q=frame(x,y,z,p,.86);if(q.ty>=99)return -.5
    J.side=abs(q.way)<1?0:sign(q.way);J.big=min(1,q.large/.35)
    let a=shows(x,y,z,p[0],p[1],p[2],q.r[0],q.r[2]);const b=shows(x,y,z,p[3],p[4],p[5],q.r[0],q.r[2]);J.any=max(a,b);if(!a||!b)return value(q,a,b,p,x,y,z)
    const ty=min(tyMax,q.ty)*.75,tx=ty*aspect;let near=0;for(const [u,v] of CORNERS)if(light(x,y,z,x+10*(q.f[0]+q.r[0]*u*tx+q.u[0]*v*ty),y+10*(q.f[1]+q.u[1]*v*ty),z+10*(q.f[2]+q.r[2]*u*tx+q.u[2]*v*ty),3,0)===0)near++
    if(q.fit>tyMax*1.05)a*=.3 // too near to hold both
    J.see=min(a,b);return value(q,a,b,p,x,y,z)-.08*near
  }
  function lookAhead(most){
    const n0=Math.ceil(seer.tick/EVERY-1e-6);if(known!==seer||n0<first||n0>first+SLICES){for(const s of slices)s.n=-1;known=seer}first=n0;let k=0
    for(;k<SLICES;k++){const s=sliceAt(k),n=n0+k;if(s.n===n)continue;if(most--<=0)break;const t=(n*EVERY-seer.tick)*STEP,c=[...seer.mid(t)],was=[...seer.mid(t-TENTH)],half=[...seer.mid(t-TENTH/2)];look=seer.city(t)??live;s.p.set(seer.at(t))
      for(let i=0;i<COUNT;i++){const o=SEATS[i],x=c[0]+o[0],y=c[1]+o[1],z=c[2]+o[2],v=y<2.6?WALL:judge(x,y,z,s.p);s.worth[i]=v;s.see[i]=v>WALL?J.see:0;s.big[i]=J.big;s.side[i]=v>WALL?J.side:0;s.cross[i]=v>WALL&&roomy(half[0]+o[0],half[1]+o[1],half[2]+o[2],1.1)&&clear(was[0]+o[0],was[1]+o[1],was[2]+o[2],x,y,z)?0:1}
      look=live;s.n=n}
    return k
  }
  // Who stands on the left when a seat first shows it clearly. Two fighters in line with the lens have no left and right yet.
  const most3=new Float64Array(3),firstSide=(i,k,K)=>{for(let u=k;u<min(K,k+8);u++){const d=sliceAt(u).side[i];if(d)return d}return 0}
  // The best film from every slice on, for either order of left and right, knowing a shot must be held.
  function schedule(K,hold,mood){
    best.fill(0);who.fill(-1);for(let k=K-1;k>=0;k--){const s0=sliceAt(k);for(let o=0;o<3;o++){best[k*3+o]=best[k*3+3+o];who[k*3+o]=-1}
      for(let i=0;i<COUNT;i++){if(s0.see[i]<.2)continue;let sum=0,lastly=0;const d=firstSide(i,k,K);most3[0]=most3[1]=most3[2]=-1e9;for(let u=k;u<K;u++){const s=sliceAt(u);if(s.worth[i]===WALL||u>k&&s.cross[i])break;sum+=s.worth[i]+mood[u]*s.big[i];if(s.side[i]){if(lastly&&s.side[i]!==lastly)sum-=h_.over;lastly=s.side[i]}if(u+1===K||u+1-k>=hold)for(let o=0;o<3;o++)most3[o]=max(most3[o],sum+(u+1===K?0:best[(u+1)*3+(lastly?1+lastly:o)]))}
        for(let o=0;o<3;o++)if((o===1||d===0||d===o-1)&&most3[o]-h_.gain>best[k*3+o]){best[k*3+o]=most3[o]-h_.gain;who[k*3+o]=i}}}
  }
  // Follow one path from here: stay, or glide to another seat. Returns its worth and the slice where a cut should end it.
  function seat(g,t){const c=seer.mid(t);for(let i=0;i<3;i++)Q[i]=c[i]+E[i].at(g[i],0,WE,t);look=seer.city(t)??live;return Q}
  function follows(g,K,wait,mood){
    let sum=0,soon=0,most=-1e9,end=0,px=0,py=0,pz=0,side=order;const saw=[],any=[];seat(g,0);px=Q[0];py=Q[1];pz=Q[2];for(let k=0;k<K;k++){const s=sliceAt(k),t=(s.n*EVERY-seer.tick)*STEP;let ok=true;for(const h of [.075,.05,.025])if(t>h){seat(g,t-h);if(!roomy(Q[0],Q[1],Q[2],1)){ok=false;break}}seat(g,t);const x=Q[0],y=Q[1],z=Q[2],v=!ok||!clear(px,py,pz,x,y,z)?WALL:judge(x,y,z,s.p);px=x;py=y;pz=z;if(v===WALL){look=live;if(k>=wait)return {most,end,saw,any,soon};return {most:max(most,sum-h_.hurry*(wait-k)+best[k*3+1]),end:k,saw,any,soon}}
      if(J.side&&side&&J.side!==side)sum-=h_.swap;side=J.side||side;saw.push(J.see);any.push(J.any);if(k<h_.clearly)soon+=v;sum+=v+mood[k]*J.big;const o=1+J.side;if(k+1===K){if(sum>=most){most=sum;end=K}}else if(k+1>=wait){const m=sum+best[(k+1)*3+o];if(m>most){most=m;end=k+1}}}
    look=live;return {most,end,saw,any,soon}
  }
  // Aim at where the pair will be when the lens gets there, with more room ahead of them than behind.
  const A=new Float64Array(6)
  function aim(t){eyeAt(t);return aimFrom(Q[0],Q[1],Q[2],t,style)}
  function aimFrom(x,y,z,t,kind){
    if(seer)A.set(seer.at(t));else for(let i=0;i<3;i++){A[i]=H[i]+VH[i]*t;A[i+3]=R[i]+VR[i]*t}
    const q=frame(x,y,z,A,min(.94,KIND[kind].fill*h_.full));if(q.ty>=99)return null
    const ty=max(tyMin,min(tyMax,q.ty)),tx=ty*aspect,room=max(-1,min(1,(vm[0]*q.r[0]+vm[2]*q.r[2])/70))*.2;let a=q.cx-sx*tx+room*tx,b=q.cy-sy*ty
    // Rule: too wide for any lens, so the nearer one stays inside the edge and the other may leave. It starts at nothing where both just fit.
    if(q.fit>tyMax){const [u,v,w,h]=q.one,k=min(1,(q.fit/tyMax-1)*4),inside=(c,p,half,size)=>c+k*(max(p+size-half,min(p-size+half,c))-c);a=inside(a+sx*tx,u,tx*sw*.9,w)-sx*tx;b=inside(b+sy*ty,v,ty*sh*.9,h)-sy*ty}
    const f=[0,1,2].map(i=>q.f[i]+q.r[i]*a+q.u[i]*b),l=hypot(...f)
    return {yaw:atan2(f[0],-f[2]),tilt:max(-1.45,min(1.3,asin(max(-1,min(1,f[1]/l))))),ty}
  }
  // How wide the lens must be to hold both from the aim it will have t seconds on.
  function hold(t,yg,tg){
    const y=yaw.at(yg,0,WA,t),e=tilt.at(tg,0,WA,t),f=forward(y,e),r0=cos(y),r2=sin(y),u0=-r2*f[1],u1=r2*f[0]-r0*f[2],u2=r0*f[1],s=reachOf(t),p=seer?.at(t);eyeAt(t);const x0=Q[0],y0=Q[1],z0=Q[2];let ty=0
    for(const [b,v,n] of [[H,VH,0],[R,VR,3]]){const d0=(p?p[n]:b[0]+v[0]*s)-x0,d1=(p?p[n+1]:b[1]+v[1]*s)-y0,d2=(p?p[n+2]:b[2]+v[2]*s)-z0,z=d0*f[0]+d1*f[1]+d2*f[2];if(z<1)return tyMax;const x=(d0*r0+d2*r2)/z,q=(d0*u0+d1*u1+d2*u2)/z,w=BROAD*.5/z,h=TALL*.5/z;ty=max(ty,(x+w)/(aspect*safe.right),(-x+w)/(aspect*-safe.left),(q+h)/safe.top,(-q+h)/-safe.bottom)}
    return ty
  }

  function fight(h,r,dt,o={}){
    // Only finite numbers come in. A bad one leaves the fighter where it last was.
    H=point(h?.x,good?.H??[-17,62,0]);R=point(r?.x,good?.R??[17,62,0]);const pace=max(0,min(4,real(o.pace,1)))
    const vel=q=>{const v=point(q?.v,null);if(!v)return [0,0,0];const l=hypot(...v),s=pace*min(1,600/max(1,l));return v.map(n=>n*s)};VH=vel(h);VR=vel(r);good={H:[...H],R:[...R]}
    dt=max(0,min(.05,real(dt,1/60)));aspect=max(.3,min(4,real(o.aspect,16/9)));play=o.play===true
    const g=typeof o.solid==='function'?o.solid:null;look=live=g?.at??((x,y,z)=>g?.([(x+.5-X/2)*CELL,(y+.5)*CELL,(z+.5-Z/2)*CELL])?3:0)
    const b=o.safe??{},left=max(-1,min(-.2,real(b.left,-.92))),right=max(.2,min(1,real(b.right,.92))),top=max(.2,min(1,real(b.top,.88))),bottom=max(-1,min(-.1,real(b.bottom,-.86)));safe={left,right,top,bottom};sw=(right-left)/2;sh=(top-bottom)/2;sx=(right+left)/2;sy=(top+bottom)/2
    m=aspect<1.15?min(1.75,1.15/aspect):1;tyMin=m*tan((58+26*TIGHT)*PI/360);tyMax=m*tan((58+26*LOOSE)*PI/360)
    for(let i=0;i<3;i++){mid[i]=(H[i]+R[i])/2;vm[i]=(VH[i]+VR[i])/2}
    const only=styles.includes(o.style)?o.style:null;seer=typeof o.ahead?.mid==='function'&&!play&&!only?o.ahead:null
    // Getting on or off the ride, or the player's arm, keeps the place and the speed of the lens.
    if(armed&&!play){const e=[...armAt(G,0)],n=[...armAt(G,1/240)];for(let i=0;i<3;i++){E[i].set(e[i],(n[i]-e[i])*240);goal[i]=e[i];go[i]=vm[i]}armed=riding=false;arm=null;rode[6]=0}
    if(armed){}else if(seer&&!riding&&started){const c=[...seer.mid(0)],d=seer.mid(dt);for(let i=0;i<3;i++){const v=dt?(d[i]-c[i])/dt:0;E[i].step(goal[i],go[i],WE,dt);E[i].set(E[i].x-c[i],E[i].v-v);goal[i]=E[i].x}riding=true}
    else if(!seer&&riding){for(let i=0;i<3;i++){E[i].step(goal[i],0,WE,dt);E[i].set(E[i].x+rode[i]+rode[i+3]*dt,E[i].v+rode[i+3]);goal[i]+=rode[i]+rode[i+3]*dt;go[i]=vm[i]}riding=false}
    else if(started)for(let i=0;i<3;i++){E[i].step(goal[i],riding?0:go[i],WE,dt);if(!riding)goal[i]+=go[i]*dt}
    if(seer){const c=seer.mid(0);for(let i=0;i<3;i++){rode[i+3]=dt&&rode[6]?(c[i]-rode[i])/dt:0;rode[i]=c[i]}rode[6]=1}else rode[6]=0
    const gap=hypot(H[0]-R[0],H[1]-R[1],H[2]-R[2]);let cut=false,mood=null

    // What just happened. A big blow makes the lens lean in and let go. Three a second at most.
    rest+=dt;if(Array.isArray(o.events))for(const e of o.events.slice(0,400)){const type=e?.type,J=real(e?.energy,0,1e12);if(['hit','clash','soak','spring','collapse','win'].includes(type)&&J>=4e6){if(!calm&&rest>=1/3){push+=min(.17,.105*sqrt(J/1.2e7))*7*Math.E;rest=0}if(J>=BIG)beat={what:'hit',left:.25}}if(type==='win'||type==='ready')beat={what:type,left:.6}}
    if(beat&&(beat.left-=dt)<0)beat=null
    {const w=7,q=(push+w*breath)*dt,e=exp(-w*dt),n=(breath+q)*e;push=(push-w*q)*e;breath=n}

    if(taken){const l=lens(taken);for(let i=0;i<3;i++){E[i].set(l.eye[i],vm[i]);goal[i]=l.eye[i];go[i]=vm[i]}yaw.set(real(taken.yaw),real(taken.spin));tilt.set(real(taken.tilt));open.set(log(max(tyMin,min(tyMax,m*tan((58+26*real(taken.wide))*PI/360)))));riding=armed=false;style='wide';why='open';taken=null;started=true;since=-.6}
    since+=dt
    if(play&&!armed){ // take the lens where it was one picture ago and hang it on the arm, which then takes this picture's step
      if(!started){yaw.set(across([...H,...R],0)+.3);tilt.set(-.25);D.set(log(30));open.set(log(m*tan(29*PI/180)));for(let i=0;i<3;i++)C[i].set(mid[i],vm[i]);arm=ARMS[1]}
      else{const f=forward(yaw.x,tilt.x),d=max(6,min(120,(mid[0]-E[0].x)*f[0]+(mid[1]-E[1].x)*f[1]+(mid[2]-E[2].x)*f[2])),a=[cos(yaw.x)*cos(tilt.x),0,sin(yaw.x)*cos(tilt.x)],b=[-sin(yaw.x)*sin(tilt.x),cos(tilt.x),cos(yaw.x)*sin(tilt.x)];for(let i=0;i<3;i++)C[i].set(E[i].x-E[i].v*dt+f[i]*d,E[i].v+d*(a[i]*yaw.v+b[i]*tilt.v));D.set(log(d));arm=null}
      armed=true;riding=false}
    // Where each will be, as far as the first standing wall on the way.
    const plan=()=>{for(const [b,v,o] of [[H,VH,0],[R,VR,3]]){let was=0,stop=false;for(let i=0;i<T.length;i++){let s=stop?was:reachOf(T[i]);if(!stop&&s>was){const n=min(24,Math.ceil(hypot(...v)*(s-was)/1.5));for(let q=1;q<=n;q++){const u=was+(s-was)*q/n;if(look(floor((b[0]+v[0]*u)/CELL+X/2),floor((b[1]+v[1]*u)/CELL),floor((b[2]+v[2]*u)/CELL+Z/2))===3){stop=true;s=was+(s-was)*(q-1)/n;break}}}for(let j=0;j<3;j++)P[i][o+j]=b[j]+v[j]*s;was=s}}}
    // Is there a wall where the lens is, or where it will be in a twentieth of a second? The scout's photographs on either side of now beat any guess about a falling piece.
    const near0=riding||seer?seer?.city(-.049)??live:live,near1=seer?.city(.049)??live,nearby=(x,y,z)=>near0(x,y,z)|near1(x,y,z)
    const blockedAt=put=>{if(seer)look=nearby;put(0);let px=Q[0],py=Q[1],pz=Q[2],hit=!roomy(px,py,pz,.75);for(const t of [1/60,.05]){if(hit)break;put(t);const x=Q[0],y=Q[1],z=Q[2];hit=!roomy(x,y,z,.95)||!clear(px,py,pz,x,y,z);px=x;py=y;pz=z}look=live;return hit}
    const wallAhead=()=>blockedAt(eyeAt),crossed=o=>{const c=seer.mid(0),x=c[0]+o[0],y=c[1]+o[1],z=c[2]+o[2],a=aimFrom(x,y,z,0,named(o));return !a||order!==0&&wayFrom(x,y,z,a.yaw,a.tilt)*order<-h_.sure},shutIn=o=>{ // is a seat blocked now, or anywhere on its way through the next half second?
      const put=t=>{const c=seer.mid(t);for(let i=0;i<3;i++)Q[i]=c[i]+o[i]};if(blockedAt(put))return true;let px=Q[0],py=Q[1],pz=Q[2],hit=false
      for(let t=.075;t<h_.ahead&&!hit;t+=.03){const one=seer.city(t-.049)??live,two=seer.city(t+.049)??live;look=(a,b,c)=>one(a,b,c)|two(a,b,c);put(t);const x=Q[0],y=Q[1],z=Q[2];hit=!roomy(x,y,z,1)||!clear(px,py,pz,x,y,z);px=x;py=y;pz=z}look=live;return hit}
    if(armed){let still=false
      if(arm)reachFor(arm,[...H,...R]);let blocked=arm&&started&&wallAhead(),reason=started?null:'open';if(!started||!arm||blocked||tick%h_.every===0){g?.refresh?.();plan();shine();const got=arm?.d&&since<h_.beat&&!blocked?{v:0,sight:1}:reachOut();reachFor(arm,P[0]);blocked=started&&wallAhead()
        if(blocked&&since<h_.again&&(armAt(G,0),roomy(...Q,.75)))still=stopped=true;else if(!started||blocked){redraw(true,0,blockedAt);reason=started?'wall':'open';cut=true}else if(since>=(stopped?h_.again:h_.beat*(calm?1.8:1))&&got.sight<h_.lost&&redraw(false,got.sight+h_.worthy,blockedAt)){reason='sight';cut=true}}
      tick++;started=true;asked=null
      if(cut){why=reason;since=0;stopped=false;reachFor(arm,[...H,...R])}else if(still)halt(dt);else{for(let i=0;i<3;i++)C[i].step(G.c[i],G.v[i],WC,dt);D.step(G.d,0,WD,dt);yaw.step(G.y,0,WA,dt);tilt.step(G.t,0,WA,dt)}
      const e=armAt(G,0);style=named([e[0]-mid[0],e[1]-mid[1],e[2]-mid[2]])
      A.set([...H,...R]);const q=frame(Q[0],Q[1],Q[2],A,.84);let w=min(tyMax,q.ty>=99?tyMax:q.ty);for(const t of cut?[0,.08]:[0,h_.lookon/2,h_.lookon])w=max(w,hold(t,G.y,G.t));const l=log(max(tyMin,min(tyMax,w)));if(cut)open.set(l);else open.step(l,0,l>open.x?WO:h_.draw*soft,dt)
    }else{
    let blocked=started&&wallAhead();const due=tick++%h_.every===0,ready=seer&&(riding||!started)?lookAhead(started?2:SLICES):0
    // The best open seat for the next moments, worth more than `least`: its number, or -1. Left stays left, unless `any` seat is better than none.
    const refuge=(least,any=false)=>{const list=[];for(let q=0;q<COUNT;q++){let v=0;for(let k=0;k<h_.clearly;k++){const s=sliceAt(k);if(s.worth[q]===WALL||k&&s.cross[q]){v-=h_.clearly-k;break}v+=s.worth[q]}const d=firstSide(q,0,ready);list.push([v-(order&&d&&d!==order?h_.wrong:0),q])}
      list.sort((a,b)=>b[0]-a[0]);let other=-1;for(const [v,q] of list.slice(0,90)){if(v<=least)break;if(shutIn(SEATS[q]))continue;if(!crossed(SEATS[q]))return q;if(other<0)other=q}return any?other:-1}
    if(ready>=8){
      if(!started||blocked||seer.tick%EVERY<2&&since!==0){
        const K=ready,left=max(0,h_.beat*(calm?1.8:1)-since),hold=Math.ceil(h_.beat*(calm?1.8:1)/TENTH-1e-6),wait=Math.ceil(left/TENTH-1e-6),news=seer.news(K*TENTH),mood=new Float32Array(SLICES)
        if(news&&news.what!=='ready')for(let k=0;k<K;k++){const t=k*TENTH-news.left;if(t>-.4&&t<.5)mood[k]=h_.near}
        schedule(K,hold,mood);let pick=null,go_=null,reason=null
        if(started){const now=E.map(q=>q.x),l=hypot(...now),list=[];pick=follows(goal,K,wait,mood);go_=[...goal]
          for(let i=0;i<COUNT;i++){const o=SEATS[i],d=hypot(o[0]-now[0],o[1]-now[1],o[2]-now[2]);if(d>h_.reach||d<2)continue;let v=-.03*d;for(let k=5;k<K;k++){const s=sliceAt(k);if(s.worth[i]===WALL||s.cross[i]){v-=2;break}v+=s.worth[i]}list.push([v,i])}
          list.sort((a,b)=>b[0]-a[0]);for(const [,i] of list.slice(0,h_.glides)){const w=follows(SEATS[i],K,wait,mood);w.most-=h_.stir;if(w.most>pick.most){pick=w;go_=SEATS[i]}}
          for(let i=0;i<3;i++)goal[i]=go_[i];blocked=wallAhead()
        }
        let seat_=null;const o=order+1,c=who[o],dark=pick?pick.saw.slice(0,12).reduce((a,b)=>a+b,0)/min(12,max(1,pick.saw.length)):0
        if(!started)reason='open';else if(blocked)reason='wall';else if(wait<=0&&c>=0&&best[o]>pick.most){const seen=sliceAt(0);reason=dark<.97?(gap>90?'apart':'sight'):news&&news.left<.8&&since>2.2?news.what:since>(calm?10:h_.long)?'turn':null}
        if(reason==='wall'||reason==='open'&&c<0||reason&&(shutIn(SEATS[c])||crossed(SEATS[c]))){ // no time to plan: the best open seat for the next half second
          if(reason!=='wall'&&reason!=='open')reason=null;else seat_=refuge(-4,true)}
        // Rule: a picture of nobody is no picture. No seat may hold both, and then a seat that shows one of them is worth a cut.
        if(!reason&&pick&&wait<=0&&pick.any.slice(0,h_.clearly).every(v=>v<.2)&&(seat_=refuge(pick.soon+h_.gain))>=0)reason='sight'
        if(reason){const i=seat_??c;
          const m=seer.mid(0),e=i<0?[0,max(TOP+4-m[1],40),20]:SEATS[i];cut=true;take({e:e.map((v,k)=>v+m[k]),style:named(e)},reason)}
      }
      asked=only
    }else if(!started||blocked||due||only!==asked){
      g?.refresh?.();plan();shine()
      const same=started&&only===asked,list=rank(only,null);let bestV=-9,bestS=0,best=null
      if(same){
        // Ways to go on from here: ride along, half along or stand still, and swing, rise, sink, near or draw back,
        // or drift to a better-lit place close by.
        const fill=KIND[style].fill,now=E.map(q=>q.x),rel=now.map((v,i)=>v-mid[i]),l=max(4,hypot(...rel)),y0=atan2(-rel[0],rel[2]),t0=asin(max(-1,min(1,-rel[1]/l))),ways=[[now,1,.02],[[...goal],0,0]]
        if(!only)for(const [dy,dl,s] of WAYS)ways.push([at3(y0+dy,max(-1.35,min(.9,t0+dl)),max(8,l*s)),1,.03*(abs(dy)+abs(dl))]);let n=0
        for(const c of list){const d=hypot(c.e[0]-now[0],c.e[1]-now[1],c.e[2]-now[2]);if(d>34||d<3)continue;if(ways.some(w=>w[0]===c.e))continue;ways.push([c.e,1,.002*d]);if(++n>=8)break}
        for(const [e,moves,cost] of ways){if(e[1]<3)e[1]=3;for(const kk of !moves?[-1]:[1,.5,0]){const u=kk<0?[...go]:vm.map(v=>v*kk),v=follow(e,u,fill,bestV+cost)-cost;if(v>bestV){bestV=v;bestS=sight;best={e:[...e],u}}}}
        if(best)for(let i=0;i<3;i++){goal[i]=best.e[i];go[i]=best.u[i]}
      }
      // Is there a reason to cut?
      const stuck=blocked&&wallAhead(),free=since>=h_.beat*(calm?1.8:1);let reason=!started?'open':only!==asked?'turn':stuck?'wall':null
      if(!reason&&free&&!only){
        if(beat&&since>2.2){reason=beat.what;mood=beat.what==='hit'?(gap<34?{close:.2,shoulder:.16}:null):beat.what==='win'?{close:.2,street:.12}:{orbit:.25,wide:.15}}
        else if(bestS<h_.dark)reason=gap>90?'apart':'sight'
        else if(since>(calm?10:h_.long))reason='turn'
      }
      if(reason){
        const must=reason==='open'||reason==='wall'||only!==asked,lost=reason==='sight'||reason==='apart',c=find(mood?rank(only,mood):list,mood,must||lost)
        if(c&&(must||(lost?c.sight>bestS+h_.better:c.sight>=bestS-.04&&c.v>bestV-.12))){cut=true;take(c,reason)}
        if(must&&!cut||cut&&wallAhead()){cut=true;take({style:'orbit',k:1,e:[mid[0],max(TOP+4,mid[1]+40),mid[2]+20]},reason)} // above every roof there is always room
      }
      asked=only
    }
    const soon=riding?[0,.08,.16,.25,.35,.5,.7,.9,1.1].filter(t=>t<=h_.brace):[0,.12]
    // Aim and open.
    if(cut){const a=aim(0);if(a){const b=riding?aim(.1):null;yaw.set(a.yaw,b?max(-4,min(4,turn(a.yaw,b.yaw)*10)):0);tilt.set(a.tilt,b?max(-3,min(3,(b.tilt-a.tilt)*10)):0);let w=a.ty;for(const t of soon)w=max(w,hold(t,a.yaw+yaw.v*t,a.tilt+tilt.v*t));open.set(log(min(tyMax,w)))}}
    else{const a=aim(LEAD);if(a){const y=yaw.x+max(-.9,min(.9,turn(yaw.x,a.yaw))),t=tilt.x+max(-.8,min(.8,a.tilt-tilt.x));yaw.step(y,0,WA,dt);tilt.step(t,0,WA,dt)
      const l=log(max(tyMin,min(tyMax,max(a.ty,...soon.map(q=>hold(q,y,t))))));open.step(l,0,l>open.x?WO:riding?h_.tighten*soft:WI,dt)}}
    }
    if(abs(yaw.x)>40)yaw.set(turn(0,yaw.x),yaw.v)
    const ty=max(tyMin*.9,min(tyMax,exp(open.x)))*(1-breath),e=[...eyeAt(0)],f=forward(yaw.x,tilt.x),dist=max(3,hypot(mid[0]-e[0],mid[1]-e[1],mid[2]-e[2])),way=wayFrom(e[0],e[1],e[2],yaw.x,tilt.x)
    // Who a viewer last saw on the left. While that is unclear, the lens that last showed it says whether they have changed places since.
    if(abs(way)>1){order=sign(way);shown=[...e,yaw.x,tilt.x]}else if(shown){const w=wayFrom(...shown);if(abs(w)>h_.sure)order=sign(w)}
    return last={x:[e[0]+f[0]*dist-cos(yaw.x)*dist*.13,e[1]+f[1]*dist-dist*.1,e[2]+f[2]*dist-sin(yaw.x)*dist*.13],yaw:yaw.x,tilt:tilt.x,lean:calm?0:max(-.05,min(.05,-yaw.v*.03)),dist,wide:(atan(ty/m)*360/PI-58)/26,side:1,spin:yaw.v,cut,why,style}
  }
  return {fight,hold(shot){taken=shot}}
}
