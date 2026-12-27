import {NAMES as KIN_NAMES,PAINTS as KIN_PAINTS,cutOf} from './kin.mjs'
import {DOLL,dollVS,dollFS} from './doll.mjs'
import {SLOTS} from './body.mjs'
// What skin, eyes, hair, cloth, enamel, gold and steel do with light. One star, one sky, the city's own lamps.
//
// Rule: rough metal and skin sheen follow one microfacet law (GGX; Walter and others, 2007; Smith's shadowing, Heitz 2014; the fit to the sky by Karis, 2014).
//   Skin lets red light through further than blue, so the edge of a shadow on it is warm (after Penner's skin shading, 2011).
//   Hair shines in two bands along its strands (Kajiya and Kay, 1989; Scheuermann, 2004). Cloth is bright at its rim (after Estevez and Kulla, 2017).
//   Gold's colour is measured gold (Johnson and Christy, 1972, as linear RGB).
// Mass: pores, weave, stitches, rims, scratches, the ring in the eye, creases that come with a feeling.
import {glsl as DAY} from '../daylight.glsl.mjs'
import {MATS,MAT,RING,grow} from './body.mjs'
import {GONE} from '../figure.mjs'
import {faceGLSL,UNITS} from './face.mjs'
import {build,marks,joints} from './sculpt.mjs'
export const KINDS=Object.freeze(['aster','oro',...KIN_NAMES])
// What the pixel step is told of a body besides its paint. The first two are 0 and 1; the family is -1, and has the measures of its own clothes.
export const cutBag=kind=>({uWho:kind==='oro'?1:kind==='aster'?0:-1,uKin:cutOf(kind,joints(kind)),uFoot:joints(kind).ankleB.slice(0,2)})
const n=v=>{const s=String(+v.toFixed(5));return /[.e]/.test(s)?s:s+'.'}
// colour (linear), rough / metal, clear coat, bump, velvet or light
const p=(r,g,b,rough,metal=0,clear=0,bump=1,more=0)=>Object.freeze([r,g,b,rough,metal,clear,bump,more]),GOLD=[1,.71,.29]
export const PAINT=Object.freeze({
  aster:Object.freeze({skin:p(.180,.100,.066,.50,0,0,1,1),body:p(.020,.050,.060,.72,0,0,1,.5),plate:p(.012,.150,.165,.34,.55,.9,.6),gold:p(...GOLD,.24,1,0,.5),light:p(.28,.95,1,.12,0,1,0,3.2),hair:p(.60,.61,.63,.34,0,0,1,.3),eye:p(.03,.42,.46,.06,0,1,0),lid:p(.165,.088,.058,.50,0,0,1,1),boot:p(.022,.040,.045,.50,0,.1,1),blade:p(.80,.85,.88,.27,.86,0,.3),teeth:p(.62,.57,.48,.22,0,.5,0),sheet:p(.014,.180,.200,.70,0,0,1,.7),grip:p(.045,.030,.020,.62,0,0,1),brow:p(.30,.30,.31,.50,0,0,1,.2)}),
  oro:Object.freeze({skin:p(.360,.212,.140,.50,0,0,1,1),body:p(.075,.018,.018,.74,0,0,1,.5),plate:p(.270,.014,.016,.36,.55,.9,.6),gold:p(...GOLD,.27,1,0,.5),light:p(1,.40,.09,.12,0,1,0,3.2),hair:p(.030,.018,.013,.36,0,0,1,1),eye:p(.42,.17,.03,.06,0,1,0),lid:p(.325,.186,.122,.50,0,0,1,1),boot:p(.055,.022,.014,.50,0,.1,1),blade:p(.80,.76,.72,.30,.86,0,.3),teeth:p(.62,.57,.48,.22,0,.5,0),sheet:p(.235,.012,.014,.72,0,0,1,.7),grip:p(.050,.020,.012,.62,0,0,1),brow:p(.022,.014,.010,.42,0,0,1,.8)}),...KIN_PAINTS})
export const paintOf=kind=>Float32Array.from(MATS.flatMap(m=>PAINT[kind][m]))
// A person stands in the light the walls stand in: the sun as the streets let it through, the light that gathers where they are, the sky.
// What the walls do with it (`light`) is theirs; skin, hair and cloth do it their own way below.
const LIGHT=DAY.slice(0,DAY.indexOf('vec3 light(vec3'))
if(!/daylightRound\(int/.test(LIGHT))throw new Error('fight/daylight.glsl.mjs no longer opens with the sun and the sky')
const formShare="\nuniform vec4 uForm;uniform vec3 uAtom[12];\nfloat formLoose(int k){return clamp(uForm.x*12.-float(k),0.,1.);}\nvoid formNear(vec3 r,out int one,out int two,out float gap){float a=1e9,b=1e9;one=two=0;for(int k=0;k<12;k++){float d=distance(r,uAtom[k]);if(d<a){b=a;two=one;a=d;one=k;}else if(d<b){b=d;two=k;}}gap=b-a;}\n"
const is=(...n)=>n.map(m=>`m==${MAT[m]}u`).join('||')
const frame=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(location=0)in vec4 aPos;layout(location=1)in vec4 aNor;layout(location=2)in vec4 aTan;layout(location=3)in uvec4 aBone;layout(location=4)in vec4 aShare;layout(location=5)in uvec4 aTag;
uniform mat4 uVP;uniform vec3 uOff,uAt,uHeadAt;uniform float uFlip;uniform sampler2D uBones;uniform int uRow;
uniform vec4 uForm;uniform vec3 uAtom[12];
float formLoose(int k){return clamp(uForm.x*12.-float(k),0.,1.);}
void formNear(vec3 r,out int one,out int two,out float gap){float a=1e9,b=1e9;one=two=0;for(int k=0;k<12;k++){float d=distance(r,uAtom[k]);if(d<a){b=a;two=one;a=d;one=k;}else if(d<b){b=d;two=k;}}gap=b-a;}
${faceGLSL}
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void body(out vec3 p,out vec3 n,out vec3 t,out vec3 r){
 r=aPos.xyz/8192.;vec3 a=aNor.xyz,b=aTan.xyz,c=r;uint m=aTag.x;
 if(${is('skin','brow')}){c-=uHeadAt;feelSkin(c,a,${is('brow')});c+=uHeadAt;}
 else if(${is('teeth')}&&r.y-uHeadAt.y<.0675*uHead.y){float g=uFeel[${UNITS.indexOf(26)}]*.34,C=cos(g),S=sin(g);vec2 h=(c.yz-uHeadAt.yz)/uHead.yz-vec2(.115,-.015);c.yz=(vec2(h.x*C-h.y*S,h.y*C+h.x*S)+vec2(.115,-.015))*uHead.yz+uHeadAt.yz;}

 if(uForm.x>0.){int fA,fB;float fG;formNear(r,fA,fB,fG);float fL=formLoose(fA)*smoothstep(0.,.12,fG);if(fL>0.){float fS=uForm.y*.9+float(fA)*2.4;c+=vec3(sin(fS),cos(fS*.8),sin(fS*.6))*0.045*fL*(1.-uForm.z);}}
 p=n=t=vec3(0.);
 for(int k=0;k<4;k++){float w=aShare[k];if(w<=0.)continue;int s=int(aBone[k])*2;vec4 A=texelFetch(uBones,ivec2(s,uRow),0),Q=texelFetch(uBones,ivec2(s+1,uRow),0);p+=w*(turn(Q,c*A.w)+A.xyz);n+=w*turn(Q,a);t+=w*turn(Q,b);}
}`
// Law: the ring at Oro's back is lit by the share of the charge he has, measured along what shows, so half of it is half. The crown closes when he is full.
// `ring` below says the same to the card.
const soft=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const ringLit=(x,y,charge)=>{const a=Math.atan2(Math.abs(x),y-RING.at),from=RING.low-(RING.low-RING.top)*charge;return (1-soft(RING.low,RING.low+.02,a))*Math.max(soft(from-.01,from+.01,a)*soft(0,.02,charge),soft(.97,1,charge))}
export const shadeVS=frame+`
void main(){vec3 p,n,t,r;body(p,n,t,r);vec3 w=p+uAt+uOff;gl_Position=uVP*vec4(w,1.);}`
export const shadeFS=`#version 300 es
precision mediump float;void main(){}`
export const fleshVS=frame+`
out vec3 vP,vL,vN,vT,vR,vDoll;out vec2 vE;flat out uvec3 vI;
void main(){vec3 p,n,t,r;body(p,n,t,r);vL=p+uAt;vP=vL+uOff;vN=n;vT=t;vR=r;vE=vec2(aPos.w/8192.,float(aTag.z)/255.);vI=aTag.xyw;vDoll=aTan.xyz*.5+.5;${dollVS({lid:SLOTS.lidUA,eye:SLOTS.eyeA,head:SLOTS.head})}

 vec3 w=vP;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`
// Three quality steps. Taps of the fighters' own shadow, reads of the noise.
const STEP={wide:{own:4,noise:3},phone:{own:2,noise:2},least:{own:0,noise:1}}
const TAP=[[-.7,-.3],[.7,.3],[-.3,.7],[.3,-.7]]
export const fleshFS=(tier='wide')=>{const T=Object.hasOwn(STEP,tier)&&STEP[tier];if(!T)throw new RangeError('wide, phone or least');return `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
`+LIGHT+`
in vec3 vP,vL,vN,vT,vR,vDoll;in vec2 vE;flat in uvec3 vI;layout(location=0)out vec4 oC;
uniform sampler2D uNoise;uniform sampler2DShadow uOwn;uniform mat4 uOwnVP;uniform vec4 uLamp[8];uniform vec3 uLampC[8];
uniform float uT,uFlip,uEmit,uGlow,uCharge,uWho,uTexel;uniform vec4 uKin;uniform vec2 uFoot;uniform vec3 uOff,uHeadAt,uHead,uHue,uEye;uniform vec4 uPaint[${MATS.length*2}];${formShare}uniform float uHealth[17],uFeel[${UNITS.length}];
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float ring(vec2 p,float c){float a=atan(abs(p.x),p.y-(${RING.at.toFixed(4)})),from=${RING.low.toFixed(4)}-(${RING.low.toFixed(4)}-${RING.top.toFixed(4)})*c;return (1.-smoothstep(${RING.low.toFixed(4)},${RING.low.toFixed(4)}+.02,a))*max(smoothstep(from-.01,from+.01,a)*smoothstep(0.,.02,c),smoothstep(.97,1.,c));}
float line(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.5,d))*sat(1.4-f*2.4);}
float blob(vec3 q,vec3 c,vec3 r){vec3 e=(q-c)/r;return exp(-dot(e,e));}
uint word=0u;int here=3;
float sunlit(vec3 n,float nl){
 if(uDaylightSun.x<=0.)return 0.;float a=${T.own?'daylightSeen(daylightBlocks(vL),word,(word&255u)!=0u?0u:word>>21&3u,daylightTurn())':'daylightSun(vL)'};if(a<=0.)return 0.;
 ${T.own?`vec4 q=uOwnVP*vec4(vL+n*(.006+.012*(1.-nl)),1.);vec3 s=q.xyz*.5+.5;if(s.x>.003&&s.x<.997&&s.y>.003&&s.y<.997){float b=0.;vec2 e=vec2(uTexel);${TAP.slice(0,T.own).map(([x,y])=>`b+=texture(uOwn,vec3(s.xy+vec2(${x.toFixed(2)},${y.toFixed(2)})*e,s.z-.0007));`).join('')}a*=b/${T.own}.;}`:''}
 return a;}
vec3 gather(vec3 d){return daylightRound(here,d);}
// Reading: one walk through the city for every shiny pixel would cost more than it shows on something this round, so a reflection is the open sky, as bright as the light that really comes from that side.
vec3 shine(vec3 d){return daylightSky(d)*min(1.5,daylightBright(gather(d))/max(1e-5,daylightBright(daylightRound(3,d))));}
vec3 bend(vec3 N,float h,float k){vec3 a=dFdx(vL),b=dFdy(vL),r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g*k+N*1e-9);}
void main(){
 if(uFlip>0.&&vL.y<-.3)discard;
 float formGlow=0.;
 if(uForm.x>0.){int fA,fB;float fG;formNear(vR,fA,fB,fG);float fL=formLoose(fA),fM=max(fL,formLoose(fB));
  if(fM>0.){float fT=uForm.y*(1.-uForm.z);vec3 fQ=vR*vec3(15.,12.,17.)+vec3(sin(vR.y*9.+fT*.7),-fT*1.1,cos(vR.x*8.-fT*.5));float fW=.5+.5*sin(fQ.x)*sin(fQ.y)*sin(fQ.z);
   formGlow=fM*.55*exp(-fG*fG/.0012)+fL*(.05+.30*fW*fW*fW);}}
 bool doll=vI.x==${DOLL}u;uint m=doll?${MAT.teeth}u:vI.x;vec4 A=uPaint[m*2u],B=uPaint[m*2u+1u];vec3 al=A.rgb,V=normalize(vP),N=normalize(vN),em=vec3(0.);if(!gl_FrontFacing)N=-N;
 float rough=A.a,metal=B.x,clear=B.y,ao=vE.y,edge=vE.x,velvet=0.,thru=0.,wet=0.,far=length(vP),near=smoothstep(26.,5.,far),seed=float(vI.z)/255.;
 if(m==${MAT.body}u&&edge<0.){m=${MAT.skin}u;A=uPaint[0];B=uPaint[1];al=A.rgb;rough=A.a;}
 else if(uKin.x>0.&&m==${MAT.body}u&&(vR.y>uKin.y||abs(vR.x)>uKin.z)){A=uPaint[${MAT.sheet*2}];B=uPaint[${MAT.sheet*2+1}];al=A.rgb;rough=A.a;} // the coat's own cloth, above the trousers
 if(uKin.w>0.&&m==${MAT.skin}u){vec3 q0=vR-vec3(uKin.z+.20,uHeadAt.y-.60,.03),q1=vR-vec3(.075,uHeadAt.y-.115,.045);float w0=.018*sin(vR.y*71.+vR.z*37.)+.014*sin(vR.z*93.-vR.y*29.);al*=1.-.52*max(smoothstep(.115,.085,length(q0*vec3(.7,.8,1.))+w0),smoothstep(.075,.055,length(q1)+w0*.7));} // the marks this one was born with
 // where on the body: three ways to lay a picture on it, the widest one wins
 vec3 an=abs(normalize(cross(dFdx(vR),dFdy(vR))+1e-9));vec2 uv=an.y>.62?vR.xz:an.x>an.z?vR.zy:vR.xy;
 vec4 a=texture(uNoise,uv*1.7+seed);${T.noise>1?'vec4 b=texture(uNoise,uv*9.1);':'vec4 b=a;'}${T.noise>2?'vec4 c=texture(uNoise,uv*31.);':'vec4 c=b;'}
 vec3 h=(vR-uHeadAt)/uHead,hx=vec3(abs(h.x),h.yz);float h_=0.,bump=0.;bool head=h.y>-.13&&vI.y==255u;
 if(${is('skin','lid')}){
  al*=.84+.30*a.r;al=mix(al,al*vec3(1.08,.90,.86),.5*b.b*a.b);
  if(head){
   float lip=blob(hx,vec3(.0,.0815+.004*exp(-hx.x*hx.x*2500.)*0.,.205),vec3(.040,.0105,.07))+blob(hx,vec3(0.,.0555,.200),vec3(.036,.0125,.07));lip=smoothstep(.30,.72,lip);
   al=mix(al,al*(uWho<.5?vec3(1.12,.66,.66):vec3(1.06,.70,.66)),lip*.8);rough=mix(rough,.40,lip);
   float warm=blob(hx,vec3(.092,.135,.13),vec3(.045,.040,.09))*.8+blob(hx,vec3(.0,.140,.24),vec3(.030,.030,.05))+blob(hx,vec3(.18,.16,-.02),vec3(.03,.08,.06));al=mix(al,al*vec3(1.22,.78,.70),sat(warm)*.55);
   float oil=blob(hx,vec3(0.,.17,.23),vec3(.030,.090,.07))+blob(hx,vec3(0.,.31,.18),vec3(.075,.035,.08));rough=mix(rough,.41,sat(oil)*.7);
   float sock=blob(hx,vec3(.079,.214,.165),vec3(.048,.030,.05));al*=1.-.34*sock;ao*=1.-.30*sock;
   // creases that come with a feeling: brow raised, brow knit, nose up, cheeks up
   float up=uFeel[${UNITS.indexOf(1)}]*.8+uFeel[${UNITS.indexOf(2)}]*.5,knit=uFeel[${UNITS.indexOf(4)}],snarl=max(uFeel[${UNITS.indexOf(9)}],uFeel[${UNITS.indexOf(10)}]),cheek=uFeel[${UNITS.indexOf(6)}]+.4*uFeel[${UNITS.indexOf(12)}]+.5*uFeel[${UNITS.indexOf(20)}];
   float fore=blob(hx,vec3(.03,.325,.17),vec3(.10,.032,.10))*up,glab=blob(hx,vec3(.016,.262,.20),vec3(.018,.028,.05))*knit;
   h_-=.0011*fore*pow(max(0.,.5+.5*cos((h.y+.10*h.x*h.x*4.+b.r*.004)*430.)),3.);h_-=.0018*glab*exp(-pow((hx.x-.0125)/.0032,2.));
   float fold=abs(hx.x-(.046+.42*(.128-h.y)))/.0065;h_-=(.0009+.0026*max(snarl,cheek))*exp(-fold*fold)*smoothstep(.052,.075,h.y)*smoothstep(.150,.120,h.y)*step(.10,h.z);
   h_-=.0010*cheek*blob(hx,vec3(.130,.205,.12),vec3(.022,.030,.06))*pow(max(0.,.5+.5*cos((h.y-.205)*520./(1.+hx.x*4.))),2.);h_-=.0010*snarl*blob(hx,vec3(.012,.185,.22),vec3(.020,.022,.05))*pow(max(0.,.5+.5*cos((h.y+hx.x*.5)*600.)),2.);
   ${''/* a mark of each house, painted on the skin */}
   float mark=uWho<-.5?0.:uWho<.5?max(smoothstep(.0030,.0016,abs(h.y-(.163-.30*(hx.x-.05)))) *step(.050,hx.x)*step(hx.x,.112),smoothstep(.0052,.0036,length(vec2(h.x,h.y-.300)))):max(smoothstep(.0042,.0026,abs(h.x))*step(.268,h.y)*step(h.y,.350),0.);mark*=step(.08,h.z);
   al=mix(al,uWho<.5?vec3(1.,.71,.29)*.8:vec3(.30,.012,.010),mark);rough=mix(rough,uWho<.5?.30:.5,mark);metal=mark*(uWho<.5?.9:0.);
   if(uWho>.5){float jaw=blob(hx,vec3(.05,.0,.13),vec3(.12,.070,.12));al*=1.-.45*jaw;}
  }
  if(head){ // cropped hair grows out of the scalp and the jaw, so a lock never starts from bare skin
   float line_=.335-.300*smoothstep(.125,.030,h.z)-.05*smoothstep(-.05,-.15,h.z)+.012*sin(hx.x*60.),crop=smoothstep(-.010,.016,h.y-line_+(b.r-.5)*.022)*(1.-smoothstep(.034,.022,length(vec2(h.y-.19,h.z+.03)*vec2(.42,.8)))*step(.165,hx.x))*(1.-smoothstep(.215,.235,hx.x+.9*max(0.,.06-h.y)));
   if(uWho>.5){float chin=smoothstep(.108,.080,h.y-.55*max(0.,hx.x-.075))*smoothstep(-.105,-.050,h.y)*smoothstep(-.012,.014,.150+.40*min(0.,h.y)-hx.x)*smoothstep(.005,.050,h.z+.02),mouth=blob(hx,vec3(0.,.062,.20),vec3(.050,.024,.08)),tache=blob(hx,vec3(.030,.106,.20),vec3(.036,.010,.05));crop=max(crop,max(chin*(1.-smoothstep(.25,.6,mouth)),smoothstep(.35,.7,tache))*smoothstep(.05,.40,b.r));}
   vec3 root=uPaint[${MAT.hair*2}].rgb*(uWho<.5?.42:1.1);al=mix(al,root*(.55+.8*c.a),crop*.92);rough=mix(rough,.62,crop);h_+=crop*c.a*.0006*near;}
  h_+=(b.g*.00020+c.a*.00012)*near;bump=1.;thru=1.;
  if(${is('lid')}){float brim=smoothstep(.0075,.002,edge);al=mix(al,vec3(.012,.008,.007),brim*.92);rough=mix(rough,.6,brim);}
 }else if(${is('eye')}){
  vec3 e=vec3(hx.x,h.y,h.z)*uHead;vec3 o=vec3(h.x<0.?-uEye.x:uEye.x,uEye.y,uEye.z);vec3 d=normalize(h*uHead-o);float r=acos(clamp(d.z,-1.,1.)),an2=atan(d.y,d.x);
  float iris=smoothstep(.44,.41,r),pup=smoothstep(.17,.145,r),fib=.62+.55*texelFetch(uNoise,ivec2(int(an2*40.7+128.)&255,int(r*70.)&255),0).b;
  vec3 I=al*fib*(1.+1.2*smoothstep(.36,.17,r));I*=smoothstep(.45,.37,r)*.85+.15;I=mix(I,vec3(.004),pup);al=mix(vec3(.60,.55,.52)*(1.-.35*smoothstep(.55,1.2,r))-vec3(0.,.10,.10)*smoothstep(.6,1.1,r)*b.g,I,iris);
  rough=.07;clear=1.;ao*=.55+.45*smoothstep(.75,.15,d.y);em=A.rgb*iris*(1.-pup)*(.10+.9*uGlow)*uEmit;wet=1.;e*=0.;
 }else if(${is('hair','brow')}){
  float strand=c.a*.5+b.a*.5;al*=(.55+.75*seed)*(.72+.5*strand);if(uWho>.5){float tip=smoothstep(.95,.35,(vR.y-uHeadAt.y+.45)*1.2+seed*.35);if(m==${MAT.brow}u)tip=smoothstep(-.06,-.20,h.y+seed*.05)*.7;al=mix(al,vec3(.55,.13,.03)*(.6+.6*seed),tip*.55);em=vec3(1.,.28,.05)*tip*tip*(.06+.8*uGlow)*uEmit;}
  else if(uWho>-.5)al=mix(al,al*vec3(.62,.86,.92),smoothstep(.2,-.5,vR.y-uHeadAt.y)*.5);
 }else if(${is('body')}){ // a quilted under-suit with a corded hem
  vec2 q=vec2(vR.x+vR.z,vR.y)*vec2(17.,14.);float s=max(line(q.x+q.y,.035),line(q.x-q.y,.035)),weave=sin(uv.x*1700.)*sin(uv.y*1700.);al*=.75+.45*a.b;s*=1.-.9*uKin.x;al*=1.-.45*s*near;h_=-.0016*s+.0002*weave*sat(2.-fwidth(uv.x)*1700.);bump=1.;velvet=.6;
  float cord=smoothstep(.026,.020,edge)*smoothstep(.002,.006,edge);al=mix(al,uPaint[${MAT.gold*2}].rgb*.75,cord);metal=mix(metal,.85*(1.-uKin.x),cord);rough=mix(rough,.38,cord);velvet*=1.-cord;h_+=cord*(.0012+.0009*sin((uv.x+uv.y)*620.));
 }else if(${is('sheet')}){ // hanging cloth: a border of gold thread, a second line inside it
  float trim=smoothstep(.030,.026,edge),inl=smoothstep(.0045,.0025,abs(edge-.043)),weave=sin(uv.x*1500.)*sin(uv.y*1500.);al*=.78+.40*a.b;vec2 q=vec2(vR.x+vR.z*.6,vR.y)*9.;float knot=smoothstep(.10,.06,abs(length(fract(q)-.5)-.24))*sat(1.5-fwidth(q.y)*3.);al*=1.+.5*knot;rough=mix(rough,.5,knot*.7);
  float g=max(trim,inl);al=mix(al,uPaint[${MAT.gold*2}].rgb*(.55+.3*sin((uv.x-uv.y)*520.)*near),g);metal=mix(metal,.8*(1.-uKin.x),g);rough=mix(rough,.40,g);h_=.0009*g+.00022*weave*sat(2.-fwidth(uv.x)*1500.);bump=1.;velvet=.75*(1.-g);thru=-.55*(1.-g);
 }else if(${is('plate')}){ // enamel over steel, a gold rim, a cut line inside it, wear where hands and blows go
  float wear=1.-uHealth[vI.y>16u?0:int(vI.y)],rim=smoothstep(.0215,.0185,edge),cut=smoothstep(.0030,.0012,abs(edge-.0245)),inl=smoothstep(.0024,.0012,abs(edge-.0375));
  float vein=smoothstep(.55,.95,a.g)*.35;al*=.80+.45*a.r;al=mix(al,al*1.9,vein*.5);float hold=1.04-.33*smoothstep(.030,.010,edge)-.50*wear,chip=smoothstep(hold,hold+.05,b.r*.65+a.r*.35);
  vec3 G=uPaint[${MAT.gold*2}].rgb;float g=max(rim,inl);al=mix(al,G*(.86+.2*b.b),g);metal=mix(metal,1.-uKin.x,g);rough=mix(rough+.12*b.r,mix(.25+.16*b.b,.70,uKin.x),g);clear*=1.-g;h_=.0022*smoothstep(.024,.015,edge)-.0016*cut+.0006*inl;
  al=mix(al,vec3(.40,.39,.38),chip*(1.-g)*.8);metal=mix(metal,1.,chip*.8);rough=mix(rough,.42,chip*.7);clear*=1.-chip;h_-=.0006*chip;
  float scar=smoothstep(1.-.12*wear,1.03-.12*wear,c.g*.5+b.g*.55)*sat(wear*4.);al=mix(al,vec3(.55),scar*.5*near);
  if(wear>.12){float k=abs(a.g*.6+b.r*.4-.52),crack=smoothstep(.020*wear+.006,.0,k)*smoothstep(.12,.45,wear);al*=1.-.92*crack;metal*=1.-crack;clear*=1.-crack;h_-=.004*crack;em+=uHue*crack*crack*wear*.5*uEmit;}
  bump=1.;al*=1.-.75*cut;
 }else if(${is('gold')}){al*=.84+.22*a.r;rough+=.14*b.b-.05;h_=.0003*b.g*near;bump=1.;al*=mix(1.,.55,smoothstep(.75,.2,ao));
 }else if(${is('light')}){float e=smoothstep(.0,.03,edge);vec3 L=al;float pulse=.72+.28*sin(uT*2.1+a.r*5.);em=L*B.w*uEmit*(.55+1.6*uGlow)*pulse*(.35+.9*e)*(.6+.7*a.g)*(.55+1.3*uCharge);if(uWho>.5&&(vI.y==7u||vI.y==8u))em*=ring(vR.xy,uCharge)*step(${GONE.toFixed(4)},uHealth[vI.y]);al=L*.25;rough=.08;clear=1.;
 }else if(${is('blade')}){float full=smoothstep(.022,.012,abs(edge)),bev=smoothstep(uWho<.5?.046:.070,uWho<.5?.052:.078,abs(edge));al*=.86+.2*b.r;al=mix(al,al*.78,full);rough=mix(rough+.08*c.a*near,.12,bev);h_=-.0012*full;bump=1.;float wave=.0085*sin((vR.z-.3)*(uWho<.5?26.:19.)),rune=smoothstep(.0034,.0016,abs(edge-wave))*smoothstep(.34,.44,vR.z)*smoothstep(3.0,2.5,vR.z);al=mix(al,uPaint[${MAT.gold*2}].rgb*.8,rune*.8);em=uHue*(rune*1.6+bev*.30)*(.14+1.6*uGlow)*uEmit;
 }else if(${is('grip')}){float w=line((vR.z+atan(vN.y,vN.x)*.0065)*42.,.10);al*=1.-.6*w;h_=-.0012*w;bump=1.;
 }else if(${is('boot')}){al*=.72+.55*a.r;h_=.0006*b.g+.0002*c.a;bump=1.;// a sole, a stitched welt above it, two straps with a buckle at the front
  float up=vR.y-(uWho<-.5?uFoot.y:uWho<.5?${n(joints('aster').ankleB[1])}:${n(joints('oro').ankleB[1])}),in_=abs(vR.x)-(uWho<-.5?uFoot.x:uWho<.5?${n(joints('aster').ankleB[0])}:${n(joints('oro').ankleB[0])}),sole=smoothstep(-.126,-.131,up),welt=smoothstep(.0045,.002,abs(up+.121)),st=min(abs(up-.050-.10*vR.z),abs(up-.135-.06*vR.z)),strap=smoothstep(.0170,.0150,st),stitch=smoothstep(.0014,.0006,abs(st-.0125))*step(.45,fract((vR.x+vR.z)*90.))*near,buckle=strap*smoothstep(.026,.023,abs(in_))*step(.0,vR.z);
  al*=mix(1.,.45,sole);rough=mix(rough,.78,sole);h_+=.0022*strap-.0014*welt-.0004*stitch;al=mix(al,al*.55,strap*(1.-buckle));al=mix(al,uPaint[${MAT.gold*2}].rgb*.55,stitch*.8);al=mix(al,uPaint[${MAT.gold*2}].rgb*.85,buckle);metal=mix(metal,1.,buckle);rough=mix(rough,.30,buckle);
 }else{ao*=.55;}
${dollFS(MAT)}
 if(bump>0.&&far<40.)N=bend(N,h_*B.z,1.);
 // ---- light
 float hem;here=daylightHere(vL,hem);daylightLeft=uDaylightStep.w;word=daylightRead(ivec3(floor(daylightBlocks(vL))));
 float nv=clamp(dot(N,-V),1e-3,1.);if(dot(N,-V)<.02)N=normalize(N-V*(.02-dot(N,-V)));vec3 L=uDaylightSky[0],H=normalize(L-V);float ln=dot(N,L),nl=max(ln,0.),sh=sunlit(normalize(vN)*(gl_FrontFacing?1.:-1.),nl);vec3 S0=uDaylightSky[1],S=S0*sh;
 vec3 f0=mix(vec3(.034),al,metal),df=al*(1.-metal),up=gather(N);float occ=mix(.18,1.,ao*ao*(3.-2.*ao));
 vec3 R=reflect(V,N);float a2=rough*rough;a2*=a2;float nh=max(dot(N,H),0.),lh=clamp(dot(L,H),0.,1.),g=nh*nh*(a2-1.)+1.,D=a2/(g*g),k=rough*rough*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
 vec3 F=f0+(1.-f0)*pow(max(0.,1.-lh),5.),col;
 vec3 sky=mix(min(shine(normalize(mix(R,N,rough*rough))),vec3(3.2)),gather(R),sat(rough*1.35-.18));
 vec4 r4=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a4+r4.zw;
 float hood=sat(pow(nv+occ,exp2(-16.*rough-1.))-1.+occ);
 if(${is('hair','brow')}){
  vec3 T=normalize(vT-N*dot(vT,N));float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),sh1=(seed-.5)*.16;vec3 T1=normalize(T+N*(-.10+sh1)),T2=normalize(T+N*(.12+sh1));float h1=dot(T1,H),h2=dot(T2,H);
  float s1=pow(sqrt(max(0.,1.-h1*h1)),110.),s2=pow(sqrt(max(0.,1.-h2*h2)),22.),wrap=sat(ln*.6+.4);float back=pow(sat(dot(V,L)),4.)*.5;
  col=al*(S*(sl*wrap*.62+back)+up*occ*.95)+S*wrap*(s1*(.34-.25*uKin.x)+s2*al*1.5)*occ;vec3 Rh=normalize(V-T*tv);col+=(gather(vec3(0,1,0))*.35+min(shine(R),vec3(1.6))*.10)*occ*pow(sv,3.)*(.10+al*.6)*(.4+.6*(1.-nv));col+=Rh*0.;
 }else{
  vec3 d;if(thru>.5){vec3 w=vec3(.28,.12,.07);d=clamp((ln+w)/(1.+w),0.,1.);d*=d*(1.+.0*d);d=mix(d,vec3(nl),.45)*mix(pow(vec3(sh),vec3(.55,.9,1.)),vec3(sh),.5);d+=vec3(.9,.18,.08)*pow(sat(dot(V,L)),3.)*sat(-ln+.25)*blob(hx,vec3(.185,.17,-.03),vec3(.03,.09,.07))*.8*float(head);col=df*(S0*d*.9+up*mix(vec3(occ),pow(vec3(occ),vec3(.75,1.,1.1)),.8)*1.05);}
  else{float w=velvet*.25;d=vec3(sat((ln+w)/(1.+w))*sh);if(thru<0.)d+=sat(-ln)*sh*(-thru)*vec3(1.1,1.,.95);col=df*(S0*d*.9+up*occ*1.05);}
  col+=min(D*G*F,vec3(9.))*S*nl;col+=sky*(f0*ab.x+ab.y)*hood*1.05;
  if(clear>0.){float c2=.0036,gg=nh*nh*(c2-1.)+1.,fc=.04+.96*pow(max(0.,1.-nv),5.);col=col*(1.-fc*clear)+clear*(min(shine(R),vec3(4.))*fc*hood*(wet>0.?1.:.8)+S*min(c2/(gg*gg)*.012,wet>0.?20.:7.)*nl);}
  if(velvet>0.)col+=al*velvet*(S*nl*1.3+up*occ)*pow(max(0.,1.-nv),3.)*1.5;
 }
 for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-vL;float d2=dot(l,l),q2=uLamp[i].w;l*=inversesqrt(max(d2,1e-4));float at=q2/(d2+16.);vec3 hl=normalize(l-V);float nh2=max(dot(N,hl),0.),g2=nh2*nh2*(a2-1.)+1.;col+=uLampC[i]*at*(sat(dot(N,l)*.85+.15)*df+min(a2/(g2*g2),9.)*(f0+.02)*.35*max(dot(N,l),0.)+al*.05)*mix(.45,1.,occ);}
 em+=uHue*formGlow*uEmit*(1.-.4*uForm.z); col+=em;col+=(S*.22+up*.35+uHue*.3*daylightBright(up))*pow(max(0.,1.-nv),3.5)*mix(.25,.8,occ)*mix(.35,1.,sat(far/14.))*(wet>0.?0.:1.); // an edge of light, so a fighter stands out from the wall behind
 vec3 skyT_=max(uDaylightSky[2]*.85+uDaylightSky[3]*.35,vec3(.16,.22,.30));float skyF_=smoothstep(-.25,.75,N.y)*.78+.22*smoothstep(-.2,.8,dot(N,L));col+=skyT_*pow(max(0.,1.-nv),2.4)*skyF_*.62*mix(.45,1.,occ)*(wet>0.?0.:1.);
 ${T.own?`if(uFlip==0.&&uDaylightMore.z>0.&&hem<25.){float rim=daylightRim(normalize(vN)*(gl_FrontFacing?1.:-1.),V);if(${is('hair','brow')})rim*=.33;if(rim>0.)col=daylightApart(col,daylightMeet(daylightBlocks(vL),V,word,up),up,rim);}`:''}
 if(!(col.r>=0.&&col.g>=0.&&col.b>=0.&&col.r+col.g+col.b<1e5))col=al*gather(vec3(0,1,0)); // where a joint folds a corner of skin or cloth, the sums above can have no answer: there it is its own colour in the open sky's light
 oC=vec4(daylightReal(col,6e4),uFlip>0.?1.:0.);}`}
// Law: what a pixel costs is counted from the shader itself, so the number cannot drift from the picture.
// The sun's way through the city is not in it: that has a purse of its own (`most` in ../daylight.steps.mjs), the same as a wall's.
export const reads=tier=>fleshFS(tier).replace(LIGHT,'').split(/texture\(|texelFetch\(/).length-1
export {build,marks,grow}

// ---- form.mjs
// A body is twelve Super Atoms. When a fighter loses their orientation the atoms let go one at a time,
// hands and feet first and the heart last. What lets go fills with light and sways; the body stays whole, with all its detail.
// The physics decides how much. This only shows it, and it writes nothing back.
export const ATOMS=12
// The order they let go in. Joint names are the fight's own (fight/flesh/sculpt.mjs).
export const ORDER=Object.freeze(['wristA','ankleB','wristB','ankleA','elbowA','kneeB','elbowB','kneeA','head','back','pelvis','chest'])
export const DRIFT=.045 // metres a loose part sways. It stays on its arm, so nobody looks torn or looks where they are not
const unit=(v,what)=>{if(!Number.isFinite(v))throw new RangeError(`${what} is a number`);return v<0?0:v>1?1:v}
// How far atom k has let go, 0 held to 1 gone, when `lost` of the form is lost.
export const loose=(lost,k)=>{if(!Number.isInteger(k)||k<0||k>=ATOMS)throw new RangeError('There are twelve atoms');return unit(unit(lost,'What is lost')*ATOMS-k,'share')}
export const held=lost=>ORDER.reduce((n,_,k)=>n+(loose(lost,k)<.5?1:0),0)
export const places=joints=>Float32Array.from(ORDER.flatMap(k=>{const p=joints[k];if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw new RangeError('No joint called '+k);return p}))
// The picture follows the number smoothly, at the same pace at any frame rate, and never flickers.
export function follow({pace=5}={}){
  const seen=new Map();let last=null
  return (lost,time,calm=false)=>{
    const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time
    const out={};for(const who of Object.keys(lost)){const to=unit(lost[who],'What is lost'),from=seen.get(who)??to,now=from+(to-from)*(1-Math.exp(-dt*pace));seen.set(who,now);out[who]=[now,time,calm?1:0,0]}
    return out
  }
}
// Shared by the corner step and the pixel step. uForm: how much is lost, seconds, calm, spare.

// Moved before the bones turn it, so a loose hand still swings with its arm. Where two parts meet nothing moves, so the skin never tears.

// Light from inside a part that has let go: a soft line where it meets the next one, and slow round swells under the skin. Nothing is cut away.


