// On your feet: one law from standing to super speed. It is laid over the pose a body already has, for the eye only. Nothing in the fight reads it.
//
// Rule: how long a stride is, how long a foot stands, how high the body goes between two steps, how far it leans, and that a foot
//       that stands does not move. Mass: how high a heel comes, how far an arm swings, how deep a landing goes.
// Metres, seconds, radians. Forward is z, up is y. A limb hangs down at zero and swings forward by a negative turn about x.
import {handStance} from './fists.pose.mjs'
const {sin,cos,sqrt,hypot,min,max,abs,exp,atan2,acos,pow,tanh,floor,sign,PI}=Math,TAU=2*PI
export const G=16.7,DRAG=.0023,FOOT=2.04 // the fight's own gravity and air; from the middle of a body down to an ankle that stands
const PALM=.17,BLADE=3.4,SOLE=.166,BALL=.27,HEEL=.09
const PEL=0,CHE=1,HEA=2,BACK=15,ARMS=[3,6],LEGS=[9,12]

// ------------------------------------------------------------- small sums
const clamp=(x,a=0,b=1)=>x>a?x<b?x:b:a,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,frac=x=>x-floor(x)
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
const whirl=(x,y,z)=>{const a=hypot(x,y,z);if(a<1e-9)return [0,0,0,1];const s=sin(a/2)/a;return [x*s,y*s,z*s,cos(a/2)]},back=q=>[-q[0],-q[1],-q[2],q[3]]
const slerp=(a,b,t)=>{if(t<=0)return a;if(t>=1)return b;const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,o=[0,1,2,3].map(k=>a[k]+(b[k]*s-a[k])*t),l=hypot(...o)||1;return o.map(v=>v/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=(a,or=[0,0,1])=>{const l=hypot(...a);return l>1e-9?a.map(v=>v/l):or}
const turnOf=(x,y,z)=>{const t=x[0]+y[1]+z[2];let s,q;if(t>0){s=sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){s=sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){s=sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{s=sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}const l=hypot(...q)||1;return q.map(v=>v/l)}
const smooth=k=>k*k*(3-2*k),real=(v,or=0)=>typeof v==='number'&&v===v&&abs(v)<Infinity?v:or,wrap=a=>a-TAU*floor((a+PI)/TAU),limit=(q,most)=>{const s=q[3]<0?-1:1,a=2*atan2(hypot(q[0],q[1],q[2]),abs(q[3]));if(a<=most)return q;const l=hypot(q[0],q[1],q[2])||1;return whirl(q[0]*s/l*most,q[1]*s/l*most,q[2]*s/l*most)}

// ------------------------------------------------------------- the law
export function build(frame){
  const l=n=>hypot(...frame[n]),thigh=l('kneeA'),shin=l('ankleA'),leg=thigh+shin,long=l('chest')+frame.head[1]+.35+abs(frame.hipA[1])+leg+.1,wide=2*abs(frame.shoulderA[0])
  return {thigh,shin,leg,hip:abs(frame.hipA[0]),drop:abs(frame.hipA[1]),heavy:long*wide*wide/8.17}
}
// Rule: legs are pendulums under a weight, so what counts is the speed squared over (gravity x leg), not the speed. Everything that walks or
// runs, a mouse or a horse, makes strides that grow with that number to the power .3 (Alexander and Jayes, 1983). A body goes over a
// standing foot for about one leg's length and no further, so the longer the stride the shorter a foot stands. Under a half of the
// time on each foot both are off the ground, and that is a run. Nobody decides when: it comes out by itself.
export function gait(B,speed){
  const v=max(0,speed),fr=v*v/(G*B.leg),run=ease(.9,3.2,fr),top=ease(46,92,v),k=1.9+.86*ease(1,6,fr)
  const long=B.leg*k*pow(fr,.3)*pow(B.heavy,.06)*(1+.2*top),over=min(.64*long,B.leg*(1.05+.10*run+.10*top)),down=long>1e-9?over/long:.64,beat=long>1e-9?v/long:0
  const flight=down<.5&&beat>0?(.5-down)/beat:0,stands=beat>0?down/beat:0
  return {fr,run,top,long,over,down,beat,flight,stands,
    rise:G*flight*flight/8,sink:G*flight*stands/TAU, // m: how high it goes between two steps, and how far the leg gives to send it up again
    lean:min(1.02,atan2(v*v*DRAG+2.7*tanh(v/12),G)), // the air has to be pushed aside, and so has the ground
    hip:mix(mix(.945,.868,run),.80,ease(22,60,v))-.07*top} // legs: how high the hip rides over the ankles
}
// Where an ankle is on its way forward: q from 0, off the ground, to 1, down again. Legs, from under the hip and over the ankle's floor.
const KEYS=[0,.20,.46,.72,.90,1]
export function swing(g,q,x0,y0,x1,y1=0){
  const r=g.run,s=ease(16,40,g.speed??0),k=g.ahead??1,w=[[x0,y0],[mix(x0*.72,x0-.03,r),mix(.085,.30+.10*s,r*k)],[mix(.02,-.10,r),mix(.075,.36+.15*s,r*k)],[mix(x1*.72,.40+.06*s,r*k),mix(.055,.27+.10*s,r*k)],[mix(x1*1.02,x1+.09,r*k),y1+mix(.03,.075,r*k)],[x1,y1]]
  let i=0;while(i<KEYS.length-2&&q>KEYS[i+1])i++
  const h=KEYS[i+1]-KEYS[i],t=clamp((q-KEYS[i])/h),slope=(j,c)=>j===0?(w[1][c]-w[0][c])/KEYS[1]*1.3:j===KEYS.length-1?(w[j][c]-w[j-1][c])/(KEYS[j]-KEYS[j-1]):(w[j+1][c]-w[j-1][c])/(KEYS[j+1]-KEYS[j-1])
  const at=c=>{const a=w[i][c],b=w[i+1][c],m=slope(i,c)*h,n=slope(i+1,c)*h,u=t*t,z=u*t;return (2*z-3*u+1)*a+(z-2*u+t)*m+(3*u-2*z)*b+(z-u)*n};return [at(0),max(0,at(1))]
}
// How far a standing foot is tipped, t from 0 to 1 while it stands: down on the heel in a walk, on the ball at a sprint, and up over the toes at the end.
export const tipOf=(g,t)=>{const lands=mix(mix(-.26,-.06,g.run),.24,ease(20,50,g.speed??0)),flat=mix(.62,.30,g.run),off=mix(.72,1.02,g.run);return t<.14?mix(lands,max(0,lands),ease(0,.14,t)):mix(max(0,lands),off,ease(flat,1.05,t))}
// A foot that is tipped turns about its ball, one that lands on its heel about the heel. That point stays where it is, and the ankle goes round it.
const pivot=a=>{const y=-SOLE,z=a>0?BALL:-HEEL;return [y-(y*cos(a)-z*sin(a)),z-(y*sin(a)+z*cos(a))]}

// ------------------------------------------------------------- what a body has free
const hands=(f,foe,armed,guarding)=>f.fist?handStance(f,{armed,foe,guarding}):null

// Everything it remembers is a row of numbers, one row for each step of the law, so when time goes back it is where it was.
let n_=0;const N=k=>{const a=n_;n_+=k;return a}
const W=N(1),MOVE=N(1),TRUNK=N(1),ARM=N(1),PHASE=N(1),SPEED=N(1),VX=N(1),VZ=N(1),UX=N(1),UZ=N(1),PUSH=N(1),PULL=N(1),STOP=N(1),SKID=N(1),DIP=N(1),DIPV=N(1),FALL=N(1),AIR=N(1),GO=N(1),YAW=N(1),HIPS=N(1),X=N(3),HIGH=N(1),FRONT=N(1),QUIET=N(1),LONG=N(1),GOES=N(1),FORE=N(1),RUNS=N(1),HOW=N(1),SEAT=N(1),
  KNEE=N(2),STANDS=N(2),AT=N(6),FACE=N(2),LEFT=N(2),OFF=N(6),TIP=N(2),PLACE=N(6),NEAR=N(6),SET=N(2),TO=N(4),ROW=n_,KEPT=1024
export function makeRun(frame,{calm=false,kind='',armed=[false,true]}={}){
  const F=frame,B=build(F),now=new Float64Array(ROW),kept=new Float64Array(ROW*KEPT),stamp=new Float64Array(KEPT).fill(NaN),bone=new Float64Array(16*7),before=new Float64Array(42),hand=[0,0,0],tip=[0,0,0],look={on:false,legs:0,toes:[0,0],fingers:0},steps=[]
  let last=-1,home=null,known=false,g=gait(B,0),from=null,wet=false;const quiet=calm?.6:1,slow=pow(B.heavy,.12)*sqrt(B.leg/1.78)
  const near=(k,to,t,dt)=>{now[k]+=(to-now[k])*(1-exp(-dt/t))},go=(k,to,up,down,dt)=>{const d=to-now[k];now[k]+=clamp(d,-dt/down,dt/up)}
  const told=(kind,i,at,f)=>{steps.push({kind,foot:i,at,speed:now[SPEED],way:[now[UX],0,now[UZ]],wet,tick:last});if(steps.length>24)steps.shift()}
  const side=i=>i?1:-1,right=()=>[cos(now[YAW]),-sin(now[YAW])],ahead_=()=>[sin(now[YAW]),cos(now[YAW])]
  const toesOf=i=>{const b=(LEGS[i]+2)*7,d=spin([from[b+3],from[b+4],from[b+5],from[b+6]],[0,0,1]);return hypot(d[0],d[2])>.2?atan2(d[0],d[2]):now[YAW]} // the way a foot points in the pose that comes in
  // Where under the body a foot is, for what the law says now: an ankle, from the middle of the body, with its tip.
  function placed(i,x){
    if(now[STANDS+i]){const a=now[TIP+i],[py,pz]=pivot(a),h=now[FACE+i];return [now[AT+i*3]-x[0]+pz*sin(h),now[AT+i*3+1]-x[1]+py,now[AT+i*3+2]-x[2]+pz*cos(h)]}
    return [now[PLACE+i*3],now[PLACE+i*3+1],now[PLACE+i*3+2]]
  }
  function lift(i,p,x){const o=placed(i,x);for(let k=0;k<3;k++)now[NEAR+i*3+k]=o[k];now[STANDS+i]=0;now[LEFT+i]=p;now[SET+i]=now[TIP+i];for(let k=0;k<3;k++)now[PLACE+i*3+k]=o[k]}
  function stand(i,at,x,late=null){ // at: where, from the middle of the body. late: it did not come from its own swing, so what is left of the way is made good at once but softly
    const h=now[KNEE+i],a=now[TIP+i];if(late)for(let k=0;k<3;k++)now[OFF+i*3+k]=late[k]-(k===1?-FOOT:at[k>1?1:0]);now[AT+i*3]=x[0]+at[0];now[AT+i*3+1]=x[1]-FOOT;now[AT+i*3+2]=x[2]+at[1];now[STANDS+i]=1;now[FACE+i]=h
  }

  // One step of the law. bones: the pose as it is without this. q: how the whole body is turned.
  function step(f,{tick=last+1,dt=0,of=null,bones,q=[0,0,0,1],foe=null,busy=false,left=false,armed:holds=armed}={}){
    if(of!==home){home=of;stamp.fill(NaN);last=tick-1;known=false}
    const slot=t=>((t%KEPT)+KEPT)%KEPT;if(tick<=last&&stamp[slot(tick-1)]===tick-1){const b=slot(tick-1)*ROW;now.set(kept.subarray(b,b+ROW))}
    dt=clamp(real(dt),0,.1);last=tick;from=bones
    const V=Array.isArray(f.v)?f.v.map(v=>clamp(real(v),-1200,1200)):[0,0,0],x=Array.isArray(f.x)?f.x:[0,0,0],s=hypot(V[0],V[2]),on=f.onFoot===true,air=!on&&f.afoot===true,limp=real(f.down)>.12||real(f.downed?.lie)>.04
    const zx=2*(q[0]*q[2]+q[3]*q[1]),zz=1-2*(q[0]*q[0]+q[1]*q[1]),spot=i=>{const b=(LEGS[i]+2)*7;return [bones[b],bones[b+1],bones[b+2]]}
    const guarding=real(f.guard,-1)>=0,h=hands(f,foe,holds[0]||left,guarding),fist=f.fist,strikes=!!fist&&(fist.move&&fist.move!=='pass'&&fist.phase!=='after'||fist.reel>0||fist.dodge||fist.rush||fist.phase==='wind')
    const free=(on||air)&&!limp&&!f.swim&&f.seated!==1&&!f.step&&!(f.within>=0)&&!strikes&&!(f.act&&s<2)
    if(known&&hypot(x[0]-now[X],x[1]-now[X+1],x[2]-now[X+2])>4+3*dt*(s+abs(V[1])))known=false // somewhere else all at once: the feet come along
    if(!known){known=true;now.fill(0);now[SPEED]=s;now[VX]=V[0];now[VZ]=V[2];now[YAW]=atan2(zx,zz);now[UX]=s>1?V[0]/s:sin(now[YAW]);now[UZ]=s>1?V[2]/s:cos(now[YAW]);for(let k=0;k<3;k++)now[X+k]=x[k];now[GO]=0;rest(x,spot)}
    wet=!!f.wades
    if(dt>0){
      go(W,free?1:0,.07,limp||strikes?.05:.12,dt);if(now[W]===0)rest(x,spot)
      now[YAW]=atan2(zx,zz)
      // ---- which way, how fast, and what pushes
      if(s>.6){const a=atan2(V[0],V[2]),b=atan2(now[UX],now[UZ]),d=wrap(a-b),c=b+(abs(d)>2.4||now[SPEED]<2?d:clamp(d,-16*dt,16*dt));now[UX]=sin(c);now[UZ]=cos(c)}
      const u=[now[UX],now[UZ]],ax=clamp((V[0]-now[VX])/dt,-900,900),az=clamp((V[2]-now[VZ])/dt,-900,900),al=ax*u[0]+az*u[1],ac=ax*u[1]-az*u[0];now[VX]=V[0];now[VZ]=V[2]
      near(PUSH,on?al:0,.07,dt);near(PULL,on?ac:0,.08,dt);near(SPEED,s,.05,dt)
      const brakes=on&&al<-45&&s>1?1:0;near(STOP,brakes,brakes?.035:.16,dt);go(SKID,brakes&&s>9&&now[STOP]>.8?1:0,.05,.09,dt)
      const moves=on||air?ease(.2,1.4,s):0;near(MOVE,max(moves,on?now[STOP]*.8:0),moves>now[MOVE]?.07:.13,dt)
      const keeps=h&&!h.legs||h&&guarding,trunk=limp||strikes||busy||f.act||f.hold||keeps&&s<11||guarding?0:1;go(TRUNK,trunk,.16,.06,dt);go(ARM,trunk&&!(f.arms?.calls>=0)&&!f.draw&&!f.seam&&!f.charging&&!f.gather?1:0,.18,.06,dt)
      // The hips point where the feet go, the chest keeps looking where the body looks. Backward is backward: nobody turns round for it.
      const a=wrap(atan2(u[0],u[1])-now[YAW]),turned=abs(a)>1.9?a-sign(a)*PI:a;near(HIPS,clamp(turned*.9,-1.05,1.05)*now[MOVE],.09,dt)
      g=gait(B,now[SPEED]);g.speed=now[SPEED];near(FORE,max(.2,cos(a-now[HIPS]))*(abs(a)>1.9?.35:1),.08,dt);g.ahead=now[FORE];near(RUNS,g.run,.1,dt);near(GOES,now[AIR]>0||air?.8:now[GO],.06,dt)
      // ---- coming down: the knees give, and give back
      if(air){now[FALL]=V[1];now[AIR]+=dt}
      if(on&&now[AIR]>0){const d=max(0,-now[FALL]);now[DIPV]-=min(20,.95*d);now[AIR]=0;touch(x,V,s,f)}
      {const n=4,e=dt/n;for(let k=0;k<n;k++){now[DIPV]+=(-now[DIP]*230-now[DIPV]*22)*e;now[DIP]=clamp(now[DIP]+now[DIPV]*e,-.46*B.leg,.10)}}
      // How far the whole trunk goes over: the way it goes, more while it gets faster, back when the heels go in. The hips sit under the middle, so they go back as the chest goes forward, and the feet with them.
      const pushed=now[PUSH]>0?.30*now[PUSH]/(now[PUSH]+75):0,digs=digging();now[HOW]=(g.lean+pushed)*(1-digs)-.34*digs-now[DIP]*.84/B.leg+(now[AIR]>0?.06:0);now[SEAT]=F.pelvis[1]*sin(now[HOW])*smooth(now[TRUNK])*now[MOVE]
      now[LONG]=s<.35?now[LONG]+dt:0;near(QUIET,on&&s<.35&&now[STANDS]&&now[STANDS+1]&&!now[HIGH]?1:0,.07,dt)
      const soft_=exp(-dt/.045);for(let k=0;k<6;k++)now[OFF+k]*=soft_
      // Knee and toes of a leg that swings turn to where it goes; one that stands keeps its way.
      for(const i of [0,1])now[KNEE+i]+=wrap((now[STANDS+i]?now[FACE+i]:now[GO]||air||now[HIGH]?now[YAW]+now[HIPS]:toesOf(i))-now[KNEE+i])*(1-exp(-dt/.05))
      if(on)feet(x,V,s,u,dt,spot,f);else if(air)aloft(x,V,s,u,dt)
    }
    for(let k=0;k<3;k++)now[X+k]=x[k]
    stamp[slot(tick)]=tick;kept.set(now,slot(tick)*ROW);look.on=now[W]>0
  }
  // A body that carries itself some other way has its feet where that way has them.
  function rest(x,spot){for(const i of [0,1]){const p=spot(i);now[AT+i*3]=x[0]+p[0];now[AT+i*3+1]=x[1]-FOOT;now[AT+i*3+2]=x[2]+p[2];now[STANDS+i]=1;now[FACE+i]=now[KNEE+i]=toesOf(i);now[TIP+i]=0;for(let k=0;k<3;k++){now[PLACE+i*3+k]=p[k];now[OFF+i*3+k]=0}}now[GO]=0}
  const quick=()=>min(.02,g.stands*.12) // s: how fast a sole rolls over
  const lineOf=i=>side(i)*B.hip*mix(.85,.32,g.run*g.ahead)
  const digging=()=>now[STOP]*ease(2,9,now[SPEED]+6*now[STOP])
  const under=(i,on_)=>{const along=on_+now[SEAT],u=[now[UX],now[UZ]],h=now[YAW]+now[HIPS],w=lineOf(i);return [u[0]*along+cos(h)*w,u[1]*along-sin(h)*w]}

  function feet(x,V,s,u,dt,spot,f){
    const L=B.leg,fore=.36*g.over,aft=g.over-fore
    if(now[SKID]>.5){ // heels in: both feet ahead of the body, and they slide with it
      if(!now[HIGH]){now[HIGH]=1;for(const i of [0,1]){const o=placed(i,x);now[STANDS+i]=0;for(let k=0;k<3;k++)now[PLACE+i*3+k]=o[k]}}
      for(const i of [0,1]){const lead=(now[FRONT]===i?.52:.20)*L,p=under(i,lead),w=side(i)*.12,t=[p[0]+cos(now[YAW])*w,-FOOT+.02,p[1]-sin(now[YAW])*w];for(let k=0;k<3;k++)now[PLACE+i*3+k]+=(t[k]-now[PLACE+i*3+k])*(1-exp(-dt/.05));near(TIP+i,-.36,.05,dt)}
      if(tock(dt,.05))told('skid',now[FRONT],[x[0]+now[PLACE+now[FRONT]*3],x[1]-FOOT-SOLE,x[2]+now[PLACE+now[FRONT]*3+2]],f);now[GO]=0;return
    }
    if(now[HIGH]){now[HIGH]=0;for(const i of [0,1]){const o=[now[PLACE+i*3],now[PLACE+i*3+1],now[PLACE+i*3+2]];stand(i,[o[0],o[2]],x,o)}now[GO]=0}
    if(s>.6){
      if(!now[GO]){ // the foot that is behind goes first
        now[GO]=1;const b=[0,1].map(i=>now[STANDS+i]?(now[AT+i*3]-x[0])*u[0]+(now[AT+i*3+2]-x[2])*u[1]:9),i=b[0]<=b[1]?0:1,first=now[STANDS+i]?i:1-i
        now[PHASE]=frac((now[STANDS+0]&&now[STANDS+1]?max(g.down,.5):.72)+(first?.5:0));for(const k of [0,1])if(!now[STANDS+k]){now[LEFT+k]=.5;now[SET+k]=now[TIP+k];const o=placed(k,x);for(let c=0;c<3;c++)now[NEAR+k*3+c]=o[c]}
      }
      const was=now[PHASE],d=s*dt/max(.2,g.long);now[PHASE]=frac(was+d)
      for(const i of [0,1]){
        const p=frac(now[PHASE]+(i?.5:0))
        if(now[STANDS+i]){
          const rx=now[AT+i*3]-x[0],rz=now[AT+i*3+2]-x[2],along=rx*u[0]+rz*u[1],apart=abs(rx*u[1]-rz*u[0]);near(TIP+i,tipOf(g,clamp(p<.98?p/g.down:0)),quick(),dt)
          if(p>=g.down&&p<.97||along-now[SEAT]<-aft-.10*L||along-now[SEAT]>.95*L||apart>.62*L){lift(i,min(p,.8),x);if(g.speed>4)told('push',i,[now[AT+i*3],now[AT+i*3+1]-SOLE,now[AT+i*3+2]],f)}
        }else{
          if(p<now[LEFT+i]-1e-9){ // down. It came down a little before this step ended, and the body has gone on since
            const e=min(1,p/max(d,1e-9))*dt,a=under(i,fore+now[STOP]*.12*L);now[TIP+i]=tipOf(g,0);stand(i,[a[0]-V[0]*e,a[1]-V[2]*e],x);if(g.speed>4)told('touch',i,[now[AT+i*3],now[AT+i*3+1]-SOLE,now[AT+i*3+2]],f);near(TIP+i,tipOf(g,clamp(p/g.down)),quick(),dt)
          }else forward(i,clamp((p-now[LEFT+i])/(1-now[LEFT+i])),under(i,fore+now[STOP]*.12*L),u,L)
        }
      }
    }else{ // standing: each foot stays where it is, until it is too far from where it belongs. Then it takes one step, and never both at once
      now[GO]=0;const off=i=>{const p=spot(i);return hypot(now[AT+i*3]-x[0]-p[0],now[AT+i*3+2]-x[2]-p[2])+.25*abs(wrap(now[FACE+i]-toesOf(i)))};let moving=-1
      for(const i of [0,1])if(!now[STANDS+i]){if(moving>=0&&now[TO+i]===0&&now[TO+moving]>0)continue;moving=i;if(now[TO+i]===0){const o=placed(i,x);for(let c=0;c<3;c++)now[NEAR+i*3+c]=o[c];now[SET+i]=now[TIP+i]}
        now[TO+i]+=dt/(.24*slow);const p=spot(i),q=min(1,now[TO+i]);now[LEFT+i]=0;forward(i,ease(0,1,q),[p[0],p[2]],u,L,.10);near(TIP+i,.12*(1-q),.05,dt)
        if(q>=1){now[TO+i]=0;now[TIP+i]=0;stand(i,[p[0],p[2]],x);moving=-1}}
        else now[TO+i]=0
      if(moving<0){const a=off(0),b=off(1),i=a>=b?0:1,m=max(a,b);if(m>(now[MOVE]>.02||now[STOP]>.02?.11:mix(.30,.06,ease(.25,.9,now[LONG]))))lift(i,0,x);else for(const k of [0,1])near(TIP+k,0,.05,dt)}
    }
  }
  // The clock of a skid's dust, out of the numbers that are kept.
  function tock(dt,every){now[TO+2]+=dt;if(now[TO+2]<every)return false;now[TO+2]=0;return true}
  function forward(i,q,to,u,L,step=0){
    const n=[now[NEAR+i*3],now[NEAR+i*3+1],now[NEAR+i*3+2]],x0=n[0]*u[0]+n[2]*u[1],w0=n[0]*u[1]-n[2]*u[0],x1=to[0]*u[0]+to[1]*u[1],w1=to[0]*u[1]-to[1]*u[0],y0=max(0,n[1]+FOOT)
    let a,y;if(step){a=mix(x0,x1,q);y=y0*(1-q)+step*L*sin(PI*q)}else{const [py,pz]=pivot(tipOf(g,0)),e=now[SEAT],o=swing(g,q,(x0-e)/L,y0/L,(x1-e+pz*cos(now[HIPS]))/L,py/L);a=o[0]*L+e;y=o[1]*L}
    const w=mix(w0,w1,ease(0,.8,q));now[PLACE+i*3]=u[0]*a+u[1]*w;now[PLACE+i*3+1]=y-FOOT;now[PLACE+i*3+2]=u[1]*a-u[0]*w
  }
  // Off the ground on your own legs: one knee forward, the other leg behind. On the way down both feet look for the floor.
  function aloft(x,V,s,u,dt){
    const L=B.leg,k=clamp(s/14),down=ease(2,-9,V[1])
    if(now[HIGH]!==2){now[HIGH]=2;const p=frac(now[PHASE]);now[FRONT]=now[GO]?(p>.55||p<.12?0:1):((now[AT]-x[0])*u[0]+(now[AT+2]-x[2])*u[1]>(now[AT+3]-x[0])*u[0]+(now[AT+5]-x[2])*u[1]?0:1)
      for(const i of [0,1]){const o=placed(i,x);now[STANDS+i]=0;for(let c=0;c<3;c++)now[PLACE+i*3+c]=o[c]}}
    now[PHASE]=frac((now[FRONT]?.5:0)+.98)
    for(const i of [0,1]){const lead=now[FRONT]===i,a=under(i,(lead?mix(.10+.42*k,.12+.20*k,down):mix(-.06-.52*k,-.04-.34*k,down))*L),hip=-FOOT+g.hip*L,y=hip-(lead?mix(.62,.90,down):mix(.70-.10*k,.88-.14*k,down))*L,w=side(i)*.06,t=[a[0]+cos(now[YAW])*w,y,a[1]-sin(now[YAW])*w]
      for(let c=0;c<3;c++)now[PLACE+i*3+c]+=(t[c]-now[PLACE+i*3+c])*(1-exp(-dt/(c===1&&down>.5?.05:.075)));near(TIP+i,lead?mix(.35,.05,down):.85,.07,dt)}
  }
  // The floor is there. In a run the foot in front takes it and the other is already on its way, else both do.
  function touch(x,V,s,f){
    now[HIGH]=0;const o=[0,1].map(i=>[now[PLACE+i*3],now[PLACE+i*3+1],now[PLACE+i*3+2]]),lead=now[FRONT]
    if(s>3){const i=lead;now[TIP+i]=.05;stand(i,[o[i][0],o[i][2]],x,o[i]);now[GO]=1;now[PHASE]=frac((i?.5:0)+.02);const k=1-i;now[LEFT+k]=.30;now[SET+k]=now[TIP+k];for(let c=0;c<3;c++)now[NEAR+k*3+c]=o[k][c]}
    else for(const i of [0,1]){now[TIP+i]=0;stand(i,[o[i][0],o[i][2]],x,o[i]);now[GO]=0}
    told('land',lead,[x[0]+o[lead][0],x[1]-FOOT-SOLE,x[2]+o[lead][2]],f)
  }

  // ---- the picture
  const Q0=i=>[from[i*7+3],from[i*7+4],from[i*7+5],from[i*7+6]],P0=i=>[from[i*7],from[i*7+1],from[i*7+2]],put=(i,p,q)=>{const j=i*7;bone[j]=p[0];bone[j+1]=p[1];bone[j+2]=p[2];bone[j+3]=q[0];bone[j+4]=q[1];bone[j+5]=q[2];bone[j+6]=q[3]},P=(b,i)=>[b[i*7],b[i*7+1],b[i*7+2]],Q=(b,i)=>[b[i*7+3],b[i*7+4],b[i*7+5],b[i*7+6]]
  // How the hips go up and down. In a run: thrown up from each foot, falling to the next, and the leg gives while it stands. In a walk they go over the straight leg.
  function bounce(){
    const p=frac(now[PHASE]*2)/2,walks=ease(.50,.57,g.down)*.030*B.leg*cos(2*TAU*(now[PHASE]-g.down/2));if(g.down>=.5||!now[GO])return now[GO]?walks:0
    if(p<g.down)return -g.sink*sin(PI*p/g.down);const t=(p-g.down)/(.5-g.down);return 4*g.rise*t*(1-t)
  }
  // Two bones and a place for the ankle. The knee goes the way it went, or the way the feet go.
  function leg(o,i,at,Qa,out,w){
    const b=LEGS[i],h=P(o,b),d=[at[0]-h[0],at[1]-h[1],at[2]-h[2]],t=B.thigh,c=B.shin,l=clamp(hypot(...d),abs(t-c)+.06,(t+c)*.9985),n=unit(d,[0,-1,0]),k0=dot(out,n),pole=unit(out.map((v,k)=>v-n[k]*k0),[0,0,1]),c1=clamp((t*t+l*l-c*c)/(2*t*l),-1,1),s1=sqrt(1-c1*c1)
    const up=n.map((v,k)=>v*c1+pole[k]*s1),kn=h.map((v,k)=>v+up[k]*t),an=h.map((v,k)=>v+n[k]*l),low=unit(an.map((v,k)=>v-kn[k]),n),X_=unit(cross(pole,n)),y1=up.map(v=>-v),y2=low.map(v=>-v),q1=turnOf(X_,y1,cross(X_,y1)),q2=turnOf(X_,y2,cross(X_,y2))
    const set=(j,p,q)=>{j*=7;o[j]=p[0];o[j+1]=p[1];o[j+2]=p[2];o[j+3]=q[0];o[j+4]=q[1];o[j+5]=q[2];o[j+6]=q[3]};set(b,h,w<1?slerp(Q(o,b),q1,w):q1);set(b+1,kn,w<1?slerp(Q(o,b+1),q2,w):q2);set(b+2,an,w<1?slerp(Q(o,b+2),Qa(q2),w):Qa(q2));return Q(o,b+2)
  }
  // The legs again for a body that is drawn at x: a picture may lie between two steps, and a standing foot does not know that.
  function legs(o,x){
    const w=smooth(now[W]),m=now[MOVE];if(!(w>0))return
    for(const i of [0,1]){
      const at=placed(i,x),b=LEGS[i],in_=P0(b+2),stands=now[STANDS+i]===1,h=now[KNEE+i],still=stands?now[QUIET]:0;for(let k=0;k<3;k++)at[k]+=now[OFF+i*3+k];at[1]+=(in_[1]-at[1])*still;if(w<1)for(let k=0;k<3;k++)at[k]=mix(in_[k],at[k],w)
      const dir=[sin(h),0,cos(h)],kIn=P0(b+1).map((v,k)=>v-P0(b)[k]),run_=unit([dir[0]+side(i)*.10*cos(h),.12,dir[2]-side(i)*.10*sin(h)]),out=unit(unit(kIn).map((v,k)=>mix(v,run_[k],w*max(m,now[HIGH]?1:0)))),turned=stands?wrap(now[FACE+i]-toesOf(i)):0
      const Qa=q2=>{const e=stands?0:1,shin=e?tilt(q2,h):0,q=stands||now[HIGH]?now[TIP+i]:clamp((frac(now[PHASE]+(i?.5:0))-now[LEFT+i])/(1-now[LEFT+i])),a=stands||now[HIGH]?q:!now[GO]?now[TIP+i]:mix(mix(now[SET+i],shin+mix(.10,.42,g.run),ease(0,.30,q)),tipOf(g,0),ease(.70,1,q)),mine=mul(whirl(0,h,0),whirl(a,0,0));return still>0?slerp(mine,mul(whirl(0,turned,0),Q0(b+2)),still):mine}
      const q=leg(o,i,at,Qa,out,w),bends=2*atan2(q[0],q[3]);look.toes[i]=stands?-max(0,now[TIP+i])*.85*(1-still)*w:0
    }
  }
  const tilt=(q,h)=>{const d=spin(q,[0,-1,0]),a=d[0]*sin(h)+d[2]*cos(h);return atan2(-a,-d[1])} // how far a shin points back
  function lay(pose,{left=false}={}){
    from=pose.bone;if(!(now[W]>0)){look.on=false;look.legs=0;return pose}
    bone.set(from);const w=smooth(now[W]),m=now[MOVE]*w,t=smooth(now[TRUNK])*m,r=smooth(now[ARM])*m,u=[now[UX],now[UZ]],yaw=now[YAW],sp=now[SPEED],L=B.leg,ph=now[PHASE],going=now[GOES]
    look.on=true;look.legs=m*max(g.run,.4)
    const run=now[RUNS],top=g.top,fwd=cos(TAU*(ph+.21*run))*going*g.ahead,bank=clamp(.95*now[PULL]/(abs(now[PULL])+62),-.62,.62)*ease(3,14,sp),digs=digging(),fly=now[AIR]>0?1:0
    // ---- the trunk. It leans the way it goes and into the turn, and back when the heels go in.
    const how=now[HOW],lx=u[0]*how+u[1]*bank,lz=u[1]*how-u[0]*bank,leans=(k,y,z)=>mul(whirl(lz*k,0,-lx*k),mul(whirl(0,yaw+y,0),whirl(0,0,z)))
    const Qp=leans(mix(.55,.84,top),now[HIPS]+.15*fwd*mix(.7,1,run)*(1-.5*top),-.045*sin(TAU*(ph+.05))*going*side(0)),Qs=leans(.8,now[HIPS]*.5,0),Qc=leans(1,now[HIPS]*.15-.24*fwd*mix(.55,1,run)*(1-.6*top),0)
    const floor_=-FOOT,hipY=floor_+g.hip*L+bounce()*quiet-.13*L*digs*(now[STOP]>.2?1:0),pp=P0(PEL),pel=spin(leans(1,0,0),F.pelvis),qp=slerp(Q0(PEL),Qp,t),low=spin(qp,F.hipA),lowB=spin(qp,F.hipB),want=hipY-(low[1]+lowB[1])/2
    const p=[mix(pp[0],pel[0],t),mix(pp[1],want,m)+now[DIP]*w,mix(pp[2],pel[2],t)]
    // A leg is as long as it is: the hips come down as far as the foot that stands asks for, and no more.
    let over=0;for(const i of [0,1])if(now[STANDS+i]){const a=placed(i,[now[X],now[X+1],now[X+2]]);for(let k=0;k<3;k++)a[k]+=now[OFF+i*3+k];a[1]+=(P0(LEGS[i]+2)[1]-a[1])*now[QUIET];const o=spin(qp,F[i?'hipB':'hipA']),far=e=>hypot(a[0]+now[VX]*e-p[0]-o[0],a[2]+now[VZ]*e-p[2]-o[2]),dx=max(far(0),far(1/120)),most=mix(.992,.9984,now[QUIET])*L,high=a[1]+sqrt(max(.09*L*L,most*most-dx*dx));over=max(over,p[1]+o[1]-high)}p[1]-=over*w
    put(PEL,p,qp)
    const ci=P0(CHE).map((v,k)=>v-pp[k]),cg=spin(Qs,F.chest),qc=slerp(Q0(CHE),Qc,t),c=[0,1,2].map(k=>p[k]+mix(ci[k],cg[k],t));put(CHE,c,qc)
    const inC=back(Q0(CHE)),carry=i=>{const o=spin(inC,P0(i).map((v,k)=>v-from[CHE*7+k])),d=spin(qc,o);return [c[0]+d[0],c[1]+d[1],c[2]+d[2]]}
    // The eyes stay on what they look at. A neck gives so far and no further, and the head does not nod with every step.
    put(HEA,carry(HEA),mul(qc,limit(mul(back(qc),Q0(HEA)),.92)));put(BACK,carry(BACK),mul(qc,mul(inC,Q0(BACK))))
    // ---- the arms go against the legs, the elbows closed in a run. At the top they lie back along the body.
    for(const i of [0,1]){
      const b=ARMS[i],n=i?'B':'A',z=side(i),sw=i?fwd:-fwd,Lu=mul(inC,Q0(b)),Lf=mul(back(Q0(b)),Q0(b+1)),Lh=mul(back(Q0(b+1)),Q0(b+2)),amp=mix(.34,.78+.14*ease(16,40,sp),run)*(1-.86*top)
      const pitch=mix(.06,.16,run)-amp*sw+top*.50-digs*.95-fly*.25,wide=z*(.10+.05*run+.10*top+.55*digs+.45*fly*(1-top))+z*.10*max(0,-sw)*run,inward=-z*.30*max(0,sw)*run*(1-top),fold=max(.08,mix(.30+.14*sw,1.50+.30*sw,run)*(1-.86*top)*(1-.45*digs)*(1-.35*fly))
      const Gu=mul(whirl(0,0,wide),mul(whirl(pitch,0,0),whirl(0,inward,0))),Gf=whirl(-fold,0,0),Gh=whirl(-.06-.10*sw*run,0,0),qu=mul(qc,slerp(Lu,Gu,r)),qf=mul(qu,slerp(Lf,Gf,r)),qh=mul(qf,slerp(Lh,Gh,r)),sh=carry(b),ew=spin(back(Q0(b)),P0(b+1).map((v,k)=>v-from[b*7+k])),ww=spin(back(Q0(b+1)),P0(b+2).map((v,k)=>v-from[(b+1)*7+k])),e=spin(qu,ew),wr=spin(qf,ww),pe=sh.map((v,k)=>v+e[k]),pw=pe.map((v,k)=>v+wr[k])
      put(b,sh,qu);put(b+1,pe,qf);put(b+2,pw,qh)
    }
    for(const i of [0,1]){const b=LEGS[i],o=spin(qp,F[i?'hipB':'hipA']);const j=b*7;for(let k=0;k<3;k++)bone[j+k]=p[k]+o[k]}
    before.set(bone.subarray(63,105));legs(bone,[now[X],now[X+1],now[X+2]]);look.fingers=(pose.look?.fingers??0)*(1-r)+r*.28*run*(1-top)
    const wq=left?5:8,qw=Q(bone,wq),pw=P(bone,wq),hh=spin(qw,[0,-PALM,0]),zz=spin(qw,[0,0,BLADE]);for(let k=0;k<3;k++){hand[k]=pw[k]+hh[k];tip[k]=hand[k]+zz[k]}
    return out
  }
  const out={bone,hand,tip,look}
  return {step,lay,look,steps,body:B,fit(o,x){if(!look.on||!from)return;const h=LEGS.map(b=>[o[b*7],o[b*7+1],o[b*7+2]]);o.set(before,63);LEGS.forEach((b,i)=>{for(let k=0;k<3;k++)o[b*7+k]=h[i][k]});legs(o,x)},get state(){return now},get gait(){return g},
    // For whoever measures: where the ball of each foot is in the world, and whether it stands.
    soles(x=[now[X],now[X+1],now[X+2]],o=bone){return [0,1].map(i=>{const b=(LEGS[i]+2)*7,q=[o[b+3],o[b+4],o[b+5],o[b+6]],d=spin(q,[0,-SOLE,now[TIP+i]>=0?BALL:-HEEL]);return {stands:now[STANDS+i]===1&&now[W]===1,on:now[TIP+i]>=0?'ball':'heel',tip:now[TIP+i],at:[x[0]+o[b]+d[0],x[1]+o[b+1]+d[1],x[2]+o[b+2]+d[2]]}})}}
}
