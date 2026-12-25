// The skin of the dragon on the graphics card. It is given what the law and the pose say and decides nothing.
// Two picture makers use it (view.mjs and weave.mjs, one after the other on the same card). Each calls `paint` at the place in its own picture where grown things stand.
//   mass: the carved body (body.data.mjs), its bones, its worn places.   rule: scales, veins, light through skin, breath, all worked out here for every point.
import * as B from './bones.mjs'
import {LEVELS,BYTES,PRESSED} from './body.data.mjs'
import {EDGE,CURVES} from './pose.mjs'
import {paint as folkPaint} from '../people/body.mjs'
const {min,max,abs,sqrt,sin,cos,PI,hypot,floor,exp,pow,ceil}=Math,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x
const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n'
const PLACE=`uniform mat4 uVP;uniform vec3 uAt;uniform vec2 uJit;uniform float uFlip,uSea;uniform vec4 uCast[3];uniform float uCasting;
vec4 set(vec3 p,out vec3 seen){if(uCasting>.5)return vec4(dot(uCast[0],vec4(p,1.)),dot(uCast[1],vec4(p,1.)),dot(uCast[2],vec4(p,1.)),1.);
 vec3 e=p+uAt;if(uFlip>.5)e.y=2.*uSea-e.y;seen=e;vec4 q=uVP*vec4(e,1.);q.xy+=uJit*q.w;return q;}
`
const BODY_VS=head+PLACE+`layout(location=0)in vec4 aP;layout(location=1)in vec2 aN;layout(location=2)in vec2 aC;layout(location=3)in uvec2 aK;layout(location=4)in uvec4 aB;layout(location=5)in vec4 aW;layout(location=6)in vec4 aF;
uniform sampler2D uRows;uniform float uBreath,uTime;out vec3 vP,vE,vN,vB,vC;out vec4 vF;out vec2 vS;flat out uint vM;
void main(){vec3 p=aP.xyz/2000.,n=vec3(aN,1.-abs(aN.x)-abs(aN.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);n=normalize(n);vB=p;
 float air=exp(-(p.z-1.3)*(p.z-1.3)/2.6)*smoothstep(5.6,4.4,p.y)*step(2.7,p.y)*(aK.y==0u?1.:0.);p+=n*air*uBreath*vec3(.075,.045,.02);
 vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);float sun=0.;for(int k=0;k<4;k++){float w=aW[k];if(w<=0.)continue;int r=int(aB[k]);a+=w*texelFetch(uRows,ivec2(0,r),0);b+=w*texelFetch(uRows,ivec2(1,r),0);c+=w*texelFetch(uRows,ivec2(2,r),0);sun+=w*texelFetch(uRows,ivec2(3,r),0).r;}
 vP=vec3(dot(a,vec4(p,1.)),dot(b,vec4(p,1.)),dot(c,vec4(p,1.)));vN=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));vC=vec3(aP.w/400.,aC);vF=aF;vS=vec2(float(aK.x)/255.,sun);vM=aK.y;gl_Position=set(vP,vE);}`
// The wing skin hangs between its bones: five pieces a wing. u runs from the hand or the arm to the back edge, v from bone to bone.
const SAIL_VS=head+PLACE+`layout(location=0)in vec4 aU;uniform sampler2D uSails;uniform vec3 uUp[2];uniform vec4 uAir;uniform float uTime;out vec3 vP,vE,vN;out vec4 vU;out float vS;
const int N=${EDGE};int side;
vec3 spot(int c,int i){return texelFetch(uSails,ivec2(clamp(i,0,N-1),side*${CURVES}+c),0).xyz;}
vec3 cur(int c,float u){float x=clamp(u,0.,1.)*float(N-1);int i=int(min(floor(x),float(N-2)));float t=x-float(i);vec3 b=spot(c,i),d=spot(c,i+1),a=i>0?spot(c,i-1):b*2.-d,e=i<N-2?spot(c,i+2):d*2.-b;return .5*(2.*b+t*(d-a+t*(2.*a-5.*b+4.*d-e+t*(3.*b-a-3.*d+e))));}
vec3 flat_(int k,float u,float v,out float wide){
 if(k==0){vec3 a=cur(1,v),b=cur(0,v);wide=length(a-b);return mix(a,b,u);}
 if(k<4){float dip=(.10+.05*uAir.x)*sin(3.14159*v)*u*u;float s=u*(1.-dip);vec3 a=cur(1+k,s),b=cur(2+k,s);wide=length(a-b);return mix(a,b,v);}
 float dip=.11*sin(3.14159*v)*u*u;float s=u*(1.-dip);vec3 A=cur(1,1.-v),L=cur(5,s),R=cur(6,s),a0=cur(1,1.),a1=cur(1,0.),b0=cur(5,1.-0.*dip),b1=cur(6,1.),f0=cur(6,0.);wide=length(L-R);
 vec3 E=mix(b0,b1,v);float w=pow(v,3.);return mix(L,R,v)+(mix(A,E,s)-mix(mix(a0,a1,v),E,s))*(1.-w)+(mix(a1,f0,0.)*0.);}
vec3 skin(int k,float u,float v){float wide;vec3 p=flat_(k,u,v,wide);float open=uAir.z,room=sin(3.14159*v)*(k==0?sin(3.14159*u):k<4?smoothstep(0.,.35,u)*(1.-.25*u):sin(3.14159*min(1.,u*.62+.12)));
 float back=k==0?0.:u*u*u,seed=float(k)*1.7+float(side)*.9;
 p+=uUp[side]*(wide*room*uAir.x*.135+back*uAir.y*(.16*sin(v*11.+seed-uTime*15.)+.09*sin(v*23.+seed*3.-uTime*23.+u*5.))*sin(3.14159*v)+(1.-open)*wide*.16*sin(v*3.14159*(k==4?3.:2.))*smoothstep(0.,.3,u));return p;}
void main(){side=int(aU.w);int k=int(aU.z);float u=aU.x,v=aU.y,e=.03,su=u>.5?-1.:1.,sv=v>.5?-1.:1.;vP=skin(k,u,v);vec3 a=(skin(k,u+e*su,v)-vP)*su,b=(skin(k,u,v+e*sv)-vP)*sv;vN=cross(a,b);float l=length(vN);vN=l>1e-7?vN/l:uUp[side];if(dot(vN,uUp[side])<0.)vN=-vN;
 vU=aU;vS=texelFetch(uSails,ivec2(k==0?4:3,side*${CURVES}+(k==0?1:k==4?1:1+k)),0).w;gl_Position=set(vP,vE);}`
const LIGHT=`uniform vec3 uSun,uSunCol,uZen,uHorA,uHorB,uGnd,uCube[6];uniform vec4 uCastS[3];uniform sampler2DShadow uShade;uniform float uShadeOn,uTurn,uFlip,uFar;
const float PI=3.14159265;
vec3 sky(vec3 d){float w=dot(d.xz,uSun.xz)/(max(length(d.xz),1e-4)*max(length(uSun.xz),1e-4))*.5+.5,h=pow(clamp(d.y,0.,1.),.42),g=clamp(-d.y/.16,0.,1.);g=g*g*(3.-2.*g)*.85;float e=max(0.,dot(d,uSun));e*=e;e*=e;float q=e*e;e=q*q*q*e*.10;return mix(mix(mix(uHorB,uHorA,w*w),uZen,h),uGnd,g)+uSunCol*e;}
vec3 round_(vec3 n){return uCube[n.x<0.?1:0]*n.x*n.x+uCube[n.y<0.?3:2]*n.y*n.y+uCube[n.z<0.?5:4]*n.z*n.z;}
float own(vec3 p,vec3 n,float off){if(uShadeOn<.5)return 1.;vec3 q=vec3(dot(uCastS[0],vec4(p+n*off,1.)),dot(uCastS[1],vec4(p+n*off,1.)),dot(uCastS[2],vec4(p+n*off,1.)))*.5+.5;q.z-=.0016;if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.;
 float t=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+uTurn)*6.2831853,s=0.;mat2 m=mat2(cos(t),sin(t),-sin(t),cos(t));s+=texture(uShade,vec3(q.xy+m*vec2(.35,.1)*.0016,q.z));s+=texture(uShade,vec3(q.xy+m*vec2(-.5,.55)*.0016,q.z));s+=texture(uShade,vec3(q.xy+m*vec2(.25,-.95)*.0016,q.z));s+=texture(uShade,vec3(q.xy+m*vec2(-.85,-.4)*.0016,q.z));return s*.25;}
float ggx(float a,float nh,float lh){a*=a;float e=nh*nh*(a*a-1.)+1.;return min(24.,a*a/(e*e)*.25/(lh*lh));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));vec4 a=fract(sin(n+vec4(0.,1.,57.,58.))*43758.5453),b=fract(sin(n+113.+vec4(0.,1.,57.,58.))*43758.5453);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
vec4 done(vec3 c,float far){return vec4(clamp(mix(vec3(0.),c,vec3(greaterThan(c,vec3(0.)))),0.,6e4),uFlip>.5?1.:uFar*smoothstep(70.,260.,far));}
`
const BODY_FS=head+LIGHT+`in vec3 vP,vE,vN,vB,vC;in vec4 vF;in vec2 vS;flat in uint vM;out vec4 oC;uniform vec3 uGaze,uRim;uniform float uOn[12],uThroat,uTime;uniform vec3 uLamp[6];
// One scale lies over the next, like tiles: the one nearer the head on top. x across, y toward the tail, one wide and half as far apart.
// gives: x,y the slope, z how deep in the gap, w how near its free edge; and the middle of the scale it belongs to
vec4 scale(vec2 p,out vec2 mid){float j0=ceil((p.y-.66)/.5);vec4 r=vec4(0.,0.,1.,0.);mid=p;float gap=1.;
 for(int k=0;k<4;k++){float j=j0+float(k);vec2 c=vec2(floor(p.x+.5-.5*mod(j,2.))+.5*mod(j,2.),j*.5),d=(p-c)/.62;float a=length(vec2(d.x*1.02,d.y))+.20*abs(d.x)*step(0.,d.y);
  if(a<1.){mid=c;float edge=smoothstep(.72,1.,a);r=vec4(-d.x*.62-sign(d.x)*.22*exp(-abs(d.x)*9.)*step(d.y,.55),-.55*d.y+.30-edge*1.6*max(d.y,0.),gap,edge*smoothstep(-.1,.5,d.y));return r;}
  gap=min(gap,smoothstep(0.,.30,a-1.));}
 return r;}
// Where the skin moves most, on the face, the lips and round the joints, there are small round grains instead of tiles.
vec4 grains(vec3 p){vec3 i=floor(p-.5);float a=9.,b=9.;vec3 m=vec3(0.);for(int k=0;k<8;k++){vec3 c=i+vec3(k&1,(k>>1)&1,k>>2),h=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453),q=c+.22+.56*h-p;float d=dot(q,q);if(d<a){b=a;a=d;m=q;}else b=min(b,d);}return vec4(m,smoothstep(.02,.30,sqrt(b)-sqrt(a)));}
void main(){vec3 e=vE;if(uFlip>.5)e.y=-e.y;float far=length(vE);vec3 v=normalize(e),n=normalize(vN),g=n;if(dot(n,v)>0.&&vM==4u)n=g=-n;
 float sure=vS.x,ao=vF.x*vF.x,wear=vF.y,red=vF.z,ink=vF.w,sun=vS.y;vec3 al,glow=vec3(0.),thin=vec3(0.);float ro=.5,f0=.045,coat=0.,pearl=0.,cav=1.,soft=0.;
 if(vM==0u){
  bool limb=vC.x>20.;float a=atan(abs(vC.z),vC.y),l=max(1e-4,dot(vC.yz,vC.yz)),K=limb?18./(2.*PI):52./(2.*PI);
  vec2 dx=vec2(vC.y*dFdx(vC.z)-vC.z*dFdx(vC.y),dFdx(vC.x))/vec2(l,1.),dy=vec2(vC.y*dFdy(vC.z)-vC.z*dFdy(vC.y),dFdy(vC.x))/vec2(l,1.);float s=vC.z<0.?-1.:1.;
  float dense=limb?1.:1.-.34*cos(a);vec2 q=vec2(limb?a*K:(a-.34*sin(a))*K,-vC.x*K*.92),qx=vec2(dx.x*s*dense,-dx.y*.92)*K,qy=vec2(dy.x*s*dense,-dy.y*.92)*K;
  float foot=max(length(qx),length(qy)),det=qx.x*qy.y-qx.y*qy.x;vec2 mid;vec4 c=scale(q,mid);
  // broad plates under the belly and the throat
  float zig=abs(fract(q.y*.5)-.5)*.10,under=limb?0.:smoothstep(2.28,2.36,a+zig),y=q.y*.42,row=floor(y),w=fract(y);if(under>.5){c=vec4(-(a-PI)*.25*s,.35-1.7*smoothstep(.80,1.,w),smoothstep(0.,.16,w),smoothstep(.78,.98,w));mid=vec2(0.,(row+.5)/.42);}
  float keep=sure*(1.-smoothstep(.22,.75,foot)),h=hash(mid+vec2(limb?7.:0.,0.)),h2=hash(mid.yx+3.7);
  // each scale has one colour: the field is read at its own middle
  vec2 off=mid-q;float inv=abs(det)>1e-9?1./det:0.;vec2 gr=vec2(dFdx(red)*qy.y-dFdy(red)*qx.y,dFdy(red)*qx.x-dFdx(red)*qy.x)*inv,gi=vec2(dFdx(ink)*qy.y-dFdy(ink)*qx.y,dFdy(ink)*qx.x-dFdx(ink)*qy.x)*inv;float hold=keep*step(foot,.6);
  red+=clamp(dot(gr,off),-.25,.25)*hold+(h-.5)*.07*hold;ink+=clamp(dot(gi,off),-.25,.25)*hold+(h2-.5)*.10*hold;float ed=max(fwidth(vF.z)*.7,.012);red=smoothstep(.5-ed,.5+ed,red);ed=max(fwidth(vF.w)*.7,.012);ink=smoothstep(.5-ed,.5+ed,ink);
  // slope of the scale as a slope of the body
  vec3 px=dFdx(vP),py=dFdy(vP);if(abs(det)>1e-9&&keep>.002){vec3 X=(px*qy.y-py*qx.y)*inv,Y=(py*qx.x-px*qy.x)*inv;float lx=length(X),ly=length(Y);if(lx>1e-6&&ly>1e-6)n=normalize(n-(X/lx*(c.x+(h-.5)*.22)+Y/ly*(c.y+(h2-.5)*.20))*keep*(limb?.55:.62)*mix(1.,.6,under));}
  float grain=noise(vB*38.)*.6+noise(vB*91.)*.4,wide=length(px)+length(py),fade=(1.-smoothstep(.012,.05,wide))*(1.-sure),pit=1.;
  if(fade>.01){vec4 a1=grains(vB*17.);vec3 q1=a1.xyz-g*dot(a1.xyz,g);n=normalize(n-q1*.62*fade*(.35+.65*a1.w));pit=.45+.55*a1.w;float fine=1.-smoothstep(.004,.018,wide);if(fine>.01)n=normalize(n+(vec3(noise(vB*83.),noise(vB*83.+9.),noise(vB*83.+21.))-.5)*.20*fine*(1.-sure));}
  cav=mix(1.,.30+.70*c.z,keep)*mix(1.,pit*(.80+.35*grain),fade);float big=noise(vB*vec3(1.1,1.7,.8)+4.);
  vec3 white=mix(vec3(.60,.555,.485),vec3(.73,.705,.665),h*.55+.25*big),ember=mix(vec3(.60,.060,.014),vec3(.86,.150,.030),h*.6+.35*big),black=mix(vec3(.012,.012,.018),vec3(.034,.032,.044),h);
  white=mix(white,vec3(.64,.53,.38),under*.45);ember=mix(ember,vec3(.90,.30,.09),under*.55);al=mix(mix(white,ember,red),black,ink);
  al*=mix(1.,.78+.42*smoothstep(0.,1.,c.w)*(1.-ink)+.0,keep);al=mix(al,mix(vec3(.78,.62,.42),al,.45),wear*.55*(1.-ink));al=mix(al,vec3(.095,.085,.082),wear*ink*.55);
  // three old scars, healed pale
  float sc=0.;{vec3 A=vec3(1.02,5.02,2.75),D=vec3(.30,-1.25,-1.55);for(int i=0;i<3;i++){vec3 o=vB-A-vec3(0.,.02,-.42)*float(i),z=D*(1.-.18*float(i));float t=clamp(dot(o,z)/dot(z,z),0.,1.);float d=length(o-z*t)/(.030+.045*sin(PI*t));sc=max(sc,(1.-smoothstep(.6,1.,d+.35*grain))*step(.02,t)*step(t,.98));}}
  al=mix(al,vec3(.62,.36,.30),sc*.75);n=normalize(mix(n,g,sc*.8));cav=mix(cav,.9,sc);
  pearl=(1.-red*.55)*(1.-ink)*(1.-under*.6);ro=mix(.40,.30,ink)+.10*(h2-.5)*keep+.16*wear+.12*(1.-sure);ro=mix(ro,.52,1.-keep);f0=mix(.050,.040,ink);coat=.30*keep+.10;soft=.35*(1.-ink);
  // its light, twelve of them, six along each side like the line on a fish
  if(!limb&&vC.x<20.){vec3 m=vec3(abs(vB.x),vB.yz);for(int i=0;i<6;i++){vec3 d=m-uLamp[i];float r=dot(d,d),on=uOn[i*2+(vB.x<0.?1:0)];if(r<1.2)glow+=on*(vec3(1.7,1.15,.52)*exp(-r*190.)*3.2+vec3(1.5,.62,.17)*exp(-r*16.)*.42)*(.6+.4*c.z);}
   if(uThroat>0.&&vB.z>1.5)glow+=uThroat*vec3(2.6,1.25,.35)*(.25+.75*(1.-c.z))*smoothstep(.2,1.,a/PI);}
 }else if(vM==1u){float u=clamp(vC.x*.06,0.,1.),r=.5+.5*sin(vC.x*9.);al=mix(vec3(.022,.020,.024),vec3(.16,.105,.065),pow(u,3.)*.6+.12*wear);ro=.30+.10*r;f0=.05;coat=.35;}
 else if(vM==2u){al=mix(vec3(.68,.61,.45),vec3(.38,.25,.13),1.-vF.x);ro=.25;coat=.5;soft=.4;}
 else if(vM==3u){float t=noise(vB*60.);al=mix(vec3(.30,.045,.050),vec3(.42,.10,.095),t);n=normalize(n+(vec3(t,noise(vB*61.+5.),noise(vB*59.+11.))-.5)*.25);ro=.22;coat=.7;soft=.7;}
 else if(vM==4u){float ray=pow(abs(sin(vC.y*PI*3.5+vC.x)),24.);al=mix(vec3(.34,.055,.035),vec3(.05,.03,.035),max(.45*ray,smoothstep(.86,1.,vC.x)*.6));ro=.42;thin=exp(-vec3(.35,1.9,3.1)*(.55+.9*ray+.5*(1.-vC.x)))*.9;ao=max(ao,.6);}
 else{ // the eye: a clear ball, and behind it a ring of amber round a tall slit
  vec3 o=normalize(vB-vec3(sign(vB.x)*${B.EYE[0].toFixed(3)},${B.EYE[1].toFixed(3)},${B.EYE[2].toFixed(3)})),z=normalize(vec3(sign(vB.x)*max(.42,abs(uGaze.x)*step(0.,uGaze.x*vB.x)),clamp(uGaze.y,-.45,.45),clamp(uGaze.z,-.55,.80))),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);vec2 q=vec2(dot(o,x),dot(o,y));float c=dot(o,z),r=length(q)/.74,an=atan(q.y,q.x);
  float fib=.5+.5*sin(an*46.+3.*sin(an*7.))*(.6+.4*sin(r*30.)),slit=smoothstep(.030,.052,abs(q.x)-(.085)*sqrt(max(0.,1.-q.y*q.y*3.2)));al=mix(vec3(1.05,.52,.07),vec3(.62,.13,.02),smoothstep(.30,.95,r))*(.55+.6*fib);al=mix(al,vec3(.95,.72,.22),exp(-pow((r-.34)*7.,2.))*.6);al*=slit;al*=1.-.85*smoothstep(.84,1.,r);if(c<0.||r>1.)al=vec3(.03,.02,.02);
  al*=.55+.45*smoothstep(-.10,.10,-o.y+.09);ro=.10;coat=1.;f0=.04;glow=al*.10;ao=max(ao,.8);}
 vec3 L=uSun;float nl=dot(n,L),gl=dot(g,L),lit=sun*smoothstep(-.02,.12,gl);if(lit>0.)lit*=own(vP,g,.045);
 vec3 E=round_(n)*(.45+.55*ao)*ao*mix(.55,1.,cav),S=uSunCol*lit*mix(.22,1.,cav)*mix(1.,ao,.35)*.62;
 vec3 wrap=mix(vec3(max(nl,0.)),pow(vec3(clamp(nl*.72+.28,0.,1.)),vec3(1.05,1.75,2.1)),soft*.55);
 float nv=clamp(-dot(n,v),0.,1.),f5=pow(1.-nv,5.);vec3 r=reflect(v,n);float rg=dot(r,g);if(rg<0.)r=normalize(r-g*rg*1.2);vec3 R=mix(sky(r),round_(r),smoothstep(.12,.55,ro))*mix(1.,ao,.75)*cav*smoothstep(-.75,.1,r.y+.45);
 // mother of pearl: the colour of its shine turns with the way you look at it
 vec3 sheen=mix(vec3(1.),.62+.5*cos(6.2831853*(vec3(.02,.35,.68)+nv*1.15+.12*vB.z)),pearl*.55);float F=f0+(1.-ro)*(1.-f0)*f5+pearl*.030;
 vec3 h=normalize(L-v);float nh=max(0.,dot(n,h)),lh=max(.08,dot(L,h)),sp=ggx(ro,nh,lh)*max(nl,0.);
 vec3 c=al*(S*wrap+E)*(1.-F)+sheen*(R*F*1.05+S*sp*(f0+pearl*.05)*1.6);float cf=coat*(.04+.96*f5);c=c*(1.-cf*.6)+cf*(sky(r)*mix(1.,ao,.8)*.8*cav)+S*coat*.05*ggx(vM==5u?.07:.17,nh,lh)*max(nl,0.);
 if(thin.r>0.){float bk=max(0.,-nl)*sun*own(vP,-n,.10),fw=.55+1.6*pow(max(0.,dot(v,L)),4.);c+=thin*(uSunCol*bk*fw+round_(-n)*.55);}
 oC=done(c+glow,far);}`
const SAIL_FS=head+LIGHT+`in vec3 vP,vE,vN;in vec4 vU;in float vS;out vec4 oC;uniform sampler2D uVeins;uniform vec4 uAir;
void main(){vec3 e=vE;if(uFlip>.5)e.y=-e.y;float far=length(vE);vec3 v=normalize(e),n=normalize(vN);if(dot(n,v)>0.)n=-n;float u=vU.x,w=vU.y;bool arm=vU.z>3.5,lead=vU.z<.5;
 // a worn back edge: small bites out of it
 if(!lead){float b=noise(vec3(w*17.+vU.z*5.+vU.w*31.,vU.z,2.))*.6+noise(vec3(w*61.+vU.z*9.,vU.w,5.))*.4;if(u>1.-.030*smoothstep(.50,.86,b)*step(.04,w)*step(w,.96))discard;}
 vec2 q=vec2(u*(arm?.9:1.),w*(arm?1.25:.62)+vU.z*.31+vU.w*.17);vec4 t=texture(uVeins,q);vec2 d=vec2(.0022,0.);float ve=t.r,fi=t.g;vec2 sl=vec2(texture(uVeins,q+d.xy).b-texture(uVeins,q-d.xy).b,texture(uVeins,q+d.yx).b-texture(uVeins,q-d.yx).b);
 vec3 px=dFdx(vP),py=dFdy(vP);vec2 ux=dFdx(q),uy=dFdy(q);float det=ux.x*uy.y-ux.y*uy.x;if(abs(det)>1e-12){vec3 X=(px*uy.y-py*ux.y)/det,Y=(py*ux.x-px*uy.x)/det;n=normalize(n-(X/(length(X)+1e-6)*sl.x+Y/(length(Y)+1e-6)*sl.y)*1.5*(1.-smoothstep(12.,60.,far)*.8));}
 float bone=lead?smoothstep(.30,0.,u):arm?max(smoothstep(.20,0.,u),smoothstep(.10,0.,w)):max(smoothstep(.09,0.,w),smoothstep(.91,1.,w)),hem=lead?smoothstep(.80,1.,u):smoothstep(.955,1.,u),root=arm?smoothstep(.55,1.,w):0.;
 float thick=.46+.20*fi+1.55*ve+1.25*bone+1.6*hem+.55*root+.30*(1.-u)+.9*(1.-uAir.z);vec3 through=exp(-vec3(.30,1.70,3.0)*thick);
 vec3 al=mix(mix(vec3(.150,.040,.052),vec3(.235,.062,.058),smoothstep(.25,.95,u)),vec3(.050,.020,.028),clamp(ve*.95+bone*.6+hem*.8,0.,1.))*(.78+.44*fi);al=mix(al,vec3(.44,.085,.040),root*.6);
 float nl=dot(n,uSun),sun=vS,sh=sun>0.?sun*own(vP,nl>0.?n:-n,.16):0.;vec3 S=uSunCol*sh;float ro=.40+.1*fi,nv=clamp(-dot(n,v),0.,1.),f5=pow(1.-nv,5.);
 vec3 c=al*(S*max(nl,0.)+round_(n)*.92);c+=through*(S*max(0.,-nl)*(.72+2.6*pow(max(0.,dot(v,uSun)),3.))+round_(-n)*.24);
 vec3 h=normalize(uSun-v),r=reflect(v,n);float F=.04+.45*f5;c+=mix(sky(r),round_(r),.55)*F*.8+S*ggx(ro,max(0.,dot(n,h)),max(.08,dot(uSun,h)))*max(nl,0.)*.05;oC=done(c,far);}`
// Under it: the dark that a big body keeps off the ground, and in the first picture its long shadow too.
const GROUND_VS=head+PLACE+`uniform vec3 uSpot;uniform float uSize;out vec3 vP,vE;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=uSpot+vec3(c.x,0.,c.y)*uSize;gl_Position=set(vP,vE);gl_Position.z-=.00002*gl_Position.w;}`
const GROUND_FS=head+LIGHT+`in vec3 vP,vE;out vec4 oC;uniform vec4 uBall[10];uniform float uShare,uSunny;void main(){float a=1.;for(int i=0;i<10;i++){if(uBall[i].w<=0.)continue;vec3 d=uBall[i].xyz-vP;float q=dot(d,d),r=uBall[i].w;a*=1.-clamp(max(d.y,0.)/sqrt(q)*r*r/max(q,r*r)*1.15,0.,.93);}
 vec3 c=vec3(mix(1.,a,.92));if(uShare>0.){float s=own(vP,vec3(0.,1.,0.),.02);vec3 all_=uSunCol*uSun.y+uCube[2];c*=mix(vec3(1.),mix(vec3(1.),uCube[2]/all_,uSunny),1.-s);}float edge=smoothstep(1.,.75,length(vP.xz-vec2(0.))/${'60.'});oC=vec4(mix(vec3(1.),c,edge),1.);}`
const NONE=head+`void main(){}`

// The body as it is stored is one half. The other half is its mirror.
async function unpack(){const raw=atob(PRESSED),b=new Uint8Array(raw.length);for(let i=0;i<b.length;i++)b[i]=raw.charCodeAt(i);const r=new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')));return new Uint8Array(await r.arrayBuffer())}
export function whole(raw,level){
  const {half:[a,n,it,ni],mid:[c,m,jt,mi]}=LEVELS[level],V=new Uint8Array((n*2+m)*28),I=new Uint16Array(ni*2+mi),view=new DataView(V.buffer),src=new DataView(raw.buffer,raw.byteOffset);V.set(raw.subarray(a,a+n*28),0);V.set(raw.subarray(a,a+n*28),n*28);V.set(raw.subarray(c,c+m*28),n*56)
  for(let i=0;i<n;i++){const o=(n+i)*28;view.setInt16(o,-view.getInt16(o,true),true);view.setInt16(o+8,-view.getInt16(o+8,true),true);if(V[o+15]===0)view.setInt8(o+13,-view.getInt8(o+13));for(let k=0;k<4;k++)V[o+16+k]=B.mirror(V[o+16+k])}
  for(let i=0;i<ni;i++)I[i]=src.getUint16(it+i*2,true);for(let i=0;i<ni;i+=3){I[ni+i]=I[i]+n;I[ni+i+1]=I[i+2]+n;I[ni+i+2]=I[i+1]+n}for(let i=0;i<mi;i++)I[ni*2+i]=src.getUint16(jt+i*2,true)+n*2
  return {V,I}
}
// Veins grow: a few come out of the bone, wander toward the back edge and part into smaller ones. Made once, from the same seed every time.
export function* growVeins(size=512){
  const v=new Float32Array(size*size),f=new Float32Array(size*size);let r=20261225,work=0;const dice=()=>{r=r+0x6D2B79F5|0;let t=Math.imul(r^r>>>15,1|r);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
  const dot=(x,y,w,s)=>{const R=ceil(w*2.2+1);work+=R*R;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=floor(x)+i,Y=((floor(y)+j)%size+size)%size;if(X<0||X>=size)continue;const d=hypot(floor(x)+i-x,floor(y)+j-y)/w,k=Y*size+X;v[k]=max(v[k],s*exp(-d*d))}}
  const todo=[];for(let i=0;i<8;i++)todo.push([0,(i+.2+.6*dice())/8*size,(dice()-.5)*.7,2.6+1.6*dice(),900])
  while(todo.length){let [x,y,a,w,left]=todo.pop(),bend=0;while(x<size+4&&w>.55&&left-->0){bend+=(dice()-.5)*.09;bend*=.93;a+=bend*.35-a*.010;x+=cos(a);y+=sin(a);w*=.9985;dot(x,y,w,cl(.35+w*.22));if(work>9000){work=0;yield}if(dice()<.012+.010/w){const s=dice()<.5?-1:1;todo.push([x,y,a+s*(.45+.45*dice()),w*(.50+.25*dice()),left]);w*=.90;a-=s*.12}}}
  for(let i=0;i<150;i++){let x=dice()*size,y=dice()*size;const n=60+dice()*260,s=.25+.5*dice();let a=PI/2+(dice()-.5)*.5;for(let q=0;q<n;q++){a+=(dice()-.5)*.05;x+=cos(a);y+=sin(a);if(x<0||x>=size)break;const k=(((floor(y)%size)+size)%size)*size+floor(x);f[k]=max(f[k],s)}}yield
  const o=new Uint8Array(size*size*4),at=(p,x,y)=>p[(y+size)%size*size+min(size-1,max(0,x))];for(let y=0;y<size;y++){for(let x=0;x<size;x++){const k=y*size+x,g=(at(f,x-1,y)+at(f,x+1,y)+2*f[k]+at(f,x,y-1)+at(f,x,y+1))/4;o[k*4]=255*min(1,v[k]);o[k*4+1]=255*min(1,g);o[k*4+2]=255*min(1,v[k]*.75+g*.18);o[k*4+3]=255}if(y%64===63)yield}return o
}
const LAMPS=[7.7,5.7,3.75,-1.6,-4.6,-7.6].map(z=>{const [y,w,u]=B.line(z);return [w*.995,y+u*.12,z]}).flat()
const UV=(()=>{const P=[],I=[];for(const s of[0,1])for(const [k,nu,nv] of[[0,5,14],[1,16,8],[2,16,8],[3,16,8],[4,16,16]]){const base=P.length/4;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)P.push(i/nu,j/nv,k,s);for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const p=base+i*(nv+1)+j;I.push(p,p+1,p+nv+2,p,p+nv+2,p+nv+1)}}return {P:new Float32Array(P),I:new Uint16Array(I)}})()
const cards=new WeakMap,SIZE=1024,REACH=17.5
// What it needs from a card is made once, in small pieces, while the game goes on. A card that cannot do it plays on without a dragon, and says so once.
export function card(gl){
  let c=cards.get(gl);if(c)return c;c={ready:false,dead:false,gl};cards.set(gl,c)
  const lost=()=>{c.dead=true;cards.delete(gl)};gl.canvas?.addEventListener?.('webglcontextlost',lost,{once:true})
  const start=(vs,fs)=>{const p=gl.createProgram();for(const [t,s] of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,u:null}}
  const linked=gl.getExtension('KHR_parallel_shader_compile')
  c.body=start(BODY_VS,BODY_FS);c.sail=start(SAIL_VS,SAIL_FS);c.cast=start(BODY_VS,NONE);c.castSail=start(SAIL_VS,NONE);c.ground=start(GROUND_VS,GROUND_FS);const all=[c.body,c.sail,c.cast,c.castSail,c.ground]
  const tex=(w,h,inner,form,type,data,filter,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,inner,w,h,0,form,type,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);return t}
  c.levels=[];c.none=gl.createVertexArray()
  const upload=function*(raw){for(let q=LEVELS.length-1;q>=0;q--){const {V,I}=whole(raw,q);yield;const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);const at=(i,n,type,norm,o,int)=>{gl.enableVertexAttribArray(i);if(int)gl.vertexAttribIPointer(i,n,type,28,o);else gl.vertexAttribPointer(i,n,type,norm,28,o)};at(0,4,gl.SHORT,false,0);at(1,2,gl.SHORT,true,8);at(2,2,gl.BYTE,true,12);at(3,2,gl.UNSIGNED_BYTE,false,14,true);at(4,4,gl.UNSIGNED_BYTE,false,16,true);at(5,4,gl.UNSIGNED_BYTE,true,20);at(6,4,gl.UNSIGNED_BYTE,true,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindVertexArray(null);c.levels[q]={vao,n:I.length};yield}
    const sv=gl.createVertexArray();gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,UV.P,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,UV.I,gl.STATIC_DRAW);gl.bindVertexArray(null);c.sails={vao:sv,n:UV.I.length};yield
    const v=yield* growVeins();yield;c.veins=tex(512,512,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,v,gl.LINEAR_MIPMAP_LINEAR,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);yield
    c.rows=tex(4,B.ROWS,gl.RGBA32F,gl.RGBA,gl.FLOAT,null,gl.NEAREST);c.edges=tex(EDGE,CURVES*2,gl.RGBA32F,gl.RGBA,gl.FLOAT,null,gl.NEAREST);c.shade=tex(SIZE,SIZE,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);const was=gl.getParameter(gl.FRAMEBUFFER_BINDING);c.shadeF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,c.shadeF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,c.shade,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,was);yield
    while(linked&&all.some(o=>!gl.getProgramParameter(o.p,linked.COMPLETION_STATUS_KHR)))yield
    for(const o of all){if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){c.dead=true;console.error('No dragon on this card:',gl.getProgramInfoLog(o.p),gl.getAttachedShaders(o.p)?.map(s=>gl.getShaderInfoLog(s)).join('\n'));return}o.u={};const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');o.u[k]=gl.getUniformLocation(o.p,a.name)}yield}
    c.ready=true}
  unpack().then(raw=>{c.work=upload(raw)}).catch(e=>{c.dead=true;console.error('No dragon here:',e)});return c
}
// ---- what is to be painted, set once a picture by the page (page.mjs)
const show={on:false,at:new Float64Array(3),rows:new Float32Array(B.ROWS*16),sails:null,up:new Float32Array(6),air:new Float32Array(4),gaze:new Float32Array(3),on12:new Float32Array(12),balls:new Float32Array(40),spot:new Float32Array(3),breath:0,throat:0,time:0,grounded:false,sunny:1,frame:0,stats:{draws:0,ms:0}}
export const scene=show
export function present(o){ // o: {at, rows, sun (one number a bone), sails, up, fill, flutter, open, gaze, lights, balls, spot, breath, throat, time, grounded}
  show.on=true;show.at.set(o.at);for(let r=0;r<B.ROWS;r++){const a=r*16,b=r*12;for(let k=0;k<12;k++)show.rows[a+k]=o.rows[b+k];show.rows[a+12]=o.sun[r]}show.sails=o.sails;show.up.set(o.up);show.air[0]=o.fill;show.air[1]=o.flutter;show.air[2]=o.open;show.gaze.set(o.gaze);for(let i=0;i<12;i++)show.on12[i]=cl(o.lights-i);show.balls.set(o.balls);show.spot.set(o.spot);show.breath=o.breath;show.throat=o.throat;show.time=o.time%1000;show.grounded=o.grounded;show.sunny=o.sunny;show.frame++
}
export function hide(){show.on=false}
const at=new Float32Array(3),castM=new Float32Array(12),big=new Float32Array(12),cube=new Float32Array(18),lamps=new Float32Array(LAMPS),NO=new Float32Array(2),key=new Float64Array(6),J=new Float32Array(2)
// The light that comes from the whole sky to each of six sides, added up once whenever the sky changes.
function around(E){const s=E.uSun,k=[s[0],s[1],s[2],E.uSunCol[0],E.uZen[1],E.uHorA[0]];let same=true;for(let i=0;i<6;i++)if(abs(key[i]-k[i])>1e-4){same=false;key[i]=k[i]}if(same)return cube
  const sum=new Float64Array(18),W=new Float64Array(6),N=600,hl=hypot(s[0],s[2])||1e-4;for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,r=sqrt(1-y*y),a=i*2.399963,x=cos(a)*r,z=sin(a)*r,w=(x*s[0]+z*s[2])/(max(r,1e-4)*hl)*.5+.5,h=pow(cl(y),.42);let g=cl(-y/.16);g=g*g*(3-2*g)*.85;for(let c=0;c<3;c++){let v=E.uHorB[c]+(E.uHorA[c]-E.uHorB[c])*w*w;v+=(E.uZen[c]-v)*h;v+=(E.uGnd[c]-v)*g;const d=[x,-x,y,-y,z,-z];for(let q=0;q<6;q++)if(d[q]>0)sum[q*3+c]+=v*d[q]}const d=[x,-x,y,-y,z,-z];for(let q=0;q<6;q++)if(d[q]>0)W[q]+=d[q]}
  for(let q=0;q<6;q++)for(let c=0;c<3;c++)cube[q*3+c]=sum[q*3+c]/W[q];return cube}
function sunward(E){const z=E.uSun,l=hypot(z[2],z[0])||1,xx=z[2]/l,xz=-z[0]/l,yx=z[1]*xz,yy=z[2]*xx-z[0]*xz,yz=-z[1]*xx,k=1/REACH;castM[0]=xx*k;castM[1]=0;castM[2]=xz*k;castM[3]=0;castM[4]=yx*k;castM[5]=yy*k;castM[6]=yz*k;castM[7]=0;castM[8]=-z[0]*k*.8;castM[9]=-z[1]*k*.8;castM[10]=-z[2]*k*.8;castM[11]=0}
const seen=(VP,x,y,z,r)=>{const w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];if(w<-r)return false;const a=VP[0]*x+VP[4]*y+VP[8]*z+VP[12],b=VP[1]*x+VP[5]*y+VP[9]*z+VP[13],e=r*3.2;return abs(a)<max(w,0)+e&&abs(b)<max(w,0)+e}
/* One pass of one picture. how: 'main' | 'mirror' | 'cast' (into a shadow picture whose own matrix is VP, places measured from the city)
   b: {VP, off (city to eye), sky:{uSun,uSunCol,uZen,uHorA,uHorB,uGnd}, jit, pix, own (this picture gives it no shadow on the ground), people (what the last number of a pixel means here)} */
export function paint(gl,how,b){
  folkPaint(gl,how,b);if(!show.on)return;const c=card(gl);if(c.dead)return;if(!c.ready){if(c.work&&how==='main'){const was=gl.getParameter(gl.FRAMEBUFFER_BINDING),t=performance.now();while(performance.now()-t<2&&!c.work.next().done);gl.bindFramebuffer(gl.FRAMEBUFFER,was)}return}
  const off=b.off;for(let i=0;i<3;i++)at[i]=show.at[i]+off[i];const far=hypot(at[0],at[1],at[2]),sea=off[1]-.35,flip=how==='mirror',cast=how==='cast',ay=flip?2*sea-at[1]:at[1];if(!cast&&!seen(b.VP,at[0],ay,at[2],17))return
  const near=far*(b.pix??.0014)*700,q=cast?1:near<46?0:near<150?1:2,level=min(LEVELS.length-1,q+(flip?1:0))
  if(c.sent!==show.frame){c.sent=show.frame;gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,c.rows);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,B.ROWS,gl.RGBA,gl.FLOAT,show.rows);gl.bindTexture(gl.TEXTURE_2D,c.edges);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,EDGE,CURVES*2,gl.RGBA,gl.FLOAT,show.sails);c.shaded=-1}
  const culled=gl.isEnabled(gl.CULL_FACE),bind=(u,k,t)=>{if(!u)return;gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,k)}
  const both=(o,casting,M)=>{gl.useProgram(o.p);const u=o.u;gl.uniform1f(u.uCasting,casting);if(M)gl.uniform4fv(u.uCast,M);if(!casting){gl.uniformMatrix4fv(u.uVP,false,b.VP);gl.uniform3fv(u.uAt,at);gl.uniform2fv(u.uJit,!flip&&b.jit?(J[0]=b.jit[0],J[1]=b.jit[1],J):NO);gl.uniform1f(u.uFlip,flip?1:0);gl.uniform1f(u.uSea,sea)}bind(u.uRows,0,c.rows);bind(u.uSails,1,c.edges);gl.uniform1f(u.uBreath,show.breath);gl.uniform1f(u.uTime,show.time);gl.uniform3fv(u.uUp,show.up);gl.uniform4fv(u.uAir,show.air)}
  const mesh=(k)=>{const m=c.levels[k];gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);show.stats.draws++},sails=()=>{gl.disable(gl.CULL_FACE);gl.bindVertexArray(c.sails.vao);gl.drawElements(gl.TRIANGLES,c.sails.n,gl.UNSIGNED_SHORT,0);show.stats.draws++}
  if(cast){ // into somebody else's shadow picture: their matrix, our places
    const V=b.VP,A=show.at;for(let i=0;i<3;i++){big[i*4]=V[i];big[i*4+1]=V[4+i];big[i*4+2]=V[8+i];big[i*4+3]=V[12+i]+V[i]*A[0]+V[4+i]*A[1]+V[8+i]*A[2]}gl.disable(gl.CULL_FACE);both(c.cast,1,big);mesh(1);both(c.castSail,1,big);sails();gl.bindVertexArray(null);if(culled)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);return}
  const E=b.sky,own=near<150&&!flip&&E.uSun[1]>0
  if(own&&c.shaded!==show.frame){c.shaded=show.frame;sunward(E);const was=gl.getParameter(gl.FRAMEBUFFER_BINDING),v=gl.getParameter(gl.VIEWPORT);gl.bindFramebuffer(gl.FRAMEBUFFER,c.shadeF);gl.viewport(0,0,SIZE,SIZE);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);both(c.cast,1,castM);mesh(1);both(c.castSail,1,castM);sails();gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,was);gl.viewport(v[0],v[1],v[2],v[3])}
  around(E);const lit=o=>{const u=o.u;for(const k of SKY)gl.uniform3fv(u[k],E[k]);gl.uniform3fv(u.uCube,cube);gl.uniform4fv(u.uCastS,castM);bind(u.uShade,2,c.shade);gl.uniform1f(u.uShadeOn,own?1:0);gl.uniform1f(u.uTurn,b.jit?(show.frame%16)*.0625:0);gl.uniform1f(u.uFar,b.people?1:1);bind(u.uVeins,3,c.veins)}
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND)
  if(show.grounded&&!flip&&near<220){both(c.ground,0);lit(c.ground);const u=c.ground.u;gl.uniform3fv(u.uSpot,show.spot);gl.uniform1f(u.uSize,30);gl.uniform4fv(u.uBall,show.balls);gl.uniform1f(u.uShare,b.own&&own?1:0);gl.uniform1f(u.uSunny,show.sunny);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ZERO,gl.SRC_COLOR,gl.ZERO,gl.ONE);gl.bindVertexArray(c.none);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.BLEND);gl.depthMask(true)}
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);both(c.body,0);lit(c.body);{const u=c.body.u;gl.uniform3fv(u.uGaze,show.gaze);gl.uniform1fv(u.uOn,show.on12);gl.uniform3fv(u.uLamp,lamps);gl.uniform1f(u.uThroat,show.throat)}mesh(level);both(c.sail,0);lit(c.sail);sails()
  gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);if(culled)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE)
}
const SKY=['uSun','uSunCol','uZen','uHorA','uHorB','uGnd']
