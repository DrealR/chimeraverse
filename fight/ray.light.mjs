// A beam as a round thing made of light. For every point of the picture the line you look along is worked out against the beam itself, so it is round from every side,
// also when you look along it from behind the one who throws it. It is handed plain numbers and decides nothing.
//
// From the inside out: a white heart, a coat in its own colour that streams outward, thin threads wound round it, haze, and a bright head that comes before the body.
// Then what it does to the world: it lights the ground, walls and bodies all along its way, and lies on water as a streak.
// Rule: width and light come from the power, the head and the streaming from the speed, the threads and the grain from whose light it is. Mass: the noise that eats its edge.
const {min,max,sin,cos,hypot,sqrt,exp,PI,floor,abs,pow,log}=Math,TAU=2*PI
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const clip=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),frac=v=>v-floor(v),odd=n=>frac(sin(n*127.1+3.7)*43758.5453),lit=(c,k)=>c.map(v=>v*k)
const PALE=[1.7,1.7,1.65],frame=d=>{const u=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0]));return [u,cross(u,d)]}
export const MOST=8 // beams with a light of their own in one picture

// ---- the four sights. base: m, the size of its grain, which never changes while it burns, or the grain would jump. stream: m/s the grain runs outward. behind: m the full body comes after its head. tail: m it runs out over, 0 when it still hangs on a hand.
// white: how much of its width is the white heart. rough: how far the noise eats into its edge. coil: threads, m for one turn, how far out, how thick. haze: how much light stands round it. world: how much falls on the world.
export const SIGHTS=Object.freeze({
  quick:{base:.4,stream:150,behind:0,tail:.93,white:.40,rough:.34,coil:[0,9,1.3,.05],haze:.17,head:1.9,lump:0,world:.55},
  held: {base:.4,stream:74,behind:12,tail:0,white:.34,rough:.62,coil:[2,6.5,1.55,.10],haze:.19,head:2.1,lump:.10,world:.75},
  full: {base:1.1,stream:105,behind:34,tail:0,white:.33,rough:.80,coil:[3,17,1.30,.055],haze:.21,head:1.9,lump:.14,world:1.15},
  world:{base:.8,stream:240,behind:0,tail:0,white:.74,rough:.14,coil:[2,7,2.1,.085],haze:.25,head:0,lump:0,world:1.7}})
// Whose light it is shows in how it is wound: how many threads, which way round, how tight, and how rough the edge is. The same colour is always wound the same way.
export function weaveOf(hue){const n=odd(Math.round(hue[0]*41)+Math.round(hue[1]*67)*3+Math.round(hue[2]*97)*7),m=odd(n*91+5);return {more:n>.66?1:0,way:m>.5?1:-1,tight:.72+.62*n,rough:.80+.45*m}}
// Everything the card is told about one beam, from what the arena knows about it. a, b: from where to where along it, m from the hand. w: m, its radius. k: how much of it is left.
export function shapeOf({kind='held',a=0,b,w,hue,two=null,k=1,open=.3,head=true,calm=false,time=0}){
  const S=SIGHTS[kind],own=weaveOf(hue),long=max(0,b-a),t=calm?0:time,run=S.stream,threads=S.coil[0]?min(4,S.coil[0]+own.more):0,turn=TAU/(S.coil[1]*own.tight)*own.way,lump=1.15/max(.5,S.base)
  return {span:[a,b,head?min(S.behind,long*.7):0,S.tail*long],body:[w,open,S.white,calm?S.lump*.3:S.lump],
    // how far each layer has run by now, kept small so that it stays sharp however long the page is open
    run:[frac(t*run/(31*S.base)),frac(t*run*1.45/(13*S.base)),(t*run*.42*turn)%TAU,(t*run*.8*lump)%TAU],
    coil:[threads,turn,S.coil[2],S.coil[3]],more:[S.haze,head&&S.head?w*S.head:0,clip(k),S.rough*own.rough],lump,grow:kind==='world'?0:kind==='quick'?.5:clip(3.4/Math.max(w,.3)-1,0,3)*clip(w/.7),base:S.base,hue,two:two??mix(hue,PALE,.22),world:S.world*clip(k)*pow(clip(w,.2,1.6),.7)*.38}
}
// The sparks it leaves behind: thrown off its side, slower than it is, and then they fall.
export function drawSparks(pen,{from,dir,a=0,b,w,hue,eye,time=0,n=16,k=1}){
  const d=unit(dir),side=frame(d),reach=min(b,a+70);if(!(reach-a>1)||k<=0)return 0
  for(let i=0;i<n;i++){const rate=1.15+.7*odd(i+3),v=time*rate+odd(i),u=frac(v),c=floor(v),s=a+(reach-a)*pow(odd(i*5+c*13),1.4),g=TAU*odd(i*3+c*7),o=side[0].map((x,j)=>x*cos(g)+side[1][j]*sin(g)),e=u/rate,go=add(o.map(x=>x*(2.2+4.5*odd(i+c*3))),d,9+15*odd(i*7+c)),fall=[0,-11*e,0],p=add(add(add(from,d,s),o,w*1.05),go,e);p[1]-=5.5*e*e
    const vel=add(go,fall),l=.045+.03*odd(i+c),far=eye?len([p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]]):25;pen.glow(add(p,vel,-l),p,.022+.0011*far+.02*w,7,...lit(mix(hue,PALE,.45*(1-u)),2.6*k*(1-u)*(1-u*.4)))}
  return n
}

// ---------------------------------------------------------------- the card
const head_='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'
export const VS=head_+'out vec2 vN;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vN=p;gl_Position=vec4(p,0.,1.);}'
const EYE='in vec2 vN;out vec4 oC;uniform sampler2D uNoise,uDepth;uniform vec3 uF,uR,uU;uniform float uN;\nfloat away(){return uN/max(1.-texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r,1e-7);}\n'
export const RAY_FS=head_+EYE+`uniform vec3 uO,uHue,uTwo;uniform float uPx,uLump,uBase,uGrow;uniform vec4 uSpan,uBody,uRun,uCoil,uMore;
const float TAU=6.2831853;vec3 o,d;float a,b;
// how thick it is s metres from the hand: it opens out of the palm, comes to its full width a little after its head has passed, and swells where more light runs through
float rad(float s){float open=mix(uBody.y,1.,1.-exp(-max(s,0.)/(2.4*uBody.x+.5))),late=uSpan.z>0.?mix(.30,1.,smoothstep(0.,1.,(uSpan.y-s)/uSpan.z)):1.,out_=uSpan.w>0.?smoothstep(0.,1.,(s-uSpan.x)/uSpan.w):1.,q=s*uLump-uRun.w;
 return uBody.x*(1.+uGrow*(1.-exp(-max(s,0.)/20.)))*open*late*out_*(1.+uBody.w*(.62*sin(q)+.38*sin(2.*q+1.)));}
// where this line of sight goes in (way -1) or comes out (way 1) of a round thing k times as thick as the beam
float hit(float k,float way,float least,inout float s){float t=0.;for(int i=0;i<3;i++){float R=max(rad(clamp(s,uSpan.x,uSpan.y))*k,least);t=(-b+way*sqrt(max(0.,b*b-a*(dot(o.xy,o.xy)-R*R))))/a;s=o.z+d.z*t;}return t;}
// light that stands round it: added up at eight places along the line of sight, by how near each is to the beam. Never more than one, so it never fills the picture.
float fog(float H,float l,float dl){float r=sqrt(a),tm=-b/a,t0=max(tm-2.1*H/r,.4),t1=min(tm+2.1*H/r,l);if(abs(d.z)>1e-4){float za=(uSpan.x-1.9*H-o.z)/d.z,zb=(uSpan.y+1.9*H-o.z)/d.z;t0=max(t0,min(za,zb));t1=min(t1,max(za,zb));}if(t1<=t0)return 0.;
 float sum=0.,w=(t1-t0)*.125;for(int i=0;i<8;i++){vec3 p=o+d*(t0+(float(i)+.5)*w);float e=p.z-clamp(p.z,uSpan.x,uSpan.y),full=uSpan.w>0.?smoothstep(0.,1.,(p.z-uSpan.x)/uSpan.w):1.;sum+=exp(-(dot(p.xy,p.xy)+e*e)/(H*H))*full*smoothstep(.5,6.,(t0+(float(i)+.5)*w)*dl);}
 return 1.-exp(-sum*w*dl/H*.62);}
vec4 over(vec4 u,vec3 c,float k){return vec4(u.rgb*(1.-k)+c*k,u.a*(1.-k)+k);}
void main(){float l=away();o=uO;d=uF+uR*vN.x+uU*vN.y;a=max(dot(d.xy,d.xy),1e-7);b=dot(o.xy,d.xy);float dl=length(d),H=uBody.x*1.45+.16,G=uBody.x*3.+.9,haze=fog(H,l,dl)*.8+fog(G,l,dl)*.07;
 vec4 c=vec4(0.);vec3 more=vec3(0.);float ia=1./(abs(d.z)<1e-5?1e-5:d.z),za=(uSpan.x-o.z)*ia,zb=(uSpan.y-o.z)*ia,t0=max(min(za,zb),.05),t1=max(za,zb);
 if(t1>t0){float tc=clamp(-b/a,t0,t1),s=o.z+d.z*tc,m=length(o.xy+d.xy*tc),px=tc*uPx,graze=dl/sqrt(a),true_=rad(s),R=max(true_,px*1.1),thin=min(1.,true_/R),x=m/R;
  if(x<uCoil.z*1.35+.2){
   float sn=s,tn=max(hit(1.,-1.,px*1.1,sn),t0);vec3 p=o+d*tn;float g=atan(p.y,p.x)/TAU,lod=log2(max(1.,max(px/(.025*R),px*graze/(.12*uBase))));
   float n=textureLod(uNoise,vec2(g,p.z/(31.*uBase)-uRun.x),lod).r,q=textureLod(uNoise,vec2(g*2.+.37,p.z/(13.*uBase)-uRun.y),lod).r;
   float close=smoothstep(.8,5.,tn*dl),seen=clamp((l-tn)/(.4*R+.02),0.,1.)*close,soft=max(.30,px/R*1.5);
   // the threads behind it
   vec2 th=vec2(0.);if(uCoil.x>.5)for(int i=0;i<2;i++){float st=s,way=i==0?1.:-1.,Rt=true_*uCoil.z+.03;if(m>=max(Rt,px))continue;float tt=hit(uCoil.z,way,.03,st);if(tt<.05||st<uSpan.x||st>uSpan.y)continue;vec3 e=o+d*tt;float bent=1.1*(textureLod(uNoise,vec2(.61,e.z/(19.*uBase)-uRun.y),0.).r-.5);
     float turn=uCoil.x/TAU,f=abs(fract((atan(e.y,e.x)-e.z*uCoil.y+bent)*turn+uRun.z*turn)-.5)/turn*Rt/sqrt(1.+Rt*Rt*uCoil.y*uCoil.y),w=uCoil.w*uBody.x,ws=max(w,tt*uPx*.95),bead=.30+1.25*smoothstep(.34,.72,textureLod(uNoise,vec2(.13+.31*floor((atan(e.y,e.x)-e.z*uCoil.y+uRun.z)*turn),e.z/(13.*uBase)-uRun.y),0.).r);
     float k=((1.-smoothstep(ws*.4,ws*1.25,f))*min(1.,w/ws*1.4)+.20*exp(-f*f/(ws*ws*9.)))*bead*smoothstep(0.,uSpan.z*.45+.4,uSpan.y-st)*smoothstep(0.,1.2,st-uSpan.x)*clamp((l-tt)/.3,0.,1.)*smoothstep(.8,5.,tt*dl);if(i==0)th.x=k;else th.y=k;}
   c=over(c,uTwo*1.05,min(1.,th.x*.7));
   // the coat: its own colour, in long licks that run outward and end in points
   float e=x+(n-.5)*uMore.w*1.5+(q-.5)*uMore.w*.8,A=(1.-smoothstep(1.-soft,1.03,e))*thin*seen,lick=smoothstep(.36,.66,n),fine=smoothstep(.42,.74,q),round_=sqrt(max(0.,1.-x*x));
   c=over(c,uHue*(.26+.60*lick+.55*fine*fine+.22*smoothstep(.55,.95,x)),A*mix(.72,.98,round_));
   // the heart: white, and it flickers along its edge and not as a whole
   float xc=x/uBody.z+(q-.5)*.75+(n-.5)*.55,C=(1.-smoothstep(1.-max(.42,px/R/uBody.z),1.05,xc))*thin*seen;vec3 white=mix(uHue,vec3(max(uHue.r,max(uHue.g,uHue.b))),.80);
   c=over(c,mix(uHue*1.15,white*1.6+.2,smoothstep(.95,.30,xc)),C);
   c=over(c,uTwo*1.45,min(1.,th.y));
  }}
 // the head: a drop of light before everything else, white inside, that pushes the air aside
 if(uMore.y>0.){float r=uMore.y;vec3 k=vec3(1.,1.,1./1.7)/r,oh=(o-vec3(0.,0.,uSpan.y-1.5*r))*k,dh=d*k;float th=-dot(oh,dh)/dot(dh,dh);if(th>.1){vec3 p=oh+dh*th;float n=textureLod(uNoise,vec2(atan(p.y,p.x)/TAU,p.z*.22-uRun.x*2.),1.).r,x=length(p)*mix(1.,1.25,smoothstep(0.,-1.,p.z)),e=x+(n-.5)*.42,s=clamp((l-th)/(r*.5),0.,1.)*smoothstep(.8,6.,th*dl);
   c=over(c,mix(uHue*1.25,vec3(max(uHue.r,max(uHue.g,uHue.b)))*1.25+uHue*.6,1.-smoothstep(.22,.72,e)),(1.-smoothstep(.66,1.,e))*s);more+=uHue*(exp(-x*x*.55)*.5+exp(-x*x*.14)*.08)*s;}}
 more+=uHue*haze*uMore.x*(.86+.28*textureLod(uNoise,vec2(.21,(o.z+d.z*clamp(-b/a,0.,1e4))/(62.*uBase)-uRun.x),0.).r);
 oC=vec4(c.rgb+more*(1.-.6*c.a),c.a)*uMore.z;}`
// What falls on the world. Everything that was drawn is asked where it is and which way it faces.
export const FALL_FS=head_+EYE+`uniform int uMany;uniform float uSea,uMode,uT;uniform vec4 uA[${MOST}],uD[${MOST}],uC[${MOST}],uE[${MOST}];
void main(){float l=away();vec3 d=uF+uR*vN.x+uU*vN.y,P=d*l,N;bool sea=false;if(uSea<-.05&&d.y<-1e-4){float ts=uSea/d.y;if(ts<l*.995-.6){sea=true;P=d*ts;}}
 N=cross(dFdx(P),dFdy(P));N=dot(N,N)>0.?normalize(N):vec3(0.,1.,0.);if(dot(N,d)>0.)N=-N;if(sea)N=vec3(0.,1.,0.);else if(l>1800.)discard;
 vec3 sum=vec3(0.),shine=vec3(0.);vec2 w=vec2(0.);if(sea){float far=length(P);w=(textureLod(uNoise,(P.xz-uE[0].xy)*.031+vec2(uT*.021,uT*.013),max(0.,log2(far*.01))).rg-.5)*.34+(textureLod(uNoise,(P.xz-uE[0].xy)*.11-vec2(uT*.03,0.),max(0.,log2(far*.04))).rg-.5)*.20;}
 for(int i=0;i<uMany;i++){vec3 A=uA[i].xyz,D=uD[i].xyz,v=P-A;float R=uA[i].w,L=uD[i].w,s=dot(v,D),h=length(v-D*s);vec3 to=A+D*clamp(s,0.,L)-P;float r=length(to),see=.5*((L-s)/sqrt(h*h+(L-s)*(L-s)+.01)+s/sqrt(h*h+s*s+.01));
  float run=.72+.56*textureLod(uNoise,vec2(.37,clamp(s,0.,L)/(31.*uE[i].z)-uC[i].w),1.).r;sum+=uC[i].rgb*max(0.,see)*run*(.22+.78*max(0.,dot(N,to/max(r,1e-3))))*(1.5*R+.7)/(r+.8*R+.6)/(1.+r*r/((6.+5.*R)*(6.+5.*R)));
  if(sea){vec3 e=normalize(vec3(d.x,-d.y,d.z)+vec3(w.x,0.,w.y)*length(d));float q=dot(e,D),x=dot(v,e),y=s,z=max(1e-4,1.-q*q),S=clamp((y-q*x)/z,0.,L);vec3 B=A+D*S-P;float t=max(0.,dot(B,e)),m=length(B-e*t),W=R*1.3+.012*t,V=R*5.+.07*t;shine+=uC[i].rgb*(exp(-m*m/(W*W))*.60+exp(-m*m/(V*V))*.09)*(.18+.82*pow(1.-min(1.,-d.y/length(d)),4.));}}
 float top=max(sum.r,max(sum.g,sum.b));sum/=1.+.30*top;
 oC=uMode<.5?vec4(sum*(sea?.14:1.15),0.):vec4(sum*(sea?.006:.012)+shine/(1.+.3*max(shine.r,max(shine.g,shine.b))),0.);}`
export const sources=Object.freeze({ray:[VS,RAY_FS],fall:[VS,FALL_FS]})

const kits=new WeakMap
function kit(gl){let k=kits.get(gl);if(k)return k;const none=gl.createVertexArray(),make=fs=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,u:null,dead:false}}
  // Asked about at its first use, so nobody waits at the door. If it failed the game goes on without it and says so once.
  const use=s=>{if(s.dead)return null;if(!s.u){if(!gl.getProgramParameter(s.p,gl.LINK_STATUS)){s.dead=true;console.error('This beam is not drawn here:',gl.getProgramInfoLog(s.p),gl.getAttachedShaders?.(s.p)?.map(h=>gl.getShaderInfoLog(h)).join('\n'));return null}s.u={};const n=gl.getProgramParameter(s.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(s.p,i),m=a.name.replace('[0]','');s.u[m]=gl.getUniformLocation(s.p,a.name)}}gl.useProgram(s.p);gl.bindVertexArray(none);return s.u}
  kits.set(gl,k={ray:make(RAY_FS),fall:make(FALL_FS),use});return k}
// The part of the glass a beam and its haze can touch: [x, y, w, h] in dots, or null when it is all behind you.
export function boxOf({from,dir,a,b,round},bag){
  const {VP,W,H}=bag;let x0=9,y0=9,x1=-9,y1=-9,any=false;const n=14,tall=hypot(...bag.u)
  for(let i=0;i<=n;i++){const p=add(from,dir,a+(b-a)*pow(i/n,2)),w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];if(w<round+.5){if(w>-round||i&&any)return [0,0,W,H];continue}any=true;const x=(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w,y=(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w,r=round/(w-round)/tall*1.1;x0=min(x0,x-r);x1=max(x1,x+r);y0=min(y0,y-r);y1=max(y1,y+r)}
  if(!any)return null;const X0=floor(clip((x0*.5+.5)*W,0,W)),X1=Math.ceil(clip((x1*.5+.5)*W,0,W)),Y0=floor(clip((y0*.5+.5)*H,0,H)),Y1=Math.ceil(clip((y1*.5+.5)*H,0,H));return X1>X0&&Y1>Y0?[X0,Y0,X1-X0,Y1-Y0]:null
}
import {rayBox,span} from './games/harbor/beam-window.mjs'
export function makeRays({phone=false}={}){
  let list=[],now=0;const stats={rays:0,dots:0}
  function paint(bag,rays){
    const {gl}=bag,k=kit(gl),gain=1/clip(bag.gain??1,.35,3),light=v=>v.map(x=>x*gain),drop=p=>{const y=gl.worldBend?.drop?.(p[0],p[2])??0;return y?[p[0],p[1]-y,p[2]]:p}
    let here=rays.map(q=>{const A=drop(add(add(q.from,bag.off),q.dir,q.a)),B=drop(add(add(q.from,bag.off),q.dir,q.b)),dir=unit([B[0]-A[0],B[1]-A[1],B[2]-A[2]]),from=add(A,dir,-q.a);return {...q,from,dir,S:shapeOf(q)}})
    let limits=[0,0,bag.W,bag.H]
    if(bag.fieldView){
      limits=null
      here=here.filter(q=>{const r=rayBox(q,bag,boxOf);limits=span(limits,r);return !!r})
      if(!here.length){stats.dots=0;return}
    }
    const common=u=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bag.noise);gl.uniform1i(u.uNoise,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bag.depth);gl.uniform1i(u.uDepth,1);gl.uniform1f(u.uN,bag.near)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,bag.flat);gl.viewport(0,0,bag.W,bag.H);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);stats.dots=0
    let u=k.use(k.fall);if(u){common(u);gl.uniform3fv(u.uF,bag.f);gl.uniform3fv(u.uR,bag.r);gl.uniform3fv(u.uU,bag.u);gl.uniform1f(u.uSea,bag.sea??1);gl.uniform1f(u.uT,now%1000);const n=here.length,A=new Float32Array(MOST*4),D=new Float32Array(MOST*4),C=new Float32Array(MOST*4),E=new Float32Array(MOST*4)
      here.forEach((q,i)=>{const p=add(q.from,q.dir,q.a),top=max(...q.hue);A.set([...p,q.w],i*4);D.set([...q.dir,max(.1,q.b-q.a)],i*4);C.set([...q.hue.map(v=>v/top*1.9*q.S.world),q.S.run[0]],i*4);E.set([bag.off[0],bag.off[2],q.S.base,0],i*4)})
      gl.uniform1i(u.uMany,n);gl.uniform4fv(u.uA,A);gl.uniform4fv(u.uD,D);gl.uniform4fv(u.uC,C);gl.uniform4fv(u.uE,E)
      gl.enable(gl.SCISSOR_TEST);gl.scissor(...limits);gl.uniform1f(u.uMode,0);gl.blendFuncSeparate(gl.DST_COLOR,gl.ONE,gl.ZERO,gl.ONE);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
      gl.uniform1f(u.uMode,1);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.SCISSOR_TEST);stats.dots+=2*limits[2]*limits[3]}
    u=k.use(k.ray);if(u){common(u);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.enable(gl.SCISSOR_TEST);gl.uniform1f(u.uPx,2*hypot(...bag.u)/bag.H)
      const far=q=>min(len(add(q.from,q.dir,q.a)),len(add(q.from,q.dir,q.b)));for(const q of here.sort((p,q)=>far(q)-far(p))){const S=q.S,box=boxOf({...q,round:max(q.w*6.3+1.9,S.more[1]*4)},bag);if(!box)continue;gl.scissor(...box);stats.dots+=box[2]*box[3]
        const [x,y]=frame(q.dir),z=q.dir,to=v=>[dot(v,x),dot(v,y),dot(v,z)],set=(n,v)=>gl.uniform4f(u[n],...v);gl.uniform3fv(u.uO,to(q.from.map(v=>-v)));gl.uniform3fv(u.uF,to(bag.f));gl.uniform3fv(u.uR,to(bag.r));gl.uniform3fv(u.uU,to(bag.u))
        set('uSpan',S.span);set('uBody',S.body);set('uRun',S.run);set('uCoil',S.coil);set('uMore',S.more);gl.uniform1f(u.uLump,S.lump);gl.uniform1f(u.uGrow,S.grow);gl.uniform1f(u.uBase,S.base);gl.uniform3fv(u.uHue,light(S.hue));gl.uniform3fv(u.uTwo,light(S.two));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
      gl.disable(gl.SCISSOR_TEST)}
    // as it was found: the picture with its depth, and nobody holds on to the depth
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,bag.into);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
  }
  return {stats,
    // One beam for the next picture. Nothing that is not a number gets in.
    add(q){if(!(q.k>.01)||!(q.b-q.a>.05)||!(q.w>0)||![...q.from,...q.dir,q.a,q.b].every(Number.isFinite))return false;list.push({...q,dir:unit(q.dir)});return true},
    clear(){list=[]},
    // The brightest of them, handed to whichever picture is on: the first one, or the finer one that lies over it.
    show(view,{time=0,calm=false,air=1}={}){
      const first=view.old??view,rays=list.sort((p,q)=>q.w*q.k-p.w*p.k).slice(0,phone?4:MOST).map(q=>({...q,time,calm,k:q.k*air}));list=[];now=calm?0:time;stats.rays=rays.length;first.beams=rays.length&&air>.02?bag=>paint(bag,rays):null
    }}
}
