// One slow wave through a whole body: from the chest down through hips, knees, ankles and toes, and out along the arms to the
// fingers. It is laid over the pose a body already has, for the eye only. Nothing in the fight reads it.
//
// Rule: how the wave travels, how fast it beats, how far a foot goes, what is left behind in a turn, what keeps still in a strike.
// Mass: how far each joint gives, chosen for the eye. Metres, seconds, radians. Forward is z, up is y; a limb hangs down at zero,
//       swings forward by a negative turn about x, and an elbow and a knee count their own fold.
const {sin,cos,sqrt,hypot,min,max,abs,exp,log,atan2,pow,PI}=Math,TAU=2*PI
export const G=16.7,PALM=.17,BLADE=3.4,FOOT=2.04 // the fight's own gravity; the hilt in the hand; the blade; from the middle down to an ankle that stands
const BONES=['pelvis','chest','head','shoulderA','elbowA','wristA','shoulderB','elbowB','wristB','hipA','kneeA','ankleA','hipB','kneeB','ankleB','back']

// ------------------------------------------------------------- small sums
const clamp=(x,a=0,b=1)=>x>a?x<b?x:b:a,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)},soft=k=>k*k*(3-2*k)
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const spin=(q,x,y,z)=>{const a=q[1]*z-q[2]*y+q[3]*x,b=q[2]*x-q[0]*z+q[3]*y,c=q[0]*y-q[1]*x+q[3]*z;return [x+2*(q[1]*c-q[2]*b),y+2*(q[2]*a-q[0]*c),z+2*(q[0]*b-q[1]*a)]}
const whirl=(x,y,z)=>{const a=hypot(x,y,z);if(a<1e-9)return [0,0,0,1];const s=sin(a/2)/a;return [x*s,y*s,z*s,cos(a/2)]},back=q=>[-q[0],-q[1],-q[2],q[3]]
const about=(x,w)=>2*atan2(w<0?-x:x,abs(w)) // how far a hinge is turned, whichever of its two signs the turn was written with
const real=(v,or=0)=>typeof v==='number'&&v===v&&abs(v)<Infinity?v:or
const least=(x,w=.04)=>(x+sqrt(x*x+w*w))/2 // never under zero, and without a corner: a joint that is straight stays straight, softly
const mixed=k=>{let h=0x9e3779b9^k;h=Math.imul(h^h>>>16,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296}
const word=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}

// ------------------------------------------------------------- the body as the wave feels it
export const STROUHAL=Object.freeze([.2,.4]) // beat x travel of the foot / speed, for everything that swims or flies well
const GIVE=1.7,TILT=1.26 // Mass: radians a second, how fast a body gives way to a push; and how far it rolls into the hardest turn
const LONG=1.5,HEAD=.18,SENSE=.22 // the wave's length in bodies; how far the shoulders swing against the toes; how small a speed already feels like one, in legs a second
export function build(frame){
  const l=n=>hypot(...frame[n]),waist=l('chest'),neck=frame.head[1],high=frame.shoulderA[1],drop=abs(frame.hipA[1]),thigh=l('kneeA'),shin=l('ankleA'),leg=thigh+shin,long=waist+neck+.35+drop+leg+.1,wide=2*abs(frame.shoulderA[0])
  const heavy=long*wide*wide/8.17 // against one of the first two bodies, by length times breadth twice
  // Rule: the wave runs from the shoulders to the toes. Each part is tipped as steeply as the wave is where that part lies.
  const down=high+waist+drop+leg+.27,k=TAU*down/(LONG*long),mids=[high*.5,high+waist*.5,high+waist+drop+thigh*.5,high+waist+drop+thigh+shin*.5,high+waist+drop+leg+.1,down].map(x=>x/down)
  const size=[],late=[];for(const s of mids){const h=HEAD+(1-HEAD)*s*s,d=2*(1-HEAD)*s;size.push(hypot(d,h*k)/down);late.push(k*s-atan2(h*k,-d))}
  // Rule: how far an ankle goes for a wave of one metre, with the middle of the body kept where the law has it.
  const z=t=>{const a=size.map((m,i)=>m*sin(t-late[i])),chest=waist*(a[0]+a[1])/2,hip=-drop*a[1],knee=hip-thigh*a[2],ankle=knee-shin*a[3];return ankle-(.215*(chest+high*a[0])+.10*(chest+high*a[0]*.6)+.068*(chest+neck*a[0])+.29*(hip+knee)/2+.115*(knee+ankle)/2)}
  return {long,heavy,leg,size,late,bent:PI/2-atan2(size[2]*sin(late[2])-size[3]*sin(late[3]),size[3]*cos(late[3])-size[2]*cos(late[2])),travel:2*hypot(z(0),z(PI/2)),feels:SENSE*leg}
}
// Rule: a body does not feel ten times the speed ten times as much. What it feels grows by equal steps for equal ratios.
// Without this the relation of swimmers would ask for ninety beats a second at 300 m/s, and the eye would see a blur.
export const felt=(frame,speed)=>{const c=(frame.feels?frame:build(frame)).feels;return c*log(1+max(0,speed)/c)}
// How far a foot travels, side to side, in metres: further in a cruise, finer at the top, and further for a heavy body.
const reach=(B,s,wet)=>B.long*pow(B.heavy,.08)*(.185+.05*ease(5,45,s)-.12*ease(90,300,s))*(1+.4*wet)
// Rule: the beat follows from that, from the speed it feels, and from how big it is. Hanging still, the legs swing as long legs swing.
function beatOf(B,s,wet){
  const St=pow(B.heavy,-.01)*(.30-.06*ease(60,300,s)),swim=St*B.feels*log(1+s/B.feels)/reach(B,s,0)*(1-.3*wet),tread=.8*sqrt(1.5*G/B.leg)/TAU*pow(B.heavy,-.17)*(1-.3*wet);return tread+(swim-tread)*ease(1,5,s)
}

// ------------------------------------------------------------- what a body is doing, and how much of it is free for the wave
const FREE=[1,1,1],LIMP=[0,0,0],BLOW=[0,0,.25],BUSY=[.2,.22,.25],SWIM=[.55,.28,.28] // trunk, arms, legs. A quarter is less than a fifth once it is eased
// busy: a hand is on something the fight told it to be on.
export function shares(f,busy=false){
  if(real(f.down)>.12||real(f.downed?.lie)>.04)return LIMP
  const h=f.fist;if(f.act||f.hold||busy||h&&(h.move||h.reel>0||h.dodge||h.rush))return BLOW
  if(real(f.guard,-1)>=0||f.draw||f.seam||f.heldBy?.length||f.charging||f.gather&&!(real(f.wide,1)<.9))return BUSY // filling up on the way leaves the body free to move
  return f.swim?SWIM:FREE
}

// ------------------------------------------------------------- who is tired
// Rule: a body with little light left breathes deeper and quicker, and so does one that has just thrown its blows. Light that comes
// back and time that goes by take it away again. The fight never reads this: it is there so that whoever watches can see it.
// At speed the whole body is busy flying, so it shows when somebody slows down.
// Mass: LUNG joules in a full body. In a match of thirty half of them carry under a fifth of that nearly all the time, so tired begins
// below it: SPENT and EASY are shares of a full body. It comes on in about a second and is gone in about REST.
const LUNG=4e7,SPENT=.02,EASY=.13,REST=5,DEEP=3.4,QUICK=.85,DROOP=.05
export const lack=f=>typeof f.charge==='number'&&f.charge>=0?1-ease(SPENT,EASY,f.charge/LUNG):0
// ------------------------------------------------------------- the wave
// Everything it remembers is a short row of numbers, one row for each step of the law, so when time goes back it is where it was.
const [BEAT,BREATH,SLOW,SLOWER,SPEED,VX,VY,VZ,AX,AY,AZ,BX,BY,BZ,CX,CY,CZ,TX,TZ,TRUNK,ARMS,LEGS,FLOOR,STAND,WET,WAY,OPEN,LX,LZ,UX,UZ,ROLL,BANK,TAIL,DX,DZ,WORN]=Array.from({length:37},(_,k)=>k),ROW=37,KEPT=8192
export function makeFlow(frame,{seed=1,name='',calm=false,armed=[false,true]}={}){ // armed: which hands hold a blade, left and right
  // Mass: everybody's own small ways, kept by name: a little quicker or slower, looser hips, one leg further behind the other.
  // 199 is chosen, so that three who are built alike lie far apart. Where the wave starts is thrown anew for every seat (`seed`).
  const B=build(frame),dice=k=>mixed(word(name)+seed*7919+k*104729),me=k=>mixed(word(name)+k*104729),own={beat:.90+.12*me(199),breath:.93+.14*me(2),arm:.88+.24*me(3),hip:.8+.4*me(4),legs:.18+.30*me(5),scull:.4+.5*me(6),after:.5+.9*me(199)}
  const now=new Float32Array(ROW),kept=new Float32Array(ROW*KEPT),stamp=new Float64Array(KEPT).fill(NaN),bone=new Float64Array(16*7),hand=[0,0,0],tip=[0,0,0],look={fingers:0,toes:[0,0],beat:0,worn:0}
  const quiet=calm?1/3:1;let last=-1,known=false,home=null
  now[BEAT]=dice(7);now[BREATH]=dice(8);now[SLOW]=dice(9);now[SLOWER]=dice(10);now[TRUNK]=now[ARMS]=now[LEGS]=1
  const beatAt=(s,wet=0)=>beatOf(B,s,wet)
  // One step of the law. `of`: the fight it belongs to, because every fight counts its own steps. `stream`: a wind of so many m/s
  // that the body flies in though the fight gives it no speed, as between two worlds.
  function step(f,{tick=last+1,dt=0,busy=false,of=null,stream=0}={}){
    if(of!==home){home=of;stamp.fill(NaN);last=tick-1}
    // Rule: a step that was here already starts again from the one before it. So time can go back, and another way can be taken from there.
    const slot=t=>((t%KEPT)+KEPT)%KEPT,n=slot(tick);if(tick<=last&&stamp[slot(tick-1)]===tick-1){const b=slot(tick-1)*ROW;now.set(kept.subarray(b,b+ROW))}
    dt=clamp(real(dt),0,.1);last=tick
    const V=Array.isArray(f.v)?f.v:LIMP,cap=v=>clamp(real(v),-1200,1200),v=[cap(V[0]),cap(V[1]),cap(V[2])],s=hypot(...v),near=(k,to,t,most=1e9)=>{now[k]+=clamp((to-now[k])*(1-exp(-dt/t)),-most*dt,most*dt)},together=(ks,to,t,most)=>{const e=1-exp(-dt/t),d=ks.map((k,i)=>(to[i]-now[k])*e),l=hypot(...d),m=l>most*dt?most*dt/l:1;ks.forEach((k,i)=>now[k]+=d[i]*m)},walk=(k,to,up,down)=>{const d=to-now[k];now[k]+=clamp(d,-dt/down,dt/up)}
    if(!known){known=true;now[SPEED]=s;for(let k=0;k<3;k++)now[VX+k]=v[k]}
    if(dt>0){
      // Rule: what pushes the body reaches the chest at once and the legs late. A push of any strength bends it so far and no further,
      // and no blow of the wind bends it faster than a body gives.
      for(let k=0;k<3;k++){near(AX+k,clamp((v[k]-now[VX+k])/dt,-900,900),.10);now[VX+k]=v[k]}
      const push=hypot(now[AX],now[AY],now[AZ]);const A=[now[AX],now[AY],now[AZ]];together([CX,CY,CZ],A.map(a=>a/(push+110)),.09,GIVE*1.6);together([BX,BY,BZ],A.map(a=>a/(push+90)),.38,GIVE*1.5)
      near(SPEED,max(s,real(stream)),.36);const wet=clamp(real(f.sea?.wet,f.swim?1:0));near(WET,wet,.3)
      const foot=f.onFoot?1:0,flat=hypot(v[0],v[2]),still=foot&&flat<1&&f.seated!==1&&!f.fist?.move;walk(FLOOR,foot||now[STAND]>0?1:0,.36,.40);walk(STAND,still&&now[FLOOR]===1?1:0,.5,.12) // Rule: it settles once it is down, and lets go of that before it is up
     
      const [t,a,l]=shares(f,busy);for(const [k,to] of [[TRUNK,t],[ARMS,a],[LEGS,l]])walk(k,to,.6,.07);if(f.act?.live)now[TRUNK]=now[ARMS]=0 // a blow that is out is the blow's own, however quickly it came
      // Rule: slow flight already lies along its way. The law leans a body by its thrust, which below 60 m/s is hardly anything.
      // TX and TZ say how far it lies in all, and `room` how much of that the pose does not have yet.
      // It lies along the way it is about to have: where a push of now takes it in a little over a quarter of a second. So the chest goes first.
      const u=[0,1,2].map(k=>v[k]+.28*now[AX+k]),us=hypot(...u),uf=hypot(u[0],u[2]),c=Array.isArray(f.face)?real(f.face[0])*u[0]+real(f.face[2])*u[2]:uf,along=uf>1e-6?clamp(c/uf,-1,1):0,lie=foot||f.swim||uf<1e-6?0:1.32*ease(4,50,us)*(.62+.38*along)/us;near(UX,u[0]*lie,.09);near(UZ,u[2]*lie,.09);together([TX,TZ],[now[UX],now[UZ]],.13,GIVE*1.25);near(LX,now[TX],.28);near(LZ,now[TZ],.28);near(WAY,s>1?along:0,.3)
      // Rule: who turns in the air rolls into the turn, further the harder it pulls, so that the push comes up through the body and not from its side.
      // The chest rolls first and the hips after it. A body that flies backward or sideways does not bank.
      const pull=flat>1e-6?(now[AX]*v[2]-now[AZ]*v[0])/flat:0;near(ROLL,foot||f.swim?0:TILT*pull/(abs(pull)+44)*ease(6,28,flat)*max(0,now[WAY])*(flat/(s+1e-6)),.09);near(BANK,now[ROLL],.15,GIVE*.75);near(TAIL,now[BANK],.16)
      // The line it rolls about follows the way of the flight a little later: a dash may take that round in one step, and a body cannot follow so fast.
      if(flat>2)together([DX,DZ],[v[0]/flat,v[2]/flat],.10,2.2)
      const sp=now[SPEED],brake=max(0,-(now[AX]*v[0]+now[AY]*v[1]+now[AZ]*v[2])/(s+4))/(push+70);near(OPEN,brake,.12,GIVE*1.1)
      const tired=max(lack(f),f.act?.live?1:0);near(WORN,tired,tired>now[WORN]?1.1:REST)
      // Rule: the beat is added up step by step, so a new speed changes how fast the wave runs and never where it is.
      const drift=1+.055*sin(TAU*now[SLOW])+.035*sin(TAU*now[SLOWER]),turn=(k,r)=>{const x=now[k]+r*dt;now[k]=x-Math.floor(x)}
      turn(BEAT,beatAt(sp,now[WET])*own.beat*drift);turn(BREATH,.27*pow(B.heavy,-.25)*own.breath*(1+.45*ease(40,250,sp))*(1+QUICK*now[WORN])*(2-drift));turn(SLOW,.071*own.breath);turn(SLOWER,.029*own.beat)
    }
    stamp[n]=tick;kept.set(now,n*ROW)
  }
  const Q=i=>[bone[i*7+3],bone[i*7+4],bone[i*7+5],bone[i*7+6]],P=i=>[bone[i*7],bone[i*7+1],bone[i*7+2]],put=(i,p,q)=>{const j=i*7;bone[j]=p[0];bone[j+1]=p[1];bone[j+2]=p[2];bone[j+3]=q[0];bone[j+4]=q[1];bone[j+5]=q[2];bone[j+6]=q[3]}
  // Lay the wave over a pose: `from` are its sixteen bones, `q` the way the whole body is turned. Gives new bones and leaves the old.
  function lay(from,q=[0,0,0,1],{left=false,armed:holding=armed}={}){
    bone.set(from);const p0=i=>[from[i*7],from[i*7+1],from[i*7+2]],q0=i=>[from[i*7+3],from[i*7+4],from[i*7+5],from[i*7+6]]
    const air=1-soft(now[FLOOR]),trunk=soft(now[TRUNK])*quiet,arms=soft(now[ARMS])*quiet*(air+.12*(1-air)),legs=soft(now[LEGS])*quiet*air,stand=soft(now[STAND])*trunk*(1-air),s=now[SPEED],wet=now[WET],ph=TAU*now[BEAT],br=TAU*now[BREATH],worn=soft(clamp(now[WORN]))*(1-.75*ease(35,130,s)),breath=sin(br+.35*sin(br))*(1+DEEP*worn),free=trunk*air;look.worn=worn
    look.beat=now[BEAT];look.fingers=0;look.toes[0]=look.toes[1]=0
    if(trunk+arms+legs===0)return ends(q0,left)
    // the levels, each fading into the next
    const tread=1-ease(2,13,s),glide=ease(3,13,s)*(1-ease(38,85,s))*clamp(.35+.65*now[WAY]),line=ease(170,300,s),lies=ease(3,52,s)*(1-ease(70,190,s)),A=reach(B,s,wet)*(1-.85*tread)/B.travel
    const wave=(k,later=0)=>A*B.size[k]*sin(ph-B.late[k]-later),X=spin(q,1,0,0),Y=spin(q,0,1,0),Z=spin(q,0,0,1),turned=(x,y,z,e)=>whirl((X[0]*x+Y[0]*y+Z[0]*z)+(e?e[0]:0),(X[1]*x+Y[1]*y+Z[1]*z)+(e?e[1]:0),(X[2]*x+Y[2]*y+Z[2]*z)+(e?e[2]:0))
    // Rule: what is pushed late hangs back. A part that points along `rod` is turned toward where it would have gone on to.
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
    const lead=[now[CX],now[CY],now[CZ]],hang=[-now[BX],-now[BY],-now[BZ]],fits=room(q,now[TX],now[TZ]),behind=[(now[LZ]-now[TZ])*.75,0,(now[TX]-now[LX])*.75] // the legs come into the new lean after the trunk
    // --- trunk: hips, belly, chest, neck and head each go their own small way
    const T=whirl(now[TZ]*free*fits,0,-now[TX]*free*fits),XT=spin(T,...X)
    // What the pose rolls by itself counts too, so only the rest is added.
    const rolls=b=>{const x=-b*now[DX],z=-b*now[DZ],a=hypot(x,z);if(a<1e-6)return [0,0,0,1];const ex=x/a,ez=z/a,had=Math.asin(clamp(XT[1],-1,1))*(XT[0]*ez-XT[2]*ex),k=min(1,least(a-max(0,had),.1)/a)*free;return whirl(x*k,0,z*k)},Bc=rolls(now[BANK]),Bp=rolls(now[TAIL]);let Rc=null,Rp=null
    if(trunk>0){
      const roll=.055*own.hip*sin(ph-.4)*(1-.5*line),yaw=.07*own.hip*sin(ph-1.1)*(1-.6*line),bend=cross(Y,lead).map(x=>x*.30*free)
      Rp=mul(mul(Bp,T),turned(wave(1)*free,-yaw*free,-roll*free,bend.map(x=>x*.35)));Rc=mul(mul(Bc,T),turned(wave(0)*free+(DROOP*worn-.032*breath)*trunk,yaw*.8*free,roll*.7*free+.02*stand*sin(ph*0+TAU*now[SLOW]),bend))
      const belly=mul(mul(rolls((now[BANK]+now[TAIL])/2),T),turned((wave(0)+wave(1))*.5*free+.012*breath*trunk,0,0,bend.map(x=>x*.6))),p=spin(mul(Bp,T),...p0(0)),bob=.045*tread*sin(ph*1+own.scull)*free+.012*breath*free;p[0]+=Y[0]*bob;p[1]+=Y[1]*bob;p[2]+=Y[2]*bob
      if(air===0){p[0]=from[0];p[1]=from[1];p[2]=from[2]}
      put(0,p,air===0?q0(0):mul(Rp,q0(0)))
      const a=p0(0),b=p0(1),o=spin(belly,b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(air===0&&!stand)put(1,b,mul(Rc,q0(1)));else put(1,[p[0]+o[0],p[1]+o[1],p[2]+o[2]],mul(Rc,q0(1)))
      const h=p0(2),k=p0(15),c=P(1),e=spin(Rc,h[0]-b[0],h[1]-b[1],h[2]-b[2]),g=spin(Rc,k[0]-b[0],k[1]-b[1],k[2]-b[2])
      // the eyes stay on what they look at: the neck takes back most of the lean, and lets a little of the wave through, late
      const nod=whirl(-now[TZ]*free*fits*.62,0,now[TX]*free*fits*.62);put(2,[c[0]+e[0],c[1]+e[1],c[2]+e[2]],mul(mul(rolls(now[BANK]*.4),mul(nod,T)),mul(turned(A*B.size[0]*.55*sin(ph-B.late[0]+.5)*free+.018*breath*trunk,.03*own.hip*sin(ph-2)*free,.03*sin(TAU*now[SLOW])*trunk),q0(2))));put(15,[c[0]+g[0],c[1]+g[1],c[2]+g[2]],mul(Rc,q0(15)))
    }
    // --- arms: shoulder, elbow, wrist, fingers, each later and further
    const cp=p0(1),pull=pow(.5-.5*cos(ph+1.7),2),open=now[OPEN]
    for(const [i,w] of [[3,-1],[6,1]]){
      const side=w<0?0:1,holds=holding[side],give=arms*own.arm*(holds?.55:1),lag=side?own.scull:0,sh=p0(i),R0=Rc??[0,0,0,1],c=P(1),o=spin(R0,sh[0]-cp[0],sh[1]-cp[1],sh[2]-cp[2])
      if(!Rc&&!(give>0))continue
      const lift=.016*breath*trunk+.014*sin(ph-.5-lag)*free,p=[c[0]+o[0]+Y[0]*lift,c[1]+o[1]+Y[1]*lift,c[2]+o[2]+Y[2]*lift],t0=ph-own.after-lag,strong=.55+.45*(1-line)
      // Mass: how far each part of an arm gives, treading (hands scull) and flying (the wave runs out along it)
      const up=(.10*tread+.115*(1-tread))*strong,fo=(.17*tread+.20*(1-tread))*strong,wr=(.25*tread+.22*(1-tread))*strong,rod=q0(i),along=spin(rod,0,-1,0),late=cross(along,hang).map(x=>x*.28*give*air)
      // In a cruise one arm trails along the body and the other reaches a little ahead, whatever the stance under it does with them.
      const hs=mul(back(q0(1)),rod),fore=about(hs[0],hs[3]),trail=lies*(side?.12:-.62)*clamp(fore,-1.6,.4)
      const pitch=up*sin(t0),out=w*(up*.75*sin(t0-.5)+.26*glide*pull+.75*open+.02*breath)
      const Ru=mul(R0,turned((pitch+trail)*give,.35*w*up*sin(t0-1)*give,out*give,late)),qu=mul(Ru,rod);put(i,p,qu)
      const e0=p0(i+1),ue=spin(Ru,e0[0]-sh[0],e0[1]-sh[1],e0[2]-sh[2]),pe=[p[0]+ue[0],p[1]+ue[1],p[2]+ue[2]],rel=mul(back(rod),q0(i+1)),fold=-about(rel[0],rel[3]),more=-(fo*sin(t0-.75)-.45*pitch)+.22*glide*pull-.18*lies*fold-.25*open*fold+.02*breath,to=fold+give*(least(fold+more+.03)-fold),qe=mul(mul(qu,rel),whirl(fold-to,0,0));put(i+1,pe,qe)
      const w0=p0(i+2),oe=spin(mul(qe,back(q0(i+1))),w0[0]-e0[0],w0[1]-e0[1],w0[2]-e0[2]),bent=wr*(holds?.6:1);put(i+2,[pe[0]+oe[0],pe[1]+oe[1],pe[2]+oe[2]],mul(mul(mul(qe,back(q0(i+1))),q0(i+2)),whirl(bent*sin(t0-1.5)*give,.5*w*bent*sin(t0-2.1)*give,.4*bent*sin(t0-1.9)*give)))
      if(!side)look.fingers=(.20*sin(t0-2.3)-.10*open+.05*breath)*give
    }
    // --- legs: thigh, shin, foot, toes. Rule: a knee is a hinge, and takes the wave only the way a knee can go
    const Rh=Rp??[0,0,0,1],pp=p0(0),pn=P(0),kick=pow(.5+.5*cos(ph-B.bent),2) // the knees draw up when the wave bends them anyway
    for(const [i,w] of [[9,-1],[12,1]]){
      const side=w<0?0:1,h0=p0(i),o=spin(Rh,h0[0]-pp[0],h0[1]-pp[1],h0[2]-pp[2]),ph_=[pn[0]+o[0],pn[1]+o[1],pn[2]+o[2]]
      if(stand>0){ // Rule: a foot that stands stays where it is. The hips go from one to the other over two ankles that do not move.
        const sway=.026*sin(TAU*now[SLOW]*2)*stand*B.long/2.74,an=p0(i+2),u=[h0[0]-an[0],h0[1]-an[1],h0[2]-an[2]],l=hypot(...u)||1,ax=cross(u,[X[0]*sway,0,X[2]*sway]).map(x=>x/(l*l)),R=whirl(...ax),h=spin(R,...u),hp=[an[0]+h[0],an[1]+h[1],an[2]+h[2]],kn=p0(i+1),k=spin(R,kn[0]-an[0],kn[1]-an[1],kn[2]-an[2]);put(i,hp,mul(R,q0(i)));put(i+1,[an[0]+k[0],an[1]+k[1],an[2]+k[2]],mul(R,q0(i+1)));continue}
      if(!(legs>0)){if(Rp&&air>0)carry(i,ph_,Rh,h0);continue}
      const later=side?own.legs:0,q1=q0(i),q2=q0(i+1),q3=q0(i+2),pa=ph-B.late[2]+(side?0:PI),pk_=ph-B.bent+(side?0:PI),a1=wave(1),a2=1.17*wave(2,later),a3=1.01*wave(3,later),a4=wave(4,later),rod=spin(q1,0,-1,0),late=cross(rod,hang).map((x,k)=>x*.62*legs+behind[k]*legs)
      const hip=mul(back(q0(0)),q1),bent=about(hip[0],hip[3]),rel=mul(back(q1),q2),knee=about(rel[0],rel[3])
      const pitch=a2-a1+tread*(.21*sin(pa)-.10)-.18*glide*kick-bent*(.50*lies+.30*line)-.42*open,out=w*(glide*(.05+.20*kick)+tread*.07*sin(pa-1.2)+.05*open)
      const R=mul(Rh,turned(pitch*legs,.05*w*sin(pa-1)*tread*legs,out*legs,late)),qt=mul(R,q1);put(i,ph_,qt)
      const k0=p0(i+1),t=spin(R,k0[0]-h0[0],k0[1]-h0[1],k0[2]-h0[2]),pk=[ph_[0]+t[0],ph_[1]+t[1],ph_[2]+t[2]],swing=A*hypot(B.size[3],B.size[2])*.5
      const more=a3-a2+tread*(.26*cos(pk_)+.10)+.13*glide*kick-knee*(.28*lies+.55*line),to=knee+legs*(least(knee+more+swing*.6,.06)-knee),qs=mul(mul(qt,rel),whirl(to-knee,0,0));put(i+1,pk,qs)
      const n0=p0(i+2),b=mul(qs,back(q2)),m=spin(b,n0[0]-k0[0],n0[1]-k0[1],n0[2]-k0[2]),foot=(a4-a3)+tread*.20*sin(pa-2.3)-.14*glide*kick+.10*line;put(i+2,[pk[0]+m[0],pk[1]+m[1],pk[2]+m[2]],mul(mul(b,q3),whirl(foot*legs,.08*w*sin(pa-2)*tread*legs,0)))
      look.toes[side]=(A*B.size[5]*.5*sin(ph-B.late[5]-later-.5)+tread*.16*sin(pa-3))*legs
    }
    if(stand>0){const a=p0(9),b=P(9),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];for(const i of [0,1,2,15,3,4,5,6,7,8])for(let k=0;k<3;k++)bone[i*7+k]+=d[k]}
    if(free>0)settle(from,free/quiet)
    if(legs+free>0){ // Rule: no foot goes lower than a foot that stands, or than the pose had it already
      const low=min(bone[11*7+1],bone[14*7+1]),most=min(-FOOT,from[11*7+1],from[14*7+1]);if(low<most){const up=(most-low)*soft(now[TRUNK]);for(let i=0;i<16;i++)bone[i*7+1]+=up;
      // While a blow has the trunk nothing may lift it. Then the leg alone is drawn up into the hip, a few centimetres.
      for(const a of [9,12]){const y=most-bone[(a+2)*7+1];if(y>0)for(let i=a;i<a+3;i++)bone[i*7+1]+=y}}}
    return ends(q0,left)
  }
  // The hips moved and the leg does not swing: it is carried along whole.
  function carry(i,hip,R,h0){for(let b=i;b<i+3;b++){const o=b*7,d=spin(R,bone[o]-h0[0],bone[o+1]-h0[1],bone[o+2]-h0[2]),q=mul(R,Q(b));put(b,[hip[0]+d[0],hip[1]+d[1],hip[2]+d[2]],q)}}
  // Rule: nothing outside pushes, so the middle of the body stays where the law has it: when the legs go one way the trunk goes the other.
  const WEIGH=[[0,.215],[3,.1215],[6,.1215],[2,.068],[4,.03],[7,.03],[5,.014],[8,.014],[9,.0725],[12,.0725],[10,.0945],[13,.0945],[11,.036],[14,.036]]
  function settle(from,k){let x=0,y=0,z=0;for(const [i,m] of WEIGH){const j=i*7;x+=(bone[j]-from[j])*m;y+=(bone[j+1]-from[j+1])*m;z+=(bone[j+2]-from[j+2])*m}const e=k/1.0195;for(let i=0;i<16;i++){bone[i*7]-=x*e;bone[i*7+1]-=y*e;bone[i*7+2]-=z*e}}
  // The hilt and the point of the blade, from the wrist that holds it.
  function ends(q0,left){const w=left?5:8,q=Q(w),p=P(w),h=spin(q,0,-PALM,0),z=spin(q,0,0,BLADE);for(let k=0;k<3;k++){hand[k]=p[k]+h[k];tip[k]=hand[k]+z[k]}return out}
  const out={bone,hand,tip,look}
  return {step,lay,look,beatAt,own,body:B,get state(){return now}}
}
// How much of that lean the wave has to add: a body the law leans by itself needs only the rest, so nobody lies flatter in a cruise than at the top.
// Only a lean to the same side counts: one to the other side is on its way out by itself.
const room=(q,x,z)=>{const want=hypot(x,z);if(want<1e-6)return 0;const ux=2*(q[0]*q[1]-q[3]*q[2]),uz=2*(q[1]*q[2]+q[3]*q[0]),flat=hypot(ux,uz),has=flat>1e-9?Math.acos(clamp(1-2*(q[0]*q[0]+q[2]*q[2]),-1,1))*(ux*x+uz*z)/(flat*want):0;return min(1,least(want-max(0,has),.1)/want)}
