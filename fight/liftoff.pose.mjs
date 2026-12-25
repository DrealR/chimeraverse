// What a body looks like when it loads, goes and lands. It is laid over the pose the body has, for the eye only. Nothing in the fight reads it.
//
// Rule: the shape comes out of the fight's own numbers (liftoff.mjs): how full the legs are, how long ago the push was, how hard the landing was.
// Rule: a foot that stands stays on the floor, and an arm and a leg are as long as they are.
// Rule: whoever starts to run is up at once. The picture never holds the stick back.
// Mass: how deep the hips go, how far the arms are drawn back, how long one knee and one hand stay down.
const {sin,cos,sqrt,hypot,min,max,abs,exp,atan2,acos,PI}=Math
const FLOOR=-2.2,SOLE=.166,ARMS=[3,6],LEGS=[9,12],BACK=15,PALM=.17,BLADE=3.4
export const SHOW=Object.freeze({low:.42,down:.36,up:.42,gone:.42,hard:[.44,.6]}) // legs: how deep a full load goes; s on the knee; s to stand up; s the body is one line after the push; how hard a landing has to be
const clamp=(x,a=0,b=1)=>x>a?x<b?x:b:a,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,real=(v,or=0)=>typeof v==='number'&&v===v&&abs(v)<Infinity?v:or
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],back=q=>[-q[0],-q[1],-q[2],q[3]]
const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
const whirl=(x,y,z)=>{const a=hypot(x,y,z);if(a<1e-9)return [0,0,0,1];const s=sin(a/2)/a;return [x*s,y*s,z*s,cos(a/2)]}
const slerp=(a,b,t)=>{if(t<=0)return a;if(t>=1)return b;const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,o=[0,1,2,3].map(k=>a[k]+(b[k]*s-a[k])*t),l=hypot(...o)||1;return o.map(v=>v/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=(a,or=[0,0,1])=>{const l=hypot(...a);return l>1e-9?a.map(v=>v/l):or}
const turnOf=(x,y,z)=>{const t=x[0]+y[1]+z[2];let s,q;if(t>0){s=sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){s=sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){s=sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{s=sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}const l=hypot(...q)||1;return q.map(v=>v/l)}
const Q=(b,i)=>[b[i*7+3],b[i*7+4],b[i*7+5],b[i*7+6]],P=(b,i)=>[b[i*7],b[i*7+1],b[i*7+2]],put=(b,i,p,q)=>{const j=i*7;b[j]=p[0];b[j+1]=p[1];b[j+2]=p[2];b[j+3]=q[0];b[j+4]=q[1];b[j+5]=q[2];b[j+6]=q[3]}
// Two bones that reach for a place. pole: where the joint in the middle goes. bends: 1 for a knee, -1 for an elbow. Gives back both turns.
function reach(root,at,t,c,pole_,bends){
  const d=[at[0]-root[0],at[1]-root[1],at[2]-root[2]],l=clamp(hypot(...d),abs(t-c)+.06,(t+c)*.9985),n=unit(d,[0,-1,0]),k0=dot(pole_,n),pole=unit(pole_.map((v,k)=>v-n[k]*k0),[0,0,bends]),c1=clamp((t*t+l*l-c*c)/(2*t*l),-1,1),s1=sqrt(1-c1*c1)
  const up=n.map((v,k)=>v*c1+pole[k]*s1),mid=root.map((v,k)=>v+up[k]*t),end=root.map((v,k)=>v+n[k]*l),low=unit(end.map((v,k)=>v-mid[k]),n),X=unit(cross(pole,n)).map(v=>v*bends),turn=y=>turnOf(X,y,cross(X,y));return [turn(up.map(v=>-v)),turn(low.map(v=>-v))]
}
export function makeKneel(frame,{calm=false,armed:holds=[false,true]}={}){
  const F=frame,l=n=>hypot(...F[n]),thigh=l('kneeA'),shin=l('ankleA'),L=thigh+shin,arm=[l('elbowA'),l('wristA')],bone=new Float64Array(112),hand=[0,0,0],tip=[0,0,0],look={on:false,w:0,kind:''}
  let load=0,push=0,kneel=0,last=-1,deep=0,stay=1,yaw=0,down=0,placed=null
  function step(f,{of:s,dt=0,tick=last+1}={}){
    const S=s?.climb,i=f.i,back_=tick<=last;last=tick;if(!S?.legs)return load=push=kneel=0
    const now=real(s.time),v=Array.isArray(f.v)?f.v:[0,0,0],flat=hypot(real(v[0]),real(v[2])),k=back_?1:1-exp(-max(0,real(dt))/.03),m=S.legs[i]??{},E=S.lands?.[i],full=clamp(real(S.load?.[i]))
    const a=m.on?ease(.2,.42,full):0,age=E?now-real(E.at,-99):99,hard=E?ease(...SHOW.hard,real(E.k)):0,b=E&&age>=0&&f.onFoot!==false&&!(f.down>0)&&!m.on||E&&age>=0&&age<.3&&!(f.down>0)&&S.mode?.[i]!=='air'?hard*(1-ease(SHOW.down,SHOW.down+SHOW.up,age))*(1-ease(2,9,flat)):0
    const g=S.mode?.[i]==='air'&&m.till>now?real(m.lasts)-(m.till-now):99,c=g>=0&&!m.on?(1-ease(.12,SHOW.gone,g)):0
    load+=(a-load)*k;kneel+=(b-kneel)*(b>kneel?1-exp(-max(0,real(dt))/.018):k);push+=(c-push)*k;deep+=(full-deep)*k;if(m.on)down=full;stay=age
    for(const w of [load,kneel,push])if(!(w>=0))load=kneel=push=0
    if(load<.004)load=0;if(kneel<.004)kneel=0;if(push<.004)push=0
  }
  // Both legs, for hips that are where `o` has them. was: the same body before, with its feet where they stood. It is the foot that moves over, not the turns, so it never goes through the floor.
  function legs(o,w,was){
    if(!placed||!(w>0))return
    for(const i of [0,1]){const b=LEGS[i],T=placed[i],h=P(o,b),k=ease(0,.3,w),A=P(was,b+2),K=P(was,b+1),H=P(was,b),knee=unit(K.map((v,j)=>v-(H[j]+A[j])/2),T.pole),[q1,q2]=reach(h,A.map((v,j)=>mix(v,T.at[j],w)),thigh,shin,knee.map((v,j)=>mix(v,unit(T.pole)[j],w)),1),a=slerp(Q(o,b),q1,k),c=slerp(Q(o,b+1),q2,k),kn=h.map((v,k)=>v+spin(a,F[i?'kneeB':'kneeA'])[k]),an=kn.map((v,k)=>v+spin(c,F[i?'ankleB':'ankleA'])[k]);put(o,b,h,a);put(o,b+1,kn,c);put(o,b+2,an,slerp(Q(o,b+2),T.foot,w))}
  }
  /** pose: bones, hand and tip as they are. q: how the whole body is turned. Gives the very same pose back when there is nothing to show. */
  function lay(pose,q=[0,0,0,1],{left=false,armed=holds}={}){
    const w=1-(1-load)*(1-kneel)*(1-push);look.on=w>0;look.w=w;placed=null;if(!(w>0))return pose
    const o=pose.bone;bone.set(o);yaw=atan2(2*(q[0]*q[2]+q[3]*q[1]),1-2*(q[0]*q[0]+q[1]*q[1]));const kind=look.kind=kneel>=load&&kneel>=push?'kneel':push>load?'push':'load',Y=whirl(0,yaw,0),to=(x,y,z)=>spin(Y,[x,y,z]),ankle=FLOOR+SOLE
    // The hand that goes down is the one that holds nothing, and the knee of the same side goes with it.
    const d=armed[0]&&!armed[1]?1:0,z=d?1:-1,dip=mix(.3,1,deep),ground=o[1]
    const shape=kind==='kneel'?{hip:FLOOR+.16+thigh*.93+abs(F.hipA[1])*.82,z:-.05,lean:.62,chest:.92,turn:z*-.22}:kind==='push'?{hip:ground,z:0,lean:-.05,chest:-.12,turn:0}:{hip:ankle+abs(F.hipA[1])+L*(.95-SHOW.low*dip),z:-.16*dip,lean:.34*dip,chest:.72*dip,turn:0}
    const feet=kind==='kneel'?[0,1].map(i=>{const s=i?1:-1;return i===d?{at:to(s*.26,FLOOR+.27,-.1-shin*.92),pole:to(s*.25,-1,.35),foot:mul(Y,whirl(1.15,0,0))}:{at:to(s*.40,ankle,.40*thigh+.12),pole:to(s*.28,.35,1),foot:Y}})
      :kind==='push'?[0,1].map(i=>{const s=i?1:-1;return {at:to(s*.13,shape.hip-abs(F.hipA[1])-L*.995,-.10-.10*i),pole:to(s*.1,0,1),foot:mul(Y,whirl(1.1,0,0))}})
      :[0,1].map(i=>{const s=i?1:-1,b=i===d?-1:1;return {at:to(s*.42,ankle+(b<0?.06*dip:0),b*.24-.02),pole:to(s*.34,.1,1),foot:mul(Y,whirl(b<0?.22*dip:0,s*.16,0))}})
    placed=feet
    const p0=P(o,0),p=[mix(p0[0],to(0,0,shape.z)[0],w),mix(p0[1],kind==='push'?ground:min(ground+.02,shape.hip),w),mix(p0[2],to(0,0,shape.z)[2],w)],qp=slerp(Q(o,0),mul(Y,whirl(shape.lean,0,0)),w),qc=slerp(Q(o,1),mul(Y,mul(whirl(0,shape.turn,0),whirl(shape.chest,0,0))),w);put(bone,0,p,qp)
    const c0=P(o,1),ci=c0.map((v,k)=>v-p0[k]),cg=spin(qc,F.chest),c=p.map((v,k)=>v+mix(ci[k],cg[k],w)),inC=back(Q(o,1)),carry=i=>{const t=spin(qc,spin(inC,P(o,i).map((v,k)=>v-c0[k])));return c.map((v,k)=>v+t[k])};put(bone,1,c,qc)
    // The eyes: into the load they look where they will go, on the knee they come up last.
    const nod=kind==='kneel'?mix(.62,.05,ease(.12,.42,stay)):kind==='push'?-.55:-.38*dip;put(bone,2,carry(2),slerp(Q(o,2),mul(Y,whirl(nod,0,0)),w*(kind==='kneel'?.9:.75)));put(bone,BACK,carry(BACK),mul(qc,mul(inC,Q(o,BACK))))
    for(const i of [0,1]){
      const b=ARMS[i],s=i?1:-1,has=armed[i]||i===0&&left,sh=carry(b),n=i?'B':'A',down_=kind==='kneel'&&i===d&&!has;let qu,qf,qh
      if(down_){[qu,qf]=reach(sh,to(s*.20,FLOOR+.24,.62),...arm,to(s*.8,.35,-.7),-1);qh=mul(Y,whirl(-.45,0,0))}
      else{const swing=kind==='kneel'?.95:kind==='push'?.34:1.12*dip,wide=s*(kind==='kneel'?.75:kind==='push'?.12:.20+.16*dip),fold=kind==='kneel'?.55:kind==='push'?.08:.62;qu=mul(Y,mul(whirl(0,0,wide),whirl(swing,0,0)));qf=mul(qu,whirl(-fold,0,0));qh=mul(qf,whirl(.1,0,0))}
      const a=slerp(Q(o,b),qu,w*(has?.6:1)),e=slerp(Q(o,b+1),qf,w*(has?.6:1)),hq=has?Q(o,b+2):slerp(Q(o,b+2),qh,w),pe=sh.map((v,k)=>v+spin(a,F['elbow'+n])[k]),pw=pe.map((v,k)=>v+spin(e,F['wrist'+n])[k]) // who holds a blade keeps it where it points
      put(bone,b,sh,a);put(bone,b+1,pe,e);put(bone,b+2,pw,hq)
    }
    for(const i of [0,1]){const b=LEGS[i],t=spin(qp,F[i?'hipB':'hipA']);for(let k=0;k<3;k++)bone[b*7+k]=p[k]+t[k];const kn=spin(Q(o,b),F[i?'kneeB':'kneeA']),an=spin(Q(o,b+1),F[i?'ankleB':'ankleA']);for(let k=0;k<3;k++){bone[(b+1)*7+k]=bone[b*7+k]+kn[k];bone[(b+2)*7+k]=bone[(b+1)*7+k]+an[k]}}
    legs(bone,w,o);const h=left?5:8,qw=Q(bone,h),pw=P(bone,h),u=spin(qw,[0,-PALM,0]),t=spin(qw,[0,0,BLADE]);for(let k=0;k<3;k++){hand[k]=pw[k]+u[k];tip[k]=hand[k]+t[k]}
    return {bone,hand,tip,look:pose.look}
  }
  return {step,lay,look,fit(o){if(look.on)legs(o,look.w,o.slice())}}
}
