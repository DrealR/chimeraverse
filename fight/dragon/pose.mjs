// From the law's few numbers to every bone. It reads the law and never writes to it. No recorded movement: the neck and the tail are chains of springs,
// the legs reach for the places where the law planted the feet, the wings open, beat and fold as the air asks.
// rows: 12 numbers a bone (three lines of four), measured from the middle of the body, axes of the world. sails: the edges of the wing skin, the same way.
import * as B from './bones.mjs'
import {HOMES,STAND} from './dragon.law.mjs'
const {sin,cos,min,max,abs,sqrt,atan2,asin,PI,hypot,exp}=Math,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=t=>t*t*(3-2*t),mix=(a,b,u)=>a+(b-a)*u
const {TAIL,PELVIS,LOIN,RIB,CHEST,NECK,HEAD,JAW,LIDS,BARB,FIN,LEGS,LEG,WINGS,WING,ROWS}=B
const N=ROWS,BIND=new Float64Array(N*3);B.PIVOTS.forEach((p,i)=>BIND.set(p,i*3))
const sub=(a,b)=>a.map((x,i)=>x-b[i]),len=v=>hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l)}
export const EDGE=9,CURVES=7,SAILS=2*CURVES*EDGE*4 // lead, arm, four fingers, flank; nine points each: x y z and how far along
// how the neck is held: up is plus, measured from how it was carved, one number a joint, the head last
const HOLD={
  fly:[.02,.08,.13,.15,.13,.08,.02,-.05,-.10,-.12,-.12],stand:[.20,.46,.68,.79,.78,.67,.50,.30,.12,.02,0],near:[.10,.20,.20,.12,0,-.13,-.24,-.29,-.26,-.18,-.1],
  drink:[-.42,-.72,-.92,-1.0,-1.02,-1.0,-.95,-.88,-.80,-.74,-.72],rest:[-.45,-.70,-.86,-.84,-.68,-.50,-.36,-.26,-.20,-.16,-.12]}
const CURL=[.02,.12,.28,.48,.70,.94,1.18,1.42,1.64,1.82,1.96]
const FOLD={hum:unit([.40,.46,-.86]),fore:unit([.12,-.10,.98]),hand:[[.11,.02,-.99],[.09,-.07,-.99],[.06,-.17,-.98],[.03,-.30,-.95]].map(unit)}
const SPREAD={hum:unit(sub(B.ARM[1],B.ARM[0])),fore:unit(sub(B.ARM[2],B.ARM[1]))}
const JOINTS=[0,1,2,3].map(B.fingerJoints)
const TOES=[B.FORE_TOES,B.HIND_TOES],LIMB=[B.FORE,B.HIND].map(J=>({a:len(sub(J[1],J[0])),b:len(sub(J[2],J[1])),c:len(sub(J[3],J[2])),up:unit(sub(J[1],J[0])),lo:unit(sub(J[2],J[1])),me:unit(sub(J[3],J[2])),hip:sub(J[0],[0,STAND,0])}))
const TUCK=[{ball:[.30,-1.20,-.75],meta:unit([0,-.35,-.94]),pole:[.45,.25,-1]},{ball:[.34,-1.05,-2.75],meta:unit([0,-.34,-.94]),pole:[.55,-.35,1]}]
const LOW=B.LINE.map(l=>[l[0],l[4]]),under=z=>{let i=0;while(i<LOW.length-2&&z>LOW[i+1][0])i++;const u=cl((z-LOW[i][0])/(LOW[i+1][0]-LOW[i][0]));return mix(LOW[i][1],LOW[i+1][1],u)}
const THICK=new Float64Array(N);for(let i=0;i<=HEAD;i++)THICK[i]=under(BIND[i*3+2])+.02;THICK[HEAD]=.52;THICK[FIN]=THICK[FIN+1]=.05
export function makePose(){
  const F=n=>new Float64Array(n),R=F(N*9),X=F(N*3),R0=F(9),was=F(9),rows=new Float32Array(N*12),sails=new Float32Array(SAILS)
  const nY=F(11),nP=F(11),nYv=F(11),nPv=F(11),tY=F(16),tP=F(16),tYv=F(16),tPv=F(16),barb=F(2*6*3),barbV=F(2*6*3),footYaw=F(4),grip=F(4),ball=F(12),lastV=F(3),T=F(9),T2=F(9),Vv=F(3),Va=F(3),Vb=F(3),Vc=F(3),Qa=F(4),Qb=F(4),A=F(3)
  let first=true,tuck=1,near=0,rest=0,drink=0,stand=0,side=1,bend=0,level=0,fold=1,fill=0,cup=0,load=0,time=0
  const P={rows,sails,X,R,head:F(3),mouth:F(3),eye:F(3),gaze:F(3),rider:F(3),fill:0,flutter:0,breath:0,jaw:0,step,reset(){first=true}}
  const rowOut=()=>{for(let r=0;r<N;r++){const a=r*9,o=r*12,b=r*3;for(let k=0;k<3;k++){const x=R[a+k*3],y=R[a+k*3+1],z=R[a+k*3+2];rows[o+k*4]=x;rows[o+k*4+1]=y;rows[o+k*4+2]=z;rows[o+k*4+3]=X[b+k]-x*BIND[b]-y*BIND[b+1]-z*BIND[b+2]}}}
  const quatTo=(q,o,M=R)=>{const x=q[0],y=q[1],z=q[2],w=q[3];M[o]=1-2*(y*y+z*z);M[o+1]=2*(x*y-z*w);M[o+2]=2*(x*z+y*w);M[o+3]=2*(x*y+z*w);M[o+4]=1-2*(x*x+z*z);M[o+5]=2*(y*z-x*w);M[o+6]=2*(x*z-y*w);M[o+7]=2*(y*z+x*w);M[o+8]=1-2*(x*x+y*y)}
  const quatOf=(M,o,q)=>{const a=M[o],e=M[o+4],i=M[o+8],t=a+e+i;if(t>0){const s=.5/sqrt(1+t);q[3]=.25/s;q[0]=(M[o+7]-M[o+5])*s;q[1]=(M[o+2]-M[o+6])*s;q[2]=(M[o+3]-M[o+1])*s}else if(a>e&&a>i){const s=.5/sqrt(1+a-e-i);q[0]=.25/s;q[1]=(M[o+1]+M[o+3])*s;q[2]=(M[o+2]+M[o+6])*s;q[3]=(M[o+7]-M[o+5])*s}else if(e>i){const s=.5/sqrt(1+e-a-i);q[1]=.25/s;q[0]=(M[o+1]+M[o+3])*s;q[2]=(M[o+5]+M[o+7])*s;q[3]=(M[o+2]-M[o+6])*s}else{const s=.5/sqrt(1+i-a-e);q[2]=.25/s;q[0]=(M[o+2]+M[o+6])*s;q[1]=(M[o+5]+M[o+7])*s;q[3]=(M[o+3]-M[o+1])*s}}
  const between=(MA,oa,MB,ob,u,o,M=R)=>{quatOf(MA,oa,Qa);quatOf(MB,ob,Qb);const s=Qa[0]*Qb[0]+Qa[1]*Qb[1]+Qa[2]*Qb[2]+Qa[3]*Qb[3]<0?-1:1;let n=0;for(let i=0;i<4;i++){Qa[i]=Qa[i]*(1-u)+Qb[i]*u*s;n+=Qa[i]*Qa[i]}n=sqrt(n)||1;for(let i=0;i<4;i++)Qa[i]/=n;quatTo(Qa,o,M)}
  const mul=(MA,oa,MB,ob,MO,o)=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++)T2[i*3+j]=MA[oa+i*3]*MB[ob+j]+MA[oa+i*3+1]*MB[ob+3+j]+MA[oa+i*3+2]*MB[ob+6+j];for(let i=0;i<9;i++)MO[o+i]=T2[i]}
  const euler=(y,p,r,o)=>{const a=cos(y),b=sin(y),c=cos(p),d=sin(p),e=cos(r),f=sin(r);o[0]=a*e+b*d*-f;o[1]=-a*f-b*d*e;o[2]=b*c;o[3]=c*f;o[4]=c*e;o[5]=d;o[6]=-b*e-a*d*f;o[7]=b*f-a*d*e;o[8]=a*c} // Ry(y) Rx(-p) Rz(r): left, up, roll
  const app=(M,o,x,y,z,out)=>{out[0]=M[o]*x+M[o+1]*y+M[o+2]*z;out[1]=M[o+3]*x+M[o+4]*y+M[o+5]*z;out[2]=M[o+6]*x+M[o+7]*y+M[o+8]*z;return out}
  const back=(M,o,x,y,z,out)=>{out[0]=M[o]*x+M[o+3]*y+M[o+6]*z;out[1]=M[o+1]*x+M[o+4]*y+M[o+7]*z;out[2]=M[o+2]*x+M[o+5]*y+M[o+8]*z;return out}
  // the smallest turn that brings a onto b, put before the turn at `from`
  const swing=(ax,ay,az,bx,by,bz,from,o)=>{const la=hypot(ax,ay,az)||1,lb=hypot(bx,by,bz)||1;ax/=la;ay/=la;az/=la;bx/=lb;by/=lb;bz/=lb;const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,c=max(-.9995,ax*bx+ay*by+az*bz),k=1/(1+c);T[0]=c+x*x*k;T[1]=x*y*k-z;T[2]=x*z*k+y;T[3]=x*y*k+z;T[4]=c+y*y*k;T[5]=y*z*k-x;T[6]=x*z*k-y;T[7]=y*z*k+x;T[8]=c+z*z*k;mul(T,0,R,from,R,o)}
  const hang=(r,parent)=>{const a=r*3,b=parent*3;app(R,parent*9,BIND[a]-BIND[b],BIND[a+1]-BIND[b+1],BIND[a+2]-BIND[b+2],Vv);X[a]=X[b]+Vv[0];X[a+1]=X[b+1]+Vv[1];X[a+2]=X[b+2]+Vv[2]}
  // one piece of a chain, held off the ground
  const link=(r,parent,d,down)=>{hang(r,parent);if(!down)return;const b=parent*3,a=r*3,fx=d.x[0]+X[a],fz=d.x[2]+X[a+2],t=d.world.top(fx,fz),g=t<d.spot[1]-.6?max(d.world.sea-.12,t):d.spot[1],lo=g-d.x[1]+THICK[r];if(X[a+1]>=lo)return;const x=X[a]-X[b],y=X[a+1]-X[b+1],z=X[a+2]-X[b+2],L=hypot(x,y,z),ny=cl(lo-X[b+1],-L*.98,L*.7),h=hypot(x,z)||1e-6,w=sqrt(max(0,L*L-ny*ny))/h;swing(x,y,z,x*w,ny,z*w,parent*9,parent*9);X[a]=X[b]+x*w;X[a+1]=X[b+1]+ny;X[a+2]=X[b+2]+z*w}
  function step(d,dt){
    if(!(dt>0))dt=1e-4;const jump=first;dt=min(dt,.1);time+=dt;const to=(a,b,k)=>jump?b:a+(b-a)*(1-exp(-dt*k)),on=d.act==='stand'||d.act==='sleep'||d.act==='crouch'
    quatTo(d.q,0,R0);if(jump){was.set(R0);side=d.r&1?1:-1;for(let i=0;i<4;i++)footYaw[i]=d.yaw}
    const lying=d.act==='sleep'||d.doing==='rest'&&d.act==='stand',who=d.cares,hgt=d.act==='come'||d.act==='sink'?d.x[1]-d.spot[1]-STAND:99
    if(rest<.02)side=d.r&1?1:-1
    stand=to(stand,on?1:0,2.2);rest=to(rest,lying?1:0,.9);drink=to(drink,on&&d.doing==='drink'?cl((d.t-.2)*2)*cl(d.left*1.2):0,1.7);const lookFar=hypot(d.look[0]-d.x[0],d.look[2]-d.x[2]);near=to(near,on&&who>.5&&lookFar<23?1:0,1.1);cup=to(cup,d.flare,5)
    // how the body turned and was pushed since the last picture: what hangs on it stays behind
    const old=back(R0,0,was[2],was[5],was[8],Va),dy=cl(atan2(old[0],old[2]),-.3,.3),dp=cl(asin(cl(old[1],-1,1)),-.3,.3);was.set(R0);const ay=jump?0:cl((d.v[1]-lastV[1])/dt,-60,60);lastV.set(d.v);bend=to(bend,cl(-dy/dt*.55,-.32,.32),3);const roll=atan2(R0[3],R0[4]);level=to(level,cl(roll,-1.2,1.2),6)
    // the middle of the body
    const curl=ease(rest)*side,breath=sin(d.chest);P.breath=.5+.5*breath;X[RIB*3]=0;app(R0,0,0,BIND[RIB*3+1]-STAND,BIND[RIB*3+2],Vv);X.set(Vv,RIB*3)
    euler(bend*.18+curl*.04,.012*breath*stand,0,T);mul(R0,0,T,0,R,RIB*9);euler(bend*.42+curl*.10,.03*breath*stand+.05*near-.06*drink,0,T);mul(R0,0,T,0,R,CHEST*9);euler(-bend*.30-curl*.10,0,0,T);mul(R0,0,T,0,R,LOIN*9);euler(-bend*.5-curl*.24,-.04*stand,0,T);mul(R0,0,T,0,R,PELVIS*9);hang(CHEST,RIB);{const a=LOIN*3;app(R,LOIN*9,BIND[a]-BIND[RIB*3],BIND[a+1]-BIND[RIB*3+1],BIND[a+2]-BIND[RIB*3+2],Vv);for(let k=0;k<3;k++)X[a+k]=X[RIB*3+k]+Vv[k];const b=PELVIS*3;app(R,PELVIS*9,BIND[b]-BIND[a],BIND[b+1]-BIND[a+1],BIND[b+2]-BIND[a+2],Vv);for(let k=0;k<3;k++)X[b+k]=X[a+k]+Vv[k]}
    // where it looks, seen from its own body
    const hx=jump?d.look[0]-d.x[0]:d.look[0]-d.x[0]-P.head[0],hy=jump?d.look[1]-d.x[1]:d.look[1]-d.x[1]-P.head[1],hz=jump?d.look[2]-d.x[2]:d.look[2]-d.x[2]-P.head[2];back(R0,0,hx,hy,hz,Va);const lY=cl(atan2(Va[0],Va[2]),-2.25,2.25),lP=cl(atan2(Va[1],hypot(Va[0],Va[2])),-1.15,1),awake=1-ease(rest),n=max(1,Math.ceil(dt*60)),h=dt/n
    const tip=asin(cl(R0[5],-1,1)) // its nose up: the neck makes up for it, so the head flies level
    for(let s=0;s<n;s++){
      for(let i=0;i<11;i++){const u=i/10,u2=u*u*(3-2*u);let p=mix(HOLD.fly[i]-tip*u2*.85,mix(HOLD.stand[i],HOLD.near[i],near),stand);p=mix(p,HOLD.drink[i],drink);p=mix(p,HOLD.rest[i],ease(rest));const y=lY*u2*awake*(1-drink)+curl*CURL[i]+sin(time*.5+i*.4)*.018*stand+bend*.35*(1-u);if(i===10)p=mix(p,lP,awake*(1-drink)*(.35+.65*who));else if(i>6)p+=(lP-p)*(i-6)/4*.45*awake*(1-drink)*who
        const k=mix(70,38,u),c=mix(13,9,u);if(jump){nY[i]=y;nP[i]=p}else{nY[i]+=dy/n*.55*u;nP[i]+=dp/n*.4*u;nYv[i]+=((y-nY[i])*k-nYv[i]*c)*h;nPv[i]+=((p-nP[i])*k-nPv[i]*c-ay*.016*u)*h;nY[i]+=nYv[i]*h;nP[i]+=nPv[i]*h}}
      // the tail: every piece follows the one before it, a little later and a little further
      let py=0,pp=0,gy=0,gp=0;for(let i=0;i<16;i++){const u=i/15,wag=sin(time*mix(1.15,.55,stand)-i*.34)*mix(.10,.17,stand)*u*(1-rest*.93),ty=wag-curl*2.75*ease(cl((i+.6)/14))-bend*.4*u,tp=mix(.06*sin(d.phase-1.2-i*.28)*d.beat*u-.03,-.10-.10*sin(u*PI)+.34*u*u,stand)*(1-rest)-rest*.34*(1-u)+(1-stand)*tip*.55*u,k=mix(62,30,u),c=mix(9,4.6,u),wy=jump?ty:ty+(py-gy)*.94,wp=jump?tp:tp+(pp-gp)*.90
        if(jump){tY[i]=ty;tP[i]=tp}else{const lag=.12+.82*u;tY[i]+=dy/n*lag;tP[i]-=dp/n*lag;tYv[i]+=((wy-tY[i])*k-tYv[i]*c)*h;tPv[i]+=((wp-tP[i])*k-tPv[i]*c-ay*.030*u)*h;tY[i]=cl(tY[i]+tYv[i]*h,-3.2,3.2);tP[i]=cl(tP[i]+tPv[i]*h,-1.1,1.1)}py=tY[i];pp=tP[i];gy=ty;gp=tp}}
    for(let i=0;i<10;i++){const r=NECK+i;link(r,r-1,d,on);euler(nY[i],nP[i],-level*ease(i/10)*.75*(1-stand),T);mul(R0,0,T,0,R,r*9)}
    link(HEAD,HEAD-1,d,on);euler(nY[10],nP[10],-level*.85*(1-stand)+sin(time*.31)*.05*near+curl*.10,T);mul(R0,0,T,0,R,HEAD*9)
    for(let i=0;i<14;i++){const r=13-i;link(r,r+1,d,on);euler(tY[i],-tP[i],0,T);mul(R0,0,T,0,R,r*9)}
    hang(FIN,TAIL);euler(tY[14],-tP[14],0,T);mul(R0,0,T,0,R,FIN*9);hang(FIN+1,FIN);euler(tY[15],-tP[15],0,T);mul(R0,0,T,0,R,(FIN+1)*9)
    // jaw, lids, eyes
    const gape=max(d.jaw,drink*(.10+.06*sin(time*5)));P.jaw=gape;hang(JAW,HEAD);euler(0,-gape*.62,0,T);mul(R,HEAD*9,T,0,R,JAW*9);const shut=max(d.shut,ease(cl(d.blink<.5?d.blink*2:2-d.blink*2)));for(let i=0;i<4;i++){hang(LIDS+i,HEAD);const m=i<2?1:-1,a=(i%2?-.43:.66)*(1-shut)*m;euler(0,0,a,T);mul(R,HEAD*9,T,0,R,(LIDS+i)*9)}
    app(R,HEAD*9,0,.15,1.0,Vv);for(let k=0;k<3;k++)P.head[k]=X[HEAD*3+k]+Vv[k];app(R,HEAD*9,0,B.MOUTH[1]-BIND[HEAD*3+1],B.MOUTH[2]-BIND[HEAD*3+2],Vv);for(let k=0;k<3;k++)P.mouth[k]=X[HEAD*3+k]+Vv[k];app(R,CHEST*9,0,B.RIDER[1]-BIND[CHEST*3+1],B.RIDER[2]-BIND[CHEST*3+2],Vv);for(let k=0;k<3;k++)P.rider[k]=X[CHEST*3+k]+Vv[k]
    back(R,HEAD*9,d.look[0]-d.x[0]-P.head[0],d.look[1]-d.x[1]-P.head[1],d.look[2]-d.x[2]-P.head[2],Va);{const l=hypot(Va[0],Va[1],Va[2])||1;for(let k=0;k<3;k++)P.gaze[k]=to(P.gaze[k],Va[k]/l,16)}
    feelers(d,dt,jump);legs(d,dt,jump,on,hgt,lying);wings(d,dt,jump);rowOut();first=false
  }
  function feelers(d,dt,jump){const w=B.BARBS[0].way,wl=hypot(w[0],w[1],w[2]),air=hypot(d.v[0],d.v[1],d.v[2]),wind=cl(air/22);for(const s of[0,1]){const m=s?-1:1;for(let i=0;i<6;i++){const r=BARB+s*6+i,o=(s*6+i)*3,u=i/5;if(i)hang(r,r-1);else hang(r,HEAD);app(R,HEAD*9,(w[0]/wl+.16*sin(time*1.3+i*.7+s*2))*m,w[1]/wl+.12*sin(time*.9+i*.9+s),w[2]/wl+u*.55*(1-wind),Va)
      let gx=Va[0]-(air>1?d.v[0]/air:0)*wind*1.5*(u+.35),gy=Va[1]-.35*u*(1-wind)-(air>1?d.v[1]/air:0)*wind*1.5*(u+.35),gz=Va[2]-(air>1?d.v[2]/air:0)*wind*1.5*(u+.35);const l=hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;const k=mix(60,24,u),c=mix(9,5,u),n=max(1,Math.ceil(dt*60)),h=dt/n
      if(jump){barb[o]=gx;barb[o+1]=gy;barb[o+2]=gz}else for(let q=0;q<n;q++){barbV[o]+=((gx-barb[o])*k-barbV[o]*c)*h;barbV[o+1]+=((gy-barb[o+1])*k-barbV[o+1]*c)*h;barbV[o+2]+=((gz-barb[o+2])*k-barbV[o+2]*c)*h;let e=0;for(let j=0;j<3;j++){barb[o+j]+=barbV[o+j]*h;e+=barb[o+j]*barb[o+j]}e=sqrt(e)||1;for(let j=0;j<3;j++)barb[o+j]/=e}
      const p=(i?r-1:HEAD)*9;app(R,p,w[0]/wl*m,w[1]/wl,w[2]/wl,Vb);swing(Vb[0],Vb[1],Vb[2],barb[o],barb[o+1],barb[o+2],p,r*9)}}}
  function legs(d,dt,jump,on,hgt,lying){
    const reach=on?0:hgt<16?cl((16-hgt)/11):0,aim=d.act==='leap'?ease(cl((d.t-.25)/1.1)):1-ease(reach);tuck=on?0:jump?aim:tuck+(aim-tuck)*(1-exp(-dt*5));const cy=cos(d.yaw),sy=sin(d.yaw)
    for(let i=0;i<4;i++){
      const hind=i>1?1:0,m=i%2?-1:1,o=LEGS+i*LEG,L=LIMB[hind],K=TUCK[hind],f=d.feet[i],trunk=hind?PELVIS:CHEST,hold=on?1:0;grip[i]=on?min(1,grip[i]+dt/.14):0;if(!f.on||!on)footYaw[i]+=atan2(sin(d.yaw-footYaw[i]),cos(d.yaw-footYaw[i]))*(jump?1:1-exp(-dt*9))
      hang(o,trunk);const h=o*3,Hx=X[h],Hy=X[h+1],Hz=X[h+2]
      // the ball of the foot: where the law planted it, or held to the body, or reaching for the ground
      const hx=cy*HOMES[i][0]+sy*HOMES[i][1],hz=-sy*HOMES[i][0]+cy*HOMES[i][1],low=min(-STAND+.26+.5*0,-STAND+.26),gy=hgt<90?max(low-.45,d.spot[1]+.26-d.x[1]):low-.45;app(R,trunk*9,K.ball[0]*m,K.ball[1],K.ball[2],Va);let bx=mix(hx,Hx+Va[0],tuck),by=mix(gy,Hy+Va[1],tuck),bz=mix(hz,Hz+Va[2],tuck);if(hold){const g=ease(grip[i]),px=f.at[0]-d.x[0],py=f.at[1]+.26-d.x[1],pz=f.at[2]-d.x[2];bx=mix(bx,px,g);by=mix(by,py,g);bz=mix(bz,pz,g)}
      // the last bone above the toes: it leans with the leg, lies down when the body lies, trails when held to the body
      const lie=cl((3.3-(d.x[1]-d.spot[1]))/1.9)*hold,lean=cl((bz-Hz)*cy+(bx-Hx)*sy-(hind?.09:-.05),-1.4,1.4),fw=hind?-.56:.28;let mz=fw-lean*.18+(hind?-.7:-.0)*0+lie*(hind?.95:-.75),my=-.76*(1-lie*.72);let dx=.02*m*cy+mz*sy,dy=my,dz=-.02*m*sy+mz*cy;app(R,trunk*9,K.meta[0],K.meta[1],K.meta[2],Va);let l=hypot(dx,dy,dz);dx=mix(dx/l,Va[0],tuck);dy=mix(dy/l,Va[1],tuck);dz=mix(dz/l,Va[2],tuck);l=hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l
      let kx=bx-dx*L.c,ky=by-dy*L.c,kz=bz-dz*L.c;const far=(L.a+L.b)*.992,tx=bx-Hx,ty=by-Hy,tz=bz-Hz,tl=hypot(tx,ty,tz)||1;if(hypot(kx-Hx,ky-Hy,kz-Hz)>far){let a=0,b=1;for(let q=0;q<9;q++){const u=(a+b)/2;let ex=mix(dx,tx/tl,u),ey=mix(dy,ty/tl,u),ez=mix(dz,tz/tl,u);const e=hypot(ex,ey,ez)||1;ex/=e;ey/=e;ez/=e;kx=bx-ex*L.c;ky=by-ey*L.c;kz=bz-ez*L.c;if(hypot(kx-Hx,ky-Hy,kz-Hz)>far)a=u;else b=u}}
      let nx=kx-Hx,ny=ky-Hy,nz=kz-Hz,D=hypot(nx,ny,nz)||1e-6;nx/=D;ny/=D;nz/=D;const near_=abs(L.a-L.b)+.12;if(D>far||D<near_){D=cl(D,near_,far);kx=Hx+nx*D;ky=Hy+ny*D;kz=Hz+nz*D}
      const c=cl((L.a*L.a+D*D-L.b*L.b)/(2*L.a*D),-1,1),s=sqrt(1-c*c),wide=mix(.28,1.0,lie),pz=hind?1:-1;app(R,trunk*9,mix(wide,K.pole[0],tuck)*m,mix(lie*(hind?.55:.75),K.pole[1],tuck),mix(pz,K.pole[2],tuck),Va);let q=Va[0]*nx+Va[1]*ny+Va[2]*nz,ex=Va[0]-nx*q,ey=Va[1]-ny*q,ez=Va[2]-nz*q;const e=hypot(ex,ey,ez)||1;ex/=e;ey/=e;ez/=e
      const jx=Hx+(nx*c+ex*s)*L.a,jy=Hy+(ny*c+ey*s)*L.a,jz=Hz+(nz*c+ez*s)*L.a,t9=trunk*9
      app(R,t9,L.up[0]*m,L.up[1],L.up[2],Vb);swing(Vb[0],Vb[1],Vb[2],jx-Hx,jy-Hy,jz-Hz,t9,(o+1)*9);X[h+3]=Hx;X[h+4]=Hy;X[h+5]=Hz;between(R,t9,R,(o+1)*9,.5,o*9)
      X[h+6]=X[h+9]=jx;X[h+7]=X[h+10]=jy;X[h+8]=X[h+11]=jz;app(R,(o+1)*9,L.lo[0]*m,L.lo[1],L.lo[2],Vb);swing(Vb[0],Vb[1],Vb[2],kx-jx,ky-jy,kz-jz,(o+1)*9,(o+3)*9);between(R,(o+1)*9,R,(o+3)*9,.5,(o+2)*9)
      X[h+12]=X[h+15]=kx;X[h+13]=X[h+16]=ky;X[h+14]=X[h+17]=kz;app(R,(o+3)*9,L.me[0]*m,L.me[1],L.me[2],Vb);swing(Vb[0],Vb[1],Vb[2],bx-kx,by-ky,bz-kz,(o+3)*9,(o+5)*9);between(R,(o+3)*9,R,(o+5)*9,.5,(o+4)*9)
      const flat=mix(1-tuck,1,on?grip[i]:0),lift=f.on?0:sin(PI*cl(f.s))*hold;euler(footYaw[i],-.35*lift,0,T2);for(let k=0;k<9;k++)R[(o+6)*9+k]=T2[k];between(R,(o+5)*9,R,(o+6)*9,flat,(o+6)*9);X[h+18]=bx;X[h+19]=by;X[h+20]=bz
      const curl=mix(.85,.10,flat)+lift*.5;for(let t=0;t<4;t++){const r=o+7+t,w=TOES[hind][t][0]*m;hang(r,o+6);turnAbout(cos(w),0,-sin(w),curl,T);mul(R,(o+6)*9,T,0,R,r*9)}
    }}
  const turnAbout=(x,y,z,a,o)=>{const c=cos(a),s=sin(a),t=1-c;o[0]=c+x*x*t;o[1]=x*y*t-z*s;o[2]=x*z*t+y*s;o[3]=x*y*t+z*s;o[4]=c+y*y*t;o[5]=y*z*t-x*s;o[6]=x*z*t-y*s;o[7]=y*z*t+x*s;o[8]=c+z*z*t}
  function wings(d,dt,jump){
    const V=hypot(d.v[0],d.v[1],d.v[2]),flying=1-stand,ph=d.phase,b=d.beat,up=max(0,-sin(ph))*b,down=max(0,sin(ph))*b;fold=jump?d.spread:fold+(d.spread-fold)*(1-exp(-dt*6));const open=ease(cl(fold))*(1-.36*up*(1-cup*.5)),want=flying*(cl(V/34)*.55+down*.75-up*.5+cup*.7);fill=jump?want:fill+(want-fill)*(1-exp(-dt*7));P.fill=fill;P.flutter=flying*cl(V/30)*(.35+.65*up)+.03;P.open=open
    load=fill;const turnIn=cl(bend*1.2,-.3,.3)
    for(const s of[0,1]){const m=s?-1:1,o=WINGS+s*WING,h=o*3,t9=CHEST*9,op=cl(open*(1+turnIn*m*.0)),lift=(.10+.78*b*cos(ph)+cup*.26)*op,hand=(.10+.95*b*cos(ph-.55)+cup*.34+.10*fill)*op,twist=(-.24*down+.30*up+cup*.42)*op
      hang(o,CHEST);const way=(f,g,lf,tw,out)=>{let x=mix(f[0],g[0],op),y=mix(f[1],g[1],op),z=mix(f[2],g[2],op);const n=hypot(x,y,z)||1;x/=n;y/=n;z/=n;const c1=cos(lf),s1=sin(lf),x2=x*c1-y*s1,y2=x*s1+y*c1,c2=cos(tw),s2=sin(tw);app(R,t9,x2*m,y2*c2+z*s2*1,z*c2-y2*s2,out)}
      const put=(r,p,g,out,twist_)=>{app(R,p*9,g[0]*m,g[1],g[2],Vb);swing(Vb[0],Vb[1],Vb[2],out[0],out[1],out[2],p*9,r*9)}
      way(FOLD.hum,SPREAD.hum,lift,twist*.3,Vc);put(o+1,CHEST,SPREAD.hum,Vc);X[h+3]=X[h];X[h+4]=X[h+1];X[h+5]=X[h+2];between(R,t9,R,(o+1)*9,.5,o*9)
      hang(o+3,o+1);X[h+6]=X[h+9];X[h+7]=X[h+10];X[h+8]=X[h+11];way(FOLD.fore,SPREAD.fore,lift*.9+(hand-lift)*.4,twist*.6,Vc);put(o+3,o+1,SPREAD.fore,Vc);between(R,(o+1)*9,R,(o+3)*9,.5,(o+2)*9)
      hang(o+5,o+3);X[h+12]=X[h+15];X[h+13]=X[h+16];X[h+14]=X[h+17]
      for(let f=0;f<4;f++){const J=JOINTS[f],flex=(.05+.17*fill)*(1+f*.12)*op;for(let k=0;k<3;k++){const r=o+6+f*3+k,g=DIRS[f][k],q=FOLDS[f][k];if(!k){X[r*3]=X[h+15];X[r*3+1]=X[h+16];X[r*3+2]=X[h+17]}else hang(r,r-1);way(q,g,hand+flex*(k-.25)*.9,twist*(1+.12*f)+(f>1?.10*fill*(f-1):0),Vc);put(r,k?r-1:o+3,g,Vc)}}
      between(R,(o+3)*9,R,(o+9)*9,.5,(o+5)*9);between(R,(o+3)*9,R,(o+5)*9,.5,(o+4)*9);X[h+54]=X[h+15];X[h+55]=X[h+16];X[h+56]=X[h+17];for(let k=0;k<9;k++)R[(o+18)*9+k]=R[(o+3)*9+k]
      sail(s,m,o)}}
  function sail(s,m,o){ // the edges the wing skin hangs from
    const at=s*CURVES*EDGE*4,put=(c,i,x,y,z,u)=>{const k=at+(c*EDGE+i)*4;sails[k]=x;sails[k+1]=y;sails[k+2]=z;sails[k+3]=u},S=o*3,E=(o+3)*3,W=(o+5)*3
    // from high on the shoulder, just before the wing, to the wrist, pulled in by its own tension
    app(R,(CHEST+2)*9,.40*m,.18,.1,Va);const ax=X[(CHEST+2)*3]+Va[0],ay=X[(CHEST+2)*3+1]+Va[1],az=X[(CHEST+2)*3+2]+Va[2]
    const open=P.open;for(let i=0;i<EDGE;i++){const u=i/(EDGE-1),j=u*2,k=j<1?0:1,v=j-k,p=k?E:S,q=k?W:E,x=mix(X[p],X[q],v),y=mix(X[p+1],X[q+1],v),z=mix(X[p+2],X[q+2],v);put(1,i,x,y,z,u);const pull=.30*sin(PI*u)*open+(1-open)*.72*sin(PI*cl(u));put(0,i,mix(mix(ax,X[W],u),x,pull),mix(mix(ay,X[W+1],u),y,pull),mix(mix(az,X[W+2],u),z,pull),u)}
    for(let f=0;f<4;f++){const J=B.FINGERS[f].long,r0=o+6+f*3;for(let i=0;i<EDGE;i++){const u=i/(EDGE-1),j=u*3,k=min(2,j|0),v=j-k,r=r0+k,g=DIRS[f][k];app(R,r*9,g[0]*m*J[k]*v,g[1]*J[k]*v,g[2]*J[k]*v,Va);put(2+f,i,X[r*3]+Va[0],X[r*3+1]+Va[1],X[r*3+2]+Va[2],u)}}
    for(let i=0;i<EDGE;i++){const u=i/(EDGE-1),j=u*(B.FLANK.length-1),k=min(B.FLANK.length-2,j|0),v=j-k,a=B.FLANK[k],b=B.FLANK[k+1],x=mix(a[0],b[0],v)*m,y=mix(a[1],b[1],v),z=mix(a[2],b[2],v),r=z>.9?CHEST:z>-.7?RIB:z>-2.3?LOIN:PELVIS,r2=z>.9?RIB:z>-.7?LOIN:PELVIS,w=z>.9?cl((1.7-z)/1.6):z>-.7?cl((.1-z)/1.6):z>-2.3?cl((-1.5-z)/1.6):0;app(R,r*9,x-BIND[r*3],y-BIND[r*3+1],z-BIND[r*3+2],Va);app(R,r2*9,x-BIND[r2*3],y-BIND[r2*3+1],z-BIND[r2*3+2],Vb);put(6,i,mix(X[r*3]+Va[0],X[r2*3]+Vb[0],w),mix(X[r*3+1]+Va[1],X[r2*3+1]+Vb[1],w),mix(X[r*3+2]+Va[2],X[r2*3+2]+Vb[2],w),u)}
  }
  return P
}
const DIRS=JOINTS.map(J=>[0,1,2].map(k=>unit(sub(J[k+1],J[k])))),FOLDS=FOLD.hand.map((d,f)=>[0,1,2].map(k=>unit([d[0]-.02*k,d[1]-.05*k,d[2]])))
