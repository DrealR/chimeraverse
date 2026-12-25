import {postWorld} from '../posts/world.mjs'
// One universe, one up. Every city stands on the top of its world, so the way
// out of one sky and into the next is a single arch. The camera needs only a
// heading and a tilt. Two numbers that move smoothly cannot flip.
//
// Rule: speed grows with the room around you, so leaving the ground, crossing
// and coming down all feel like one push. Mass: cloud, sea, ring and stars.
const {PI,cos,sin,acos,atan2,hypot,min,max,exp,log,abs,sqrt,sign,floor}=Math
export const ease=t=>{t=min(1,max(0,t));return t*t*t*(10+t*(6*t-15))}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const turn=(a,b)=>{const d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d}
// Small worlds, in metres. You can see each one curve from a rooftop.
export const worlds=Object.freeze([
  {key:'spark',name:'Spark City',top:[0,0,0],R:6000,air:820,gravity:1,seed:4,city:'four',sun:[.52,.36,-.78],sky:[.17,.36,.74],glow:[1,.55,.27],sea:[.012,.10,.15],land:[.09,.15,.10],cloud:.52,ring:1.5},
  {key:'lantern',name:'Lantern Reach',top:[47000,5200,-33000],R:4700,air:700,gravity:1.2,seed:9,city:'four',sun:[-.6,.27,-.75],sky:[.33,.24,.52],glow:[1,.42,.33],sea:[.04,.05,.13],land:[.19,.10,.10],cloud:.42,ring:0},
  {key:'bell',name:'Bell Deep',top:[-14000,-3600,-62000],R:7400,air:980,gravity:.8,seed:21,city:'four',sun:[.2,.44,.87],sky:[.10,.42,.52],glow:[.98,.75,.42],sea:[.01,.13,.13],land:[.17,.15,.07],cloud:.6,ring:0}
].map(w=>Object.freeze({...w,at:Object.freeze(sub(w.top,[0,w.R,0]))})).concat([postWorld])) // the last one is kept for the town of a post (../posts/world.mjs)
export const heart=Object.freeze({at:[11500,7000,-29500],size:5200}) // the Super Atom, between them all, low in every city's sky so its light comes in along the streets
export const height=(w,p)=>hypot(...sub(p,w.at))-w.R
// Where the edge of a round world sits below level, seen from height h.
export const dip=(R,h)=>acos(R/(R+max(0,h)))
export const nearest=p=>worlds.reduce((a,w)=>{const h=height(w,p);return h<a.h?{w,h}:a},{h:1/0})

const soft=a=>-1.1+.14*log(1+exp((a+1.1)/.14)) // a floor with no corner in it
// The arch. Four points: here, straight up, straight up over there, there.
export function voyage(from,to,{seconds=30,start=60,end=60,side=0}={}){
  const span=hypot(to[0]-from[0],to[2]-from[2]),rise=min(26000,max(span*.34,9000)),P=[from,add(from,[0,rise,0]),add(to,[0,rise,0]),to]
  const heading=atan2(to[0]-from[0],-(to[2]-from[2]))
  const at=s=>{const q=1-s,a=q*q*q,b=3*q*q*s,c=3*q*s*s,d=s*s*s;return [0,1,2].map(k=>a*P[0][k]+b*P[1][k]+c*P[2][k]+d*P[3][k])}
  // Walk the arch once, so the clock can ask for metres.
  const N=6000,walked=new Float64Array(N+1);let last=from;for(let i=1;i<=N;i++){const p=at(i/N);walked[i]=walked[i-1]+hypot(...sub(p,last));last=p}
  const total=walked[N],place=m=>{m=min(total,max(0,m));let a=0,b=N;while(b-a>1){const c=a+b>>1;walked[c]<=m?a=c:b=c}const w=walked[b]-walked[a];return at((a+(w>0?(m-walked[a])/w:0))/N)}
  // Speed is multiplied, not added to. The push you feel is the rate of its logarithm.
  const M=3000,bump=u=>ease(u/.46)*ease((1-u)/.46),speedAt=(u,k)=>exp(log(start)*(1-u)+log(end)*u+k*bump(u))
  const far=k=>{let m=0;for(let i=0;i<M;i++)m+=speedAt((i+.5)/M,k)*seconds/M;return m}
  let lo=0,hi=16;for(let i=0;i<60;i++){const k=(lo+hi)/2;far(k)<total?lo=k:hi=k}
  const k=(lo+hi)/2,gone=new Float64Array(M+1);for(let i=0;i<M;i++)gone[i+1]=gone[i]+speedAt((i+.5)/M,k)*seconds/M
  const fix=total/gone[M]
  const metres=t=>{const u=min(1,max(0,t/seconds))*M,i=min(M-1,floor(u)),f=u-i,h=seconds/M,v0=speedAt(i/M,k)*h,v1=speedAt((i+1)/M,k)*h,d=gone[i+1]-gone[i];return (gone[i]+d*f+(v0-v1)*f*(1-f)*.5)*fix}
  const A=nearest(from).w,B=nearest(to).w
  return {seconds,total,heading,from,to,A,B,rise,at(t){
    const x=place(metres(t)),v=speedAt(min(1,max(0,t/seconds)),k)*fix,ha=height(A,x),hb=height(B,x),u=t/seconds
    // Near a world, keep its edge a little under the middle. Far out, look at the next one.
    const near=(w,h)=>(1-ease((h/w.R-.12)/1.5)),wa=near(A,ha)*(1-ease((u-.3)/.25)),wb=near(B,hb)*ease((u-.45)/.25),wm=max(0,1-wa-wb)
    const flat=hypot(B.at[0]-x[0],B.at[2]-x[2]),aim=atan2(B.at[1]+B.R*.5-x[1],max(flat,1)),edge=(w,h)=>.17-dip(w.R,h)*.86
    const tilt=(wa*edge(A,ha)+wb*edge(B,hb)+wm*soft(aim))/(wa+wb+wm)
    return {x,v,u,heading,tilt,lean:.2*sin(2*PI*u)*(side||1)*ease(u/.2)*ease((1-u)/.2),wide:min(1,log(max(1,v/80))/log(120)),height:min(ha,hb),world:ha<hb?A:B}
  }}
}
// A structure from one dimension further out: the 24-cell, turned in four
// directions at once and seen from ours. Its 96 edges never bend. The shadow does.
export const cell24=(()=>{const v=[];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)for(const a of [-1,1])for(const b of [-1,1]){const p=[0,0,0,0];p[i]=a;p[j]=b;v.push(p.map(x=>x/Math.SQRT2))}
  const e=[];for(let i=0;i<24;i++)for(let j=i+1;j<24;j++)if(abs(hypot(...v[i].map((x,k)=>x-v[j][k]))-1)<1e-9)e.push([i,j]);return Object.freeze({points:v,edges:e})})()
export function shadow4(t,deep=2.1){
  const [c1,s1,c2,s2,c3,s3]=[cos(t*.21),sin(t*.21),cos(t*.13),sin(t*.13),cos(t*.09),sin(t*.09)]
  return cell24.points.map(([x,y,z,w])=>{[x,w]=[x*c1-w*s1,x*s1+w*c1];[y,z]=[y*c2-z*s2,y*s2+z*c2];[z,w]=[z*c3-w*s3,z*s3+w*c3];const k=deep/(deep-w);return [x*k,y*k,z*k,w]})
}
// The camera rides a spring with no bounce: it can be late, never sudden.
export function spring(value,rate){let v=0;return {get value(){return value},set value(x){value=x;v=0},get speed(){return v},step(goal,dt,r=rate){const w=r,x=value-goal,q=(v+w*x)*dt,e=exp(-w*dt);value=goal+(x+q)*e;v=(v-w*q)*e;return value}}}
// How wide the lens is open: half the picture's width and height, one metre away.
export const opening=(wide,aspect,kick=0)=>{const flat=(58+26*wide+5*kick)*PI/180,fov=min(2,aspect<1.15?2*Math.atan(Math.tan(flat/2)*min(1.75,1.15/aspect)):flat),ty=Math.tan(fov/2);return {fov,tx:ty*aspect,ty}}
// The nearest place to stand, facing one way, that holds both fighters. Hero h, rival r.
// The words at the foot of the picture need more room than the top does.
const READ=.12,FAR=42 // the one you follow is never less than this much of the picture's height, and the lens never further off than this
// Who is far off and not rushing about is looked at through a longer glass, from further back: you stay as large as you were and they grow. How far off that begins, how much further until it is whole, and how long the glass gets.
const AWAY=22,DEEP=45,LONG=3.2
// While they rush about, at more than RUSH metres a second and wholly so FULL further on, the lens may fall back by up to BACK of its way again: walls that sweep past close to it turn the same place light and dark many times a second.
const RUSH=110,FULL=160,BACK=.5
const ASIDE=.5,OPEN=90,EDGE_X=.60,BESIDE=.78,SHOULDER=9.5,LOW=.44,HIGH=.62,NEAR=7.6,LEAD=.14
export function hold2(h,r,yaw,tilt,tx,ty,most=min(FAR,4.16/(2*ty*READ)),nearest=NEAR,edge=EDGE_X){
  const f=forward(yaw,tilt),R=[cos(yaw),0,sin(yaw)],U=[R[1]*f[2]-R[2]*f[1],R[2]*f[0]-R[0]*f[2],R[0]*f[1]-R[1]*f[0]],d=sub(r,h),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const x=dot(d,R),y=dot(d,U),z=dot(d,f),mx=edge*tx,lo=LOW*ty,hi=HIGH*ty,both=lo+hi
  const need=max(nearest,nearest-z,(abs(x)/mx-z)/2,(y-hi*z)/both,(-y-lo*z)/both),back=min(most,need),far=max(.1,back+z)
  const pick=(want,a,b,edge)=>a<=b?min(b,max(a,want)):edge
  const ax=pick(-sign(x||1)*.30*tx*back,max(-mx*back,-mx*far-x),min(mx*back,mx*far-x),-sign(x)*mx*back)
  const ay=pick(-.14*ty*back,max(-lo*back,-lo*far-y),min(hi*back,hi*far-y),y>0?-lo*back:hi*back)
  return {f,R,U,back,sx:ax/back/tx,sy:ay/back/ty,held:need<=most,spare:most/need,eye:[0,1,2].map(k=>h[k]-R[k]*ax-U[k]*ay-f[k]*back)}
}
// Places to stand around the pair: behind you, over a shoulder, side on, or higher.
const turns=[0,.35,-.35,.75,-.75,1.15,-1.15,1.5,-1.5],tilts=[0,-.34,.26,-.7],stands=tilts.flatMap(l=>turns.map(t=>[t,l])),flanks=[...stands,...tilts.flatMap(l=>[[1,l],[-1,l]])]
export function makeEye(){
  const yaw=spring(0,4.2),tilt=spring(0,4.2),dist=spring(12,3.6),wide=spring(0,3),lean=spring(0,3.4),sx=spring(-.2,3.8),sy=spring(-.14,3.8),glass=spring(0,2.2),along=spring(0,1.4),haste=spring(0,2);let spare=1,first=true,want=0,stand=stands[1],kept=null,scan=0,slip=null
  const open=aspect=>{const {tx,ty}=opening(wide.value,aspect),g=exp(glass.value);return {tx:tx/g,ty:ty/g,g}}
  // Take over a shot from somewhere else without moving the lens: read back how far and how far off middle it stands.
  const pick=(h,tx,ty)=>{const l=lens(kept),o=sub(h.x,l.eye),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],U=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]],z=dot(o,l.f);slip=null
    // That picture has you outside its edge or behind the lens, so it is no place to follow you from. Begin straight behind you, and let the lens slide over from where it was.
    if(z<1||abs(dot(o,l.r))>1.2*tx*z||abs(dot(o,U))>1.2*ty*z){const D=max(NEAR,min(FAR,hypot(...o)));dist.value=D;sx.value=sy.value=0;slip={t:0,v:l.eye.map((v,k)=>v-(h.x[k]-l.f[k]*D))};kept=null;return}
    dist.value=z;sx.value=dot(o,l.r)/z/tx;sy.value=dot(o,U)/z/ty;kept=null}
  // Look where they will be, but never so far ahead that they leave the picture.
  const soon=(h,r)=>{if(!r.v)return r.x;const gap=hypot(...sub(r.x,h.x)),t=min(min(1,40/(1+gap))*LEAD,(.3*gap+1)/max(hypot(...sub(r.v,h.v)),1e-6));return r.x.map((v,k)=>v+(r.v[k]-h.v[k])*t)}
  const place=(h,at,D,X,Y,tx,ty,dt)=>{const o=[0,1,2].map(k=>-at.R[k]*X*tx-at.U[k]*Y*ty-at.f[k]),e=add(h.x,o,D);if(slip){slip.t+=dt*4;const k=(1+slip.t)*Math.exp(-slip.t);slip.v.forEach((v,i)=>{e[i]+=v*k});if(k<1e-4)slip=null}return {x:[0,1,2].map(i=>e[i]+at.f[i]*D-at.R[i]*D*.13-(i===1?D*.1:0)),yaw:yaw.value,tilt:tilt.value,lean:lean.value,dist:D,wide:wide.value,side:1,spin:yaw.speed,...(glass.value<1e-3?null:{glass:exp(glass.value)})}}
  return {
    // hero and rival in the city's own metres. Returns the shot, still without any world.
    fight(h,r,dt,{solid=()=>false,aspect=16/9,play=false,pan=[0,0],back=1,long=false,across:side=false,over=null,most:cap=0,room=1}={}){ // over: from beside a clash, 0, round to behind h's own shoulder, 1 (over.mjs), in one slow move. room: how much more of the place around you, for the wide view. back: how much sooner than it turns it steps back to keep both of them in
      const rx=soon(h,r),slow=side&&over!==null,round=slow?max(0,min(1,over)):0
      const d=sub(rx,h.x),flat=hypot(d[0],d[2]),far=hypot(...d),goal=atan2(d[0],-d[2])
      // How fast they cross the picture, in turns of the head. A long glass would make a race of it, so then it is short again, and soon.
      const w=r.v?sub(r.v,h.v):d,across=hypot(d[1]*w[2]-d[2]*w[1],d[2]*w[0]-d[0]*w[2],d[0]*w[1]-d[1]*w[0])/Math.pow(max(far,1),2),most=long&&!side?ease((far-AWAY)/DEEP)*(1-ease((across-.25)/.6)):0,reach=max(0,min(most*Math.log(LONG),glass.value+log(spare)));along.step(most,dt,most>along.value?2.5:5);glass.step(reach,dt,reach>glass.value?2.2:5);const {tx,ty,g}=open(aspect),rush=ease((max(hypot(...h.v),r.v?hypot(...r.v):0)-RUSH)/FULL),hurry=haste.step(rush,dt,rush>haste.value?6:.9),near_=min(FAR,4.16/(2*ty*READ)),most_=cap?cap:side?Math.pow(max(FAR,min(130,far*1.1)),(1-round))*Math.pow(SHOULDER,round):min(FAR,near_*(1+BACK*hurry))*room
      if(first){yaw.value=goal+.35;want=goal;first=false}
      if(kept&&slow)want=goal
      if(flat>1)want+=turn(want,goal)*(1-exp(-dt*9*min(1,flat/16))) // straight above a rival there is no heading, so keep the old one
      // A rival high above you: look up as far as it takes to have them under the top edge, and no further.
      const deep=along.value,least=-.95-.25*deep,up=min(1.25,atan2(d[1],max(flat,6))-Math.atan(HIGH*ty)*.8),roof=max(.5,up),level=max(up>.5?up:-.55-.65*deep,min(.42+.3*deep,atan2(d[1],max(flat,6))*(.55+.4*deep)-.09*(1-deep)+pan[1])) // through a long glass it looks along the line from one to the other, or one of them would be out of the picture
      // Close in, stand side on and see both. Far apart, stand behind you and look across.
      const near=1-ease((far-7)/38),ideal=side?(1.25-(cap?0:.25*ease((far-20)/50)))*(1-round)+.38*round:play?.3+.45*near:.34+.8*near // two beams meet: stand beside them, or you would only see your own back. When they are far apart, stand nearer to yours: you are a third larger there, and the other is no smaller (hold2)
      const clear=(p,q)=>{const v=sub(q,p),l=hypot(...v),n=Math.ceil(l/1.1);for(let i=0;i<n;i++){const t=i/n;if(l*(1-t)<1.8)return 1;if(solid(add(p,v,t)))return 0}return 1}
      const pairs=side?[0,22,-16].map(y=>h.x.map((v,k)=>(v+r.x[k])/2+(k===1?y:0))):[] // what opens between two beams wants to be seen as well
      const roofed=p=>{for(let k=1;k<18;k++)if(solid([p[0],p[1]+k*2,p[2]]))return 1;return 0} // under a roof there is no sky and no city, only a dark room
      if(round>.02&&!kept)stand=[(stand[0]<0?-1:1)*ideal,stand[1]*(1-dt*2)]
      else if((scan++&1)===0||kept){let best=-1e9,was=stand;for(const q of side&&!cap?flanks:stands){
        const y=want+pan[0]+q[0],t=max(least,min(roof,level+q[1])),at=hold2(h.x,rx,y,t,tx,ty,most_,NEAR*g*(side?1:room),side&&!cap?BESIDE:EDGE_X)
        const score=(at.eye[1]>1.6?0:-1)+1.1*clear(at.eye,h.x)+clear(at.eye,r.x)+pairs.reduce((n,p)=>n+.6*(p[1]<2||clear(at.eye,p)),0)-.8*roofed(at.eye)+(at.held?0:-.5)-.2*abs(turn(yaw.value,y))-(side?2.2:.34)*abs(abs(q[0])-ideal)-(side?.003:.010)*at.back-.34*abs(q[1])+(q===was?.22:0)+.9*deep*max(-1,min(1,Math.log(at.spare))) // far apart, a place that lets the glass grow is worth more than a clear line: walls in the way open a window
        if(score>best){best=score;stand=q}}}
      if(kept)pick(h,tx,ty)
      // It chases only so far ahead, so its fastest turn is under two and a half degrees a picture.
      yaw.step(yaw.value+max(-1.15,min(1.15,turn(yaw.value,want+pan[0]+stand[0]))),dt,slow?2:4.2);tilt.step(max(least,min(roof,level+stand[1])),dt)
      const speed=hypot(...h.v);wide.step(min(1,speed/620),dt);lean.step(max(-.2,min(.2,-yaw.speed*.08)),dt)
      const at=hold2(h.x,rx,yaw.value,tilt.value,tx,ty,most_,NEAR*g*(side?1:room),side&&!cap?BESIDE:EDGE_X);spare=max(.5,min(1.5,at.spare));const reach_=slow?max(10,.6*dist.value):10,D=dist.step(dist.value+max(-reach_,min(reach_,at.back-dist.value)),dt*back,at.back>dist.value?9:slow?3.4:2.6),X=sx.step(at.sx,dt*back),Y=sy.step(at.sy,dt*back)
      // A wall in the way does not move the lens. The picture opens a window through it instead (see the cell shader).
      return place(h,at,D,X,Y,tx,ty,dt)
    },
    // Between worlds. It looks where they are going, `way` = {heading,tilt,lean,wide}, and turns
    // aside only as far as it must to see the two of them next to each other.
    fly(h,r,dt,way,{aspect=16/9}={}){
      glass.step(0,dt,5);const d=sub(r.x,h.x),flat=hypot(d[0],d[2]),{tx,ty}=open(aspect);if(kept)pick(h,tx,ty)
      const line=atan2(d[0],-d[2]),off=turn(way.heading,line),behind=abs(off)>PI/2?turn(off,off>0?PI:-PI):-off // how far their line is from the way ahead, either way round
      const aside=min(1,flat/12)*ASIDE*max(0,1-abs(behind)/(PI/2))*(behind>0?1:-1)
      want=yaw.value+max(-1.15,min(1.15,turn(yaw.value,way.heading+aside)));yaw.step(want,dt,2.4);tilt.step(way.tilt,dt,3);wide.step(way.wide,dt);lean.step(way.lean,dt)
      // Nothing is in the way out here, so it may stand further back, and it keeps both where they are and where they will be.
      const now=hold2(h.x,r.x,yaw.value,tilt.value,tx,ty,OPEN),at=hold2(h.x,soon(h,r),yaw.value,tilt.value,tx,ty,OPEN),fit=now.back>at.back?now:at,D=dist.step(dist.value+max(-10,fit.back-dist.value),dt,fit.back>dist.value?18:1.3)
      return place(h,at,D,sx.step(fit.sx,dt,12),sy.step(fit.sy,dt,12),tx,ty,dt)
    },
    hold(shot){yaw.value=shot.yaw;tilt.value=shot.tilt;lean.value=shot.lean??0;wide.value=shot.wide??0;glass.value=Math.log(shot.glass??1);want=shot.yaw;kept=shot;first=false}
  }
}
export const mixShot=(a,b,t)=>{const m=(x,y)=>x+(y-x)*t;return {x:a.x.map((v,k)=>m(v,b.x[k])),yaw:a.yaw+turn(a.yaw,b.yaw)*t,tilt:m(a.tilt,b.tilt),lean:m(a.lean,b.lean),dist:m(a.dist,b.dist),wide:m(a.wide,b.wide),side:m(a.side,b.side)}}
export const forward=(yaw,tilt)=>[sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)]
export function lens(shot){const f=forward(shot.yaw,shot.tilt),r=[cos(shot.yaw),0,sin(shot.yaw)];return {eye:[0,1,2].map(k=>shot.x[k]-f[k]*shot.dist+r[k]*shot.side*shot.dist*.13+(k===1?shot.dist*.1:0)),f,r}}
