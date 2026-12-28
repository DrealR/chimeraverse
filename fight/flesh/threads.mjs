// Hair and loose cloth, as threads of knots. The first knot is held by a bone; the rest answer to weight, air and what they lie on.
// Rule: a knot keeps its own speed, the air takes that speed towards the wind's, and the thread before it says how far it may go
//   (follow the leader: Mueller, Kim and Chentanez, 2012). So hair is late when a body leaves and swings on when it stops.
// Mass: how stiff a root is and how much each thread flutters.
import {BONES,spin,qmul} from '../pose.mjs'
import {hash} from '../build.mjs'
import {threads,slots,stand,SLOTS} from './body.mjs'
import {joints,build,marks} from './sculpt.mjs'
import {lies} from './wraps/show.mjs'
const {hypot,min,max,exp,abs,floor,sqrt}=Math
const GIVE=.92,TIMES=16,STEP=1/120,MOST=12,FALL=16.7,SHARE=.9,SIDE=.5,REST=240,COMB=60 // the fight's own gravity; what neighbours share; the quiet steps before the first picture; how strongly a root keeps its set, 1/s2
const num=(v,lo,hi,or=0)=>typeof v==='number'&&Number.isFinite(v)?max(lo,min(hi,v)):or
// What threads lie on: ovals fixed to bones, a little outside the armour. [bone, middle, radii]
const solids=new Map(),solidOf=kind=>{if(!solids.has(kind)){const B=build[kind],M=marks(kind),oro=kind==='oro',[rx,ry,rz]=B.ribs,[hx,hy,hz]=B.hip,J=joints(kind),q=B.leg,long=(J.hipB[1]-J.kneeB[1])/2
  solids.set(kind,[['head',[M.skull[0],M.skull[1]-.01,M.skull[2]],[.212*M.scale[0],.225,.250*M.scale[2]]],['chest',[0,.46,-.01],[rx+.03,ry,rz+.055]],['chest',[0,.86,-.02],[oro?.55:.40,.16,oro?.25:.16]],['pelvis',[0,.02,-.005],[hx+.035,hy+.09,hz+.045]],
    ...['hipA','hipB'].map(b=>[b,[0,-long,.01],[.165*q,long+.12,.175*q]]),...['kneeA','kneeB'].map(b=>[b,[0,-.36,-.01],[.13*q,.46,.14*q]])].map(([b,c,r])=>({b:BONES.indexOf(b)*7,c,r})).concat(lies(kind,J.head,BONES.indexOf('head')*7)))}return solids.get(kind)}
// How far inside the body a point is, in metres; zero outside.
export function inside(kind,bone,p){let most=0;for(const s of solidOf(kind)){const q=[-bone[s.b+3],-bone[s.b+4],-bone[s.b+5],bone[s.b+6]],l=spin(q,[p[0]-bone[s.b],p[1]-bone[s.b+1],p[2]-bone[s.b+2]]),u=l.map((v,k)=>(v-s.c[k])/s.r[k]),d=hypot(...u);if(d<1)most=max(most,(1-d)*min(...s.r))}return most}
// How each thread lies when its fighter stands still: found once by letting it settle, then kept as the set of the hair.
const combs=new Map(),combOf=kind=>{if(!combs.has(kind)){combs.set(kind,null);const S=stand(kind),b=new Float64Array(BONES.length*7);for(let i=0;i<BONES.length;i++){b.set([S[i*3],S[i*3+1],S[i*3+2]],i*7);b[i*7+6]=1}const at=makeThreads(kind).settle(b),o=new Float64Array(at.length);for(const t of threads(kind))for(let k=1;k<t.n;k++)for(let j=0;j<3;j++){const s=(t.slot-SLOTS.threads+k)*3+j;o[s]=at[s]-at[s-3]}combs.set(kind,o)}return combs.get(kind)}
export function comb(kind,ready){if(ready&&!combs.has(kind))combs.set(kind,ready);return combOf(kind)}
// Law: what hangs before the hips stays before them, what hangs behind stays behind, and a lock keeps to its own ear: the legs and the neck fill the way through.
// Rule: this is a wall fixed to the bone, a share of the way out to where the thread is tied. Without it a cloth came to rest before or behind a leg by luck.
const WALL={front:[2,.55],back:[2,1],side:[0,.70],lock:[0,.8],scarf:[2,.45],mane:[2,.35],tail:[2,.35]},keepTo=({t,o})=>{const n=/^[a-z]+/.exec(t.name)[0],w=WALL[n],[soft,slide]=n==='mane'?[.5,.94]:[.8,.86];return {soft,slide,...w?{axis:w[0],way:Math.sign(o[w[0]])||1,wall:abs(o[w[0]])*w[1]}:{axis:-1}}} // a mane lies over the shoulders: its ends keep their set, and slide
export function makeThreads(kind,seed=1){const comb=combOf(kind)
  const T=threads(kind),N=slots(kind)-SLOTS.threads,S=stand(kind),solid=solidOf(kind),at=new Float64Array(N*3),v=new Float64Array(N*3),held=new Float64Array(BONES.length*4),fix=new Float64Array(N*3),rub=new Uint8Array(N),roots=T.map(t=>({t,b:BONES.indexOf(t.bone)*7,o:[0,1,2].map(k=>t.at[k]-S[BONES.indexOf(t.bone)*3+k])})).map(r=>({...r,...keepTo(r)}))
  // neighbours in one sheet keep their distance, or the cloth would fold through itself
  const beside=[];for(let i=1;i<T.length;i++){const a=T[i-1],b=T[i],fam=s=>s.replace(/[-.\d]+$/,'');if(fam(a.name)===fam(b.name)&&a.n===b.n&&!/scarf|lock/.test(a.name)&&a.at[0]*b.at[0]>=(fam(a.name).startsWith('side')?0:-9))for(let k=1;k<a.n;k++)beside.push([(a.slot-SLOTS.threads+k)*3,(b.slot-SLOTS.threads+k)*3,hypot(a.at[0]-b.at[0],a.at[2]-b.at[2])])}
  let going=false,left=0,was=null,push=[0,0,0],tick=0;const wind=[0,0,0]
  const mid=new Float64Array(BONES.length*7),last=new Float64Array(BONES.length*7)
  // Law: between two pictures the body passes through every place on the way, so a slow picture bumps the hair no harder than a fast one.
  const pass=(to,t)=>{for(let b=0;b<mid.length;b+=7){let l=0,s=0;for(let j=3;j<7;j++)s+=last[b+j]*to[b+j];s=s<0?-1:1;for(let j=0;j<7;j++){const a=j<3?1:s;mid[b+j]=last[b+j]+(to[b+j]*a-last[b+j])*t;if(j>2)l+=Math.pow(mid[b+j],2)}l=sqrt(l)||1;for(let j=3;j<7;j++)mid[b+j]/=l}return mid}
  const hold=(bone,k)=>{for(const {t,b,o} of roots){const p=spin([bone[b+3],bone[b+4],bone[b+5],bone[b+6]],o),s=(t.slot-SLOTS.threads)*3;for(let j=0;j<3;j++){const goal=bone[b+j]+p[j];at[s+j]+=(goal-at[s+j])*k}}}
  // Law: a thread is laid outside the body on its own side (a mane behind, a side cloth beside), as a hand would lay it, and only then let go.
  const lay=bone=>{hold(bone,1);for(const {t,b} of roots){const q=[bone[b+3],bone[b+4],bone[b+5],bone[b+6]],d=spin(q,[0,-t.seg,0]),w=spin(q,/^(side|lock)/.test(t.name)?[Math.sign(t.at[0])*.02,0,0]:[0,0,Math.sign(t.at[2])*.02]);for(let k=1;k<t.n;k++){const s=(t.slot-SLOTS.threads+k)*3;for(let j=0;j<3;j++){at[s+j]=at[s-3+j]+d[j];v[s+j]=0}for(let r=0;r<40&&inside(kind,bone,[at[s],at[s+1],at[s+2]])>0;r++)for(let j=0;j<3;j++)at[s+j]+=w[j];tie(s,t.seg)}}}
  const span=solid.map(o=>max(...o.r)+hypot(...o.c))
  const out=(bone,s)=>{let hit=false;for(let n=0;n<solid.length;n++){const o=solid[n],R=span[n],dx=at[s]-bone[o.b],dy=at[s+1]-bone[o.b+1],dz=at[s+2]-bone[o.b+2];if(dx*dx+dy*dy+dz*dz>R*R)continue
    const q=[bone[o.b+3],bone[o.b+4],bone[o.b+5],bone[o.b+6]]
    const l=spin([-q[0],-q[1],-q[2],q[3]],[dx,dy,dz]),u=[(l[0]-o.c[0])/o.r[0],(l[1]-o.c[1])/o.r[1],(l[2]-o.c[2])/o.r[2]],d=hypot(...u);if(d>=1||d<1e-6)continue
    const p=spin(q,[o.c[0]+u[0]/d*o.r[0],o.c[1]+u[1]/d*o.r[1],o.c[2]+u[2]/d*o.r[2]]);for(let j=0;j<3;j++)at[s+j]=bone[o.b+j]+p[j];rub[s/3]=1;hit=true}return hit}
  let legs=0;const HIP=[BONES.indexOf('hipA')*7,BONES.indexOf('hipB')*7]
  const near=(bone,r,s,k=0)=>{if(r.axis<0)return;if(legs>0&&r.axis===2&&r.b===0&&k>1&&/^(front|back)/.test(r.t.name)){swings(bone,r,s,k);return}const b=r.b,a=[0,0,0];a[r.axis]=r.way;const n=spin([bone[b+3],bone[b+4],bone[b+5],bone[b+6]],a),d=(at[s]-bone[b])*n[0]+(at[s+1]-bone[b+1])*n[1]+(at[s+2]-bone[b+2])*n[2]-r.wall;if(d<0)for(let j=0;j<3;j++)at[s+j]-=n[j]*d}
  // Rule: below the hips the wall this cloth keeps to is the front, or the back, of its own thigh. So it goes where the leg goes. Mass: two fifths of it; with all of it the wind lifts the cloth to the belly.
  function swings(bone,r,s,k){
    const h=HIP[r.o[0]<0?0:1],w=legs*.4*min(1,(k-1)/2),q=[bone[h+3],bone[h+4],bone[h+5],bone[h+6]],p=[bone[r.b+3],bone[r.b+4],bone[r.b+5],bone[r.b+6]],a=spin(q,[0,0,r.way]),c=spin(p,[0,0,r.way]);let n=a.map((v,j)=>c[j]+(v-c[j])*w);const l=hypot(...n)||1;n=n.map(v=>v/l)
    const from=j=>bone[r.b+j]+(bone[h+j]-bone[r.b+j])*w,d=(at[s]-from(0))*n[0]+(at[s+1]-from(1))*n[1]+(at[s+2]-from(2))*n[2]-r.wall*(1-.35*w);if(d<0)for(let j=0;j<3;j++)at[s+j]-=n[j]*d
  }
  const tie=(s,seg)=>{const x=at[s]-at[s-3],y=at[s+1]-at[s-2],z=at[s+2]-at[s-1],l=hypot(x,y,z);if(l<1e-9){at[s]=at[s-3];at[s+1]=at[s-2]-seg;at[s+2]=at[s-1];return}const m=seg/l;at[s]=at[s-3]+x*m;at[s+1]=at[s-2]+y*m;at[s+2]=at[s-1]+z*m}
  function tock(bone){
    tick++;const old=Float64Array.from(at);fix.fill(0);rub.fill(0);hold(bone,1);const w=hypot(...wind)
    for(const {t,b,soft} of roots){const f=t.air??(t.hair?1:.8),q=[bone[b+3],bone[b+4],bone[b+5],bone[b+6]]
      for(let k=1;k<t.n;k++){const s=(t.slot-SLOTS.threads+k)*3,e=k/(t.n-1)
        // Law: air takes a share of the difference in speed, more the faster it blows; a still room only calms a thread.
        const air=1-exp(-STEP*(2.4+.34*w*f)),h=hash(floor(tick/7),k,t.slot-SLOTS.threads+seed*97)*2-1,gust=h*min(9,w*.16)*e,set=comb?spin(q,[comb[s],comb[s+1],comb[s+2]]):null,keep=COMB*(1-soft*e)
        for(let j=0;j<3;j++){const g=(j===1?-FALL:0)-push[j]*.85+(set?(old[s-3+j]+set[j]-old[s+j])*keep:0);v[s+j]+=g*STEP;v[s+j]+=(wind[j]+gust*(j===1?.8:j?.5:1)-v[s+j])*air;at[s+j]+=v[s+j]*STEP}}}
    for(const [a,b,d] of beside){const x=at[b]-at[a],y=at[b+1]-at[a+1],z=at[b+2]-at[a+2],l=hypot(x,y,z)||1,m=(l-d)/l*.35;for(const [j,u] of [[0,x],[1,y],[2,z]]){at[a+j]+=u*m;at[b+j]-=u*m}}
    for(const r_ of roots){const t=r_.t;for(let k=1;k<t.n;k++){const s=(t.slot-SLOTS.threads+k)*3;near(bone,r_,s,k);out(bone,s);const x=at[s],y=at[s+1],z=at[s+2];tie(s,t.seg);fix[s]=at[s]-x;fix[s+1]=at[s+1]-y;fix[s+2]=at[s+2]-z;for(let r=0;r<TIMES;r++)if(out(bone,s))tie(s,t.seg);else break}}
    // Law: what the next knot was pulled by, this one gives back, so a thread never earns speed from being held together. Lying on the body rubs.
    for(const {t,slide} of roots)for(let k=0;k<t.n;k++){const i=t.slot-SLOTS.threads+k,s=i*3,c=rub[i]?slide:1;for(let j=0;j<3;j++)v[s+j]=max(-90,min(90,((at[s+j]-old[s+j])/STEP-(k&&k<t.n-1?fix[s+3+j]/STEP*GIVE:0))*c))}
    // Law: a thread rubs inside itself: each knot is drawn to the mean speed of the two beside it, so a ripple dies and the slow swing stays.
    // Rule: without this a touch rings on, and a difference no one could see grows to a metre.
    for(const {t} of roots){const a=(t.slot-SLOTS.threads)*3;for(let j=0;j<3;j++){let p=v[a+j];for(let k=1;k<t.n-1;k++){const s=a+k*3+j,q=v[s];v[s]+=((p+v[s+3])/2-q)*SHARE;p=q}}}
    for(const [a,b] of beside)for(let j=0;j<3;j++){const d=(v[b+j]-v[a+j])*SIDE/2;v[a+j]+=d;v[b+j]-=d}
  }
  return {at,settle(bone){lay(bone);for(let k=0;k<REST;k++)tock(bone);v.fill(0);tick=0;return at},step(bone,f,o={}){
    legs=num(o?.legs,0,1);const dt=num(o?.dt,0,.1),V=Array.isArray(f?.v)&&f.v.every(Number.isFinite)?f.v:[0,0,0],l=hypot(...V),cap=l>1200?1200/l:1;for(let i=0;i<BONES.length;i++)for(let j=0;j<4;j++)held[i*4+j]=bone[i*7+3+j]
    if(!going){last.set(bone);going=true;was=[...V];this.settle(bone)}if(!(dt>0))return
    for(let j=0;j<3;j++)push[j]=max(-420,min(420,(V[j]-was[j])/dt));was=[...V];const from=[...wind]
    left+=dt;const n=min(MOST,floor(left/STEP+1e-6));left=max(0,left-n*STEP);if(left>STEP)left=0;for(let k=0;k<n;k++){for(let j=0;j<3;j++)wind[j]=from[j]+(-V[j]*cap-from[j])*(k+1)/n;tock(pass(bone,(k+1)/n))}if(n)last.set(bone)
    if(!at.every(Number.isFinite)){lay(bone);v.fill(0)}hold(bone,1);for(const {t} of roots)for(let k=1;k<t.n;k++)tie((t.slot-SLOTS.threads+k)*3,t.seg)
  },
  // The bones the skin hangs on: a place and a turn for each knot, carried along the thread without twist. Eight numbers each: place, size, turn.
  write(o,off=0){const down=[0,0,0];for(const {t,b} of roots){let q=held.subarray(b/7*4,b/7*4+4);q=[q[0],q[1],q[2],q[3]];for(let k=0;k<t.n;k++){const s=(t.slot-SLOTS.threads+k)*3,e=k<t.n-1?s+3:s,i=e-3>=(t.slot-SLOTS.threads)*3&&k?1:0;for(let j=0;j<3;j++)down[j]=(at[e+j]-at[e-3+j])/t.seg*(i&&e!==s?.5:1)+(i&&e!==s?.5*(at[s+j]-at[s-3+j])/t.seg:0)
      const l=hypot(...down)||1,d=down.map(u=>u/l),a=spin(q,[0,-1,0]),c=[a[1]*d[2]-a[2]*d[1],a[2]*d[0]-a[0]*d[2],a[0]*d[1]-a[1]*d[0],1+a[0]*d[0]+a[1]*d[1]+a[2]*d[2]],m=hypot(...c);if(m>1e-5){q=qmul(c.map(u=>u/m),q);const z=hypot(...q);q=q.map(u=>u/z)}
      const r=off+(t.slot+k)*8;o[r]=at[s];o[r+1]=at[s+1];o[r+2]=at[s+2];o[r+3]=1;o[r+4]=q[0];o[r+5]=q[1];o[r+6]=q[2];o[r+7]=q[3]}}return o}}
}
