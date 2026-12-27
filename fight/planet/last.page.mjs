// What you see and hear of the light that does not end, and of the planet it went through, from the ground. The planet from space is planet.glsl.mjs.
// It asks the arena for everything (s.f[i].last, s.endless, s.broken) and keeps only words, sound and the short light where something was struck.
//
// Look: one thin white line with a clean edge of its own colour and two threads wound tight round it. Everything else gets darker, nothing gets foggy.
import {crack,gone,COLUMNS,VEINS,WHITE,TURN,WHOLE} from './crack.mjs'
import {LEAST,HUSH,LASTS,REST} from './last.law.mjs'
import {heart} from '../pour.page.mjs'
import {feed} from './planet.glsl.mjs'
import {makeTollPage} from './toll.page.mjs'
export {nothingBroken} from './breaker.mjs'
const {min,max,hypot,sin,cos,PI,exp,floor,abs,pow}=Math,TAU=2*PI
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const clip=(v,a=0,b=1)=>max(a,min(b,v)),lit=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),frac=v=>v-floor(v),odd=n=>frac(sin(n*127.1+3.7)*43758.5453)
const PALE=[1.7,1.7,1.65],EMBER=[1.55,.62,.20],HOT=[1.9,1.55,1.05],frame=d=>{const u=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0]));return [u,cross(u,d)]},round_=([u,v],a)=>u.map((x,k)=>x*cos(a)+v[k]*sin(a))
const CELL=2,X=144,Z=144

// ---- the hands, when all of you is in them. all: 0 to 1, how much of the rest of you has come. hush: s since you let go, or null
export function drawAll(pen,{core,dir,hue,eye,time=0,calm=false,all=1,hush=null}){
  const t=calm?0:time,far=len(sub(core,eye)),side=frame(dir),dark=hush===null?1:max(0,1-hush/.12),r=(.5+.7*all)
  if(hush!==null&&hush>.1){const k=clip((hush-.1)/(HUSH-.1)),w=max(.06+.10*k,far*.004);pen.glow(core,core,w,8,...lit(PALE,1.5),1);pen.glow(core,core,w*5,0,...lit(hue,.5));return} // everything is in one point
  pen.glow(core,core,max(r*1.1,far*.018),8,...lit(mix(hue,PALE,.85),1.7*dark),1);pen.glow(core,core,max(r*5,far*.09),0,...lit(hue,.8*all*dark));pen.lamp(core,2600*all*dark,hue)
  for(let i=0;i<14;i++){const a=i*2.39996+t*.25,u=1-(i+.5)/7,q=pow(max(0,1-u*u),.5),d=unit(add(add(side[0].map(v=>v*cos(a)*q),side[1],sin(a)*q),dir,u)),l=(calm?1:.72+.28*sin(t*7+i*2.1))*all*max(r*(i%3?4:8.5),far*(i%3?.06:.13));pen.glow(add(core,d,r*.8),add(core,d,r+l),max(.045,far*.0016),7,...lit(mix(hue,PALE,.55),2.1*dark))} // long clean rays
  if(all>=1){const p=calm?.5:frac(t*1.3);for(const u of [p,frac(p+.5)])pen.glow(core,core,max(r*(7-5.6*u),far*.10*(1.1-u)),3,...lit(mix(hue,PALE,.4),1.3*u*dark))} // rings that run inward: nothing more is coming, and it wants to go
}
// ---- the line itself, from `a` to `b` metres along dir. Thin near you, and never thinner than the eye can hold from far away
export function drawLine(pen,{from,dir,a,b,hue,eye,time=0,calm=false,k=1,wide=1}){
  if(!(b-a>.5)||k<=0)return 0;if(pen.light){pen.light({kind:'world',from,dir,a,b,w:.62*wide,hue,k,open:.3,head:false,calm});return 1}const t=calm?0:time,P=s=>add(from,dir,s),side=frame(dir),mid=dot(sub(eye,from),dir),miss=len(sub(eye,P(mid)));let n=0,s=a
  while(s<b-.01&&n<40){const d=hypot(s-mid,miss),z=min(b,s+max(14,d*.55)),c=hypot((s+z)/2-mid,miss),w=max(.62*wide,c*.0026)*k,p=P(s),q=P(z);n++
    pen.glow(p,q,w*3.2,0,...lit(hue,.55*k));pen.glow(p,q,w*1.55,8,...lit(hue,.95*k),.55);pen.glow(p,q,w,9,...lit(mix(hue,PALE,.45),2.6*k),1);s=z}
  if(mid>a-60&&mid<b+60||a<90){const c0=max(a,min(mid-34,b-70)),c1=min(b,c0+92),m=46;for(let h=0;h<2;h++){let was=null;for(let i=0;i<=m;i++){const g=c0+(c1-c0)*i/m,q=add(P(g),round_(side,(g-t*70)*.42+h*PI),1.15*wide),e=min(1,i/6,(m-i)/6);if(was)pen.glow(was,q,.05+.0011*len(sub(q,eye)),7,...lit(mix(hue,PALE,.5),2.2*k*e));was=q}}} // two threads, wound tight
  return n
}
const star=(pen,p,r,hue,k,n=8,turn=0)=>{for(let i=0;i<n;i++){const a=turn+i*TAU/n,l=r*(i%2?.55:1);pen.glow(p,add(p,[cos(a)*l,sin(a)*l,sin(a*1.7)*l*.6]),r*.03,7,...lit(hue,k))}}

// ---- the ground under a planet that is coming apart. floor(x,z): m, the street there
export function drawGround(pen,q,{floor:low,eye,calm=false,few=1}){
  const c=crack(q),t=q.age;if(c.web<=0||t>WHITE+.3)return 0;let n=0;const beat=c.light
  for(const v of VEINS){if(few<1&&v.k%2)continue;const reach=c.web*1.25*v.long;let run=0;for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],l=hypot(b[0]-a[0],b[1]-a[1]);if(run>reach)break;const k=min(1,(reach-run)/l),A=[a[0],low(a[0],a[1])+.14,a[1]],bx=a[0]+(b[0]-a[0])*k,bz=a[1]+(b[1]-a[1])*k,B=[bx,low(b[0],b[1])+.14,bz],w=(.55-.03*i)*(.35+.9*c.web)
      pen.glow(A,B,w*5,0,...lit(EMBER,1.1*beat));pen.glow(A,B,w,7,...lit(HOT,3.2*beat));n+=2;run+=l}}
  for(const o of COLUMNS){const e=t-o.at;if(e<0)continue;const y=low(o.x,o.z),grow=1-exp(-e*3.2),thin=.45+.55*exp(-e*.5),h=20+(620+260*odd(o.k))*grow,far=hypot(o.x-eye[0],o.z-eye[2]),w=o.r*thin*(calm?1:1+.07*sin(t*17+o.k)),p=[o.x,y,o.z],z=[o.x,y+h,o.z]
    pen.glow(p,z,w*3.4,0,...lit(EMBER,.85));pen.glow(p,z,w*1.35,8,...lit(EMBER,1.15),.5);pen.glow(p,z,w*.8,9,...lit(HOT,2.3),1);if(e<.5)pen.glow(p,p,w*(4+26*e),3,...lit(HOT,1.8*(1-e*2)));if(far<120)pen.lamp([o.x,y+6,o.z],1500*thin,EMBER);n+=4
    if(c.stones>0&&few===1)for(let i=0;i<5;i++){const a=odd(o.k*9+i)*TAU,r=o.r+3+9*odd(o.k*5+i),up=((t-2.6)*(5+7*odd(o.k*3+i))+20*odd(i+o.k))%90,s=[o.x+cos(a+t*.3)*r,y+up,o.z+sin(a+t*.3)*r],g=.35+.8*odd(o.k+i*7);pen.glow(s,s,g,8,.10,.075,.065,1);pen.glow(add(s,[0,-g*.55,0]),add(s,[0,-g*.55,0]),g*.7,0,...lit(EMBER,1.2));n+=2}}
  return n
}

export function makeLast(w){ // worlds, tint, calm, phone, ears, caption, hint, feel, stage (the element the white lies in)
  const {worlds,tint,calm=false,phone=false,touch=false,ears,caption,hint,feel=()=>{},stage}=w,marks=[];const toll=makeTollPage({calm,touch,tint,caption:(...a)=>caption?.(...a),feel});let veil=null,shown=0,floors=null,broken=null,night=1,pull=null
  const lay=()=>{if(veil||!stage?.ownerDocument)return veil;veil=stage.ownerDocument.createElement('div');veil.id='lastwhite';veil.setAttribute('aria-hidden','true');veil.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 52%,#fffefa 0 46%,#fff1d8 74%,#ffd9a8 100%)';const at=stage.querySelector?.('#faint');at?at.after(veil):stage.append(veil);return veil}
  const bare=k=>!!broken?.[k]&&gone(broken[k]),many=()=>broken?.reduce((n,q)=>n+!!q,0)??0

  // ---- sound, made on the spot: a low pull inward, one beat of nothing, then the deep crack
  function low(from,to,secs,gain,type='sine'){const d=ears?.desk;if(!d||!ears.on)return null;const {ctx,into}=d,t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+secs);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+secs*.9);g.gain.exponentialRampToValueAtTime(.0001,t+secs+.05);o.connect(g);g.connect(into);o.start(t);o.stop(t+secs+.1);return {end(){try{g.gain.cancelScheduledValues(ctx.currentTime);g.gain.setTargetAtTime(.0001,ctx.currentTime,.012);o.stop(ctx.currentTime+.09)}catch{/* it has ended already */}}}}
  function deep(k=1){const d=ears?.desk;if(!d||!ears.on)return;const {ctx,into}=d,t=ctx.currentTime,secs=2.6,b=ctx.createBuffer(1,floor(ctx.sampleRate*secs),ctx.sampleRate),v=b.getChannelData(0);let y=0;for(let i=0;i<v.length;i++){const u=i/ctx.sampleRate;y+=(odd(i*.731)*2-1-y)*(.04+.5*exp(-u*30));let c=0;for(const at of [0,.05,.13,.31,.58,.95])if(u>=at)c+=exp(-(u-at)*(at?46:9))*(at?.5:1);v[i]=(y*1.7*c+sin(TAU*(62*u-13*u*u))*exp(-u*1.7)*.9)*.55}
    const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=.75*k;s.connect(g);g.connect(into);s.start()}

  // ---- what just happened, in few words
  function hear(e,s,{me,mine,here}){
    broken=s.broken??null;const i_=e.by===me&&mine,you=(...a)=>i_&&caption?.(...a)
    toll.hear(e,s,{me,mine,here})
    if(e.type==='loaded'&&s.broken&&!s.minds[e.by]&&(s.f[e.by]?.charge??0)>=LEAST){if(i_)hint?.('last-more','Let go now, or keep holding and all of you goes in.',1.6);return true}
    if(e.type==='all-in'){if(!pull)pull=low(150,34,3.4,.5);you(s.aloft?'Everything of yours is in it now. Let go.':'Everything of yours is in it now. Aim at the ground and let go, and it goes through the planet.',4,true)}
    if(e.type==='hush'){pull?.end();pull=null}
    if(e.type==='endless'){deep(.9);feel(calm?.2:1,calm?.15:.9);marks.push({kind:'leaves',at:e.at,t:s.time,by:e.by})}
    if(e.type==='all-in-lost'){pull?.end();pull=null;deep(.45);feel(.5,.5);if(mine)caption?.(i_?'They broke it. All your light is gone.':'You broke it. They have nothing left.',3)}
    if(e.type==='drained')you(e.falls?'Nothing left. You fall. No guard until your light comes back.':'Nothing left. No guard until your light comes back.',3)
    if(e.type==='light-back')you('Your light is coming back.',2)
    if(e.type==='through'){marks.push({kind:e.what,at:e.at,out:e.out,t:s.time,by:e.by,dir:e.dir});if(marks.length>12)marks.shift();if(e.what!=='house')feel(calm?.1:.5*e.strength,calm?.1:.5*e.strength)}
    if(e.type==='world-cracks'){deep(e.strength);feel(calm?.2:1,calm?.2:1);floors=null;caption?.(e.world===here?'It went through the planet. Ten seconds. Fight, or fly up.':'It went through '+(worlds[e.world].name??'that world')+'. Look up.',4,true)}
    if(e.type==='world-column'&&e.strength>.5)feel(calm?.04:.22,calm?.04:.2)
    if(e.type==='world-breaks'){deep(1.1*e.strength);feel(calm?.2:.9*e.strength,calm?.2:e.strength);if(e.here)caption?.('It broke. Hold '+(touch?'Give light':'V, or up on the controller,')+' and your light puts it together. Or wait a minute.',7)}
    if(e.type==='world-gift')hint?.('last-gift','Your light runs into the pieces. Keep giving.',2.4)
    if(e.type==='world-mends')caption?.(e.how==='light'?'The pieces are coming home. That was your light.':'The pieces are coming home.',4)
    if(e.type==='world-whole'){ears?.ring?.([146.83,220,293.66,440,587.33],.1,.12,4);caption?.((worlds[e.world].name??'It')+' is whole again.',3)}
    return false
  }
  // The street under a place, looked up once for each hole: cracks run over the ground and not over roofs.
  function streets(s){if(floors)return floors;const g=s.grid,m=new Map;return floors=(x,z)=>{const a=floor(x/CELL+X/2),c=floor(z/CELL+Z/2),k=a+X*c;if(a<0||c<0||a>=X||c>=Z||!g)return .2;if(!m.has(k)){let y=0;while(y<5&&g.get(a,y,c))y++;m.set(k,y<5?y*CELL:CELL)}return m.get(k)}}
  function draw(pen,s,{at,eye,time,here=-1,zero=[0,0,0]}){
    broken=s.broken??null;feed(broken,tint);if(!broken)return
    for(const f of s.f){const l=f.last,x=at(f.i);if(!l||!x||f.out)continue;const hue=tint(f.i),core=heart(f,x)
      if(l.phase==='pours'||l.phase==='all'||l.phase==='hush')drawAll(pen,{core,dir:l.dir,hue,eye,time,calm,all:l.phase==='pours'?clip(l.age/REST):1,hush:l.phase==='hush'?l.age:null})
      else if(l.phase==='sends')pen.glow(core,core,max(2.2,len(sub(core,eye))*.03),0,...lit(hue,1.1))}
    for(const e of s.endless){const hue=tint(e.by),fade=clip((e.age>e.lasts?1-(e.age-e.lasts)/1.2:1),.35,1);drawLine(pen,{from:e.from,dir:e.dir,a:e.tail,b:e.far,hue,eye,time,calm,k:fade*min(1,.4+e.age*6),wide:e.lasts<2?.7:1})
      if(e.far<60000){const p=add(e.from,e.dir,e.far),d=len(sub(p,eye));pen.glow(p,p,max(4,d*.03),0,...lit(hue,1.2));if(e.far<1500)pen.lamp(p,2400,hue)}}
    for(let i=marks.length-1;i>=0;i--){const m=marks[i],t=s.time-m.t,L=m.kind==='world'?2.4:.7;if(t>L||t<0){marks.splice(i,1);continue}const k=1-t/L,d=len(sub(m.at,eye)),hue=m.by>=0?tint(m.by):EMBER
      pen.glow(m.at,m.at,max(3+34*t,d*(.01+.05*t)),3,...lit(mix(hue,PALE,.5),1.6*k));if(m.kind!=='house')star(pen,m.at,max(9*k+2,d*.045*k),mix(hue,PALE,.6),2.2*k,8,m.t)
      if(m.out){const o=len(sub(m.out,eye));pen.glow(m.out,m.out,o*.05*k,0,...lit(PALE,1.6*k));pen.glow(m.out,m.out,o*(.02+.05*t),3,...lit(hue,1.6*k))}}
    toll.draw(pen,s,{at,eye,here,worlds,zero,broken})
    const q=here>=0?broken[here]:null;if(q&&!gone(q))drawGround(pen,q,{floor:streets(s),eye,calm,few:phone?.5:1})
    // the white: the nearest of them, and only once
    const o=q??null,white=o?crack(o).white*(calm?.5:1):0;if(white!==shown){const v=lay();if(v)v.style.opacity=white.toFixed(3);shown=white}
  }
  // How dark it gets round it. 1 is as it was.
  function dim(s,k){let want=1;for(const f of s.f){const p=f.last?.phase;if(p==='pours')want=min(want,1-.35*clip(f.last.age/REST));else if(p==='all')want=min(want,.6);else if(p==='hush')want=min(want,calm?.45:.16);else if(p==='sends')want=min(want,.62)}
    const q=k>=0?s.broken?.[k]:null;if(q)want=min(want,1-crack(q).dark*(calm?.6:.85));night+=(want-night)*.18;return night}
  return {hear,draw,dim,bare,crack:k=>broken?.[k]?crack(broken[k]):WHOLE,get broken(){return broken},many}
}
