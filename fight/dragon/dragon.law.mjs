// How the dragon moves and lives. Plain numbers in one object, no drawing, no clock, nothing left to chance (its dice are its seed). Nothing here is a played back movement:
// it wants a velocity, its wings can only give what the air gives them, and what comes out is what you see.
//
//   born({seed, world})         world = {solid(x,y,z), top(x,z), sea, warm:[[x,z,radius,metres a second]], taken(x,z)?: somebody stands there, hides(from,x,z)?: how much somebody stands in the way of seeing it, within(x,z)?: the part whose walls it knows}
//   step(d, who, dt)            who = {at:[x,y,z], face:[x,y,z], speed} somebody near, or null. dt in seconds; anything strange changes nothing.
//   hit(d,n) pick(d,n) give(d,n)   twelve lights, counted in twentieths so that no sum is ever rounded: what leaves it lies on the ground
// Where the numbers come from: README.md.
import {spill,draw_in} from './rattle/laws.mjs'
const {sin,cos,min,max,abs,sqrt,atan2,PI,hypot,floor,exp,round}=Math,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=t=>t*t*(3-2*t),turn=a=>atan2(sin(a),cos(a))
export const MASS=3500,FALL=22,AIR=1.2,WING=144,SPAN=31,STALL=.34,SLOPE=4.6,FULL=240,UNIT=20
export const STAND=4.3,LIE=1.22,DISC=PI*SPAN*SPAN/4,W=MASS*FALL
export const lifting=a=>{const s=a<0?-1:1,b=abs(a);if(b<=STALL)return SLOPE*a;const u=cl((b-STALL)/.42);return s*SLOPE*STALL*(1-.52*ease(u))*max(0,cos(max(0,b-.76)))}
export const lift=(V,a)=>.5*AIR*WING*V*V*lifting(a),drag=(V,c)=>.5*AIR*WING*V*V*(.028+.058*c*c)
export const costs=(F,V)=>F<=0?0:F*max(0,V)+1.8*Math.pow(F,1.5)/sqrt(2*AIR*DISC)/(1+Math.pow((V/9),2)) // watts for a push of F by beating wings: carrying it along, and throwing air down, which moving air does for you
export const SLOW=sqrt(2*W/(AIR*WING*SLOPE*STALL)),CRUISE=sqrt(2*W/(AIR*WING*.6)),BEAT=.62 // m/s, m/s, beats a second: mass, span and wing area give it
const POWER=costs(W,0),MOTES=24
// Feet from the middle of the body, standing: x (its left is +), z ahead. Left fore, right fore, left hind, right hind.
export const HOMES=Object.freeze([[1.30,2.30],[-1.30,2.30],[1.24,-2.86],[-1.24,-2.86]].map(Object.freeze))
const NOBODY=Object.freeze({at:null,face:null,speed:0})
const dice=d=>{d.r=d.r+0x6D2B79F5|0;let t=Math.imul(d.r^d.r>>>15,1|d.r);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
export function born({seed=1,world,center=[0,0],ring=132,high=46,light=12}={}){
  const F=n=>new Float64Array(n),r=seed*0x9E3779B1|0,d={r,world,x:F(3),v:F(3),q:F(4),up:F(3),center:F(3),ring,high,want:F(3),hit:F(3),
    act:'circle',doing:'',t:0,age:0,yaw:0,go:F(3),spot:F(4),has:false,first:true,left:7,stay:false,hunt:{i:0,on:false,n:0,best:-1e9,p:F(4),x:0,y:0,z:0},
    beats:true,beat:0,phase:0,effort:0,alpha:.12,flare:0,spread:1,reserve:1,climbing:false,power:0,wind:F(3),
    low:0,lowV:0,squat:0,feet:HOMES.map(()=>({at:F(3),from:F(3),to:F(3),on:false,s:0})),pace:0,
    look:F(3),gaze:F(3),head:F(3),cares:0,blink:0,nextBlink:2,shut:0,chest:0,jaw:0,wish:'job',calm:0,
    units:round(light*UNIT),mouth:0,took:0,motes:F(MOTES*4),mote:0,breathing:false,asleep:false,tired_:false,spiral:false,face:false,drinks:0,aim:0,way:0,steep:.3,near:0,final:false,round:0,hard:0}
  Object.defineProperties(d,{light:{get:()=>d.units/UNIT},throat:{get:()=>d.mouth/UNIT},taken:{get:()=>d.took/UNIT}})
  d.lying=()=>{let s=0;for(let i=0;i<MOTES;i++)s+=d.motes[i*4+3];return s/UNIT}
  d.center.set([center[0],0,center[1]]);const a=dice(d)*PI*2;d.x.set([center[0]+cos(a)*ring,high+14,center[1]+sin(a)*ring]);d.v.set([-sin(a)*CRUISE,0,cos(a)*CRUISE]);d.up[1]=1;d.yaw=atan2(d.v[0],d.v[2]);d.phase=dice(d)*6;facing(d,d.v[0]/CRUISE,0,d.v[2]/CRUISE);d.gaze.set([sin(d.yaw),0,cos(d.yaw)]);return d
}
// --- twelve lights
const whole=n=>typeof n==='number'&&n>0&&n<Infinity?min(FULL,round(n*UNIT)):0
function drop(d,u,x,y,z){let k=-1;for(let i=0;i<MOTES;i++){const j=(d.mote+i)%MOTES;if(d.motes[j*4+3]===0){k=j;break}}if(k<0)k=d.mote%MOTES;d.mote=k+1;const o=k*4;d.motes[o]=x;d.motes[o+1]=y;d.motes[o+2]=z;d.motes[o+3]+=u}
export function hit(d,n){const ask=whole(n);if(!ask)return 0;const u=spill(d.units,ask);d.units-=u;let left=u,k=0;while(left>0){const p=min(left,UNIT);drop(d,p,d.x[0]+sin(k*2.4)*(2+k*.4),d.x[1],d.x[2]+cos(k*2.4)*(2+k*.4));left-=p;k++}if(d.mouth){d.units+=d.mouth;d.mouth=0}if(!d.units)d.asleep=true;return u/UNIT}
export function pick(d,n){let ask=whole(n),got=0;for(let i=0;i<MOTES&&ask>0;i++){const o=i*4+3,u=spill(d.motes[o],ask);d.motes[o]-=u;ask-=u;got+=u}d.took+=got;return got/UNIT}
export function give(d,n){const u=spill(d.took,whole(n));d.took-=u;d.units+=u;return u/UNIT}
// --- small vector work, in place
const Q=new Float64Array(4),F3=new Float64Array(3),S3=new Float64Array(3),U3=new Float64Array(3)
function facing(d,fx,fy,fz,k=1){ // turns the body so that it points along f with its back toward d.up, by a share k
  const l=hypot(fx,fy,fz)||1;fx/=l;fy/=l;fz/=l;let ux=d.up[0],uy=d.up[1],uz=d.up[2],s=ux*fx+uy*fy+uz*fz;ux-=fx*s;uy-=fy*s;uz-=fz*s;let m=hypot(ux,uy,uz);if(m<1e-4){ux=-fy*fx;uy=1-fy*fy;uz=-fy*fz;m=hypot(ux,uy,uz)||1}ux/=m;uy/=m;uz/=m
  const sx=uy*fz-uz*fy,sy=uz*fx-ux*fz,sz=ux*fy-uy*fx,t=sx+uy+fz,q=Q // columns: side, up, ahead
  if(t>0){const r=sqrt(1+t),i=.5/r;q[3]=.5*r;q[0]=(uz-fy)*i;q[1]=(fx-sz)*i;q[2]=(sy-ux)*i}else if(sx>uy&&sx>fz){const r=sqrt(1+sx-uy-fz),i=.5/r;q[0]=.5*r;q[1]=(ux+sy)*i;q[2]=(fx+sz)*i;q[3]=(uz-fy)*i}else if(uy>fz){const r=sqrt(1+uy-sx-fz),i=.5/r;q[1]=.5*r;q[0]=(ux+sy)*i;q[2]=(fy+uz)*i;q[3]=(fx-sz)*i}else{const r=sqrt(1+fz-sx-uy),i=.5/r;q[2]=.5*r;q[0]=(fx+sz)*i;q[1]=(fy+uz)*i;q[3]=(sy-ux)*i}
  const p=d.q,c=p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+p[3]*q[3]<0?-1:1;let n=0;for(let i=0;i<4;i++){p[i]+=(q[i]*c-p[i])*k;n+=p[i]*p[i]}n=sqrt(n)||1;for(let i=0;i<4;i++)p[i]/=n
}
export function turned(q,x,y,z,o){const a=2*(q[1]*z-q[2]*y),b=2*(q[2]*x-q[0]*z),c=2*(q[0]*y-q[1]*x);o[0]=x+q[3]*a+q[1]*c-q[2]*b;o[1]=y+q[3]*b+q[2]*a-q[0]*c;o[2]=z+q[3]*c+q[0]*b-q[1]*a;return o}
// --- the air: warm places lift, and where this one has flown the air stays warm for a while (the page adds its own trail to `warm`)
function air(d,o){o[0]=o[1]=o[2]=0;const w=d.world.warm;for(let i=0;i<w.length;i++){const c=w[i],r2=(Math.pow((d.x[0]-c[0]),2)+Math.pow((d.x[2]-c[1]),2))/(c[2]*c[2]);if(r2<9)o[1]+=c[3]*exp(-r2)*cl(1.4-d.x[1]/190)}return o}
const topAt=(d,x,z)=>max(d.world.sea,d.world.top(x,z))
// --- flying. `want` is the velocity it would like; the wings answer as well as they can.
function fly(d,dt,most=1.35,firm=.95,slowing=0){
  const x=d.x,v=d.v,w=d.want,a=air(d,d.wind),ax=v[0]-a[0],ay=v[1]-a[1],az=v[2]-a[2],V=hypot(ax,ay,az)||1e-6,dx=ax/V,dy=ay/V,dz=az/V
  const wl=hypot(w[0],w[2])||1;let gx=(w[0]-v[0])*firm-w[0]/wl*slowing,gy=(w[1]-v[1])*max(1.25,firm),gz=(w[2]-v[2])*firm-w[2]/wl*slowing;const gl=hypot(gx,gy,gz),top=1.15*FALL;if(gl>top){gx*=top/gl;gy*=top/gl;gz*=top/gl}
  const fx=MASS*gx,fy=MASS*(gy+FALL),fz=MASS*gz,along=fx*dx+fy*dy+fz*dz;let nx=fx-along*dx,ny=fy-along*dy,nz=fz-along*dz;const need=hypot(nx,ny,nz)||1;nx/=need;ny/=need;nz/=need
  // the back turns toward where the lift should go, no faster than such a body can roll
  const roll=1-exp(-dt*(1.5+V*.035));for(let i=0;i<3;i++)U3[i]=d.up[i];U3[0]+=(nx-U3[0])*roll;U3[1]+=(ny-U3[1])*roll;U3[2]+=(nz-U3[2])*roll;let s=U3[0]*dx+U3[1]*dy+U3[2]*dz;U3[0]-=dx*s;U3[1]-=dy*s;U3[2]-=dz*s;let l=hypot(U3[0],U3[1],U3[2]);if(l<.05){U3[0]=nx;U3[1]=ny;U3[2]=nz;l=1}for(let i=0;i<3;i++)d.up[i]=U3[i]/l
  const press=.5*AIR*WING*V*V,most_=SLOPE*STALL*.96,c=min(most_,need/max(1,press)),wantA=c/SLOPE,hang=1-c*press/need // hang: the share of its weight the still wings cannot hold
  d.alpha+=((hang>.03&&V<SLOW*.9?STALL*1.25:wantA)-d.alpha)*(1-exp(-dt*6));const cN=lifting(d.alpha),L=max(0,cN)*press;let D=drag(V,cN)
  const pull=along+D;let T=0,brake=0;if(pull>0)T=pull;else{brake=min(-pull,press*1.05);T=pull+brake} // more braking than spread wings give: it beats against its own way
  let bx=0,by=0,bz=0,B=0;if(d.beats&&most>0&&(T||need>L)){const short=max(0,need-L);bx=dx*T+nx*short;by=dy*T+ny*short;bz=dz*T+nz*short;if(by<0)by=0;B=hypot(bx,by,bz);const can=W*most*(.45+.55*cl(d.reserve*4));if(B>can){const k=can/B;bx*=k;by*=k;bz*=k;B=can}}
  d.flare+=(cl(brake/max(1,press))-d.flare)*(1-exp(-dt*5))
  const work=B/W;d.effort+=(work-d.effort)*(1-exp(-dt*3));const amp=cl(work*2.6+(work>.03?.22:0));d.beat+=(amp-d.beat)*(1-exp(-dt*(amp>d.beat?3.2:1.7)));const wave=d.phase;if(d.beat>.015)d.phase+=dt*2*PI*BEAT*(1+.50*cl(d.effort))
  const push=1+.55*d.beat*sin(d.phase) // the down stroke carries more than the up stroke: the body rides on it
  const F=1/MASS;v[0]+=dt*F*(L*d.up[0]-(D+brake)*dx+bx*push);v[1]+=dt*(F*(L*d.up[1]-(D+brake)*dy+by*push)-FALL);v[2]+=dt*F*(L*d.up[2]-(D+brake)*dz+bz*push)
  // the way: a step that would end inside a block is not made; it slides along it
  for(let i=0;i<3;i++)F3[i]=x[i];x[0]+=v[0]*dt;x[1]+=v[1]*dt;x[2]+=v[2]*dt;if(d.act!=='leap'&&d.act!=='come'&&d.act!=='sink'||d.x[1]>d.spot[1]+STAND+8)if(d.world.solid(x[0],x[1]-1.6,x[2])){const onX=d.world.solid(x[0],x[1]-1.6,F3[2]),onZ=d.world.solid(F3[0],x[1]-1.6,x[2]);if(onX||!onZ){x[0]=F3[0];v[0]*=-.25}if(onZ||!onX){x[2]=F3[2];v[2]*=-.25}x[1]=F3[1]+max(0,v[1]*dt);v[1]=max(v[1],4)}
  const under=topAt(d,x[0],x[2])+(d.act==='come'||d.act==='sink'?STAND-.02:2.6);if(x[1]<under&&(d.act!=='come'||topAt(d,x[0],x[2])<=d.spot[1]+.1)){x[1]=under;if(v[1]<0)v[1]=0}
  d.power=costs(B,V);d.reserve=cl(d.reserve+dt*(d.power>0?-d.power/POWER/46+.0025:1/70))
  // where the body points: along the air, nose up by its angle to it, upright when it hangs on its wings
  const slow=cl(1-V/17),yaw=atan2(dx,dz);if(V>5&&!d.face)d.yaw+=turn(yaw-d.yaw)*(1-exp(-dt*3))*(1-slow*.7);const hx=sin(d.yaw),hz=cos(d.yaw),k=1-slow,px=dx*k+hx*slow,py=dy*k*.92,pz=dz*k+hz*slow,up=d.alpha*.8+d.flare*.55+slow*.62*cl(hang*1.6),pl=hypot(px,py,pz)||1,cu=cos(up),su=sin(up);facing(d,px/pl*cu+d.up[0]*su,py/pl*cu+d.up[1]*su,pz/pl*cu+d.up[2]*su,1-exp(-dt*3.4))
  d.spread+=(1-d.spread)*(1-exp(-dt*4))
}
// keeps out of the town: looks at what stands in the next seconds of its way
function clearOf(d,extra,skip=1e9){let h=d.world.sea+extra;const V=max(12,hypot(d.v[0],d.v[2])),hx=d.v[0],hz=d.v[2],l=hypot(hx,hz)||1;for(let i=0;i<=6;i++){const s=V*i*.42,x=d.x[0]+hx/l*s,z=d.x[2]+hz/l*s;for(let k=-1;k<=1;k++){const t=topAt(d,x-hz/l*k*11,z+hx/l*k*11)+extra;if(t>h&&t<skip)h=t}}return h}
// Round what is too tall to go over. It thinks thirteen turns through, each the way such a body can fly it for the next three and a half seconds, and takes the one that stays free longest, rather one near where it wants to go.
const WAYS=[0,.25,-.25,.5,-.5,.8,-.8,1.2,-1.2,1.7,-1.7,2.4,-2.4],LOOK=3.5,TICK=.25
function steer(d){const w=d.want,V=hypot(w[0],w[2]);if(V<8)return;const x=d.x,world=d.world,a0=atan2(w[0],w[2]),sp=hypot(d.v[0],d.v[2]),now=sp>4?atan2(d.v[0],d.v[2]):a0,rise=cl(d.v[1],-6,8);let best=-1e9,pick=0,free=LOOK;
  for(let i=0;i<WAYS.length;i++){const goal=turn(a0+WAYS[i]-now);let X=x[0],Z=x[2],h=0,f=LOOK;scan:for(let t=TICK;t<=LOOK;t+=TICK){if(t>.4)h+=cl(goal-h,-.5*TICK,.5*TICK);const s=sin(now+h),c=cos(now+h),v=sp+(V-sp)*cl(t/2.5);X+=s*v*TICK;Z+=c*v*TICK;const y=x[1]+rise*min(t,1.6)-5;if(world.within&&!world.within(X,Z)){f=t;break}const wide=min(1,.3+t*.6);for(let b=-13;b<=13;b+=6.5)if(topAt(d,X+c*b*wide,Z-s*b*wide)>y){f=t-TICK;break scan}}
    const q=f/LOOK*3-abs(WAYS[i])*.36-abs(goal)*.12-abs(WAYS[i]-d.round)*.12;if(q>best){best=q;pick=WAYS[i];free=f}if(!i&&f===LOOK)break}
  d.round=pick;d.hard=pick||free<LOOK?1:0;const s=sin(a0+pick),c=cos(a0+pick),k=free<1.6?.62:1;w[0]=s*V*k;w[2]=c*V*k;if(free<2.2)w[1]=9}
function circle(d,dt){
  const dx=d.x[0]-d.center[0],dz=d.x[2]-d.center[2],a=atan2(dz,dx)+cl(34/d.ring,.12,.9),r=d.ring*(1+.16*sin(d.age*.05)),gx=d.center[0]+cos(a)*r,gz=d.center[2]+sin(a)*r,floor_=clearOf(d,11,d.x[1]+16),want=max(d.high+16*sin(d.age*.043),floor_)
  if(d.x[1]<want-3)d.climbing=true;if(d.x[1]>want+(floor_>=want?9:6))d.climbing=false
  const x=gx-d.x[0],z=gz-d.x[2],l=hypot(x,z)||1,V=d.climbing?CRUISE*.92:CRUISE*.97,rise=d.climbing?cl((want+5-d.x[1])*.30,1.5,9):-3.0;d.want[0]=x/l*V;d.want[2]=z/l*V;d.want[1]=d.beats?rise:max(-6,-3.2-(CRUISE*.9-hypot(d.v[0],d.v[2]))*.5);d.face=false;steer(d);fly(d,dt,1.35,d.hard?2.2:.95)
}
// --- where to come down: flat, wide enough, open above, in sight of whoever is there. A few places a step, so nobody waits for it.
export function rate(world,x,z,yaw,who,o){ // a number, higher is better; below -100 is no place
  const y=world.top(x,z),s=sin(yaw),c=cos(yaw),at=(a,b)=>world.top(x+c*a+s*b,z-s*a+c*b);if(y<world.sea+.5||y>90||world.taken?.(x,z))return -999
  for(const h of HOMES)if(abs(at(h[0],h[1])-y)>.05||abs(at(h[0]*1.12,h[1]+(h[1]>0?.9:-.5))-y)>.05)return -999
  for(let b=-3;b<=3;b+=1.5)if(at(0,b)>y+.05||at(1.6,b)>y+1.2||at(-1.6,b)>y+1.2)return -999
  let v=0;for(let b=-12;b<=11;b+=2.3)if(at(0,b)>y+2.6)v-=b<-5?.8:1.6;for(const a of[5,9,13])for(const m of[1,-1])for(const b of[0,-4])if(at(a*m,b)>y+4.5)v-=.42
  for(const m of[1,-1])for(let b=-3.5;b<=3.6;b+=1.75)if(at(2.7*m,b)>y+.6)v-=.45 // room for its legs: crates beside them are in the way
  if(who?.at){const dx=x-who.at[0],dz=z-who.at[2],l=hypot(dx,dz);if(l<11||l>58)return -999;v-=abs(l-24)*(l>24?.085:.055)+abs(y-(who.at[1]-2.2))*.10;const f=who.face,fl=f?hypot(f[0],f[2])||1:1;if(f){const c=(dx*f[0]+dz*f[2])/l/fl;const g=c*l+7,r=l*sqrt(max(0,1-c*c));v+=.8*c+2.6*ease(cl((c-.72)/.20))-(g>4?min(6,6*max(0,(r+5)/g-.78)):6)}v-=world.hides?.(who.at,x,z,f)??0;const off=abs(turn(atan2(-dx,-dz)-yaw));v-=abs(off-.80)*.55}
  const w=at(0,7.6),w2=at(0,6.2);o.drink=w<=world.sea+.01&&w2<=world.sea+.01&&y<world.sea+3.4?1:0;v+=o.drink*.35;return v
}
const seen=(world,a,x,y,z)=>{const dx=x-a[0],dy=y-a[1]-1,dz=z-a[2],l=hypot(dx,dy,dz),n=floor(l/1.4);for(let i=1;i<n;i++){const u=i/n;if(world.solid(a[0]+dx*u,a[1]+1+dy*u,a[2]+dz*u))return false}return true}
const INFO={drink:0}
function hunt(d,who,dt){const h=d.hunt,N=who?.at?101:71,span=who?.at?1:2;if(!h.on||h.n!==N){h.on=true;h.n=N;h.i=0;h.best=-900;h.x=who?.at?who.at[0]:d.center[0]+(dice(d)-.5)*140;h.z=who?.at?who.at[2]:d.center[2]+(dice(d)-.5)*140;h.x=(floor(h.x/2)+.5)*2;h.z=(floor(h.z/2)+.5)*2}
  for(let k=0;k<260&&h.i<N*N;k++,h.i++){const x=h.x+(h.i%N-(N>>1))*span,z=h.z+((h.i/N|0)-(N>>1))*span,y=d.world.top(x,z);if(y<d.world.sea+.5||y>90)continue;k+=2;for(let q=0;q<8;q++){const yaw=q*PI/4,v=rate(d.world,x,z,yaw,who,INFO);if(v>h.best){k+=12;if((!who?.at||seen(d.world,who.at,x,y+4.5,z))&&!d.world.cluttered?.(x,z)){h.best=v;h.p[0]=x;h.p[1]=y;h.p[2]=z;h.p[3]=yaw;h.drink=INFO.drink}}}}
  if(h.i>=N*N){h.on=false;if(h.best<=-50)return -1;d.spot.set(h.p);d.drinks=h.drink;wayIn(d,who);return 1}return 0}
// The way in: 24 directions, how steep it would have to come down over what stands there (its wings need 13 m on each side). The easiest one, and rather one it is near or somebody sees.
const GATE=95
function wayIn(d,who){const [px,py,pz]=d.spot,near=atan2(d.x[0]-px,d.x[2]-pz),sight=who?.face&&who.at?atan2(px-who.at[0],pz-who.at[2]):null;let best=1e9;for(let i=0;i<24;i++){const a=i*PI/12,s=sin(a),c=cos(a);let m=.16;const far=d.first?170:GATE+15;for(let k=2;k<=far;k+=k<16?2:4)for(let b=-13;b<=13;b+=3.25){if(k<14&&abs(b)>7||k<8&&abs(b)>3.5)continue;m=max(m,(topAt(d,px+s*k+c*b,pz+c*k-s*b)+4-py-STAND)/k);if(d.first&&k>70&&d.world.within&&!d.world.within(px+s*k,pz+c*k))break}
    let v=m+(d.first&&sight!==null?.10*(1-cos(a-sight)):.12*(1-cos(a-near)));if(sight!==null&&cos(a-sight)<-.6)v+=.5;if(v<best){best=v;d.way=a;d.steep=m}}d.final=false;d.spiral=false}
// the first time: it looks for a place, a little every picture, and is then on its way in from far out. True when it is.
export function arrive(d,who){const r=hunt(d,who,0);if(r<=0)return r<0;const s=sin(d.way),c=cos(d.way);let k=cl(72/max(.28,d.steep),85,165);while(k>70&&d.world.within&&!d.world.within(d.spot[0]+s*k,d.spot[2]+c*k))k-=5;d.x[0]=d.spot[0]+s*k;d.x[2]=d.spot[2]+c*k;d.x[1]=max(d.spot[1]+STAND+min(100,max(26,d.steep*k)),topAt(d,d.x[0],d.x[2])+12);d.v[0]=-s*CRUISE*.95;d.v[1]=-2;d.v[2]=-c*CRUISE*.95;d.yaw=atan2(d.v[0],d.v[2]);d.up[0]=0;d.up[1]=1;d.up[2]=0;facing(d,-s,0,-c);d.act='come';d.final=true;d.t=0;return true}
// --- on the ground
const floorAt=(d,x,y,z)=>{const t=d.world.top(x,z);if(abs(t-y)<.7)return t;for(let h=y+.5;h>y-.8;h-=.25)if(d.world.solid(x,h-.13,z)&&!d.world.solid(x,h+.13,z))return h;return NaN}
function plant(d,i,x,y,z){const f=d.feet[i];f.at[0]=x;f.at[1]=y;f.at[2]=z;f.on=true;f.s=0}
function land(d){const y=d.spot[1],s=sin(d.yaw),c=cos(d.yaw);d.hit.set(d.v);for(let i=0;i<4;i++)plant(d,i,d.x[0]+c*HOMES[i][0]+s*HOMES[i][1],y,d.x[2]-s*HOMES[i][0]+c*HOMES[i][1]);d.lowV=d.v[1];d.low=0;d.act=d.asleep?'sleep':'stand';d.doing=d.asleep?'':'look';d.t=0;d.pace=0;d.left=18+dice(d)*10;d.first=false;d.has=true;d.beat=0;d.flare=0;d.stood=0}
function ground(d,dt,who){
  const y=d.spot[1],s=sin(d.yaw),c=cos(d.yaw),lying=d.act==='sleep'||d.doing==='rest'?1:0,aim=STAND+(LIE-STAND)*lying-d.squat*1.55-(d.doing==='drink'?1.35:0)
  // the legs are springs: they take the landing and carry the breath
  const h=d.x[1]-y;d.lowV+=((aim-h)*(lying?5:34)-d.lowV*(lying?4.6:8.4))*dt;d.lowV=cl(d.lowV,-9,9);d.x[1]=y+cl(h+d.lowV*dt,LIE-.05,STAND+.35);d.v[1]=0
  // it turns and walks by stepping: the body leads, a foot that is left behind is lifted and set down again
  const g=d.go;let vx=0,vz=0,w=0;if(!lying&&d.squat<.05){const gx=g[0]-d.x[0],gz=g[2]-d.x[2],l=hypot(gx,gz);if(d.doing==='walk'&&l>.5){const v=min(2.4,l);vx=gx/l*v;vz=gz/l*v}w=cl(turn(d.aim-d.yaw)*1.3,-.42,.42);if(abs(turn(d.aim-d.yaw))<.05)w=0}
  let behind=0,air_=0;for(let i=0;i<4;i++){const f=d.feet[i],hx=d.x[0]+c*HOMES[i][0]+s*HOMES[i][1],hz=d.x[2]-s*HOMES[i][0]+c*HOMES[i][1];behind=max(behind,hypot(hx-f.at[0],hz-f.at[2]));if(!f.on)air_|=i===0||i===3?1:2}
  const k=cl(1.9-behind*1.3);vx*=k;vz*=k;w*=k;d.v[0]+=(vx-d.v[0])*(1-exp(-dt*5));d.v[2]+=(vz-d.v[2])*(1-exp(-dt*5));d.x[0]+=d.v[0]*dt;d.x[2]+=d.v[2]*dt;d.yaw+=w*dt;d.pace=hypot(d.v[0],d.v[2])
  for(let i=0;i<4;i++){const f=d.feet[i],pair=i===0||i===3?1:2;let hx=d.x[0]+c*HOMES[i][0]+s*HOMES[i][1]+d.v[0]*.28,hz=d.x[2]-s*HOMES[i][0]+c*HOMES[i][1]+d.v[2]*.28;hx+=w*.4*(hz-d.x[2]);hz-=w*.4*(hx-d.x[0])
    if(f.on){const e=hypot(hx-f.at[0],hz-f.at[2]);if(e>(w||vx||vz?.62:.34)&&!lying&&(air_===0||air_===pair)&&d.squat<.05){const fl=floorAt(d,hx,y,hz);if(fl===fl){f.on=false;f.s=0;f.from.set(f.at);f.to[0]=hx;f.to[1]=fl;f.to[2]=hz;air_|=pair}}}
    else{f.s+=dt/.46;const u=ease(cl(f.s));f.at[0]=f.from[0]+(f.to[0]-f.from[0])*u;f.at[2]=f.from[2]+(f.to[2]-f.from[2])*u;f.at[1]=f.from[1]+(f.to[1]-f.from[1])*u+.52*sin(PI*cl(f.s));if(f.s>=1){f.at.set(f.to);f.on=true}}}
  d.up[0]+=(0-d.up[0])*(1-exp(-dt*5));d.up[1]+=(1-d.up[1])*(1-exp(-dt*5));d.up[2]+=(0-d.up[2])*(1-exp(-dt*5));facing(d,sin(d.yaw),-d.squat*.10,cos(d.yaw),1-exp(-dt*7));d.beat*=exp(-dt*3);d.effort*=exp(-dt*3);d.flare*=exp(-dt*3);d.alpha*=exp(-dt*3);d.power=0;d.reserve=min(1,d.reserve+dt/26)
}
const still=d=>{for(let i=0;i<4;i++)if(!d.feet[i].on)return false;return true}
// --- a life
function choose(d,who){ // what to do next on the ground: nothing here is ever a blow
  const near=who?.at?hypot(who.at[0]-d.x[0],who.at[2]-d.x[2]):1e9,p=dice(d);d.t=0;if(d.stood>70+40*d.calm||d.wish==='job'&&d.stood>48){d.doing='';d.act='crouch';return}
  if(near<20&&p<.62){d.doing='look';d.left=9+8*dice(d)}else if(d.drinks&&p<.42){d.doing='drink';d.left=7+4*dice(d)}else if(p<.80&&d.stood>16){d.doing='rest';d.left=16+16*dice(d)}else{d.doing='look';d.left=7+7*dice(d)}}
export function step(d,who,dt){
  if(!(dt>0)||!(dt<Infinity))return d;const n=min(12,Math.ceil(dt/(1/60)-1e-6));dt=min(dt,.2)/n;for(let i=0;i<n;i++)once(d,who?.at?who:null,dt);return d}
function once(d,who,dt){
  d.age+=dt;d.t+=dt;d.left-=dt;if(!d.units&&d.act!=='sleep')d.asleep=true
  const near=who?hypot(who.at[0]-d.x[0],who.at[1]-d.x[1],who.at[2]-d.x[2]):1e9
  if(d.act==='circle'){d.squat*=exp(-dt*6);if(d.asleep){d.act='sink';d.t=0;d.hunt.on=false;d.has=false}else{circle(d,dt);if(!d.stay&&d.left<0&&(d.wish!=='job'||d.first||d.left<-12)){const r=hunt(d,who,dt);if(r>0){d.act='come';d.t=0}else if(r<0)d.left=9}}}
  else if(d.act==='come'||d.act==='sink'){
    // first to the gate, 95 m out on the way in, then down along it, slower as it gets nearer, the last metres on its wings
    if(d.act==='sink'&&!d.has){const r=hunt(d,null,dt);if(r>0)d.has=true}
    const known=d.act==='come'||d.has,s=sin(d.way),c=cos(d.way),y=known?d.spot[1]:max(d.world.sea-1.2,topAt(d,d.x[0],d.x[2])),h=d.x[1]-y-STAND,sink=d.act==='sink',steep=max(.28,d.steep);let gx=known?d.spot[0]-d.x[0]:0,gz=known?d.spot[2]-d.x[2]:0,l=hypot(gx,gz)
    if(known&&!d.final){const px=gx+s*GATE,pz=gz+c*GATE,m=hypot(px,pz),on=l<GATE*1.3&&abs(gx*c-gz*s)<9&&-(gx*s+gz*c)>8,over=y+STAND+steep*GATE;if((m<24||on)&&h<steep*l+16){d.final=true;d.spiral=false}
      else{let tx=px,tz=pz,V=CRUISE*.9;if(m<70&&d.x[1]>over+12||d.spiral&&d.x[1]>over+5){d.spiral=true;const a=atan2(-pz,-px)+(d.r&1?.62:-.62);tx=px+cos(a)*36;tz=pz+sin(a)*36;V=28}else d.spiral=false // too high still: down in a turn, on spread wings
        const k=V/(hypot(tx,tz)||1);d.want[0]=tx*k;d.want[2]=tz*k;d.want[1]=cl((max(over+4,clearOf(d,9))-d.x[1])*.5,d.spiral?-11:-7,8);d.face=false;steer(d);fly(d,dt,1.35,d.hard?2.2:.95);if(d.t>70){d.act='circle';d.left=20;d.t=0;d.spiral=false}senses(d,who,near,dt);return motes(d,dt)}}
    const V=min(CRUISE*.95,sqrt(2*4.6*max(0,l-.6))+l*.03,10/steep+l*.02)*(sink?.8:1),over=y+STAND+max(0,l-1.6)*steep,over_=known&&l<2.4&&l>.55&&d.near<3,rise=over_?cl((y+STAND+.55-d.x[1])*1.6,-4.6,2.5):l<2.4||!known?-cl(.9+h*.42,.9,sink?8:4.6):cl((over-d.x[1])*.9-V*steep*.9,-13,9)
    d.want[0]=l>.05?gx/l*V:0;d.want[2]=l>.05?gz/l*V:0;d.want[1]=rise;d.face=l<14&&known;if(d.face)d.yaw+=cl(turn(d.spot[3]-d.yaw)*1.6,-1.1,1.1)*dt;fly(d,dt,1.6,l<70?1.7:.95,l<60&&l>2.4&&!sink?3.2:0)
    d.near=l<2.4?d.near+dt:0;if(l<2.4&&!over_||!known){if(d.x[1]<=y+STAND+.02){d.spot[1]=y;d.x[1]=y+STAND;d.aim=d.yaw;land(d)}}
    else if(d.t>70){d.act='circle';d.left=20;d.t=0}}
  else if(d.act==='stand'){
    d.stood+=dt;d.squat*=exp(-dt*4);d.spread*=exp(-dt*1.9)
    if(d.asleep){d.act='sleep';d.doing='';d.t=0}
    else{if(d.wish==='rest'&&d.doing!=='rest'&&d.t>6&&still(d)){d.doing='rest';d.t=0;d.left=30}
      if(who&&near<46&&d.doing!=='drink'&&d.doing!=='rest'){const a=turn(atan2(who.at[0]-d.x[0],who.at[2]-d.x[2])-d.yaw);if(abs(a)>1.15)d.aim=d.yaw+a*.75}
      if(d.left<0&&still(d))choose(d,who);if(d.doing==='rest'&&near<11&&who.speed>14){d.doing='look';d.left=6;d.t=0}}
    ground(d,dt,who)}
  else if(d.act==='crouch'){d.squat+=(1-d.squat)*(1-exp(-dt*4.5));d.spread+=(1-d.spread)*(1-exp(-dt*3.4));ground(d,dt,who);if(d.t>1.05){const f=d.yaw;let hi=0;for(let s=6;s<40;s+=6)hi=max(hi,topAt(d,d.x[0]+sin(f)*s,d.x[2]+cos(f)*s)-d.x[1]);const up=hi>4?15.5:12.5,go=hi>4?3:9;d.v[0]=sin(f)*go;d.v[2]=cos(f)*go;d.v[1]=up;for(let i=0;i<4;i++)d.feet[i].on=false;d.act='leap';d.t=0;d.phase=PI*.35;d.beat=1;d.has=false}}
  else if(d.act==='leap'){d.squat*=exp(-dt*7);const f=d.yaw,o=clearOf(d,9);const go=d.x[1]>o-5?24:o-9>d.x[1]-4?.5:6;d.want[0]=sin(f)*go;d.want[2]=cos(f)*go;d.want[1]=8;d.face=false;fly(d,dt,1.75);if(d.t>2.6&&d.x[1]>o-2||d.t>9){d.act='circle';d.climbing=true;d.left=55+50*dice(d);d.t=0}}
  else if(d.act==='sleep'){d.spread*=exp(-dt*1.6);d.squat*=exp(-dt*3);ground(d,dt,who);if(d.units&&d.t>4&&!d.tired_){d.asleep=false;d.act='stand';d.doing='look';d.left=14;d.t=0;d.stood=20}}
  senses(d,who,near,dt);motes(d,dt)
}
function motes(d,dt){ // spilled light falls and stays where it lies
  for(let i=0;i<MOTES;i++){const o=i*4;if(d.motes[o+3]>0){const f=topAt(d,d.motes[o],d.motes[o+2])+.35;if(d.motes[o+1]>f)d.motes[o+1]=max(f,d.motes[o+1]-7*dt)}}
}
function senses(d,who,near,dt){
  // where its head is, near enough for looking; the drawn body looks from its own drawn eyes
  turned(d.q,0,2.2,6.7,F3);for(let i=0;i<3;i++)d.head[i]=d.x[i]+F3[i];const far=d.act==='stand'||d.act==='come'?62:34,care=who&&near<far&&!d.asleep&&d.doing!=='rest'&&d.doing!=='drink'?1:0;d.cares+=(care-d.cares)*(1-exp(-dt*2.2))
  turned(d.q,0,d.act==='stand'?1.5:-2,30,S3);let sway=0;if(d.act==='stand'||d.act==='sleep')sway=sin(d.age*.37+sin(d.age*.21)*1.7)*12;const tx=d.head[0]+S3[0]+d.q[3]*sway,ty=d.head[1]+S3[1],tz=d.head[2]+S3[2],c=d.cares
  const wx=who?tx+(who.at[0]-tx)*c:tx,wy=who?ty+(who.at[1]-ty)*c:ty,wz=who?tz+(who.at[2]-tz)*c:tz,k=1-exp(-dt*9);d.look[0]=wx;d.look[1]=wy;d.look[2]=wz
  let gx=wx-d.head[0],gy=wy-d.head[1],gz=wz-d.head[2];const l=hypot(gx,gy,gz)||1;d.gaze[0]+=(gx/l-d.gaze[0])*k;d.gaze[1]+=(gy/l-d.gaze[1])*k;d.gaze[2]+=(gz/l-d.gaze[2])*k;const m=hypot(d.gaze[0],d.gaze[1],d.gaze[2])||1;for(let i=0;i<3;i++)d.gaze[i]/=m
  // blinking, breathing: faster after work, slow in sleep
  d.nextBlink-=dt;if(d.nextBlink<0){d.blink=1;d.nextBlink=dice(d)<.18?.24:2.2+4.5*dice(d)}d.blink=max(0,d.blink-dt/.26);const closed=d.asleep?1:d.doing==='rest'?cl((d.t-3)/3)*.82:0;d.shut+=(closed-d.shut)*(1-exp(-dt*2.4))
  d.chest+=dt*2*PI*(d.asleep?.11:.17+.30*(1-d.reserve)+.10*cl(d.effort));const gape=d.doing==='rest'&&d.t>1.2&&d.t<3.4?sin((d.t-1.2)/2.2*PI):0;d.jaw+=(max(gape*.9,.10*(1-d.reserve))-d.jaw)*(1-exp(-dt*5))
}
