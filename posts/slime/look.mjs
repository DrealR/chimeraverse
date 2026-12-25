// How slime looks in the fight's own light.
//
// Rule: a body of slime is a thickness and not a paint. A ray goes in through the wet skin, bends, and loses at every step the colours the slime does
//       not have. On its way it gathers the sun that came through from the other side, the sky, and the light of the atom inside. What is left of it sees the sky behind.
// Mass: the wet edge, drops of air, the core and its two rings, the darker seam where two slimes meet. A phone draws the same body from what the skin was told (CHEAP).
import {glsl as DAY} from '../../fight/daylight.glsl.mjs'
import {WALL} from '../../fight/clearing.mjs'
import {WOBBLE,RUN,REACH} from './law.mjs'
const f=v=>Number.isInteger(v)?v+'.':String(v)
export const HITS=8
const head=(on='')=>`#version 300 es
${on}
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp usampler3D;
struct Matter{vec3 color;float rough;float metal;float clear;vec3 bump;vec3 glow;};
`
// The same dent as law.mjs `dent`, for whoever stands on the skin.
const DENT=`uniform vec4 uHit[${HITS}];uniform float uHitT[${HITS}];uniform float uTime;
float dent(float l,float depth,float t){if(l>=${f(REACH)})return 0.;float k=1.-l/${f(REACH)},late=t-l/${f(RUN)};return depth*k*k*k*(late<0.?max(0.,1.-l/4.)*exp(-l):exp(-${f(WOBBLE.fade)}*late)*cos(${f(WOBBLE.turn)}*late));}
void press(inout vec3 p,inout vec3 n){vec3 at=p,push=vec3(0.);for(int i=0;i<${HITS};i++){if(uHit[i].w==0.)continue;vec3 d=at-uHit[i].xyz;float l=length(d);if(l>=${f(REACH)})continue;float a=dent(l,uHit[i].w,uHitT[i]),b=dent(l+.4,uHit[i].w,uHitT[i]);
  p-=n*a;vec3 t=d/max(l,.05);push+=(t-n*dot(t,n))*(b-a)/.4;}
  p+=n*(sin(at.x*.11+uTime*.83)+sin(at.y*.13-uTime*.71+at.z*.09))*.045;n=normalize(n+push);}
`
export const bodyVS=on=>head(on)+DENT+`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aK;layout(location=3) in vec4 aTint;layout(location=4) in vec3 aGlow;
uniform mat4 uVP;uniform mat3 uSpin;uniform vec3 uMove;uniform float uCell,uFlip,uSea;
out vec3 vP,vL,vN,vTint,vGlow;out vec2 vK;
void main(){vec3 p=aP*uCell,n=aN;press(p,n);vL=p;vN=n;vK=vec2(aK,aTint.a);vTint=aTint.rgb*aTint.rgb;vGlow=aGlow*aGlow/.16;
  vP=uSpin*p+uMove;vec3 w=vP;if(uFlip>0.)w.y=2.*(uSea-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`

// What every slime asks for: sky, sun, lamps, the window that opens for the two of them.
const share=DAY+`
uniform float uFlip,uSea,uTime;uniform vec3 uTown;uniform vec2 uRes;uniform mat4 uVP;uniform vec4 uLamp[8];uniform vec3 uLampC[8],uSeeC[2];uniform vec4 uSee[2];uniform sampler2D uPic;uniform sampler2D uNoise;
in vec3 vP;layout(location=0) out vec4 oC;
vec3 window(){vec3 rim=vec3(0.);if(uFlip==0.&&uSee[0].w+uSee[1].w>.05){vec3 F=uSee[0].xyz,E=vec3(0.),q=normalize(vP);float b=dot(q,E),t=clamp((dot(q,F)*b-dot(E,F))/max(dot(E,E)-b*b,1e-4),0.,1.);
  vec3 O=F+E*t;float s=dot(O,q),r=min(uSee[0].w,2.2),g=length(O-q*s)/max(r,.02);if(s>0.&&length(vP)<(s=length(O))-${WALL}){if(g<1.)discard;rim=mix(uSeeC[0],uSeeC[1],t)*exp(-(g-1.)*max(3.,r*2.2))*smoothstep(0.,14.,s-length(vP))*min(1.,r*.5);}}return rim;}
vec3 soft(vec3 n){float w=dot(n.xz,uDaylightSky[0].xz)*.5+.5;return mix(mix(uDaylightSky[5],mix(uDaylightSky[4],uDaylightSky[3],w),smoothstep(-.6,.15,n.y)),uDaylightSky[2],smoothstep(0.,.9,n.y)*.75);} // the sky from all sides of a point
// What a ray that has come through sees behind the body. Bent, so the edge of a drop turns the picture over.
vec3 behind(vec3 r,float far){if(uFlip>0.)return daylightSky(vec3(r.x,abs(r.y),r.z));vec4 p=uVP*vec4(vP+r*far,1.);vec2 u=p.w>0.?p.xy/p.w*.5+.5:gl_FragCoord.xy/uRes;vec2 e=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(0.),vec2(.04),1.-u);return mix(daylightSky(r),textureLod(uPic,clamp(u,0.,1.),0.).rgb,e.x*e.y);}
vec3 lamps(vec3 n,vec3 r,vec3 c){vec3 o=vec3(0);for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-(vP-uTown);float d2=dot(l,l),q=uLamp[i].w;l*=inversesqrt(max(d2,1e-4));o+=uLampC[i]*q/(d2+16.)*(c*(max(dot(n,l),0.)*.55+.30)+pow(max(dot(r,l),0.),60.)*.8);}return o;}
float glint(vec3 n,vec3 v,float wide){vec3 h=normalize(uDaylightSky[0]-v);float a=max(1.-dot(n,h),0.);return exp(-a/wide)*.030/wide;}
float shine(float nv){return .025+.975*pow(1.-nv,5.);}
vec3 deep(vec3 c){float m=max(c.r,max(c.g,c.b));return c*mix(vec3(1.),c/max(m,.05),.85);} // the colour a thick body has: what it lacks, it lacks more
vec3 lantern(vec3 g){float m=max(g.r,max(g.g,g.b));return g*m*1.5/(m+.75);} // the heart of a light is full and its edge falls off quickly
vec3 told(vec3 c){return daylightReal(c,6e4);}
`
// Drops of air inside, and the atom. L: where the ray went in. r: the way it goes on. All in the metres of the body.
const INSIDE=`
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float bubble(vec3 L,vec3 r,float deep,float size){vec3 p=(L+r*deep)/size,c=floor(p),h=h33(c);if(h.x<.62)return 0.;vec3 o=c+.5+(h-.5)*.5-p;float R=.03+.13*h.y*h.z*h.x,s=dot(o,r),d=length(o-r*s)/R;return d>1.?0.:smoothstep(.45,.97,d)*(1.-smoothstep(.97,1.,d))*.30+exp(-dot(o-r*s-vec3(-.3,.4,.1)*R,o-r*s-vec3(-.3,.4,.1)*R)/(R*R*.03));}
vec3 atom(vec3 L,vec3 r,vec3 C,vec3 glow,float R,float seed,float fine,float murk){vec3 o=C-L;float s=dot(o,r),d2=dot(o-r*s,o-r*s);if(s<0.)return vec3(0.);
  float m=max(max(glow.r,glow.g),max(glow.b,.05)),power=.35+m;vec3 hue=glow/m;float beat=.88+.12*sin(uTime*1.7+seed*40.);
  vec3 c=mix(hue,vec3(1.),.45)*exp(-d2/(R*R*.018))*1.7+hue*exp(-d2/(R*R*.20))*.42;
  if(fine>0.)for(int i=0;i<2;i++){float a=seed*6.283+float(i)*1.9,b=.9+float(i)*.7+seed*2.;vec3 q=vec3(sin(a)*sin(b),cos(b),cos(a)*sin(b));float g=dot(r,q);g=abs(g)<.02?.02:g;float t=dot(o,q)/g;if(t<0.||t>s*2.+R)continue;vec3 e=L+r*t-C;float l=length(e),w=R*.022+fwidth(l)*.8,k=1.-smoothstep(0.,w*2.,abs(l-R*(.55+.16*float(i))));
    vec3 x=normalize(cross(q,vec3(.3,.1,.9))),y=cross(q,x);float th=atan(dot(e,y),dot(e,x)),run=fract((th+uTime*(1.1+.5*seed)*(i==0?1.:-1.))/6.2832);c+=mix(hue,vec3(1.),.3)*k*fine*(.03+1.1*pow(run,12.));}
  return c*power*beat*exp(-s*murk);}
`
export const bodyFS=on=>head(on)+share+INSIDE+`
in vec3 vL,vN,vTint,vGlow;in vec2 vK;uniform highp sampler3D uV0,uV1,uV2;uniform vec3 uBox;uniform float uCell,uSun;uniform mat3 uSpin;
vec4 body(vec3 p,float lod){return textureLod(uV0,(p/(uCell*uBox)).xzy,lod);}
void main(){if(uFlip>0.&&vP.y-uSea<-.3)discard;vec3 rim=window(),vW=normalize(vP),v=transpose(uSpin)*vW,n=normalize(vN),S=transpose(uSpin)*uDaylightSky[0];float dist=length(vP),near=1.-smoothstep(20.,130.,dist);
#ifndef CHEAP
  if(near>0.){vec3 a=vL*.9+vec3(0.,-uTime*.35,0.);vec4 w=texture(uNoise,a.xy*.045+a.z*.021)+texture(uNoise,a.zy*.061-a.x*.017);n=normalize(n+(vec3(w.x,w.y,w.w)-1.)*.055*near);}
#endif
  float nv=max(-dot(v,n),.03),k=vK.x;vec3 up=uSpin*n,sun=uDaylightSky[1]*uSun*step(0.,uDaylightSun.x);
  vec3 r=refract(v,n,.80),rW=uSpin*r,m=reflect(v,n),mW=uSpin*m;float phase=.30+1.9*pow(max(dot(r,S),0.),5.)+.35*max(dot(r,S),0.);vec3 T=vec3(1.),C=vec3(0.),tint=deep(vTint);
#ifdef CHEAP
  // From what the skin was told: how thick, which colour, which light.
  float thick=mix(1.2,9.,vK.y)*mix(.55,1.,nv);vec3 eat=(1.04-tint)*.42+.09;T=exp(-eat*thick);float sunny=max(dot(n,S),0.)*.75+.25*pow(max(dot(v,S),0.),3.)+.12;
  vec3 lightIn=tint*(soft(up)*.20+soft(-up)*.05+sun*sunny*.15);C=lightIn*(1.-T)*1.15+lantern(vGlow)*(1.-T)*(.45+.75*nv*nv);float open=.6+.4*k;
#else
  // The sun on its way in: to the skin, and to a place deeper down. It comes out in the colour of what it went through.
  vec3 s0=vec3(0.),s1=vec3(0.),deepAt=vL+r*4.5;float t=1.1,dt=1.6;for(int i=0;i<5;i++){float lod=float(i)*.8;vec4 a=body(vL+n*.7+S*t,lod),b=body(deepAt+S*(t-.6),lod);s0+=a.a*dt*(1.12-a.rgb*a.rgb);s1+=b.a*dt*(1.12-b.rgb*b.rgb);t+=dt*1.45;dt*=1.95;}
  s0=exp(-s0*.24);s1=exp(-s1*.15);
  float shut=body(vL+n*3.6,1.).a*.55+body(vL+n*9.,2.6).a*.75,open=exp(-shut*1.5);
  float at=.35;dt=.7;vec4 one=vec4(0.);for(int i=0;i<8;i++){vec3 p=vL+r*at;vec4 a=body(p,0.);float rho=smoothstep(.10,.58,a.a);vec3 c=deep(a.rgb*a.rgb),g=textureLod(uV1,(p/(uCell*uBox)).xzy,0.).rgb;g=lantern(g*g/.16);if(i==1)tint=c;
    vec3 eat=(1.02-c)*.40,e=exp(-rho*(eat+.045)*dt),in_=c*(soft(up)*open*exp(-at*.16)*.20+sun*mix(s0,s1,min(1.,at*.22))*phase*.26);C+=T*rho*dt*(in_*.125+g*.30);T*=e;at+=dt*.5;dt*=1.42;at+=dt*.5;}
#endif
  vec3 seen=behind(rW,mix(9.,60.,.4));C+=T*seen*(.55+.45*open);
#ifndef CHEAP
  vec3 inside=vL-n*uCell*.42;vec4 mid=texelFetch(uV2,clamp(ivec3(floor(inside/uCell)).xzy,ivec3(0),ivec3(uBox.xzy)-1),0);
  if(mid.a>.02){vec3 at0=(floor(inside/uCell)+.5+(mid.rgb-.5)*12.)*uCell,g=textureLod(uV1,(at0/(uCell*uBox)).xzy,0.).rgb;float R=mid.a*3.*uCell*.62;C+=atom(vL,r,at0,g*g/.16,R,fract(dot(floor(at0*4.),vec3(.137,.271,.419))),near,.10)*mix(.55,1.,k);}
  if(near>0.){float b=bubble(vL,r,1.1,1.5)+bubble(vL,r,2.9,2.3)*.6;C+=b*near*(soft(up)*.5+sun*s0*.35+vec3(.02))*open*(.4+tint);}
#endif
  C*=mix(.42,1.,smoothstep(0.,.42,k));C+=tint*soft(up)*.10*(1.-smoothstep(.0,.16,abs(k-.30)))*open; // two slimes meet in a darker seam
  float F=shine(nv);vec3 sky=daylightSky(vec3(mW.x,abs(mW.y)*sign(mW.y+.25),mW.z));
#ifndef CHEAP
  float hid=max(body(vL+m*7.,1.6).a,body(vL+m*22.,3.2).a*.9);sky=mix(sky,tint*soft(mW)*.35,min(1.,hid*1.5));
  vec3 lit=s0;
#else
  vec3 lit=vec3(max(0.,dot(n,S))>0.?1.:0.);
#endif
  float wide=mix(.0016,.012,smoothstep(20.,260.,dist));C=mix(C,sky,F*.92)+sun*lit*glint(up,vW,wide)*step(0.,dot(up,uDaylightSky[0]));
  C+=(tint*.6+.4)*soft(up)*pow(1.-nv,3.)*.20*open; // the wet edge
  C+=lamps(up,mW,tint)+rim;oC=vec4(told(C),1.);}`

// Drops: what flies, what comes home, what hangs on a cord. Each is a ball that knows its neighbour, so two of them near each other are one body with a neck.
export const dropVS=on=>head(on)+`
layout(location=0) in vec3 aQ;layout(location=1) in vec4 aP;layout(location=2) in vec4 aA;layout(location=3) in vec4 aB;layout(location=4) in vec4 aT;layout(location=5) in vec4 aG;layout(location=6) in vec4 aU;
uniform mat4 uVP;uniform vec3 uMove;uniform float uFlip,uSea,uTime;out vec3 vP,vN,vC,vTint,vGlow;out float vR;flat out float vSeed;
float neck(vec3 q,float R,vec3 b,float Q){float t=R,bb=dot(b,b),qb=dot(q,b),edge=qb>1e-6?(bb+R*R-Q*Q)/(2.*qb):1e9;for(int k=0;k<5;k++){float d=max(1e-3,t*t-2.*t*qb+bb);t=min(edge,max(R,R/sqrt(max(.02,1.-Q*Q/d))));}return t;} // law.mjs \`neck\`
void main(){vec3 q=aQ,n=aQ;float R=aP.w,mixed=0.;vec3 p=q*R;if(aB.w>0.){float t=neck(q,R,aB.xyz,aB.w);p=q*t;vec3 o=p-aB.xyz;float d=max(dot(o,o),1e-3),e=max(dot(p,p),1e-3);n=normalize(p*R*R/(e*e)+o*aB.w*aB.w/(d*d));mixed=.5*smoothstep(R*.6,R*1.5,dot(p,normalize(aB.xyz)))*step(R*1.01,t)+.0;}
  float w=1.+.075*sin(uTime*7.+aG.w*61.)*(1.5*q.y*q.y-.5);p*=w;
  float s=aA.w,c=inversesqrt(s),l=dot(p,aA.xyz);p=(p-aA.xyz*l)*c+aA.xyz*l*s;float m=dot(n,aA.xyz);n=normalize((n-aA.xyz*m)/c+aA.xyz*m/s);
  vC=aP.xyz+uMove;vP=vC+p;vN=n;vR=R;vSeed=aG.w;vTint=mix(aT.rgb,aU.rgb,mixed);vGlow=aG.rgb*(1.+aT.w);vec3 e=vP;if(uFlip>0.)e.y=2.*(uSea-.35)-e.y;gl_Position=uVP*vec4(e,1.);}`
export const dropFS=on=>head(on)+share+INSIDE+`
in vec3 vN,vC,vTint,vGlow;in float vR;flat in float vSeed;uniform highp sampler3D uV0;uniform vec3 uBox;uniform float uCell,uShade;
void main(){if(uFlip>0.&&vP.y-uSea<-.3)discard;vec3 v=normalize(vP),n=normalize(vN),r=refract(v,n,.80),m=reflect(v,n),S=uDaylightSky[0],sun=uDaylightSky[1]*step(0.,uDaylightSun.x);float nv=max(-dot(v,n),.03),dist=length(vP),near=1.-smoothstep(20.,120.,dist);
#ifndef CHEAP
  if(uShade>0.){vec3 s=vec3(0.),L=vP-uTown;float t=1.6,dt=2.;for(int i=0;i<4;i++){vec4 a=textureLod(uV0,((L+S*t)/(uCell*uBox)).xzy,float(i)*.9);s+=a.a*dt*(1.12-a.rgb*a.rgb);t+=dt*1.5;dt*=2.;}sun*=exp(-s*.30);}
#endif
  float thick=2.*vR*max(dot(-n,r),.12);vec3 T=exp(-((1.05-deep(vTint))*.62+.06)*thick/max(vR*.8,.25));float through=.26+1.6*pow(max(dot(r,S),0.),4.)+.45*max(dot(n,S),0.);
  vec3 tint=deep(vTint),C=tint*(soft(n)*.40+soft(-n)*.14+sun*through*.40)*(1.-T)*1.2+vGlow*.55*(1.-T)+T*behind(normalize(r+refract(r,-n,1.)*.0+(r-v)*.8),18.);
  C+=atom(vP,r,vC,vGlow+vTint*.12,vR*.85,vSeed,near*step(.6,vR),.10);
#ifndef CHEAP
  if(near>0.)C+=bubble(vP-vC+vSeed*31.,r,vR*.5,.9)*near*(soft(n)*.5+sun*.3)*(.4+vTint);
#endif
  C=mix(C,daylightSky(vec3(m.x,abs(m.y),m.z)),shine(nv)*.9)+sun*glint(n,v,mix(.003,.02,smoothstep(20.,200.,dist)));C+=(vTint*.6+.4)*soft(n)*pow(1.-nv,3.)*.28;C+=lamps(n,m,vTint)+window();oC=vec4(told(C),1.);}`
