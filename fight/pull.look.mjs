// What the pull of a world looks like, sounds like, and the few words about it.
//
// Rule: it reads what the law says (s.climb: pulled, line, way, glow, fall) and decides nothing.
// Rule: the thing itself shows it. Air rushes past while there is air. Threads run from you down to the world while it holds you,
//       and tighten as you slow. A good line past a world lies ahead of you as light. Somebody who falls in is a falling star.
// Mass: lines of light and a handful of sparks. No pictures are loaded. Low down in the air nothing of it is drawn.
import {ahead,carry,free,needs} from './pull.mjs'
import {words} from './pace.mjs' // speeds are said the way the number on screen says them
const {hypot,min,max,sin,cos,PI,round,ceil,floor,sqrt}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),clip=v=>max(0,min(1,v)),smooth=(a,b,x)=>{const t=clip((x-a)/(b-a));return t*t*(3-2*t)}
const part=v=>v-floor(v),dice=(i,k)=>part(sin(i*127.1+k*311.7)*43758.5453) // the same spread every time
const GOLD=[1,.74,.34],AIR=[.62,.8,1],DEEP=[.34,.5,1.25],HEAT=[1.7,.62,.17]
export const LOOK=Object.freeze({good:320,streaks:26,threads:11,steps:8,far:2600,every:.42,ring:30}) // m/s that make a line worth a word · lines of air · threads, and pieces in each · m from the eye beyond which a body is only its light · s of flight between two rings · m: how wide they are
// Two directions across a third one.
export function sides(n){const u=Math.abs(n[1])<.9?[0,1,0]:[1,0,0],a=[u[1]*n[2]-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]-u[1]*n[0]],l=len(a)||1,e=a.map(c=>c/l);return [e,[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]]]}
// Whose air is near, which way is up there and how high, for the picture. worlds: with their middles as the town you belong to sees them.
export function near(s,i,x,worlds,here){
  const broken=k=>!!s.broken?.[k] // it pulls nobody any more, so nothing of a pull is drawn
  if(s.climb?.inside?.[i]!==false)return {w:worlds[here],j:here,h:x[1],n:[0,1,0],inside:true,broken:broken(here)}
  let j=-1,h=1/0;worlds.forEach((w,k)=>{if(broken(k)||!(w.R>0))return;const l=len(sub(x,w.at))-w.R;if(l<h){h=l;j=k}});if(j<0)return {w:null,j,h:0,n:[0,1,0],inside:false}
  const d=sub(x,worlds[j].at),l=len(d)||1;return {w:worlds[j],j,h,n:d.map(c=>c/l),inside:false}
}
export function tells(e,{key='F'}={}){
  if(e.type==='swung')return [`Round ${e.world}: ${words(e.gain)} faster`,2.4]
  if(e.type==='free')return [`Free of ${e.world}`,1.8]
  if(e.type==='held')return [`${e.world} holds you. Leave its air with ${words(ceil(e.needs*3.6/50)*50/3.6)} or more`,3.2]
  if(e.type==='line')return ['A good line. Hold it',1.6]
  if(e.type==='falling')return [`Falling to ${e.world}. Press ${key} to catch yourself`,2.6]
  return null
}
// me(): the body you fly. mine(): somebody flies it. worlds, here(): the table of worlds and the one you belong to. out: how sparks and smoke are made.
export function makePull({calm=false,few=1,worlds=[],here=()=>0,me=()=>0,mine=()=>true,say=()=>{},chime=()=>{},play=()=>{},key=()=>'F',feel=()=>{},out=null}={}){
  let shown=false,warned=false,last=-1,rest=0,read=-9
  const all=()=>{const top=worlds[here()].top;return worlds.map(w=>({name:w.name,R:w.R,air:w.air,gravity:w.gravity??1,at:sub(w.at,top)}))} // read each time: a world made from a post is built again in its old place
  const word=e=>{const t=tells(e,{key:key()});if(t)say(...t)}
  function hear(e,s){
    if(!['swung','free','held','fallen'].includes(e.type))return false
    const own=e.by===me()
    if(e.type==='swung'){if(own){word(e);read=s.time;chime(e.gain>600?[293.66,440,587.33,880,1174.66]:[293.66,440,880],.07,.05,1.6);feel(0,.25)}out?.flash(e.at,200,GOLD.map(c=>c*min(2,.6+e.gain/500)),.5)}
    else if(e.type==='free'){if(own){if(!(s.time>=read&&s.time<read+2.4))word(e);chime([440,880],.05,.08,1.8)}play({...e,type:'sonic'},s)}
    else if(e.type==='held'){if(own&&mine()){word(e);chime([293.66,220],.04,.14,1)}}
    return true
  }
  // Air rushing past: only where it thins, so it is what you see of leaving it, and of coming back.
  function streaks(view,x,a,v,k,t){
    const [p,q]=sides(a),n=round(LOOK.streaks*few*(calm?.4:1)),L=64
    for(let i=0;i<n;i++){const u=dice(i,1)*2*PI,r=3+15*sqrt(dice(i,2)),go=part(dice(i,3)-t*(calm?1.1:1.6+dice(i,4)*1.4))-.5,c=add(add(add(x,p,cos(u)*r),q,sin(u)*r),a,go*L),l=2+min(16,v*.022),b=k*(1-4*go*go)*(.35+.65*dice(i,5));if(b>.02)view.glow(c,add(c,a,-l),.05+.05*dice(i,6),0,...AIR.map(h=>h*b))}
  }
  // Threads of pull, from you down toward the world: fine, each out of nothing into nothing, a light running down it. Loose they drape wide; the more it holds you, the tauter they draw together.
  function threads(view,x,n,k,strain,t){
    const [p,q]=sides(n),m=round(LOOK.threads*(few<1?.7:1)),L=12+34*k,S=LOOK.steps
    for(let i=0;i<m;i++){const u=i/m*2*PI+.35*sin(t*.5+i)+dice(i,9)*.5,r0=.35+.9*dice(i,7),l=L*(.6+.4*dice(i,10)),at=j=>{const z=j/S,r=r0*(1-.6*strain*z)+(1-strain)*z*z*8,w=u+z*(1.1-strain*.8);return add(add(add(x,n,-.3-z*l),p,cos(w)*r),q,sin(w)*r)}
      for(let j=0;j<S;j++){const z=(j+.5)/S,run=calm?.6:.45+.55*(.5+.5*sin((z-t*.5)*2*PI+i*2.1)),b=k*(.3+.75*strain)*run*sin(PI*Math.pow(z,.7));if(b>0)view.glow(at(j),at(j+1),.022+.03*strain*sin(PI*z),0,...DEEP.map((c,h)=>(c*.9+(.2+strain*.6)*AIR[h])*b))}}
  }
  // The way past a world, laid out ahead of you: a thread of light through a row of rings that come toward you as you fly. Gold: it throws you on.
  function lay(view,w,x,v,won,eye,t){
    const q=ahead(w,x,v,{points:150});if(q.falls||!q.points)return 0;const good=smooth(90,620,won),P=q.points,end=P.at(-1)[3],hue=GOLD.map((c,k)=>c*good+DEEP[k]*(1-good)*.5);let n=1
    const spot=u=>{while(n<P.length-1&&P[n][3]<u)n++;while(n>1&&P[n-1][3]>u)n--;const a=P[n-1],b=P[n],k=clip((u-a[3])/max(1e-6,b[3]-a[3]));return add(a,sub(b,a),k)}
    const many=round((few<1?6:9)*(.45+.55*good)),every=LOOK.every,went=calm?.5:1-part(t/every);let was=null
    for(let u=.12,i=0;u<min(end,every*(many+1));u*=1.22,i++){const p=spot(u);if(was){const far=min(len(sub(p,eye)),len(sub(was,eye))),b=(.25+.75*good)*(1-u/(every*(many+1)));view.glow(was,p,max(.12,far*.0016),0,...hue.map(c=>c*b*1.1))}was=p}
    for(let i=0;i<many;i++){const u=(i+went)*every;if(u>end-.1)break;const c=spot(u),d=sub(spot(u+.08),c),l=len(d);if(!(l>.01))continue;const a=d.map(c=>c/l),[e,f]=sides(a),far=len(sub(c,eye)),b=smooth(0,.35,u)*(1-(i+went)/(many+1))*(.2+.95*good),S=few<1?12:20,R=LOOK.ring*(1+.12*i),o=k=>add(add(c,e,cos(k/S*2*PI)*R),f,sin(k/S*2*PI)*R),w_=max(.35,far*(.0014+.0012*good))
      let last_=o(0);for(let k=1;k<=S;k++){const p=o(k);view.glow(last_,p,w_,0,...hue.map(c=>c*b*1.25));last_=p}}
    return good
  }
  // Coming in: a cap of light before the body, heat streaming off it, a tail that you see from the ground.
  function star(view,x,a,g,eye,t,i){
    const d=len(sub(x,eye)),big=max(1,d*.017),[p,q]=sides(a),b=g*(calm?.7:.86+.14*sin(t*9+i)*sin(t*5.3))*(1+.7*smooth(200,900,d)),nose=add(x,a,1.1*big) // far off it has a bright sky to stand against
    view.glow(nose,nose,2.3*big,0,...HEAT.map(c=>c*.75*b));view.glow(nose,nose,.8*big,0,1.9*b,1.35*b,.75*b)
    view.glow(x,add(x,a,-(26+70*g)*max(1,big*.45)),1.05*big,0,...HEAT.map(c=>c*.34*b));view.glow(x,add(x,a,-(10+30*g)*big),.4*big,0,1.3*b,.72*b,.3*b)
    if(d>300)return;const n=calm?8:round(16*few)
    for(let k=0;k<n;k++){const u=k/n*2*PI+.5*sin(t*1.7+k),r=(z)=>big*(.35+1.5*sqrt(z)),l=(5+9*dice(k,8))*(.6+g)*(.8+.2*sin(t*7+k*3)),c=z=>add(add(add(nose,a,-z*l),p,cos(u)*r(z)),q,sin(u)*r(z));view.glow(c(0),c(.3),.2,0,1.5*b,.8*b,.32*b);view.glow(c(.3),c(1),.13,0,...HEAT.map(h=>h*.42*b))}
  }
  function draw(view,s,at,eye){
    const C=s.climb;if(!C?.pulled||!worlds.length||s.aloft)return;const t=s.time,W=all(),dt=last<0||t<last||t-last>.2?0:t-last;last=t
    for(const f of s.f){
      if(f.within>=0||f.out)continue;const i=f.i,x=at(i);if(!x)continue;const g=C.glow[i]??0,v=len(f.v),a=v>1?f.v.map(c=>c/v):[0,-1,0],d=len(sub(x,eye)),own=i===me()
      if(g>.015){star(view,x,a,g,eye,t,i);if(own)feel(0,calm?0:.16*g);if(out&&!calm&&dt&&d<300&&(rest+=dt*70*g*few)>1){rest=min(rest%1,1);out.spark(x,add(f.v.map(c=>c*.55),out.any(26)),.55,.07,[2.6,1.1,.35],1.6,0)}}
      if(d>LOOK.far)continue
      const q=near(s,i,x,W,here());if(!q.w||!(q.w.R>0))continue
      const c=carry(q.w,q.h),air=4*c*(1-c),up=dot(f.v,q.n),k=(1-c)*(1-smooth(.75,1.25,q.h/free(q.w)));if(own){if(!(C.line[i]))shown=false;if(!C.fall[i])warned=false}
      if(air>.03&&v>110)streaks(view,x,a,v,air*smooth(110,520,v)*(g>.2?.5:1),t)
      if(k>.03&&!q.broken&&!(f.down>0&&g>.3)){const lacks=1-smooth(.5,1.6,max(0,up)/max(60,needs(q.w))),fast=smooth(260,700,v);threads(view,x,q.n,k,clip(lacks*(1-.75*fast)+(f.down>0?.4:0)),t)}
      const way=C.way?.[i]??0;if(way>30&&C.inside?.[i]===false){const b=smooth(30,500,way),l=24+way*.07;view.glow(x,add(x,a,-l),.7,0,...GOLD.map(c=>c*.5*b));const [p,r]=sides(a);for(let j=0;j<3;j++){const u=j/3*2*PI+(calm?0:t*2.2),z=add(add(x,p,cos(u)*1.2),r,sin(u)*1.2);view.glow(z,add(z,a,-l*.7),.11,0,...GOLD.map(c=>c*1.1*b))}}
      const l=C.line[i];if(own&&l&&W[l.world]){const good=lay(view,W[l.world],x,f.v,l.won,eye,t);if(!shown&&good>0&&l.won>LOOK.good&&l.when>1.2&&mine()){shown=true;word({type:'line'});chime([587.33,880],.03,.07,.7)}}
      const fall=C.fall[i];if(own&&fall&&!warned&&mine()&&f.downed?.part===1&&fall.high>q.w.air){warned=true;word({type:'falling',world:q.w.name})}
    }
  }
  // How much air is round somebody: 1 low down, 0 out there. No air, no sound.
  function thick(s,i,x=s.f[i].x){if(!worlds.length||s.aloft||!s.climb?.inside)return 1;const q=near(s,i,x,all(),here());return q.w?.R>0?carry(q.w,q.h):1}
  return {hear,draw,thick,get worlds(){return all()}}
}
