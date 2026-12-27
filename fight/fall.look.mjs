// What falling to a world looks like, sounds like and feels like, and the few words about it.
//
// Rule: it reads what the law says (s.climb.glow, holds, and the events tired and caught) and decides nothing.
// Rule: fire is squeezed air. It stands ahead of you as a cap, tears off along your sides and stays behind as the road you came. Its colour is its heat: red, orange, nearly white (hot.mjs, the same for everything that burns).
// Rule: nothing blinks. The fire moves, and its light stays: no part of it comes and goes more than twice a second, and all of it together is even.
// Rule: with less motion on the page it is the same fire, still: no shaking, no sparks, no rumble.
// Mass: soft lines of light, laid close together. No pictures are loaded.
import {ember} from './hot.mjs'
import {FALLS} from './fall.mjs'
const {hypot,min,max,sin,cos,PI,sqrt,round,exp}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],len=a=>hypot(a[0],a[1],a[2]),clip=v=>max(0,min(1,v)),smooth=(a,b,x)=>{const t=clip((x-a)/(b-a));return t*t*(3-2*t)}
const part=v=>v-Math.floor(v),dice=(i,k)=>part(sin(i*127.1+k*311.7)*43758.5453)
export const BURN=Object.freeze({shows:.015,rays:20,wisps:12,near:300,road:1.4,shake:.2,pulse:.12,said:20,hears:260}) // heat from which it is drawn · lines in the cap · in the wake · m within which it has its fine parts · s of road behind you · the most the picture shakes · s between two tugs in your hands · s before the same words again · m at which you hear half of somebody else's
// How far the green of ordinary flight steps back while you burn.
export const cools=g=>1-.95*smooth(.04,.4,g)
export function words(type){
  if(type==='up here')return ['Up here you fall. Staying up costs light',4]
  if(type==='tired')return ['Out of light. You fall',2.2]
  return null
}
// One body. a: the way it goes. g: its heat, 0 to 1. size: how large the body is, 1 is its own; every length here is told in body lengths. road: where it was, oldest first, each with the speed it had.
// Two layers: flame that covers what is behind it, so it is orange against a bright sky too, and light on top of it where it is hottest.
export function fire(view,{x,a,v,g,eye,t,i=0,few=1,calm=false,road=null,size=1,sides}){
  const to=add(x,eye,-1),d=len(to)/size,big=max(1,d*.017),by=(o,w,k)=>add(o,w,k*size),[p,q]=sides(a),c=ember(.2+.8*g),flame=ember(.2+.32*g),core=ember(1).map((z,k)=>z*[1,1.2,1.5][k]),b=smooth(0,.5,g)*(.5+.5*g),T=calm?0:t,many=(few<1?.6:1)*(calm?.7:1)
  const back=-(to[0]*a[0]+to[1]*a[1]+to[2]*a[2]),off=len(add(add(eye,x,-1),a,-back))/size,lens=back>0?1:smooth(1.5,8,off) // the wake does not run through the eye that follows behind
  const along=Math.pow((back/(d*size||1)),2),less=1-.65*along*smooth(300,60,d),more=(1+.7*along)*smooth(BURN.near,BURN.near*.4,d) // seen end on, all the light lies over itself: so less light, and more flame. Small and far the grain of flame shows as teeth, so there it is light alone
  const put=(from,end,w,k,col=c)=>{k*=less;if(k>.004)view.glow(from,end,w*size,0,...col.map(z=>min(3.9,z*k)))},cover=(from,end,w,k,col=flame)=>{k*=more*smooth(1.5,7,min(len(add(from,eye,-1)),len(add(end,eye,-1)))/size);if(k>.01)view.glow(from,end,w*size,2,...col.map(z=>min(3.9,z*1.05)),min(.85,k))}
  // The road: where you truly came along, cooling as it gets older, and wider.
  if(road?.length>3){const n=road.length,S=max(2,round(n/(few<1?14:24)));let last=by(x,a,-3*big);for(let k=n-1-S;k>0;k-=S){const at=road[k].slice(0,3),u=1-(n-1-k)/(n-1),l=len(add(at,last,-1));if(l>v*.4)break;const f=u*u*lens;cover(at,last,max(.6+1.6*(1-u),d*.005),b*.4*f,ember(g*(.15+.5*u)));put(at,last,max(.4+1.4*(1-u),d*.0035),b*.3*f,ember(g*(.2+.6*u)));put(at,last,max(.12,d*.0013),b*.7*f*u,ember(g*(.5+.5*u)));last=at}}
  else put(x,by(x,a,-(30+80*g)*big),1.2*big,b*.3*lens)
  // The wake close behind: a hot thread in a soft one.
  const tail=by(x,a,-1.6*big);if(d<=BURN.near){cover(tail,by(x,a,-(9+18*g)*big),1.5*big,b*.5*lens);put(tail,by(x,a,-(9+18*g)*big),.9*big,b*.28*lens);put(tail,by(x,a,-(5+9*g)*big),.32*big,b*.55*lens,core)}
  // The cap: hottest where the air stands still before you.
  const nose=by(x,a,1.9*big),R=z=>big*1.45*sqrt(z)
  if(d>BURN.near){put(nose,nose,1.5*big,b*.7);put(nose,by(nose,a,-.5*big),.5*big,b*.9,core);for(let j=0;j<11;j++){const l=4*Math.pow(1.32,j);put(x,by(x,a,-l*(.3+.7*g)*big),(.86-.068*j)*big,b*(.34-.012*j),ember((.75-l*.007)*g))}return} // far away it is a star with a tail
  const n=round(BURN.rays*many),ring=(u,z)=>by(by(by(nose,a,-z),p,cos(u)*R(z)),q,sin(u)*R(z)),K=round(10*many)
  cover(nose,nose,1.25,b*.42,c);for(let k=0;k<K;k++){const u=k/K*2*PI+.4;cover(ring(u,.35),ring(u,2.6),.95,b*.5);const end=(7+4*g)*(1-.45*along);cover(ring(u,2.6),ring(u,(2.6+end)/2),.8,b*.26,ember(g*.45));cover(ring(u,(2.6+end)/2),ring(u,end),.7,b*.13,ember(g*.4))}
  // Tongues that lick round you: this is what you see of it from behind, looking down where you fall.
  for(let k=0,N=round(16*many);k<N;k++){const u=(k+.5*dice(k,5))/N*2*PI,s=.5+.5*sin(k*2.6+T*(5+2*dice(k,6)))*sin(k*1.3-T*3.7),z=2.6+(1.2+2.6*g)*s;cover(ring(u,1.1),ring(u,z),.42,b*(.35+.35*s));put(ring(u,1.3),ring(u,z*1.08),.13,b*(.3+.5*s),ember(.35+.45*g))}
  put(nose,nose,1.3,b*.55);put(by(nose,p,.5),by(nose,p,-.5),.6,b*.7,core);put(by(nose,q,.5),by(nose,q,-.5),.6,b*.5,core)
  let was=null
  for(let k=0;k<=n;k++){const u=k/n*2*PI,Z=[.02,.4,1.3,3.2,7+5*g*(.6+.4*sin(k*2.4+T*2.3))],m=.7+.3*sin(k*1.9+T*3.1)*sin(k*2.7-T*2.2),at=Z.map(z=>ring(u,z))
    if(k<n)for(let j=0;j<4;j++)put(at[j],at[j+1],[.3,.3,.24,.18][j],b*m*[.5,.42,.3,.14][j],j<2?core:c)
    if(was)for(let j=0;j<2;j++)put(was[j+1],at[j+1],[.36,.34][j],b*[.3,.16][j],j?c:core) // across, so that it is one skin and not a cage
    was=at}
  // What tears off.
  for(let k=0;k<round(BURN.wisps*many);k++){const u=dice(k,1)*2*PI,go=calm?.4:part(dice(k,2)+t*(.8+.5*dice(k,3))),z=4+go*(16+26*g),r=2+1.6*dice(k,4)+go*2.2,at=(z,r)=>by(by(by(nose,a,-z),p,cos(u+z*.03)*r),q,sin(u+z*.03)*r),m=4*go*(1-go)*lens;put(at(z,r),at(z+3+5*g,r*1.05),.12+.14*go,b*.7*m,ember(g*(1-.6*go)))}
}
// A roar with no beat in it: deep where the body is, hoarse where the air tears. desk(): the sound of the page, or null. level(): how loud the page's effects are.
export function makeRoar({desk=()=>null,level=()=>1}={}){
  let on=null
  function build({ctx,into}){
    const n=ctx.sampleRate*4,buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);let y=0,z=1234567;const next=()=>(z=(z*1103515245+12345)&0x7fffffff)/0x3fffffff-1
    for(let k=0;k<n;k++){const w=next();y+=(w-y)*.045;d[k]=y*2.6+w*.18}const e=n>>4;for(let k=0;k<e;k++){const u=k/e;d[k]=d[k]*u+d[n-e+k]*(1-u)}
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=buf;s.loop=true;s.loopEnd=(n-e)/ctx.sampleRate;f.type='lowpass';f.frequency.value=160;f.Q.value=.6;g.gain.value=0;s.connect(f);f.connect(g);g.connect(into);s.start();return {ctx,f,g}
  }
  return {set(k,near=1){const q=desk();if(!q?.ctx||q.ctx.state!=='running'||!on&&!(k>.02))return false;on??=build(q);const t=q.ctx.currentTime,v=clip(k)*clip(near);on.g.gain.setTargetAtTime(.34*Math.pow(v,1.2)*max(0,min(1.5,level())),t,v>0?.1:.25);on.f.frequency.setTargetAtTime(140+900*v*v,t,.15);return true}}
}
// me, mine: as in pull.look.mjs. tug(k): the pad pulls at your hands.
export function makeBurn({calm=false,few=1,sides,me=()=>0,mine=()=>true,say=()=>{},chime=()=>{},play=()=>{},feel=()=>{},tug=()=>{},desk=()=>null,level=()=>1,out=null}={}){
  let told=false,rest=0,tugged=-9,tired=-99,still=0;const roar=makeRoar({desk,level})
  return {
    hear(e,s){
      if(e.type!=='tired'&&e.type!=='caught')return false
      if(e.by===me()&&mine()){
        if(e.type==='tired'&&!(s.time>=tired&&s.time<tired+BURN.said)){tired=s.time;say(...words('tired'));chime([293.66,196],.05,.16,1.2)}
        if(e.type==='caught'){feel(0,calm?0:.3);chime([146.83,220,293.66],.05,.07,1.6)}
      }
      if(e.type==='caught')play({...e,type:'sonic'},s)
      return true
    },
    hush(){roar.set(0)},
    // Every picture. at(i): where they are drawn. dt: 0 while the fight stands still.
    draw(view,s,at,eye,dt,far){
      const C=s.climb,t=s.time;let own=0,loud=0;still=dt>0?0:still+1
      for(const f of s.f){
        if(f.within>=0||f.out)continue;const i=f.i,x=at(i),g=C.glow[i]??0;if(!x||g<=BURN.shows)continue
        const v=len(f.v),a=v>1?f.v.map(c=>c/v):[0,-1,0],d=len(add(x,eye,-1));fire(view,{x,a,v,g,eye,t,i,few,calm,road:d<far?f.trail:null,size:f.bulk?.at??1,sides});loud=max(loud,g/(1+Math.pow((d/BURN.hears),2)));if(i===me())own=g
        if(d<BURN.near){out?.lamp?.(x,90*g,ember(.25+.75*g));if(out&&!calm&&dt&&(rest+=dt*80*g*few)>1){rest=min(rest%1,1);out.spark(add(x,a,1),add(f.v.map(c=>c*.55),out.any(30)),.55,.07,ember(.4+.6*g),1.6,0)}}
      }
      const stands=still>12;roar.set(stands?0:loud)
      if(own>.05&&!calm&&!stands){feel(0,BURN.shake*own);if(!(t>=tugged&&t<tugged+BURN.pulse)){tugged=t;tug(own)}}
      const i=me(),m=C.holds?.[i]>0,down=C.drops?.[i]>0;if(!told&&mine()&&(m||down)){told=true;say(...words('up here'))}
    },
    get told(){return told}
  }
}
