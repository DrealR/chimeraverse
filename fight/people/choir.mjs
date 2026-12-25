// The voices of the street, made here from a throat of numbers: a buzz or a breath through three hollow places, the way a mouth does it. Nothing is recorded, nothing is sent away.
//   voice(kind,k,rate) gives one sound as numbers between -1 and 1. The same kind and k always give the same sound.
// Rule: near is loud, far is soft and late (the speed of sound), and at most three of them begin in a quarter of a second. All of them together stay under the music.
const {sin,cos,exp,PI,min,max,floor,abs,hypot,sqrt}=Math
export const KINDS=Object.freeze({gasp:6,oh:5,hey:4,call:4,feet:5,many:2}),AIR=343
const roll=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const VOWEL={ah:[760,1250,2600],oh:[480,860,2500],eh:[560,1750,2550],ey:[380,2150,2800],oo:[340,800,2350]}
// One throat. hum: 0 only breath, 1 only voice. from and to: the shape of the mouth. pitch(u): how high, u from 0 to 1.
function throat(out,at,rate,r,{long,size,hum,from,to,pitch,env,gain}){
  const n=min(out.length-at,floor(long*rate)),y=[0,0,0,0,0,0];let ph=r();const A=VOWEL[from],B=VOWEL[to],W=[90,120,190],G=[1,.55,.28];let a=[0,0,0],b=[0,0,0],g=[0,0,0],soft=0
  for(let i=0;i<n;i++){const u=i/n
    if(!(i&31))for(let k=0;k<3;k++){const f=min(rate*.45,(A[k]+(B[k]-A[k])*u)*size),q=exp(-PI*W[k]*(1+(1-hum)*1.2)/rate);a[k]=2*q*cos(2*PI*f/rate);b[k]=-q*q;g[k]=(1-q)*G[k]*2.2}
    ph+=pitch(u)/rate;ph-=floor(ph);const buzz=ph<.62?sin(PI*ph/.62)*sin(PI*ph/.62)-.31:-.31;soft+=(r()*2-1-soft)*.75;const x=buzz*hum*1.6+soft*((1-hum)*.9+.05)
    let v=0;for(let k=0;k<3;k++){const z=g[k]*x+a[k]*y[k*2]+b[k]*y[k*2+1];y[k*2+1]=y[k*2];y[k*2]=z;v+=z}
    out[at+i]+=v*env(u)*gain}
}
const swell=(up,down)=>u=>min(1,u/up)*min(1,(1-u)/down)
export function voice(kind,k,rate=24000){
  const r=roll(k*7919+[...kind].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)),size=.94+.34*r(),low=150+170*r()
  const make=s=>new Float32Array(floor(s*rate));let out
  if(kind==='gasp'){out=make(.42);throat(out,0,rate,r,{long:.40,size,hum:.10,from:'eh',to:'ah',pitch:u=>low*(1.5+.5*u),env:u=>min(1,u/.55)*min(1,(1-u)/.16),gain:1})}
  else if(kind==='oh'){out=make(.72);throat(out,0,rate,r,{long:.70,size,hum:.86,from:'ah',to:'oh',pitch:u=>low*(1.45-.55*u+.02*sin(u*40)),env:swell(.10,.5),gain:1})}
  else if(kind==='hey'){out=make(.5);throat(out,0,rate,r,{long:.10,size,hum:.05,from:'eh',to:'eh',pitch:()=>low,env:swell(.3,.4),gain:.6});throat(out,floor(.06*rate),rate,r,{long:.42,size,hum:.9,from:'eh',to:'ey',pitch:u=>low*(1.5+.35*sin(min(1,u*1.6)*PI)),env:swell(.08,.45),gain:1})}
  else if(kind==='call'){out=make(.86);throat(out,0,rate,r,{long:.34,size,hum:.88,from:'oh',to:'ah',pitch:u=>low*(1.7+.2*u),env:swell(.12,.3),gain:.9});throat(out,floor(.33*rate),rate,r,{long:.52,size,hum:.88,from:'ah',to:'ah',pitch:u=>low*(2.15-.65*u),env:swell(.1,.5),gain:1})}
  else if(kind==='many'){out=make(1.7);for(let i=0;i<6;i++){const p=130+210*r(),s=.92+.32*r();throat(out,floor(r()*.28*rate),rate,r,{long:1.05+.3*r(),size:s,hum:.8,from:k?'oh':'oo',to:k?'ah':'oh',pitch:u=>p*(1+.28*sin(min(1,u*1.3)*PI)+.012*sin(u*33+i)),env:swell(.28,.55),gain:.42})}}
  else{out=make(.13);let a=0,b=0;const f=.045+.05*r();for(let i=0;i<out.length;i++){const u=i/out.length,x=(r()*2-1);a+=(x-a)*(f+.22*exp(-u*30));b+=(a-b)*.5;out[i]=b*exp(-u*13)*min(1,i/30)}}
  let top=1e-6;for(const v of out)top=max(top,abs(v));const k_=.9/top;for(let i=0;i<out.length;i++)out[i]*=k_;return out
}
export function makeChoir({ears,gain=.30}){
  const bank=new Map,todo=Object.entries(KINDS).flatMap(([n,m])=>Array.from({length:m},(_,k)=>[n,k]));let ctx=null,lately=[],turn=0
  return {
    get size(){return bank.size},drop(){lately=[]},
    // One sound is made in each picture until all of them are there.
    warm(){const d=ears?.desk;if(!d?.ctx)return false;if(d.ctx!==ctx){ctx=d.ctx;bank.clear();turn=0}if(turn<todo.length){const [n,k]=todo[turn++],hz=n==='many'?16000:24000,v=voice(n,k,hz),b=ctx.createBuffer(1,v.length,hz);b.copyToChannel(v,0);bank.set(n+k,b)}return true},
    // at: where it is, ear: {x,right}. loud: 1 is a shout. k picks who it is.
    sing(kind,k,at,ear,loud=1,rate=1,wait=0){
      const d=ears?.desk;if(!d?.ctx||d.ctx!==ctx||ears.awake===false)return false;const b=bank.get(kind+k%KINDS[kind]);if(!b||!ear?.x)return false
      const t=ctx.currentTime,v=[0,1,2].map(i=>at[i]-ear.x[i]),m=hypot(...v);if(m>130)return false;lately=lately.filter(q=>t-q<.25);if(kind!=='feet'&&lately.length>=3)return false;if(kind!=='feet')lately.push(t)
      const g=gain*loud*min(1,11/(m+4)),side=m>.5&&ear.right?(v[0]*ear.right[0]+v[2]*ear.right[2])/m:0;if(!(g>.002))return false
      const s=ctx.createBufferSource(),a=ctx.createGain(),f=ctx.createBiquadFilter(),p=ctx.createStereoPanner?.();s.buffer=b;s.playbackRate.value=max(.5,min(2,rate));a.gain.value=g;f.type='lowpass';f.frequency.value=max(700,min(11000,11000*exp(-m/60)));s.connect(f);f.connect(a);if(p){p.pan.value=max(-.85,min(.85,side));a.connect(p);p.connect(d.into)}else a.connect(d.into)
      s.start(t+wait+m/AIR);s.onended=()=>{try{s.disconnect();f.disconnect();a.disconnect();p?.disconnect()}catch{}};return true
    }}
}
