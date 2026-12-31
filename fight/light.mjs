import {lightResponse} from './games/moving/bank-focus/light.mjs'
import {shoreVS,tideFS,quayFS} from './games/harbor/shoreline.mjs'
// The shaders. One star, the Super Atom, lights every world from the middle.
import {glsl as DAY,lens as LENS} from './daylight.glsl.mjs'
import {lensGLSL} from './clear.mjs'
import {longFS as long_,passFS as pass_} from './passing.mjs'
import {WALL} from './clearing.mjs'
import {cityPage,nearPage,shadePage} from './games/harbor/city-skin.mjs'
import {FIELD} from './gaze/law.mjs'
import {sheetGLSL} from './sheet.mjs'
import {SOFT_WALL} from './soft-wall.mjs'
//
// Rule: air thins with height, light bends its colour through it, water mirrors
// what stands on it, distance takes on the colour of the sky behind it.
// Mass: panes with rooms behind them, brick, slat, rivet, wave, cloud and star.
import {glsl} from './presence.mjs'
import {rate} from './own-time.mjs'
// How far each moves through its own picture in a second. The sizes are theirs, m; the speeds follow from them. CLOUD, SEA and SPACE are the only numbers chosen.
const CLOUD=.2,SEA=.14,SPACE=.12,own_=(size,by)=>(rate(size)*by).toFixed(6)
export const OWN=Object.freeze({bank:own_(1900,CLOUD),puff:own_(540,CLOUD),wisp:own_(150,CLOUD),swell:own_(64,SEA),wave:own_(23,SEA),ripple:own_(7,SEA),veil:own_(1e9,SPACE),thread:(2*rate(1e9)*SPACE).toFixed(6),star:'0.250000'})
export const AIR_BLUE=.0046,AIR_HAZE=.00052,SUN=21

const head=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
`
// What the air looks like in any direction. Glass, water and distance all ask it.
const env=`
uniform vec3 uSun,uSunCol,uZen,uHorA,uHorB,uGnd;uniform float uDay;
vec3 env(vec3 d){float s=max(dot(d,uSun),0.);vec2 f=d.xz/max(length(d.xz),1e-4),g=uSun.xz/max(length(uSun.xz),1e-4);float w=dot(f,g)*.5+.5;
 vec3 h=mix(uHorB,uHorA,w*w),c=mix(h,uZen,pow(clamp(d.y,0.,1.),.42));c=mix(c,uGnd,smoothstep(.0,-.16,d.y)*.85);
 return c+uSunCol*(pow(s,420.)*5.+pow(s,28.)*.10);}
`
export const quadVS=head+`out vec2 vN;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vN=p;gl_Position=vec4(p,1.,1.);}`

import {GLSL as KRACK,APART as KPIECES} from './planet/planet.glsl.mjs' // a planet that comes apart
import {PORTRAIT} from './games/onward/portrait.glsl.mjs'
export const skyFS=head+env+`
in vec2 vN;layout(location=0)out vec4 oC;
uniform vec3 uF,uR,uU,uC[4],uSky[4],uGl[4],uSea[4],uLand[4],uSunAt[4],uHeart,uRingN;
uniform vec4 uW[4]; // radius, height of the eye, air depth, cloud
uniform vec3 uPole[4];uniform float uRingOn[4],uFar[4],uHail,uLit;
uniform float uT,uPix,uRefl,uStar,uNear;uniform vec2 uRes;uniform sampler2D uNoise,uMirror;
uniform vec4 uWave[4];uniform float uWaveA[4];
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float lod(float x){return log2(max(1.,x));}
float tri(vec3 p,vec3 n,float l){vec3 w=n*n;w*=w;w/=w.x+w.y+w.z;return textureLod(uNoise,p.zy,l).r*w.x+textureLod(uNoise,p.xz+.37,l).r*w.y+textureLod(uNoise,p.xy+.71,l).r*w.z;}
vec3 space(vec3 d){
 vec3 c=vec3(0.);float band=dot(d,normalize(vec3(.42,.78,-.46)));
 float a=textureLod(uNoise,d.xz*.55+d.y*.31+vec2(.6,.8)*uT*${OWN.veil},1.).r,b=textureLod(uNoise,d.zy*1.3+a*.35+vec2(-.8,.6)*uT*${OWN.thread},1.).b;
 float milk=exp(-band*band*9.)*(.35+1.1*a*b*1.8);
 c+=milk*mix(vec3(.10,.14,.30),vec3(.42,.24,.22),smoothstep(.3,.75,b))*.55;
 c+=pow(max(0.,a*b*2.2-.32),2.)*mix(vec3(.05,.30,.34),vec3(.36,.10,.36),d.x*.5+.5)*.5;
 for(int k=0;k<2;k++){float s=k==0?95.:210.;vec3 q=d*s,id=floor(q+.5),f=q-id;float h=hash(id+float(k)*17.);
  if(h>.962){vec3 j=vec3(hash(id+3.),hash(id+7.),hash(id+11.))-.5;float r=length(f-j*.55),w=max(.05,uPix*s*.75);
   float e=pow(fract(h*91.7),5.)*5.+.25;
   // Rule: a star swells and sinks, and the brighter it is the longer one breath takes: 4 s for the faintest, twice as long for each step up.
   e*=1.+.38*sin(6.2831853*(uT*${OWN.star}*exp2(-floor(e))+fract(h*333.)));c+=e*exp(-r*r/(w*w))*mix(vec3(1.,.72,.5),vec3(.6,.8,1.),fract(h*517.))*(1.+.8*milk);}}
 // the star at the heart of everything
 float L=length(uHeart);vec3 hd=uHeart/L;float an=acos(clamp(dot(d,hd),-1.,1.)),ra=780./L;
 c+=uStar*(vec3(1.,.86,.62)*28.*smoothstep(ra*1.06,ra*.86,an)+vec3(1.,.60,.30)*.9*exp(-an/(ra*2.2))+vec3(.55,.35,.95)*.10*exp(-an/(ra*8.)));
 return c;}
vec3 scatter(int i,vec3 d,float b,float tmax,out vec3 T){
 float R=uW[i].x,h=uW[i].y,H=uW[i].z*.2,ha=H*6.,cc=(h-ha)*(2.*R+h+ha),D=b*b-cc;T=vec3(1.);
 if(D<=0.||(cc>0.&&b>0.))return vec3(0.);
 float s=sqrt(D),t0=cc>0.?cc/(-b+s):0.,t1=min(tmax,-b+s);if(t1<=t0)return vec3(0.);
 vec3 L=uSunAt[i],bR=uSky[i]*${AIR_BLUE.toFixed(5)},S=vec3(0.),o=-uC[i];float bM=${AIR_HAZE.toFixed(5)},m=dot(d,L),oL=dot(o,L);
 float pR=.0597*(1.+m*m),g=.74,pM=.0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5),od=0.,e=cc>0.?1.:1.7;
 for(int k=0;k<9;k++){float u0=pow(float(k)/9.,e),u1=pow(float(k+1)/9.,e),t=t0+(t1-t0)*(u0+u1)*.5,dt=(t1-t0)*(u1-u0);
  float q=h*(2.*R+h)+2.*b*t+t*t,r=sqrt(R*R+q),hh=q/(R+r),de=exp(-max(hh,0.)/H),mu=(oL+t*m)/r;
  float air=H*de/(max(mu,0.)+.11),vis=smoothstep(-.18,.06,mu+hh/R*.5);vec3 st=exp(-(bR+bM)*air);
  float half_=od+de*dt*.5;S+=exp(-(bR+bM)*half_)*de*dt*vis*(st*(pR*bR+pM*bM*mix(vec3(1.),uGl[i],.35))+bR*.018);od+=de*dt;}
 T=exp(-(bR+bM)*od);return S*${SUN.toFixed(1)};}
vec3 sunAt(int i,float mu){return mix(uGl[i],vec3(1.,.94,.84),smoothstep(.05,.75,mu))*smoothstep(-.10,.22,mu)*3.3;}
vec4 cloud(int i,vec3 d,float b,float tmax){
 float R=uW[i].x,h=uW[i].y;vec4 o=vec4(0.);
 for(int k=0;k<3;k++){float hc=uW[i].z*(.50+.075*float(k)),cc=(h-hc)*(2.*R+h+hc),D=b*b-cc;if(D<0.)continue;
  float s=sqrt(D),t=cc>0.?(b<0.?cc/(-b+s):-1.):-b+s;if(t<=0.||t>=tmax)continue;
  vec3 p=d*t-uC[i],n=p/(R+hc);float foot=t*uPix/max(.1,sqrt(abs(dot(n,d))));vec3 q=n+vec3(uT*.0011,0.,uT*.0007)*(1.-.25*float(k))+float(i)*.23;
  // Every size of cloud lives at its own speed: a bank slowly, the puffs on it twice as fast, the wisps faster again. The higher sheets are carried slower.
  float f=R/256.,c=tri(q*3.1+vec3(uT*${OWN.bank},0.,0.),n,lod(foot*3.1/f))*.66+tri(q*11.+vec3(0.,uT*${OWN.puff},0.),n,lod(foot*11./f))*.26+tri(q*39.+vec3(0.,0.,-uT*${OWN.wisp}),n,lod(foot*39./f))*.12;
  float th=.66-uW[i].w*.20+.035*float(k),a=smoothstep(th,th+.15,c)*smoothstep(0.,90.,t)*(.86-.12*float(k));
  if(a<.004)continue;
  float mu=dot(n,uSunAt[i]),thick=smoothstep(th,th+.3,c),under=h<hc?1.:0.;vec3 S=sunAt(i,mu);
  float silver=pow(max(dot(d,uSunAt[i]),0.),6.);
  vec3 lit=S*(mix(.42,.23,under*thick)+silver*(1.-thick)*1.2)+uSky[i]*.34*smoothstep(-.2,.3,mu)+vec3(.006,.008,.016);
  o.rgb+=(1.-o.a)*a*lit;o.a+=(1.-o.a)*a;}
 return o;}
${KRACK}
vec3 surface(int i,vec3 d,float t){
 float R=uW[i].x;vec3 p=gOn>0.?gP:d*t-uC[i],n=normalize(p),L=gOn>0.?gL:uSunAt[i];float mu=dot(n,L),f=R/256.;
 float foot=t*uPix/max(.10,sqrt(abs(dot(n,d))));vec3 S=sunAt(i,mu);
 float pole=n.y>0.?length(n.xz)*R:1e6;
 vec3 sd=n+float(i)*.37;float a=tri(sd*1.3,n,lod(foot*1.3/f)),b2=tri(sd*7.,n,lod(foot*7./f)),c2=tri(sd*31.,n,lod(foot*31./f));
 float ht=a*.74+b2*.2+c2*.08,land=smoothstep(.535,.55,ht)*smoothstep(620.,1050.,pole);
 // water: the slopes of small waves, seen less and less with distance
 vec3 wn=n;vec2 w=vec2(0.);if(pole<4200.){float l=lod(foot*256./64.);
  w=(textureLod(uNoise,p.xz/64.+vec2(.84,.54)*uT*${OWN.swell},l).ga-.5)*.55+(textureLod(uNoise,p.zx/23.+vec2(-.80,.60)*uT*${OWN.wave},lod(foot*256./23.)).ag-.5)*.35+(textureLod(uNoise,p.xz/7.+vec2(.71)*uT*${OWN.ripple},lod(foot*256./7.)).ga-.5)*.16;}
 float foam=0.;
 for(int k=0;k<4;k++)if(uWaveA[k]>0.){vec2 e=p.xz-uWave[k].xz;float r=length(e),ring=sqrt(max(0.,uWave[k].w*uWave[k].w-uWave[k].y*uWave[k].y)),w1=(r-ring)/3.4,q=exp(-w1*w1)*uWaveA[k];w+=e/max(r,1.)*q*.9;foam+=q*.55;}
 wn=normalize(n+vec3(w.x,0.,w.y)*.42);
 vec3 r=reflect(d,wn);float fr=.022+.978*pow(1.-clamp(dot(-d,wn),0.,1.),5.);vec3 sky=uNear==float(i)?env(vec3(r.x,abs(r.y)+.012,r.z)):uSky[i]*smoothstep(-.15,.3,mu)*.55;
 if(uRefl>0.&&uNear==float(i)&&pole<1400.){vec2 uv=gl_FragCoord.xy/uRes+w*vec2(.10,.17)/(1.+t*.004);vec4 m=texture(uMirror,clamp(uv,.002,.998));sky=mix(sky,m.rgb/max(m.a,.001),clamp(m.a,0.,1.)*uRefl);}
 float gl=max(dot(r,L),0.),tight=mix(900.,90.,smoothstep(1.,60.,foot));
 vec3 sea=uSea[i]*(max(mu,0.)*2.2+.06)+sky*fr+S*(pow(gl,tight)*3.4+pow(gl,40.)*.10)+foam*(S*.35+.05);
 vec3 soil=mix(uLand[i],uLand[i]*vec3(1.7,1.25,.85),smoothstep(.55,.66,ht));soil=mix(soil,vec3(.62,.66,.74),smoothstep(.69,.75,ht));
 vec3 g=soil*(S*max(mu+(b2-c2)*.35,0.)*.55+uSky[i]*.16*smoothstep(-.2,.3,mu));
 g+=vec3(1.,.62,.28)*smoothstep(.62,.8,c2*b2*1.9)*smoothstep(.12,-.1,mu)*.7; // towns after dark
 vec3 col=mix(sea,g,land);if(uKb[i].x>0.)col=kCrack(i,n,foot,land,S,mu,col);
 // from far away the city is a lit seed on the water
 float grid=step(.35,hash(vec3(floor(p.xz/9.),float(i))));col+=vec3(1.,.70,.42)*grid*smoothstep(150.,40.,pole)*uFar[i]*1.6;
 return col;}
${KPIECES}
${PORTRAIT}
void main(){
 vec3 d=normalize(uF+uR*vN.x+uU*vN.y),col=space(d);float dist=1e9;
 for(int i=0;i<4;i++){ // the furthest world first
  float b=-dot(uC[i],d),cc=uW[i].y*(2.*uW[i].x+uW[i].y),D=b*b-cc,t=1e9;bool on=D>0.&&b<0.;if(on)t=cc/(-b+sqrt(D));
  bool whole=uHail>0.&&uNear==float(i);vec3 fair;if(whole){vec4 q=portrait(i,d);fair=col*(1.-q.a)+q.rgb;}
  if(uRingOn[i]>0.){float dn=dot(d,uRingN),tr=dot(uC[i],uRingN)/dn;vec3 q=d*tr-uC[i];float rr=length(q)/uW[i].x;
   if(tr>0.&&tr<t&&rr>1.55&&rr<2.5){float u=(rr-1.55)/.95,n1=textureLod(uNoise,vec2(u*2.3,.13),lod(tr*uPix*.003)).r,n2=textureLod(uNoise,vec2(u*9.,.61),lod(tr*uPix*.012)).g;
    float a=smoothstep(0.,.05,u)*smoothstep(1.,.86,u)*(.18+.9*n1*n2*1.6)*(1.-.82*smoothstep(.03,.0,abs(u-.62)));
    float beh=dot(q,uSunAt[i]),miss=length(q-uSunAt[i]*beh)/uW[i].x,sh=beh<0.?smoothstep(.97,1.03,miss):1.;
    float spark=pow(textureLod(uNoise,q.xz/330.,lod(tr*uPix*.8)).b,6.)*3.;
    vec3 rc=mix(vec3(.95,.78,.60),vec3(.55,.70,.95),n1)*(.30+.7*pow(abs(dot(d,uSunAt[i])),4.)+spark)*sh*1.25;col=mix(col,rc,clamp(a,0.,1.)*.8);if(whole)fair=mix(fair,rc,clamp(a,0.,1.)*.8);}}
  if(whole&&uHail>=1.){col=fair;if(on)dist=t;continue;}
  bool ap=uKb[i].z>0.;if(ap)col=kPieces(i,d,col,dist);else if(on){col=surface(i,d,t);dist=t;}
  vec4 cl=ap?vec4(0.):cloud(i,d,b,t)*(1.-.8*min(1.,uKb[i].x*1.2));vec3 T=vec3(1.),S=vec3(0.);if(!ap){S=scatter(i,d,b,t,T);S*=1.-.86*min(1.,uKb[i].x*1.25);S+=uKx[i].w*uKc[i]*1.2;T=mix(T,vec3(1.),.6*uKb[i].x);}
  col=col*T*(1.-cl.a)+cl.rgb*mix(vec3(1.),T,.55)+S*(1.-cl.a*.45);if(whole)col=mix(col,fair,uHail);}
 oC=vec4(max(col,0.),1./max(dist*dot(d,normalize(uF)),1.));}
`
// The sky goes under the city, and brings its distance along.
// uSeaMark: the air is on its way, and a wall by the sea looks like the sea in a distance kept in sixteen bits. So what only the sky pass drew says so: its cover is 2, and the air's pass puts it back to 1.
export const layFS=head+tideFS+quayFS+`in vec2 vN;out vec4 oC;uniform sampler2D uTex;uniform float uN,uSeaMark;uniform float uWetN;uniform vec4 uWet[6];uniform vec3 uWetE,uWetF,uWetR,uWetU;
// Near a body the depth of the sea sinks to below its feet, so the body goes on under the water (wet.mjs).
float sunk(float a){if(a<=0.)return a;vec3 d=uWetF+uWetR*vN.x+uWetU*vN.y;if(d.y>=-1e-4)return a;float h=-d.y/a,low=0.;vec2 p=d.xz/a,q=d.xz/-d.y;for(int i=0;i<int(uWetN);i++){vec2 w=uWet[i].xz-uWetE.xz-p,s=q*uWet[i].y;low=max(low,uWet[i].y*(1.-smoothstep(1.7,2.9,length(w-s*clamp(dot(w,s)/max(dot(s,s),1e-6),0.,1.)))));}return a*h/(h+low);}
void main(){vec4 c=texture(uTex,vN*.5+.5);if(uSeaMark>0.&&uWetN>0.)c.a=sunk(c.a);oC=vec4(harborWater(c.rgb,c.a,vN),uSeaMark>0.?2.:1.);gl_FragDepth=clamp(1.-uN*c.a,0.,.9999999);}`

const cell=`
uniform mat4 uVP;uniform vec3 uOff;uniform float uFlip;
flat out vec3 vNo;flat out uint vId;flat out vec4 vAo;flat out float vHash;flat out vec4 vGlow;out vec2 vUv;out vec3 vP,vL;
`
export const faceVS=head+cell+shoreVS+`
uniform float uDistrictCell;
layout(location=0)in uvec2 a;
void main(){
 vec3 c=vec3(float(a.x&255u),float(a.x>>8&255u),float(a.x>>16&255u));uint f=a.x>>24&7u;
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 n=vec3(0.),U,V;float s=(f&1u)==0u?1.:-1.;
 if(f<2u){n.x=s;U=vec3(0,0,1);V=vec3(0,1,0);}else if(f<4u){n.y=s;U=vec3(1,0,0);V=vec3(0,0,1);}else{n.z=s;U=vec3(1,0,0);V=vec3(0,1,0);}
 if((f<4u)==((f&1u)==0u))q.x=1.-q.x;
 vec3 p=c+.5+n*.5+U*(q.x-.5)+V*(q.y-.5);if(c.y==0.&&f!=2u){
  if(uHarbor!=0.){if(q.y==0.||f==3u)p.y=-6.;}
  else if(q.y==0.)p.y-=1.6;
 }
 vL=(p-vec3(72.,0.,72.))*max(2.,uDistrictCell);vP=vL+uOff;vNo=n;vUv=q;vId=a.y&255u;uint o=a.y>>8&255u;vAo=vec4(o&3u,o>>2&3u,o>>4&3u,o>>6&3u)/3.;vHash=float(a.y>>16&255u)/255.;vGlow=vec4(0.);
 vec3 w=vP;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;w.y-=coastDrop(vL.xz);gl_Position=uVP*vec4(w,1.);}
`
export const cubeVS=head+cell+`
layout(location=0)in vec4 aP;layout(location=1)in vec4 aQ;layout(location=2)in uvec4 aI;
uniform vec3 uTint[4];
void main(){int f=gl_VertexID/6,k=gl_VertexID%6;vec2 q=k==0?vec2(0,0):k==1||k==3?vec2(1,0):k==2||k==5?vec2(0,1):vec2(1,1);if(k==3)q=vec2(1,0);if(k==4)q=vec2(1,1);
 vec3 n=vec3(0.),U,V;float s=(f&1)==0?1.:-1.;if(f<2){n.x=s;U=vec3(0,0,1);V=vec3(0,1,0);}else if(f<4){n.y=s;U=vec3(1,0,0);V=vec3(0,0,1);}else{n.z=s;U=vec3(1,0,0);V=vec3(0,1,0);}
 if((f<4)==((f&1)==0))q.x=1.-q.x;vec3 p=(n*.5+U*(q.x-.5)+V*(q.y-.5))*aP.w;
 #define ROT(v) (v+2.*cross(aQ.xyz,cross(aQ.xyz,v)+aQ.w*v))
 vNo=ROT(n);vL=aP.xyz+ROT(p);vP=vL+uOff;vUv=q;vId=aI.x;vAo=vec4(1.);vHash=float(aI.z)/255.;vGlow=vec4(uTint[aI.w&3u]*(float(aI.y)/40.),(aI.w&4u)>0u?1.:(aI.w&8u)>0u?.25:0.);
 vec3 w=vP;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}
`
// What a wall is made of, for the light that walks the city (daylight.glsl.mjs)
const MATTER='struct Matter{vec3 color;float rough;float metal;float clear;vec3 bump;vec3 glow;};\n'
export const cellFS=head+env+MATTER+DAY+FIELD+`
flat in vec3 vNo;flat in uint vId;flat in vec4 vAo;flat in float vHash;flat in vec4 vGlow;in vec2 vUv;in vec3 vP,vL;layout(location=0)out vec4 oC;
uniform sampler2D uMat,uNoise;uniform vec4 uLamp[8];uniform vec3 uLampC[8];
uniform highp sampler2D uTideMap;uniform float uEstuary;uniform float uT,uFlip,uDistrictCell,uPorches;uniform vec3 uOff,uSeeC[2];uniform vec4 uSee[2];uniform sampler2D uContour;uniform float uProfile;
float line(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.5,d))*clamp(1.4-f*2.4,0.,1.);}
void main(){
 if(uFlip>0.&&vL.y<-.3)discard;
// The city is still solid. Only a pixel already painted by the body
// can open it. The immediate outside neighbour holds a trace of its tint.
 vec3 rim=vec3(0.);
 if(uFlip==0.&&vGlow.a<.1&&uProfile>0.&&uSee[0].w+uSee[1].w>.05){
    vec3 q=normalize(vP);
    for(int j=0;j<2;j++){
       vec3 centre=uSee[j].xyz;
       float z=dot(q,centre),r=uSee[j].w;
       if(r<=0.||z<=0.||length(vP)>=length(centre)-${WALL}||length(centre-q*z)>min(9.,r+1.5))continue;
       vec2 texel=1./vec2(textureSize(uContour,0)),uv=gl_FragCoord.xy*texel;
       if(texture(uContour,uv).a<.5)discard;
       float nearBody=min(min(texture(uContour,uv+vec2(texel.x,0.)).a,texture(uContour,uv-vec2(texel.x,0.)).a),
                          min(texture(uContour,uv+vec2(0.,texel.y)).a,texture(uContour,uv-vec2(0.,texel.y)).a));
       rim=max(rim,uSeeC[j]*(1.-smoothstep(.08,.93,nearBody))*.74);
    }
 }
 int id=int(vId);vec4 A=texelFetch(uMat,ivec2(id,0),0),E=texelFetch(uMat,ivec2(id,1),0);
 vec3 al=A.rgb,em=E.rgb*(.55+.9*vHash),N=normalize(vNo),V=normalize(vP);float gloss=A.a,kind=E.a;vec2 u=vUv;float near=smoothstep(170.,40.,length(vP)),detail=1.;
 bool side=abs(vNo.y)<.5;
 vec4 grain=texture(uNoise,(abs(vNo.y)>.5?vL.xz:abs(vNo.x)>.5?vL.zy:vL.xy)*.21);al*=.80+.42*grain.b;
 if(vGlow.a>.5){ // armour: plates with a bright seam
  float e=max(abs(u.x-.5),abs(u.y-.5));al*=mix(1.,1.7,smoothstep(.36,.46,e));
 }else if(kind==1.){ // glass, and sometimes a lit room behind it
  float m=max(line(u.x*2.,.035),line(u.y*2.+.5,.03));
  if(side&&dot(E.rgb,vec3(1.))>.4){vec3 U=abs(vNo.x)>.5?vec3(0,0,1):vec3(1,0,0);vec3 r=vec3(dot(V,U),V.y,-dot(V,N));vec3 o=vec3(fract(u*vec2(2.,1.)),0.)-vec3(.5,.5,0.);r.xy*=vec2(1.,1.);vec3 ir=1./(r+vec3(1e-4)),k=abs(ir)*vec3(.5,.5,.8)-vec3(o.xy,-0.)*ir;float t=min(min(k.x,k.y),.8/max(-0.+abs(r.z),1e-3));vec3 h=o+r*t;
   float back=smoothstep(.75,.8,abs(h.z)),lampy=smoothstep(.42,.0,length(vec2(h.x,h.y-.32)));em*=mix(.35+.65*back+1.3*lampy*back,1.,1.-near);em*=1.-.75*m;}
  al=mix(al,vec3(.10,.12,.14),m);gloss=mix(gloss,.15,m);N=normalize(N+(grain.rga-.5)*.05);
 }else if(kind==2.){float s=line((side?u.x:u.y)*5.,.07);al*=(1.-.55*s)*(.8+.4*fract(floor(u.x*5.)*.37+vHash));al*=1.-.4*line(u.y,.02); // cedar slats
 }else if(kind==3.){float s=max(line(u.x*3.,.05),line(u.y*4.,.05));al*=1.-.75*s;em*=1.-.86*s; // paper on a lattice
 }else if(kind==4.){float s=max(line(u.x,.022),line(u.y*2.,.03));vec2 q=abs(fract(u*vec2(4.,2.))-.5);float dot_=smoothstep(.13,.07,length(q-vec2(.0,.36)))*near;al*=1.-.5*s+dot_*.5;gloss*=1.-.4*s; // riveted plate
 }else if(kind==5.){float y=u.y*4.,o=floor(y)*.5,s=max(line(y,.05),line(u.x*2.+o,.035));al*=(1.-.45*s)*(.78+.45*fract(sin(dot(floor(vec2(u.x*2.+o,y))+floor(vL.xz),vec2(12.99,78.2)))*437.5)); // brick
 }else if(kind==6.){vec2 g=floor(vec2((abs(vNo.x)>.5?vL.z:vL.x)*2.,vL.y*3.));float w=fract(sin(dot(g,vec2(41.3,289.1)))*917.3),b=step(.45,fract(w+floor(uT*1.4+g.y*.13)*.271)),sweep=smoothstep(.0,.08,fract(vL.y*.035-uT*.22))*smoothstep(.2,.08,fract(vL.y*.035-uT*.22));em*=(.18+.9*b*w+1.7*sweep); // a wall of screens
 }else if(kind==7.){em*=.35+1.5*pow(.5+.5*sin(uT*2.6),8.);}
 // corners: dark where blocks meet, bright where one ends
// The paint reads the same six metre bays as the bodies. One shader for
// every lane and window. Faded on the horizon to keep the sky still.
 if(uDistrictCell>3.&&vGlow.a<.05&&id<64){
  float l=length(vP),aa=max(.04,.00075*l);
  if(vNo.y>.9&&abs(vL.y-uDistrictCell)<.02&&id==13){
   vec2 way=vL.xz*(6./uDistrictCell),at=abs(mod(way,72.)-36.);
   bool across=at.x>at.y;
   float r=min(at.x,at.y),q=max(at.x,at.y),p=across?way.x:way.y;
   float dry=smoothstep(10.,12.,q),faint=1.-smoothstep(162.,490.,l);
   float sep=1.-smoothstep(.09,.09+aa,abs(r-.27));
   float paint=1.-smoothstep(.10,.10+aa,abs(r-5.4));
   float kerb=1.-smoothstep(.18,.18+aa,abs(r-10.6));
   float crossing=(1.-smoothstep(1.5,1.56+aa,abs(q-14.8)))*(1.-smoothstep(8.8,9.4,r))*(1.-smoothstep(.38,.45+aa,abs(mod(r,1.65)-.825)));
   vec3 ink=vec3(.053,.078,.101)*(1.+.09*(grain.b-.5));
   ink=mix(ink,vec3(.89,.54,.15),faint*dry*sep);
   ink=mix(ink,vec3(.72,.81,.82),faint*max(crossing,dry*(kerb+paint*step(3.,mod(p,8.)))));
   al=ink;em=vec3(.16,.49,.55)*kerb*dry*.14;gloss=.27;
  }else if(uPorches>.5&&uEstuary>.5&&side&&vL.y<=8.001&&abs(max(abs(vNo.x),abs(vNo.z))-1.)<.0001&&abs(dot(vNo.xz,vL.xz)/8.-round(dot(vNo.xz,vL.xz)/8.))<.0004){
   float along=dot(vL.xz,vec2(vNo.z,-vNo.x)),h=vL.y;
   vec2 a=vec2((along+mod(floor(h/.89),2.)*1.05)/2.1,h/.89);
   vec2 m=abs(fract(a+.5)-.5)*vec2(2.1,.89);
   float stone=fract(52.982*fract(dot(floor(a),vec2(.067,.005837))));
   float crisp=1.-smoothstep(60.,273.,l);
   float seam=1.-smoothstep(.024,.024+aa,min(m.x,m.y));
   al=mix(vec3(.181,.165,.143),vec3(.352,.333,.307),stone*.34*crisp+.42);
   al*=1.+(.21*(grain.r-.5)-seam*.68)*crisp;
   al=mix(al,vec3(.038,.076,.061)*(.71+.48*grain.b),1.-smoothstep(1.1,2.61,h+.21*sin(.96*along)));
   al*=.39+.61*smoothstep(-.6,1.1,h);
   if(h>7.24)al=mix(al,vec3(.422,.394,.338),.66);
   em=vec3(0.);gloss=.24;kind=5.;
  }else if(uPorches>.5&&uEstuary>.5&&vNo.y>.99&&id==30&&abs(vL.y-8.)<.012){
   float dist=textureLod(uTideMap,vL.xz/1152.+.5,0.).r*31.875;
   float walk=1.-smoothstep(4.27,4.52+aa,dist);
   vec2 p=vL.xz/vec2(1.24,.84),joint=abs(fract(p+.5)-.5)*vec2(1.24,.84);
   float line=1.-smoothstep(.011,.011+aa,min(joint.x,joint.y));
   vec3 tile=vec3(.416,.384,.34)*(1.+(.21*(grain.r-.5)-.46*line)*(1.-smoothstep(80.,220.,l)));
   tile=mix(tile,vec3(.161,.185,.181),1.-smoothstep(.09,.12+aa,abs(dist-3.72)));
   al=mix(al,tile,walk);em*=1.-walk;gloss=mix(gloss,.14,walk);

  // Chai · the depth behind each door belongs to the exposed voxel.
// Same 8m address on every redraw. The two floors vanish with their wall.
// The distances are multiples of one bay. No clock, no new sampler.
  }else if(uPorches>0.&&side&&abs(max(abs(vNo.x),abs(vNo.z))-1.)<.0001&&abs(dot(vNo.xz,vL.xz)/uDistrictCell-round(dot(vNo.xz,vL.xz)/uDistrictCell))<.0004&&vL.y>uDistrictCell+.02&&vL.y<2.*uDistrictCell&&l<350.){
   vec2 along=vec2(vNo.z,-vNo.x);
   float streetX=dot(vL.xz,along)/uDistrictCell;
   vec2 lot=floor(vL.xz/(12.*uDistrictCell)+.5);
   vec2 uv=vec2(fract(streetX),vL.y/uDistrictCell-1.);
   float bay=floor(streetX),series=mod(lot.x+3.*lot.y,8.);
   float coin=fract(.417*bay+.293*series+.611*dot(lot,vec2(.37,.81)));
   float scaleAA=clamp(l*.000182,.0027,.047);
   float nearDoor=1.-smoothstep(100.,350.,l),fine=1.-smoothstep(52.,154.,l);
   float yaw=dot(V.xz,along),gaze=max(.23,-dot(vNo,V));
   vec2 slope=vec2(yaw,V.y)/gaze;
   float halfLeaf=abs(uv.x-.5),lintel=uv.y-.284;
   vec3 copper=vec3(.36,.182,.076),sandstone=vec3(.44,.385,.30);
   vec3 wood=vec3(.113,.047,.022),blue=vec3(.023,.058,.075);
   vec3 wall=mix(mix(copper,sandstone,step(.44,coin)),mix(wood,blue,step(3.5,series)),.53);
   vec3 shade=mix(vec3(.028,.105,.127),vec3(.287,.061,.031),step(.56,coin));
   wall*=.89+.16*grain.b+.055*grain.r;
   // Street piers, a cold steel sill, two storeys under one cap.
   float support=smoothstep(.434,.434+scaleAA,halfLeaf);
   float baseStep=1.-smoothstep(.044,.057+scaleAA,uv.y);
   float shelf=1.-smoothstep(.02,.032+scaleAA,abs(uv.y-.564));
   float head=1.-smoothstep(.026,.04+scaleAA,abs(uv.y-.948));
   float mid=1.-smoothstep(.075,.078+scaleAA,halfLeaf);
   float arched=1.-step(1.,mod(series,4.));
   float paneY=mix(.193,.21-.45*halfLeaf*halfLeaf,arched);
   float glass=(1.-support)*(1.-smoothstep(paneY,paneY+scaleAA,abs(lintel)));
   float signboard=smoothstep(.44,.458+scaleAA,uv.y)*(1.-smoothstep(.54,.553+scaleAA,uv.y))*(1.-support);
   vec3 enamel=mix(wall,shade*(.89+.19*grain.r),signboard);
   enamel=mix(enamel,sandstone*(.48+.16*grain.r),max(baseStep,support));
   enamel=mix(enamel,mix(copper,sandstone,.38),max(head,shelf));
   // Recess the back wall and the near counter by different amounts.
   // Clip both to the actual opening, including at a grazing angle.
   vec2 rear=uv+.208*slope,front=uv+.074*slope;
   vec2 backD=abs(rear-vec2(.5,.265));
   float inside=(1.-smoothstep(.37,.434,backD.x))*(1.-smoothstep(.17,.205,backD.y));
   float trim=abs(fract(rear.x*9.+coin)-.5);
   float darkRow=1.-smoothstep(.30,.36,trim)*.4;
   float wares=(.18+.57*fract(floor(rear.x*11.)*.378+coin))*(1.-smoothstep(.04,.067,abs(rear.y-.25)));
   float counter=(1.-smoothstep(.176,.184+scaleAA,front.y))*(1.-smoothstep(.31,.37,abs(front.x-.53)));
   vec3 panes=mix(blue,wood,.26)*(.70+.56*inside);
   vec3 lamp=mix(vec3(.40,.81,.9),vec3(1.,.51,.177),step(.18,coin));
   float warm=(.13+.18*coin)*(.36+.64*step(.19,coin));
   vec3 rooms=lamp*inside*warm*mix(1.,darkRow+wares,fine);
   rooms*=1.-.68*counter;
   rooms+=lamp*(1.-smoothstep(.015,.024+scaleAA,length((rear-vec2(.5,.344))*vec2(.65,1.))))*.31*inside*fine;
   float reflectSide=smoothstep(.05,.89,abs(yaw));
   panes+=vec3(.035,.115,.142)*(.13+.68*reflectSide+.24*smoothstep(.07,.4,uv.y));
   float frame=1.-smoothstep(.01,.011+scaleAA,min(abs(halfLeaf-.126),abs(halfLeaf-.31)));
   float latch=(1.-smoothstep(.006,.016+scaleAA,abs(halfLeaf-.037)))*(1.-smoothstep(.03,.044,abs(uv.y-.22)));
   float leaf=max(frame,mid*(1.-smoothstep(.004,.009+scaleAA,halfLeaf)));
   float upper=(1.-smoothstep(.119,.126+scaleAA,abs(uv.y-.757)))*(1.-smoothstep(.318,.35+scaleAA,abs(fract(uv.x*3.)-.5)));
   float curtain=.37+.63*step(.33,fract(floor(uv.x*3.)*.416+coin));
   float mood=smoothstep(.137,.59,coin);
   float sunstripe=1.-smoothstep(.034,.14,abs(uv.x+.28*uv.y-.39-yaw*.39));
   vec3 surface=mix(enamel,panes+.037*sunstripe,glass*(1.-.91*leaf*fine));
   surface=mix(surface,copper*1.95,latch*fine);
   surface=mix(surface,blue+vec3(.036,.069,.09)*reflectSide,upper);
   surface*=1.-.37*(1.-smoothstep(.0,.105,abs(uv.y-.54)));
   // A train disc, a pair of wings or a compass over the door.
   vec2 tab=uv-vec2(.5,.497);
   float mark=abs(length(tab)-.027);
   if(coin<.32)mark=abs(abs(tab.x)+abs(tab.y)-.035);
   if(coin>.68)mark=abs(tab.y-abs(tab.x)*.35+.012)+max(0.,abs(tab.x)-.072);
   float brass=1.-smoothstep(.005,.012+scaleAA,min(mark,abs(tab.y)+max(0.,.10-abs(tab.x))+max(0.,abs(tab.x)-.28)));
   al=mix(al,surface,nearDoor);
   em=mix(em,rooms*glass*(1.-.78*leaf*fine)+lamp*(brass*signboard*.44+upper*curtain*mood*.119),nearDoor);
   gloss=mix(gloss,.17+.48*max(glass,upper),nearDoor);
  }else if(side&&vL.y>uDistrictCell+.02){
   // Every address has a different set of rooms. Lock their occupants to
   // the plan, even after an impact tears a large wall into small pieces.
   float x=abs(vNo.x)>.5?vL.z:vL.x;
   vec2 lot=floor(vL.xz/(12.*uDistrictCell)+.5);
   float house=fract(dot(lot,vec2(.613,.317))+.42);
   float nearRoom=1.-smoothstep(110.,385.,l);
   float district=1.-smoothstep(240.,800.,l);
   vec2 m=vec2(x,vL.y)/uDistrictCell;
   float rows=house>.69?3.:2.;
   vec2 bay=vec2(m.x*(house<.27?2.:3.),m.y*rows);
   vec2 k=floor(bay),p=fract(bay)-.5,q=abs(p);
   float seed=fract(dot(k,vec2(.26131,.4871))+house*.773);
   float lit=fract((seed+.433)*(seed+.639)*7.73);
   float width=.024+min(.14,aa*.17);
   float rail=smoothstep(.29-width,.29+width,q.y);
   float pier=smoothstep(.417-width,.417+width,q.x);
   float pane=(1.-rail)*(1.-pier);
   float beam=1.-smoothstep(.019,.019+width,abs(fract(m.y)-.5));
   float windowLine=1.-smoothstep(.013,.013+width,q.x);
   int material=id&7;
   if(material==1||id==13||id==21){
    // Shaded transom, aluminium outer ribs and a recessed sash. Cool
    // sky and the warm interior move differently as the camera passes.
    float yaw=(abs(vNo.x)>.5?V.z:V.x);
    float lightBand=smoothstep(-.4,.9,.19+vL.y*.0024+V.y*.73);
    float glint=1.-smoothstep(.012,.145,abs(p.x+p.y*.42-yaw*.36-.18));
    vec3 sky=mix(vec3(.023,.06,.105),vec3(.195,.37,.467),lightBand);
    sky=mix(sky,sky.bgr,.39*step(.59,house));
    sky*=.75+.38*seed+.14*glint*nearRoom;
    vec3 steel=mix(vec3(.066,.085,.109),vec3(.29,.216,.132),step(.67,house));
    vec3 edge=mix(.53*steel,steel*(1.04+.4*grain.r),smoothstep(-.34,-.24,p.y));
    float under=1.-smoothstep(.005,.07,abs(p.y+.272));
    vec3 coat=mix(edge,sky,pane*(1.-.29*windowLine*nearRoom));
    coat+=.085*under*nearRoom;
    coat*=1.-(.21*beam+.21*smoothstep(.19,.31,p.y))*nearRoom;
    al=mix(al*.92,coat,district*(id==13?.64:.84));
    gloss=mix(gloss,.58+.3*pane,district);
    float blind=step(.315,seed)*(1.-smoothstep(.06,.135,p.x+.22*yaw));
    float litPane=pane*(1.-.69*blind*nearRoom)*(1.-.55*windowLine*nearRoom);
    vec3 lamp=mix(vec3(.46,.82,.96),vec3(1.,.57,.23),step(.31,seed));
    em=em*(.15+.41*pane)+lamp*litPane*step(.788,lit)*(.24+.25*seed)*district;
   }else if(material==6&&id!=30){
    // Round-headed openings in the sandstone. Behind them the lit rooms
    // share the same address and the stone sill catches a narrow highlight.
    float arch=max(max(q.x-.258,-p.y-.34),length(vec2(p.x,max(0.,p.y-.08)))-.258);
    float hollow=1.-smoothstep(-width,width,arch);
    float lip=1.-smoothstep(.0,.04+width,abs(arch-.052));
    al=mix(al,mix(al*(.94+.38*lip),vec3(.04,.055,.064),hollow*.95),district);
    em+=vec3(.85,.43,.125)*hollow*step(.65,lit)*.53*district;
   }else if(material==3||material==2){
    float lattice=max(windowLine,step(.42,q.y));
    al*=1.-.43*lattice*nearRoom;
    em*=1.-.66*lattice*nearRoom;
    if(material==2)em+=vec3(.99,.41,.083)*pane*step(.84,lit)*.25*district;
   }else if(material==4){
    float flute=smoothstep(.24,.34,q.x)*(1.-smoothstep(.37,.45,q.x));
    al*=1.+(.24*flute-.18*rail)*nearRoom;
   }
  }else if(vNo.y>.9&&vL.y>uDistrictCell+.02){
   // Tiled roof gardens, copper seams and an inlaid light well. The seams
   // fade below one pixel so a fast pan never turns them into a strobe.
   float detail=1.-smoothstep(100.,385.,l);
   vec2 roof=abs(fract(vL.xz/uDistrictCell)-.5);
   float e=max(roof.x,roof.y);
   float lip=1.-smoothstep(.012,.023+aa*.2,abs(e-.396));
   float well=1.-smoothstep(.185,.22+aa*.17,e);
   al*=1.-.18*detail*smoothstep(.42,.49,e);
   al+=vec3(.14,.129,.087)*lip*detail;
   if(id==12||id==5||id==13||id==2||id==4){
    al=mix(al,vec3(.044,.133,.155),well*detail*.68);
    em+=vec3(.064,.102,.122)*well*detail;
   }
  }
 }
 vec2 q=u;float ao=mix(mix(vAo.x,vAo.y,q.x),mix(vAo.z,vAo.w,q.x),q.y);ao=mix(.24,1.,ao*ao*(3.-2.*ao));
 float e=max(abs(u.x-.5),abs(u.y-.5)),bev=smoothstep(.465,.5,e)*near;al*=1.+.35*bev*(ao-.4);
 bool man=vGlow.a>.1&&vGlow.a<.5||vGlow.a>.5;Matter M;M.color=clamp(al,0.,1.);M.rough=man?.35:kind==4.?1.-gloss*.6:1.-min(.96,gloss);M.metal=man?.25:kind==4.?.85:0.;M.clear=0.;M.bump=N-normalize(vNo);M.glow=vec3(0);
 vec3 r=reflect(V,N),c=light(vL,normalize(vNo),V,M);
 for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-vL;float d2=dot(l,l),q2=uLamp[i].w;l*=inversesqrt(max(d2,1e-4));float at=q2/(d2+16.);c+=uLampC[i]*at*(max(dot(N,l),0.)*al+pow(max(dot(r,l),0.),30.)*gloss*.6+al*.06)*mix(.55,1.,ao);}
 c+=em+rim+vGlow.rgb*(vGlow.a>.5?1.:smoothstep(.30,.5,e)*1.2+.12);
 if(vGlow.a>.1&&vGlow.a<.5)c-=vGlow.rgb*smoothstep(.30,.5,e)*.55; // what keeps a fighter clear of the wall behind is in light(), and it is only as much as the eye needs
 if(man){float nv_=clamp(dot(N,-V),0.,1.),sf_=smoothstep(-.25,.75,N.y)*.78+.22*smoothstep(-.2,.8,dot(N,uSun));c+=max(uZen*.85+uHorA*.35,vec3(.16,.22,.30))*pow(1.-nv_,2.4)*sf_*.62*mix(.45,1.,ao);}${SOFT_WALL}
 oC=vec4(c,uFlip>0.?1.:vGlow.a>.1?0.:1.);}
`
// Light you can see through: sparks, trails, beams, smoke, struts.
export const airVS=head+`
layout(location=0)in vec4 aA;layout(location=1)in vec4 aB;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform vec3 uOff,uF;uniform float uPix;out vec2 vU;out vec4 vC;flat out float vK;out vec3 vL;flat out float vS;flat out vec3 vR,vX;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 a=aA.xyz+uOff,b=aB.xyz+uOff,m=(a+b)*.5,ax=b-a;float l=length(ax),w=max(aA.w,length(m)*uPix*.7);vec3 v=normalize(m),r;
 float thin=aA.w/w;if(l<.001){ax=normalize(cross(v,vec3(.3,1.,.2)));}else ax/=l;r=cross(ax,v);float rl=length(r);r=rl>1e-4?r/rl:normalize(cross(v,vec3(0,1,0)));if(l<.001)ax=cross(v,r);
 float thins=aB.w>=8.&&aB.w<8.5?1.-2.*(aB.w-8.):1.,opens=aB.w>7.5&&aB.w<8.?1.-2.*(8.-aB.w):1.; // a solid beam may be thinner at its far end (8 to 8.5), or at its near end, where a hand makes it (7.5 to 8)
 vec3 p=(q.y<0.?a:b)+r*q.x*w*(q.y<0.?opens:thins)+ax*q.y*w*(q.y<0.?opens:thins);vR=r;vX=ax;vU=vec2(q.x,q.y*(l*.5+w)/w);vS=l*.5/w;vC=vec4(aC.rgb,aC.a)*min(1.,thin);vK=aB.w;vC.a=vK>7.5?aC.a*min(1.,thin):aC.a;vL=p-uOff;gl_Position=uVP*vec4(p,1.);}
`
export const airFS=head+`in vec2 vU;in vec4 vC;flat in float vK;flat in float vS;in vec3 vL;flat in vec3 vR,vX;out vec4 oC;uniform sampler2D uNoise;uniform float uT;uniform vec3 uOff,uSun,uSunCol,uZen,uGnd;
// Rule: what a trail or a streak of air shows, one place on the glass sees for a while. A trail is one band from end to end, with no brighter bead at every joint. A streak swells and sinks along its length.
// Reading: neither is drawn right at the lens. There a line as wide as a hand would be a bar across the picture, there and gone.
void main(){float y=max(0.,abs(vU.y)-vS),r=length(vec2(vU.x,y));if(r>1.)discard;
 // Steam and dust. Rule: a ball that hides what is behind it by what it holds, lit by this world's own sun on one side and by its sky on the other. Mass: the grain that eats its edge.
 // Its colour is the light somebody else lays on it, a beam that is still near.
 if(vK>9.5){float k=fract(vK)*7.3,n=texture(uNoise,vU*.13+vec2(k,k*1.7)+uT*.012).r,m=texture(uNoise,vU*.31-vec2(k*2.1,k)).g,d=r+(n-.5)*.8+(m-.5)*.35,a=smoothstep(1.,.2,d)*vC.a*smoothstep(4.,20.,length(vL+uOff));if(a<.004)discard;
  vec3 N=normalize(vR*(vU.x+(m-.5)*.9)+vX*(vU.y+(n-.5)*.9)-normalize(vL+uOff)*sqrt(max(.05,1.-r*r)));float sun=clamp(dot(N,uSun)*.6+.42,0.,1.);
  vec3 c=(uSunCol*sun*.34+uZen*(.75+.45*N.y)+uGnd*.25)*(.62+.38*n)+vC.rgb*(.5+.5*n);oC=vec4(c*a,a);return;}
 // A saber. Rule: one clean line, white where it is hottest and its own colour round that, with a round end. No grain and no skin, so nothing on it can be read as metal.
 if(vK>8.5){float a=(1.-smoothstep(.80,1.,r))*vC.a*smoothstep(3.,14.,length(vL+uOff)),top=max(vC.r,max(vC.g,vC.b)),white=smoothstep(.74,.30,r);vec3 c=mix(vC.rgb*(1.05-.35*r),vec3(top)*1.7,white);oC=vec4(c*a,a);return;}
 // A solid beam. Rule: it is a round bar of light, so it hides what is behind it: hottest down the middle, its own colour in the body, a thin bright skin. Nowhere is it darker than its own light, or by day it is a dark pipe. Mass: two layers of grain that run along it.
 // Pieces of one beam share their light across, not along, so a joint shows no bead. The grain is laid along the way it goes, so it runs from the hands outward, on from piece to piece.
 if(vK>7.5){float x=vS<.001?r:abs(vU.x),g=dot(vL,vX),n=texture(uNoise,vec2(g*.035-uT*2.,vU.x*.22+uT*.5)).r,m=texture(uNoise,vec2(g*.09-uT*4.,vU.x*.45)).r,a=(1.-smoothstep(.90,1.,r+(n-.5)*.10))*vC.a*smoothstep(3.,14.,length(vL+uOff)),round_=sqrt(max(0.,1.-x*x)),top=max(vC.r,max(vC.g,vC.b));
  vec3 c=vC.rgb*(.70+.45*round_+.25*smoothstep(.72,.92,x))*(.84+.32*n)+mix(vC.rgb,vec3(top),.70)*smoothstep(.46,.12,x+(m-.5)*.26)*1.15;oC=vec4(c*a,a*.97);return;}
 if(vK>4.5){if(vK<6.5&&y>0.)discard;float x=abs(vU.x),s=vU.y/(vS+1.),k=vK<5.5?(1.-x)*(1.-x):sqrt(max(0.,1.-x*x))*.55+pow(max(0.,1.-x),6.)*1.4;oC=vec4(vC.rgb*k*(vK>6.5?(1.-s*s)*(1.-s*s):1.)*smoothstep(3.,14.,length(vL+uOff)),0.);return;}
 if(vK<.5){float k=1.-r;oC=vec4(vC.rgb*k*k,0.);} // soft light
 else if(vK<1.5){float n=texture(uNoise,vec2(vU.y*.06-uT*3.,vU.x*.2+uT)).r,k=smoothstep(1.,.1,r+(n-.5)*.7);oC=vec4(vC.rgb*(k*.7+smoothstep(.34,.12,r)*3.),0.);} // a beam
 else if(vK<2.5){float n=texture(uNoise,vU*.16+vC.a*7.3+uT*.02).r,a=smoothstep(1.,.15,r+(n-.5)*1.1)*vC.a*smoothstep(3.5,16.,length(vL+uOff));if(a<.004)discard;oC=vec4(vC.rgb*a*(.65+.5*n),a);} // smoke
 else if(vK<3.5){float k=smoothstep(1.,.82,r)*smoothstep(.62,.95,r);oC=vec4(vC.rgb*k,0.);} // a ring
 else{float k=sqrt(max(0.,1.-vU.x*vU.x));oC=vec4(vC.rgb*(k*.55+pow(max(0.,1.-abs(vU.x)),6.)*1.4)*smoothstep(1.,.96,r),0.);} // a strut
}
`
export const shellVS=head+`uniform mat4 uVP;uniform vec3 uOff,uAt,uAxis;uniform float uSize,uCone;out vec3 vP,vN;out float vH;
const float P=3.14159265;
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 g=ivec2(c%36,c/36)+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);float a=float(g.x)/36.*2.*P,b=float(g.y)/18.;vec3 p,n;
 if(uCone>0.){vec3 z=normalize(uAxis),x=normalize(cross(z,vec3(.31,.9,.2))),y=cross(z,x),o=x*cos(a)+y*sin(a);p=uAt-z*b*uSize+o*b*uSize*tan(uCone);n=normalize(o*cos(uCone)+z*sin(uCone));}
 else{float t=b*P;n=vec3(sin(t)*cos(a),cos(t),sin(t)*sin(a));p=uAt+n*uSize;}
 vP=p+uOff;vN=n;vH=b;gl_Position=uVP*vec4(vP,1.);}`
export const shellFS=head+`in vec3 vP,vN;in float vH;out vec4 oC;uniform vec4 uCol;uniform float uCone;void main(){float f=max(0.,1.-abs(dot(normalize(vN),normalize(vP))));float k=uCone>0.?pow(max(f,0.),1.5)*(1.-vH)*(.4+.6*sin(vH*60.)*sin(vH*60.)):pow(max(f,0.),5.)+.03*f;oC=vec4(uCol.rgb*k*uCol.a,0.);}`

// Where two beams meet (sheet.mjs).
export const sheetVS=head+sheetGLSL+`uniform mat4 uVP;uniform vec3 uOff,uAt,uAxis;uniform vec4 uSheet;uniform float uFold;out vec3 vP,vN;out vec3 vS;out float vThin;
const float P=3.14159265;
// uSheet: lean, half width of the beams, how far it reaches, how much of it is there. The rings lie closer near the middle, where it bends.
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 g=ivec2(c%72,c/72)+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);float a=float(g.x)/72.*2.*P,b=float(g.y)/24.,s=b*b*uSheet.z;
 vec3 z=normalize(uAxis),x=normalize(cross(z,abs(z.y)<.9?vec3(0,1,0):vec3(1,0,0))),y=cross(z,x),o=x*cos(a)+y*sin(a);vec2 w=sheetWay(uSheet.x,uSheet.y,uSheet.z,uFold,s),e=sheetWay(uSheet.x,uSheet.y,uSheet.z,uFold,s+.05)-w;
 vec3 p=uAt+z*w.x+o*w.y;vN=normalize(o*e.x-z*e.y);vThin=uSheet.y/max(uSheet.y,w.y);vS=vec3(a,s,b);vP=p+uOff;gl_Position=uVP*vec4(vP,1.);}`
export const sheetFS=head+`in vec3 vP,vN;in vec3 vS;in float vThin;out vec4 oC;uniform vec4 uSheet;uniform vec3 uOne,uTwo;uniform float uT;uniform sampler2D uNoise;
// Rule: brightness is the law's rim(), and a thin sheet seen along its edge has more light in the way. The face toward the first fighter is theirs, the other one is the other's.
// Reading: an eye takes a tenth of the light for a third as bright, so the picture shows the root of it, and it covers some of what is behind it. By day it would be gone otherwise.
// Mass: two layers of streaks that run outward with the light.
void main(){vec3 v=normalize(vP),n=normalize(vN);float side=dot(n,v),edge=min(2.4,.55/max(.17,abs(side))),a=vS.x/6.2831853,far=vS.y;
 float p=texture(uNoise,vec2(a*3.,far*.006-uT*.30)).r,q=texture(uNoise,vec2(a*9.,far*.012-uT*.55)).g,streak=smoothstep(.34,.80,p)*.8+smoothstep(.45,.9,q)*.7+.22;
 float open=smoothstep(1.,.90,vS.z),front=smoothstep(.80,.97,vS.z)*open,k=1.5*sqrt(vThin)*edge*(streak*open+front*1.4)*uSheet.w*smoothstep(3.,12.,length(vP));k=1.5*(1.-exp(-k/1.5)); // it has a brightest: two faces and a rim in line are still one sheet
 vec3 c=mix(mix(uOne,uTwo,smoothstep(-.12,.12,side)),vec3(max(uOne.r,max(uOne.g,uOne.b))),.55*vThin*vThin);oC=vec4(c*k,min(.72,k*.5));}`

// What rushes past the lens (passing.mjs).
export const longFS=long_(head+LENS),passFS=pass_(head+LENS)
export const downFS=head+LENS+`in vec2 vN;out vec4 oC;uniform sampler2D uTex;uniform vec2 uPx;uniform float uCut;
vec3 s(vec2 o){return daylightReal(texture(uTex,vN*.5+.5+o*uPx).rgb,60.);} // one bad pixel would spread through the whole glow, and one far below nothing burns a soft black hole in it
void main(){vec3 c=s(vec2(0))*.25+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125+(s(vec2(2,0))+s(vec2(-2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625;
 if(uCut>0.){float pk_=max(c.r,max(c.g,c.b))*uCut;if(pk_>2.2){float ex_=pk_-2.2;c*=(2.2+1.4*ex_/(ex_+1.4))/pk_;}c=daylightFlare(c,uCut);} // leaves daylight <= 2.2 untouched; soft hue-preserving knee above
 oC=vec4(c,1.);}`
export const upFS=head+`in vec2 vN;out vec4 oC;uniform sampler2D uTex;uniform vec2 uPx;uniform float uAmt;void main(){vec2 u=vN*.5+.5;vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(uTex,u+vec2(x,y)*uPx*1.3).rgb*float((2-abs(x))*(2-abs(y)));oC=vec4(c/16.*uAmt,1.);}`

export const lastFS=head+LENS+lightResponse+`in vec2 vN;out vec4 oC;uniform sampler2D uTex,uDepth,uBloom,uNoise;uniform mat4 uWas;uniform vec3 uF,uR,uU,uMove,uGo;uniform float uSpread;uniform vec2 uRes,uScale;
uniform float uN,uBeta,uBlur,uT,uKick,uDim,uExpo,uPassage;uniform vec4 uKeepAt[2];uniform vec4 uWell[2];uniform float uWellR[2],uHold[2],uDark[2];uniform vec2 uLean[2],uSpin[2];
// How far what holds on to the ground gives way to a well of weight m, r metres off: the pull over how stiff a town is, and never more than its hands are long.
float gives(float m,float r){float a=12.*pow(max(m,.001),.33333),q=r*r+a*a,g=3e5*m*r/(q*sqrt(q));return min(.42*r,6.*g/(g+140.));}uniform vec4 uDoor;uniform vec3 uAir;
uniform vec4 uDust[2];uniform vec2 uDustUp[2];uniform vec3 uDustC,uSun;
${lensGLSL}${glsl}

// Where on the glass this is, in its own pixels.
vec2 place(){return (vN*.5+.5)*uRes;}

// The rules before the light arrives: a drawing on slate. Straight lines in the
// world stay straight in 1/distance, so only edges and corners leave a mark.
float near(vec2 p){return 1.-texture(uDepth,p).r;}
float tone(vec2 p){return log2(dot(texture(uTex,p).rgb,vec3(.25,.65,.10))*uExpo+.015);}
vec3 chalk(vec2 uv,float asp,float reach,vec3 lit){
 float redraw=floor(uT*6.);vec2 px=1./uRes,o=px*max(1.,uRes.y/760.);
 vec2 p=uv+(texture(uNoise,uv*vec2(asp,1.)*1.3+redraw*.371).rg-.5)*o*3.2;
 float w=near(p),e=(abs(near(p+vec2(o.x,0))+near(p-vec2(o.x,0))-2.*w)+abs(near(p+vec2(0,o.y))+near(p-vec2(0,o.y))-2.*w))/max(w,2e-7),thr=.0022+6e-7/max(w,2e-7);
 float line=smoothstep(thr,thr*3.2,e),l=tone(p),e2=abs(tone(p+vec2(o.x,0))-tone(p-vec2(o.x,0)))+abs(tone(p+vec2(0,o.y))-tone(p-vec2(0,o.y)));
 line=max(line,.62*smoothstep(.45,1.5,e2));
 vec2 g=place()/max(1.,uRes.y/760.);float grain=texture(uNoise,g/173.).b*.6+texture(uNoise,g/61.+.4).g*.4;
 float light_=smoothstep(-2.6,1.6,l),stroke=.5+.5*sin((g.x+g.y*.82)*.62+texture(uNoise,g/420.).r*9.),hatch=smoothstep(1.-light_*.9,1.25-light_*.55,stroke)*light_;
 line*=smoothstep(.16,.46,grain+line*.24);hatch*=smoothstep(.34,.70,grain)*.34;
 vec2 b=min(vN*.5+.5,.5-vN*.5);float edge=smoothstep(0.,.07,min(b.x*asp,b.y)),drawn=1.-smoothstep(uDoor.y*.7,uDoor.y,reach);
 vec3 hue=lit/max(max(lit.r,max(lit.g,lit.b)),.02),pastel=mix(vec3(.95,.92,.86),hue*.98+.02,.42);
 return vec3(.1412,.1059,.1216)*(1.+(grain-.5)*.22*edge)+pastel*(line*.86+hatch)*edge*drawn;
}
// Whoever stands before a well is not hidden by it: how much of the picture here is them. w is how far off one has to stand to be hidden (clearing.mjs fronts), less than nothing for a well that was thrown.
float holder(vec2 n,float w){vec2 q=(n*.5+.5)*uScale;return w>0.&&uN/max(1.-texture(uDepth,q).r,1e-7)<w?1.-texture(uTex,q).a:0.;}
// Twelve places round n, near and far: how much of what is there is the holder. All of it as soon as n itself is.
float beside(vec2 n,float w,float wide,float asp){float s=holder(n,w)*12.;for(int k=0;k<12;k++){float a=float(k)*2.39996;s+=holder(n+vec2(cos(a)/asp,sin(a))*wide*sqrt((float(k)+1.)/12.),w);}return smoothstep(0.,1.,min(1.,s*.25));}
vec2 round_(vec2 a,vec2 b,float w){if(holder(b,w)<.05)return b;float in_=1.,out_=0.;for(int j=1;j<8;j++){float q=1.-float(j)*.125;if(holder(mix(a,b,q),w)<.05){out_=q;break;}in_=q;}for(int j=0;j<6;j++){float q=(in_+out_)*.5;if(holder(mix(a,b,q),w)<.05)out_=q;else in_=q;}return mix(a,b,max(0.,out_-.012/max(length(b-a),.012)));}
// Where on a column of dust one looks, in its own widths: round it and up it. Going round it once is a whole number of pictures, so there is no seam.
vec2 cloud(vec4 q,vec3 way,vec3 off){float flat_=max(length(way.xz),1e-3);vec2 s=way.xz/flat_;vec3 p=way/flat_*max(dot(q.xz,s),q.w*.7)-q.xyz+off;return vec2(dot(p.xz,vec2(-s.y,s.x))/q.w*.3+atan(q.z,q.x)*.31831,p.y/q.w*.3-uT*.012);}
float puff(vec2 p){return textureLod(uNoise,p,0.).r*.68+textureLod(uNoise,p*2.+vec2(.37,.11)+uT*.004,0.).r*.32;}
void main(){
 vec2 n=vN;vec3 dark=vec3(1.);float asp=uRes.x/uRes.y,past=0.;vec2 own=vec2(0.),lid=vec2(1.);
 for(int i=0;i<2;i++)if(uWellR[i]>0.){own[i]=holder(vN,abs(uWell[i].w));if(own[i]>0.){float K0=uDark[i]>0.?uDark[i]:.66;lid[i]=mix(smoothstep(uWellR[i]*K0*.94,uWellR[i]*K0*1.06,length((vN-uWell[i].xy)*vec2(asp,1.))),1.,own[i]);continue;}
  vec2 e=(n-uWell[i].xy)*vec2(asp,1.);float r=length(e),R=uWellR[i],K=uDark[i]>0.?uDark[i]:.66,s=r-r*R*R/(r*r+R*R*(uDark[i]>0.?.02:.12))*smoothstep(R*9.,R*2.,r);lid[i]=smoothstep(R*K*.94,R*K*1.06,r);
  // Light that comes round them brings the world, never a second one of them. Rule: nothing is looked up nearer to them than an oval a little wider than they are: there the picture turns over, smoothly, and runs outward again.
  // The oval never asks about hair, pleats or scales, so none of them can tear the world, and none of them makes it flicker when it moves.
  e/=max(r,1e-5);if(uHold[i]>0.){float oval=uHold[i]/length(e/vec2(.85,1.25))*smoothstep(0.,1.,R/uHold[i]),q=abs(s);s=max(q,oval+.5*q);}
  n=uWell[i].xy+e*s/vec2(asp,1.);
  if(uDark[i]>0.)n=round_(vN,n,abs(uWell[i].w));
  // What reaches out of the oval, a blade or a wing, is not shown twice either: there the light goes straight on, and the change is soft.
  if(uHold[i]>0.&&s<uHold[i]*3.5)past=max(past,beside(n,uWell[i].w,uHold[i]*.16,asp));}
 if(uLean[0].y+uLean[1].y>0.&&holder(n,1e9)<.05){float z0=uN/max(1.-texture(uDepth,(n*.5+.5)*uScale).r,1e-7);if(z0<600.){vec3 p0=(uF+uR*n.x+uU*n.y)*z0,p1=p0;
  for(int i=0;i<2;i++)if(uLean[i].y>0.){vec3 to=(uF+uR*uWell[i].x+uU*uWell[i].y)*uLean[i].x-p0;float r=length(to);p1-=to/max(r,.01)*gives(uLean[i].y,r);}
  float z1=dot(p1,uF);if(z1>.5){vec2 n1=vec2(dot(p1,uR)/dot(uR,uR),dot(p1,uU)/dot(uU,uU))/z1,e1=1.-smoothstep(.9,1.,abs(n1));float z2=uN/max(1.-texture(uDepth,(n1*.5+.5)*uScale).r,1e-7);n1=round_(n,n1,z0*.9);z2=uN/max(1.-texture(uDepth,(n1*.5+.5)*uScale).r,1e-7);n=mix(n,n1,e1.x*e1.y*smoothstep(.45,.75,z2/z0));}}}
 vec2 uv=n*.5+.5;float z=texture(uDepth,uv*uScale).r,keep=texture(uTex,uv*uScale).a;if(uBeta>.02&&keep>.45){float gInv_=sqrt(max(.08,1.-uBeta*uBeta)),flatK_=smoothstep(.04,.85,uBeta)*(1.-gInv_)*.34;vec2 goS_=vec2(dot(uGo,normalize(uR)),dot(uGo,normalize(uU)));float gsL_=length(goS_);if(gsL_>.05){vec2 ax_=goS_/gsL_,nF_=n+ax_*dot(n,ax_)*flatK_;float edge_=1.-smoothstep(.9,1.,max(abs(nF_.x),abs(nF_.y)));uv=mix(uv,clamp(nF_*.5+.5,.001,.999),min(1.,flatK_*8.)*smoothstep(.45,.9,keep)*edge_);}}
 vec3 d=uF+uR*n.x+uU*n.y;float far=uN/max(1.-z,1e-7);vec3 p=d*min(far,9e6);vec4 q=uWas*vec4(p+uMove,1.);vec2 was=q.w>0.?q.xy/q.w:n;
 vec2 vel=(n-was)*.5*uBlur;float L=length(vel*vec2(asp,1.));vel*=min(1.,.075/max(L,1e-5));vel*=smoothstep(.0,.6,keep)*sightNear(far);
 // Who flies along with the eye does not move in it, whatever they are made of: only the world behind them smears.
 for(int i=0;i<2;i++)if(uKeepAt[i].w>0.)vel*=smoothstep(uKeepAt[i].w*.62,uKeepAt[i].w,length(p-uKeepAt[i].xyz));float folk=(1.-smoothstep(.0,.6,keep))*uSight.w;
 vel+=(vN*.5)*uKick*.05*dot(vN,vN)*(1.-uSight.x)*(1.-folk);
 // With the shutter closed all nine taps address the identical texel.
 vec3 c=vec3(0.);
 if(uBlur==0. && uKick==0.){c=daylightReal(texture(uTex,clamp(uv,.001,.999)*uScale).rgb,40.);}
 else{
 float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float w=0.;
 for(int i=0;i<9;i++){float k=(float(i)+jit)/9.-.5;vec4 s=texture(uTex,clamp(uv+vel*k,.001,.999)*uScale);float a=i==4?1.:mix(.15,1.,s.a);c+=daylightReal(s.rgb,40.)*a;w+=a;}c/=w;
 }
 if(past>0.)c=mix(c,daylightReal(texture(uTex,(vN*.5+.5)*uScale).rgb,40.),past);
 if(uKick>.01){vec2 o=vN*dot(vN,vN)*uKick*.0022*(1.-uSight.y)*(1.-folk);c.r=mix(c.r,daylightReal(texture(uTex,clamp(uv+o,.001,.999)*uScale).rgb,40.).r,.5);c.b=mix(c.b,daylightReal(texture(uTex,clamp(uv-o,.001,.999)*uScale).rgb,40.).b,.5);}
 if(uSight.w>0.){vec2 at_=uv*uScale;if(folk>0.)c=sightBody(c,at_,folk);if(uSight.z>0.&&past<=0.)c=sightEdge(c,at_,uSight.z);}
 // Something solid and far keeps its shape in front of the star: there the glare is held under what the film can show.
 vec3 veil=texture(uBloom,uv).rgb*uSpread;float rawVL_=daylightBright(veil)*uExpo;veil*=mix(1.,.35,folk);float vL_=daylightBright(veil)*uExpo,cap_=mix(1.25,.42,folk)*(1.-.35*step(far,2e5)*(1.-folk));if(vL_>.12){float ex_=vL_-.12;veil*=(.12+cap_*ex_/(cap_+ex_))/vL_;}c=daylightGlare(c,veil/(1.+smoothstep(90.,260.,far)*step(far,2e5)*3.*uExpo*dot(veil,vec3(.25,.65,.10))));
 // Dust that someone's light keeps in the air (presence.mjs). Rule: how much light comes through. Reading: what is lost is lent the colour of dust, brighter toward the star.
 for(int i=0;i<2;i++)if(uDust[i].w>0.){vec3 way=normalize(d);float thru=mix(1.,presence_dust(uDust[i],uDustUp[i],vec3(0.),way,min(far*length(d),9e6)),smoothstep(3.5,18.,max(0.,length(uDust[i].xyz)-uDust[i].w)));if(thru<.996){
  // Mass: it hangs in lumps, slowly climbing, and a lump is darker on the side away from the sun. There is as much of it as before, only not the same everywhere.
  vec2 a=cloud(uDust[i],way,vec3(0.)),b=cloud(uDust[i],way,uSun*.16*uDust[i].w);float n1=puff(a),lump=.3+1.4*n1;c=mix(uDustC*(.55+.45*pow(max(0.,dot(way,uSun)),2.))*clamp(1.+1.5*(n1-puff(b)),.6,1.4),c,pow(pow(thru,lump),1.-.6*folk));}}
 if(uBeta>.02){float D=sqrt(max(.08,1.-uBeta*uBeta))/max(1e-3,1.-dot(normalize(d),uGo)*uBeta),k=clamp(log(D)*1.5,-1.1,1.1);c*=mix(exp(k*vec3(-.62,.02,.74))*mix(1.,D,.35),vec3(1.),.7*folk);}
 c*=dark*lid.x*lid.y;
 for(int i=0;i<2;i++)if(uWellR[i]>0.){vec2 e=(vN-uWell[i].xy)*vec2(asp,1.);float r=length(e),R=uWellR[i],a=atan(e.y,e.x),f=texture(uNoise,vec2(a*.3183+uT*.05,r/R*.4-uT*.03)).r,w1=(r-R*.76)/(R*.07),w2=(r-R*1.25)/(R*.42);
  // Inside it is dark and not flat: what falls in is still seen for a while, wound up round the middle and fainter the deeper it is. It turns slowly, so nothing in it beats.
  float q=r/R,deep=log(q+.02),arm=smoothstep(.44,.78,texture(uNoise,vec2(a*.3183+deep*1.1-uT*.05,deep*.35+uT*.04)).r)*smoothstep(.14,.62,q)*(1.-smoothstep(.64,.74,q));
  // A real one: nothing glows but the light that went round. At the edge of the dark it is one thin ring, and where the picture turns over it comes from everywhere at once and is brighter.
  if(uDark[i]>0.){float K=uDark[i],e1=(r/R-K)/(K*.065+.004),e2=(r/R-1.)/.10,tilt=length(uSpin[i]),dop=1.+tilt*(.5+.5*(tilt>1e-4?dot(r>1e-5?e/r:vec2(1.,0.),uSpin[i]/tilt):0.)),front=(1.-own[i])*(abs(uWell[1-i].w)<abs(uWell[i].w)?lid[1-i]:1.)*min(1.,uWell[i].z);c*=1.+.55*exp(-e2*e2)*front;c+=front*vec3(1.,.84,.62)*exp(-e1*e1)*(1.25+.45*f)*dop*smoothstep(.02,.05,K);continue;}
  // A well that stands behind another one does not shine through its dark.
  c+=(1.-own[i])*(abs(uWell[1-i].w)<abs(uWell[i].w)?lid[1-i]:1.)*uWell[i].z*(vec3(1.,.72,.42)*exp(-w1*w1)*3.+vec3(.62,.36,1.)*exp(-w2*w2)*f*1.2+mix(vec3(.50,.30,1.),vec3(1.,.60,.34),smoothstep(.36,.64,q))*arm*.9);}
 if(far<=2e5){float cL_=daylightBright(c)*uExpo,kn_=mix(1.05,.72,folk),blW_=max(smoothstep(.18,.45,rawVL_),smoothstep(1.85,2.60,cL_));if(cL_>kn_&&blW_>0.){float cw_=0.;if(uSight.w>0.){vec3 ar_=sightTex(uAired,uv*uScale);float adL_=daylightBright(max(c-ar_,vec3(0.)))*uExpo;cw_=smoothstep(1.0,1.65,adL_)*smoothstep(.50,.72,adL_/max(cL_,1e-4));}else cw_=smoothstep(1.45,1.95,cL_);float mx_=blW_*(1.-cw_);if(mx_>0.){float rl_=mix(1.35,2.10,folk),kp_=kn_+(cL_-kn_)/(1.+(cL_-kn_)*rl_);c*=mix(1.,kp_/cL_,mx_);}}}
 c=sightHeld(c,folk);c=daylightFilm(c*uDim,uExpo);
 c*=1.-.20*pow(length(vN*vec2(.72,.78)),3.);c=daylightGrain(c,ivec2(gl_FragCoord.xy),int(uT*24.),uExpo);
 if(uDoor.w>0.){
  // How far this light had to come. Open sky is as deep as the air is.
  float reach=far*length(d),up=normalize(d).y,o=uAir.x+uAir.z,q=o*up,sky=uAir.z<uAir.y?-q+sqrt(max(q*q+(uAir.y-uAir.z)*(2.*uAir.x+uAir.z+uAir.y),0.)):9000.;
  if(reach>2e5)reach=sky;
  float rough=texture(uNoise,place()/uRes.y*3.1).r-.5,wide=1.2+uDoor.x*.07,gap=uDoor.x-reach*(1.+rough*.10),k=smoothstep(-wide,wide,gap);
  vec3 real=c*(1.+1.1*exp(-max(gap,0.)/(wide*5.))*step(.001,uDoor.x)*step(uDoor.x,1e5)),drawing=k<.999||uDoor.z>0.?chalk(uv,asp,reach,c):c;
  float rim=exp(-gap*gap/(wide*wide*.9))*smoothstep(0.,14.,uDoor.x)*(.55+.9*texture(uNoise,place()/uRes.y*9.+uT*.6).g);
  c=mix(mix(drawing,min(real,1.),k)+vec3(1.,.86,.60)*rim*.62,drawing,uDoor.z);
  // One ring of light runs out through the lit streets while the pin is held, and has thinned to nothing before it reaches the open sky.
  float ride=uDoor.w-1.,o2=(ride-reach)/(3.4+ride*.05);c+=vec3(1.,.86,.60)*exp(-o2*o2)*smoothstep(0.,14.,ride)*(1.-smoothstep(200.,900.,ride))*(.26+.36*texture(uNoise,place()/uRes.y*9.+uT*.6).g);
 }
 if(uPassage>0.&&uPassage<1.){
  // The air streams away from the vanishing point. Wide, slow bands
  // hide the beating of roofs as the horizon sweeps behind them.
  float rise=smoothstep(.0,.19,uPassage)*(1.-smoothstep(.79,1.,uPassage));
  vec2 p=vN*vec2(1.78,1.),drift=vec2(.01,-.045)*uPassage;
  float r=length(p),wedge=smoothstep(.06,.96,r);
  vec2 path=p/(.28+r)*(1.-.19*uPassage)+drift;
  float billow=texture(uNoise,.11*path+.51).x;
  float flake=texture(uNoise,.37*path+.19).y;
  vec3 fog=mix(vec3(.085,.165,.29),vec3(.48,.60,.69),clamp(.46+.23*vN.y+.23*(billow-.5)+.09*(flake-.5),0.,1.));
  float through=mix(.74,.89,wedge)*rise;
  c=mix(clamp(c,vec3(0.),vec3(1.)),fog,through);
 }
 oC=exposeDaylight(c);}
`
// A district wears a skin of its own (games/harbor/city-skin.mjs). It stands in the same light as everything else.
export const cityFS=((page)=>{const at="if(was(ci+ni))torn(";if(page.split(at).length!==2)throw Error("Waterfront lost the city foundation");return page.replace(at,"if(uEstuary>.5&&ci.y<0)quay(q,w);else "+at)})(cityPage({head:head+"uniform float uEstuary;",env,matter:MATTER,day:DAY,field:FIELD,wall:WALL}))
export const nearFS=nearPage({head,wall:WALL})
export const shadeVS=shadePage(faceVS),shadeFS=head+'void main(){}'
export const cityVS=faceVS.replace('void main','invariant gl_Position;\nvoid main') // both passes put a wall in exactly the same place
// The same air, worked out in plain numbers, so glass and distance match the sky.
export function airAlong(world,h,dir,sun){
  const R=world.R,H=world.air*.2,ha=H*6,o=[0,R+h,0],b=o[1]*dir[1],cc=(h-ha)*(2*R+h+ha),D=b*b-cc;if(D<=0||cc>0&&b>0)return [0,0,0]
  const under=b*b-h*(2*R+h);let t1=-b+Math.sqrt(D);if(under>0&&b<0)t1=Math.min(t1,h*(2*R+h)/(-b+Math.sqrt(under)))
  const s=Math.sqrt(D),t0=cc>0?cc/(-b+s):0;if(t1<=t0)return [0,0,0]
  const m=dir[0]*sun[0]+dir[1]*sun[1]+dir[2]*sun[2],oL=o[1]*sun[1],g=.74,pR=.0597*(1+m*m),pM=.0796*(1-g*g)/Math.pow((1+g*g-2*g*m),1.5),e=cc>0?1:1.7,S=[0,0,0];let od=0
  for(let k=0;k<9;k++){const u0=Math.pow((k/9),e),u1=Math.pow(((k+1)/9),e),t=t0+(t1-t0)*(u0+u1)*.5,dt=(t1-t0)*(u1-u0),q=h*(2*R+h)+2*b*t+t*t,r=Math.sqrt(R*R+q),hh=q/(R+r),de=Math.exp(-Math.max(hh,0)/H),mu=(oL+t*m)/r,air=H*de/(Math.max(mu,0)+.11),x=Math.min(1,Math.max(0,(mu+hh/R*.5+.18)/.24)),vis=x*x*(3-2*x),mid=od+de*dt*.5
    for(let c=0;c<3;c++){const bR=world.sky[c]*AIR_BLUE,ex=bR+AIR_HAZE;S[c]+=Math.exp(-ex*mid)*de*dt*vis*(Math.exp(-ex*air)*(pR*bR+pM*AIR_HAZE*(1+(world.glow[c]-1)*.35))+bR*.018)}od+=de*dt}
  return S.map(x=>x*SUN)
}
