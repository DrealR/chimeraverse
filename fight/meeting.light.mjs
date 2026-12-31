// Where two beams press against each other.
//
// Two streams that press flat: between them stands a bright, thin, trembling disc, bent toward whoever is weaker. Each side keeps its own colour right up to it.
// Light is torn out sideways along it, curves away and falls. The air round it bends. Its light lies on bodies, ground and water.
// It climbs with the joules in it: a disc, a disc with a ring, then for a quarter of a second everything is drawn inward and it goes dark, and then the blast:
// one white instant, a shell that runs outward over ground and water, and a cloud that stays and is lit from inside.
//
// It only draws. All it knows is one entry of the arena's look(). With `fight` in it it shows strength, step and the time left; without, it reads what was always there.
import {storedDisc} from './clash/held.mjs'
import {flower} from './sheet.mjs'
import {WAY,seesOf,whiteOf} from './clash/cloud-way.mjs'
const {min,max,abs,hypot,cbrt,sqrt,exp,sin,cos,PI,floor,ceil,pow}=Math,TAU=2*PI
const clip=(v,a=0,b=1)=>max(a,min(b,v)),ease=v=>{const t=clip(v);return t*t*(3-2*t)},frac=v=>v-floor(v),odd=n=>frac(sin(n*12.9898+4.137)*43758.5453)
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(...a),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[1,0,0]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const frame=z=>{const x=unit(cross(abs(z[1])<.9?[0,1,0]:[1,0,0],z));return [x,cross(z,x)]},num=(v,other)=>typeof v==='number'&&Number.isFinite(v)?v:other
export const DRAWN=.25   // s in which everything runs inward, before the blast
export const LASTS=5.2   // s a cloud stays
export const WHITE=.05   // s the white instant is at its height
export const FEW=2       // meetings, and blasts, that one picture shows
// A stream that is as good as straight is drawn as one straight stream: only a round light has no seams in it.
function straight(l,at){const p=l.points,n=p?.length??0;if(n<3)return l;const a=p[0],d=sub(at,a),L=len(d);if(L<1)return l;const off=max(...p.slice(1).map(x=>{const v=sub(x,a),t=clip(dot(v,d)/(L*L));return len(sub(v,d.map(w=>w*t)))}));return off<.10*L?{...l,points:[a,[...at]]}:l}
// Joules, from the fight if it says so, else from how hot the seam is (the law's own line, turned round).
const joules=q=>num(q.fight?.energy,-2e7*Math.log(max(1e-9,1-clip(q.heat??0,0,.9999))))

// Everything the picture needs of one meeting, and nothing of it but numbers. null: nobody presses against anybody.
export function meetOf(q,{tint,calm=false,time=0,body=()=>null}){
  if(q.gone)return null
  const f=flower(q,{after:0,body})??storedDisc(q,body);if(!f)return null
  const g=q.fight??null,E=joules(q),step=g?.step??(q.warning>.62?3:q.warning>.28?2:1),part=clip(num(g?.part,.5)),power=g?.power?.every(Number.isFinite)?g.power.map(v=>clip(v)):[clip((1+f.lean)/2),clip((1-f.lean)/2)]
  const near=f.near??min(...q.lines.map(l=>len(sub(body(l.id)??l.points[0],q.at)))),feed=max(.3,...q.lines.map(l=>.16+.62*clip(l.power/1.4e7,.15,1.2)))
  // It opens a little too far and comes back, as a thing that was hit does.
  const born=clip((q.age??9)/.36),pops=born>=1?1:1+2.70158*pow(born-1,3)+1.70158*pow(born-1,2)
  const u=g&&step===3&&g.to!==null&&g.to!==undefined&&g.to<DRAWN?1-max(0,g.to)/DRAWN:0,in_=ease(u) // the last quarter of a second
  const jolt=g?.jolt!==null&&g?.jolt!==undefined?exp(-max(0,g.jolt)*7):0,press=g?.press?(g.press.side===0?1:-1)*clip(g.press.hard)*exp(-max(0,g.press.ago)*6):0
  const wide=max(1.2,min((1.7+.86*cbrt(1+E/1e6))*(.88+.12*step+.06*part),.34*max(3,near)))*max(.06,pops)
  return {at:[...q.at],axis:f.axis,lean:clip(f.lean+.35*press,-.96,.96),one:tint(f.one),two:tint(f.two),R:wide*(1+.14*jolt)*(1-.80*in_),feed:feed*(1-.45*in_),power,step,part,
    ring:step>=3?1:step===2?ease(g?.jolt!==undefined&&g?.jolt!==null?g.jolt/.3:part*4):0,in:in_,dark:(calm?.30:.55)*in_,light:(.45+.20*step+.15*part)*(1-.72*in_)*clip(born*1.5),
    shake:calm?0:.35+.30*(step-1)+.25*part,run:calm?0:time,energy:E}
}
// How a blast looks `t` seconds after it. White: the one instant. shell: how far the front is, m. cloud: how large, m. glow: how much light is left inside.
export function blastOf({energy=2e7,reach=0,transfer=false},t,calm=false){
  const rise=transfer?ease(t/.12):1
  const far=clip(reach||12*cbrt(energy/4e6),14,90),grow=1-exp(-t/.42)
  return {white:calm?0:rise*(t<WHITE?1:exp(-(t-WHITE)/.05)),shell:far*1.25*(1-exp(-t/.55))+1,edge:rise*pow(clip(1-t/1.5),1.5),cloud:clip(far*.38,4,20)*(.25+.75*grow)*(1+.07*t),rise:.5*t+.22*t*t*exp(-t*.35),thick:ease(t/.10)*pow(clip(1-t/LASTS),1.3),glow:rise*(calm?.6:1)*(3.4*exp(-t/.35)+2.0*exp(-t/1.6))}
}
// The light torn out along the disc: threads that leave its edge, curve away toward the weaker side, turn, and fall as sparks.
export function drawTorn(pen,m,{eye,time=0,calm=false}){
  const [x,y]=frame(m.axis),n=calm?6:16+4*m.step;let many=0
  for(let i=0;i<n;i++){
    const rate=(.75+.55*odd(i+2))*(1+.18*(m.step-1)),v=(calm?.35:1)*time*rate+odd(i*7),u=frac(v),c=floor(v),a0=TAU*(i/n+.6*odd(i*3+c*11)),first=odd(i+c*5)>.5,hue=first?m.one:m.two,side=m.lean*1.0+(first?-.18:.18),out=m.R*(1.5+1.2*odd(i*5+c)),s0=m.R*(m.in>0?.9:.55)
    const on=s=>{const h=m.in>0?1-s:s,r=s0+out*h,a=a0+.55*h*h*(odd(i+c)>.5?1:-1),z=side*m.R*(.35+1.15*h*h),p=add(add(add(m.at,x,r*cos(a)),y,r*sin(a)),m.axis,z);p[1]-=1.6*m.R*h*h*h*.5;return p}
    const head=u*1.25,tail=max(0,head-.42);let a=on(clip(tail));const parts=4
    for(let j=1;j<=parts;j++){const s=clip(tail+(head-tail)*j/parts),b=on(s);if(len(sub(b,a))>.02){const k=(j/parts)*(1-pow(clip(u),3))*m.light*(1-.6*m.in),far=eye?len(sub(b,eye)):20;pen.glow(a,b,(.016+.004*m.R)*(1.2-.8*s)+.0007*far,7,...mix(hue,[2,2,2],.35*(1-s)).map(w=>w*3.0*k));many++}a=b}
    if(u>.62&&!m.in)for(let j=0;j<2;j++){const e=(u-.62)*1.5/rate,p=add(on(1),[odd(i*9+j+c)-.5,odd(i*4+j+c)*.5,odd(i*6+j+c)-.5],5*e);p[1]-=9.81*.5*e*e*3;const q=add(p,[0,-.10-.55*e,0]);pen.glow(p,q,.018+.0007*(eye?len(sub(p,eye)):20),7,...hue.map(w=>w*2.2*(1-u)/.38));many++}
  }
  return many
}

// ---------------------------------------------------------------- the card
const top_='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'
export const VS=top_+'out vec2 vN;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vN=p;gl_Position=vec4(p,0.,1.);}'
const EYE='in vec2 vN;out vec4 oC;uniform sampler2D uNoise,uDepth;uniform vec3 uF,uR,uU;uniform float uN;const float TAU=6.2831853;\nfloat away(){return uN/max(1.-texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r,1e-7);}\nfloat grain(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}\n'
// What falls on the world. uP: where, and its size. uA: which way it faces, and 1 for a blast. uK: light, front (m), how much front, dark.
export const WORLD_FS=top_+EYE+`uniform int uMany;uniform float uSea,uMode;uniform vec4 uP[4],uA[4],uK[4];uniform vec3 uC[4],uD[4];
void main(){float l=away();vec3 d=uF+uR*vN.x+uU*vN.y,P=d*l,N;bool sea=false;if(uSea<-.05&&d.y<-1e-4){float ts=uSea/d.y;if(ts<l*.995-.6){sea=true;P=d*ts;}}
 N=cross(dFdx(P),dFdy(P));N=dot(N,N)>0.?normalize(N):vec3(0.,1.,0.);if(dot(N,d)>0.)N=-N;if(sea)N=vec3(0.,1.,0.);bool sky=!sea&&l>1800.;
 vec3 sum=vec3(0.),more=vec3(0.);float dim=1.;vec3 e=normalize(d);vec2 w=vec2(0.);if(sea){float far=length(P);w=(textureLod(uNoise,(P.xz-uP[0].xz)*.031,max(0.,log2(far*.01))).rg-.5)*.34+(textureLod(uNoise,(P.xz-uP[0].xz)*.11,max(0.,log2(far*.04))).rg-.5)*.20;}
 for(int i=0;i<uMany;i++){vec3 v=P-uP[i].xyz;float R=uP[i].w,r=length(v),h=dot(v,uA[i].xyz);vec3 hue=mix(uC[i],uD[i],smoothstep(-.8*R,.8*R,h)),c=mix(hue,vec3(max(hue.r,max(hue.g,hue.b))),.18+.5*uA[i].w);
  float m=length(cross(e,uP[i].xyz));dim*=1.-uK[i].w*(.45+.55*exp(-m*m/(30.*R*R+9.)));
  if(sky)continue;
  float reach=7.+4.*R+30.*uA[i].w;sum+=c*uK[i].x*(.25+.75*max(0.,dot(N,-v/max(r,1e-3))))*(R*R+2.)/(r*r*.35+R*R+2.)/(1.+r*r/(reach*reach));
  if(sea){vec3 b=normalize(vec3(e.x,-e.y,e.z)+vec3(w.x,0.,w.y));vec3 B=uP[i].xyz-P;float t=max(0.,dot(B,b)),q=length(B-b*t),V=R*.8+.02*t;more+=c*uK[i].x*exp(-q*q/(V*V))*.55*(.2+.8*pow(1.-min(1.,-e.y),4.));}
  if(uK[i].z>0.){float s=r-uK[i].y,T=.35+.045*uK[i].y,q=textureLod(uNoise,v.xz*.045,0.).r,f=exp(-s*s/(T*T))+(s<0.?.55*exp(s/(T*4.))*smoothstep(.35,.7,q):0.);f*=smoothstep(.15,.75,sea?1.:N.y*.8+.3);more+=(sea?vec3(.85,.95,1.):vec3(.80,.70,.58))*f*uK[i].z*(sea?.55:.42);sum+=c*f*uK[i].z*.6;}}
 sum/=1.+.35*max(sum.r,max(sum.g,sum.b));
 oC=uMode<.5?vec4((1.+sum*(sea?.15:1.05))*dim-1.,0.):vec4((sum*.012+more/(1.+.4*max(more.r,max(more.g,more.b))))*dim,0.);}`
// The air round it: the picture behind, seen through hot air. uSee: the same part of the picture, copied just before.
export const AIR_FS=top_+EYE+`uniform sampler2D uSee;uniform vec4 uBox;uniform vec3 uO;uniform float uR0,uT,uBend;
void main(){float l=away();vec3 d=uF+uR*vN.x+uU*vN.y;float t=dot(uO,d)/dot(d,d),m=length(uO-d*t)/uR0;if(l<t-uR0||m>2.6)discard;
 float k=smoothstep(2.6,1.1,m)*smoothstep(.25,.9,m)*uBend;vec2 g=gl_FragCoord.xy,q=vN*vec2(length(uR)/length(uU),1.)*t*length(uU)/uR0;
 vec2 n=textureLod(uNoise,q*.10+vec2(0.,-uT*.10),0.).rg+textureLod(uNoise,q*.23+vec2(uT*.07,-uT*.17),0.).gr-1.;vec2 to=(g-uBox.xy)/uBox.zw+n*k*.028;
 oC=vec4(textureLod(uSee,clamp(to,.002,.998),0.).rgb,smoothstep(2.6,2.2,m));}`
// The disc, in its own space: z runs the way the first beam goes. uS: radius, how it is bent, how thick the beams are, how it shakes. uG: light, ring, inward, time.
export const DISC_FS=top_+EYE+`uniform vec3 uO,uC,uD;uniform vec4 uS,uG;uniform vec2 uE;uniform int uSteps;
vec3 o,d;float bow;
float skin(vec2 p){float r=length(p)/uS.x,g=atan(p.y,p.x)/TAU;return uS.w*uS.x*.10*r*(textureLod(uNoise,vec2(g*2.,.17+uG.w*.9),1.).r-.5+.5*(textureLod(uNoise,vec2(g*5.,.61-uG.w*1.7),1.).g-.5));}
vec4 film(float t,float l){if(t<.06)return vec4(0.);vec3 p=o+d*t;float r=length(p.xy),x=r/uS.x;if(x>1.3)return vec4(0.);float g=atan(p.y,p.x)/TAU,go=uG.z>.01?-1.:1.,turn=.10*x;
 float n=textureLod(uNoise,vec2(g*6.+turn,.045*x-go*uG.w*.115),0.).r,q=textureLod(uNoise,vec2(g*17.-turn*2.,.07*x-go*uG.w*.23+.4),0.).g,e=.90+.16*textureLod(uNoise,vec2(g*4.+.2,uG.w*.06),0.).r+.07*q;
 float A=1.-smoothstep(e*.90,e,x),lip=exp(-(x-e*.90)*(x-e*.90)*700.)*(.7+.6*q),fil=.18+smoothstep(.40,.74,n)*.45+smoothstep(.46,.78,q)*.85;vec3 N=normalize(vec3(-2.*bow*p.xy,1.));float edge=min(4.,1./max(.05,abs(dot(N,normalize(d)))));
 vec3 hue=dot(N,d)>0.?uC:uD;float w=uS.z/uS.x,hot=exp(-x*x/(w*w*2.2)),I=((.10+.95*fil)*A*(.42+.58*w/(w+x*x))+lip*1.1)*sqrt(edge);
 float white=clamp(hot*1.3+.5*fil*exp(-x*2.6),0.,1.);vec3 c=mix(hue,vec3(max(hue.r,max(hue.g,hue.b)))*1.15,white)*(I+hot*1.6)*clamp((l-t)/.25,0.,1.);return vec4(c,clamp(.8*hot+.48*I,0.,.9));}
void main(){float l=away();o=uO;d=uF+uR*vN.x+uU*vN.y;bow=clamp(uS.y/max(uS.x,.001),-.36,.36)/max(uS.x,.001);float dl=length(d);
 // where this line of sight goes through the disc, twice at most; it trembles, so once more from there
 float A=bow*dot(d.xy,d.xy),B=2.*bow*dot(o.xy,d.xy)-d.z,C=bow*dot(o.xy,o.xy)-o.z,ta=-1.,tb=-1.;
 for(int i=0;i<2;i++){float ca=C+(i==0?0.:skin((o+d*ta).xy)),cb=C+(i==0?0.:skin((o+d*tb).xy));if(abs(A)<1e-5){ta=-ca/(abs(B)<1e-6?1e-6:B);tb=-1.;}else{float ha=B*B-4.*A*ca,hb=B*B-4.*A*cb;ta=ha<0.?-1.:(-B-sqrt(ha))/(2.*A);tb=hb<0.?-1.:(-B+sqrt(hb))/(2.*A);}}
 vec4 a=ta<l?film(ta,l):vec4(0.),b=tb<l?film(tb,l):vec4(0.);if(ta>tb){vec4 k=a;a=b;b=k;}
 // each side's own light, pressed flat against it: added up through the space round it
 vec3 fog=vec3(0.);float aa=dot(d,d),bb=dot(o,d),far=uS.x*1.35,cc=dot(o,o)-far*far,h=bb*bb-aa*cc;
 if(h>0.){float s=sqrt(h),t0=max(.05,(-bb-s)/aa),t1=min(l,(-bb+s)/aa);if(t1>t0){float dt=(t1-t0)/float(uSteps),j=grain();for(int i=0;i<uSteps;i++){vec3 p=o+d*(t0+(float(i)+j)*dt);float r2=dot(p.xy,p.xy),z=p.z-bow*r2,k=abs(z),x2=r2/(uS.x*uS.x),th=uS.x*.10+.05;
   float press=exp(-k/th)*exp(-x2*2.2)*.55,w=uS.z*(1.+2.2*exp(-k/(uS.z*1.3+.1))),flare=exp(-r2/(w*w))*exp(-k/(uS.x*.42))*.75,line=exp(-k*k/(th*th*.05))*exp(-x2*2.6)*1.5;
   vec3 hue=z<0.?uC:uD;fog+=(hue*(press*.75+flare*.7)+vec3(max(hue.r,max(hue.g,hue.b)))*line)*dt*dl/uS.x;}}}
 // the ring that stands round it from the second step on
 vec3 ring=vec3(0.);if(uG.y>.01){float Rr=uS.x*(1.22+.10*sin(uG.w*2.1)),zr=uS.y*.75;vec3 oo=o-vec3(0.,0.,zr);for(int i=0;i<2;i++){float t=max(.05,-dot(oo,d)/aa+(i==0?-Rr:Rr)*.8/dl);vec3 p,c;for(int k=0;k<5;k++){p=oo+d*t;c=vec3(p.xy/max(length(p.xy),1e-4)*Rr,0.);t=max(.05,dot(c-oo,d)/aa);}p=oo+d*t;float m=length(p-c),g=atan(c.y,c.x)/TAU,w=uS.x*.021+.018,q=.35+1.3*smoothstep(.40,.72,textureLod(uNoise,vec2(g*3.-uG.w*.22,.33),0.).r);
   vec3 hue=mix(uC,uD,smoothstep(-w*2.5,w*2.5,p.z));ring+=(mix(hue,vec3(max(hue.r,max(hue.g,hue.b))),.55)*exp(-m*m/(w*w))*1.7+hue*exp(-m*m/(w*w*22.))*.22)*q*uG.y*(t<l?1.:0.);}}
 vec3 c=a.rgb+b.rgb*(1.-a.a)+fog*.9+ring;c*=uG.x;c/=1.+.24*max(c.r,max(c.g,c.b));oC=vec4(c*uE.x,clamp((a.a+b.a*(1.-a.a))*uG.x,0.,.9));}`
// What is left: the white instant, the thin skin of the front, and the cloud with the light inside. uS: cloud, front, how thick, light inside. uG: white, how much front, time, how much of the white is on the whole glass.
export const BLAST_FS=top_+EYE+`uniform vec3 uO,uQ,uC,uD,uAx;uniform vec4 uS,uG;uniform vec2 uE;uniform int uSteps;uniform vec2 uWhite;
${WAY}float puff(vec3 p){float z=p.z*8.,a=floor(z),f=z-a;f=f*f*(3.-2.*f);vec2 o=vec2(.371,.713);return mix(textureLod(uNoise,p.xy+o*a,0.).r,textureLod(uNoise,p.xy+o*(a+1.),0.).r,f);}
float vein;
float thick(vec3 p){vec3 q=p/uS.x;float r=length(q*vec3(1.,1.1,1.));if(r>1.45)return 0.;float a=puff(q*.16+vec3(.1,-uG.z*.006,.3)),b=puff(q*.37+vec3(.6,-uG.z*.014,.1)),c=uSteps>12?puff(q*.85+vec3(.2,-uG.z*.02,.7)):.5;vein=smoothstep(.60,.34,b*.6+c*.4);return smoothstep(0.,.36,.98-r+(a-.5)*.75+(b-.5)*1.05+(c-.5)*.6);}
void main(){float l=away();vec3 d=uF+uR*vN.x+uU*vN.y;float dl=length(d);vec3 o=uQ,sum=vec3(0.);float aa=dot(d,d),keep=1.;
 float R=uS.x*1.45,bb=dot(o,d),h=bb*bb-aa*(dot(o,o)-R*R);if(h>0.&&uS.z>.004){float s=sqrt(h),t0=max(.05,(-bb-s)/aa),t1=min(l,(-bb+s)/aa);if(t1>t0){aim(d);float dt=(t1-t0)/float(uSteps),j=grain();for(int i=0;i<uSteps;i++){float t=t0+(float(i)+j)*dt;float way=clearOf(t);if(way<.004)continue;vec3 p=o+d*t;float q=thick(p);if(q<.01)continue;q*=clamp((l-t)/1.2,0.,1.)*way;
   float r=length(p)/uS.x,k=1.-exp(-q*dt*dl/uS.x*7.*uS.z);vec3 hue=mix(uC,uD,smoothstep(-.7,.7,dot(p,uAx)/uS.x+(q-.5)*.5+(puff(p/uS.x*.22+.4)-.5)*2.2)),in_=mix(hue,vec3(max(hue.r,max(hue.g,hue.b))),.45*exp(-r*r*5.))*uS.w*(1.6*exp(-r*r*4.5)+.35*exp(-r*1.4));
   vec3 c=in_*(.30+1.5*vein)*(1.2-.5*q)+vec3(.13,.125,.135)*(.45+.55*clamp(p.y/uS.x+.4,0.,1.));sum+=c*k*keep;keep*=1.-k;if(keep<.03)break;}}}
 float a=(1.-keep)*min(1.,uS.z*1.3);sum*=min(1.,uS.z*1.3);
 vec3 w=mix(uC,uD,.5);w=mix(w,vec3(max(w.r,max(w.g,w.b))),.7);
 // the front: a skin of pressed air, seen best where you look along it
 if(uG.y>.01){float b2=dot(uO,d),c2=dot(uO,uO)-uS.y*uS.y,h2=b2*b2-aa*c2;if(h2>0.){float s=sqrt(h2);for(int i=0;i<2;i++){float t=(-b2+(i==0?-s:s))/aa;if(t<.1||t>l)continue;vec3 n=(uO+d*t)/uS.y;float e=1.-abs(dot(n,d))/dl,z=textureLod(uNoise,n.xz*.9+n.y*vec2(.4,.7),0.).r*.7+textureLod(uNoise,n.zy*2.3+n.x*.6,0.).g*.5;sum+=mix(w,vec3(1.),.4)*(pow(e,7.)*.42*smoothstep(.25,.85,z)+.007)*uG.y*smoothstep(.1,3.,t*dl);}}}
 if(uG.x>.002){float t=max(0.,-dot(uO,d)/aa),m=length(uO+d*t),q=uWhite.x;sum+=w*uG.x*(2.6*exp(-m*m/(q*q))+.8*exp(-m/uWhite.y))*clamp(1.+(l-t)/(q*4.),.3,1.)+w*uG.x*uG.w;}
 oC=vec4(sum*uE.x,a);}`
export const sources=Object.freeze({world:[VS,WORLD_FS],air:[VS,AIR_FS],disc:[VS,DISC_FS],blast:[VS,BLAST_FS]})

const kits=new WeakMap
function kit(gl){let k=kits.get(gl);if(k)return k;const none=gl.createVertexArray(),make=fs=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,u:null,dead:false}}
  const use=s=>{if(s.dead)return null;if(!s.u){if(!gl.getProgramParameter(s.p,gl.LINK_STATUS)){s.dead=true;console.error('This light is not drawn here:',gl.getProgramInfoLog(s.p),gl.getAttachedShaders?.(s.p)?.map(h=>gl.getShaderInfoLog(h)).join('\n'));return null}s.u={};const n=gl.getProgramParameter(s.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(s.p,i);s.u[a.name.replace('[0]','')]=gl.getUniformLocation(s.p,a.name)}}gl.useProgram(s.p);gl.bindVertexArray(none);return s.u}
  const own={t:null,w:0,h:0};kits.set(gl,k={world:make(WORLD_FS),air:make(AIR_FS),disc:make(DISC_FS),blast:make(BLAST_FS),use,own});return k}
// The part of the glass a ball of that size can touch: [x, y, w, h] in dots, or null when it is behind you.
export function boxOf(at,size,{VP,W,H,u}){
  const w=VP[3]*at[0]+VP[7]*at[1]+VP[11]*at[2]+VP[15];if(w<-size)return null;if(w<size*1.25+.3)return [0,0,W,H]
  const x=(VP[0]*at[0]+VP[4]*at[1]+VP[8]*at[2]+VP[12])/w,y=(VP[1]*at[0]+VP[5]*at[1]+VP[9]*at[2]+VP[13])/w,r=size/sqrt(w*w-size*size)/hypot(...u),X0=floor(clip(((x-r*H/W*1.35)*.5+.5)*W,0,W)),X1=ceil(clip(((x+r*H/W*1.35)*.5+.5)*W,0,W)),Y0=floor(clip(((y-r*1.35)*.5+.5)*H,0,H)),Y1=ceil(clip(((y+r*1.35)*.5+.5)*H,0,H))
  return X1>X0&&Y1>Y0?[X0,Y0,X1-X0,Y1-Y0]:null
}
import {crestBox,heatGlass} from './games/harbor/beam-window.mjs'
// A ring, its lit cloud and the bright point still use blastOf. On the
// circuit, light belongs to the collision, never to every pixel on a feed.
export const glassWhite=(fieldView,calm)=>fieldView?0:calm?.04:.55
export function makeMeeting({phone=false}={}){
  let meets=[],now=0;const left=[],mine=new WeakSet,stats={meets:0,blasts:0,dots:0}
  function paint(bag,list,gone,calm,folk){
    const {gl,W,H}=bag,k=kit(gl),gain=1/clip(bag.gain??1,.35,3),put=p=>{const a=add(p,bag.off),y=gl.worldBend?.drop?.(a[0],a[2])??0;return y?[a[0],a[1]-y,a[2]]:a},steps=phone?8:calm?14:18;let u
    if(bag.fieldView){
      list=list.filter(m=>crestBox(put(m.at),m.R,bag,boxOf))
      gone=gone.filter(g=>crestBox(put(g.at),max(g.S.cloud+g.S.rise,g.S.shell/4),bag,boxOf))
      if(!list.length&&!gone.length){stats.dots=0;return}
    }
    const common=u=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bag.noise);gl.uniform1i(u.uNoise,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bag.depth);gl.uniform1i(u.uDepth,1);gl.uniform1f(u.uN,bag.near)},look=(u,to=v=>v)=>{gl.uniform3fv(u.uF,to(bag.f));gl.uniform3fv(u.uR,to(bag.r));gl.uniform3fv(u.uU,to(bag.u))},quad=()=>gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    gl.bindFramebuffer(gl.FRAMEBUFFER,bag.flat);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.enable(gl.BLEND);stats.dots=0
    const all=[...list.map(m=>({at:put(m.at),R:m.R,ax:m.axis,b:0,k:[1.5*m.light,0,0,m.dark],one:m.one,two:m.two})),...gone.map(g=>({at:put(add(g.at,[0,g.S.rise,0])),R:g.S.cloud*.6,ax:g.axis,b:1,k:[1.0*g.S.glow+4*g.S.white,g.S.shell,g.S.edge,0],one:g.one,two:g.two}))].slice(0,4)
    if(all.length&&(u=k.use(k.world))){common(u);look(u);gl.uniform1f(u.uSea,bag.sea??1);gl.uniform1i(u.uMany,all.length);const fill=(n,by)=>{const a=new Float32Array(4*by.size);all.forEach((q,i)=>a.set(by.of(q),i*by.size));gl[by.size===4?'uniform4fv':'uniform3fv'](u[n],a)},level=v=>{const t=max(...v,1e-6);return v.map(x=>x/t)}
      fill('uP',{size:4,of:q=>[...q.at,q.R]});fill('uA',{size:4,of:q=>[...q.ax,q.b]});fill('uK',{size:4,of:q=>q.k});fill('uC',{size:3,of:q=>level(q.one)});fill('uD',{size:3,of:q=>level(q.two)})
      gl.uniform1f(u.uMode,0);gl.blendFuncSeparate(gl.DST_COLOR,gl.ONE,gl.ZERO,gl.ONE);quad();gl.uniform1f(u.uMode,1);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);quad();stats.dots+=2*W*H}
    for(const m of list){const at=put(m.at)
      if(!phone&&!calm){const box=boxOf(at,m.R*2.6,bag);if(box&&(u=k.use(k.air))){const o=bag.fieldView?heatGlass(k.own,gl,W,H):k.own;gl.activeTexture(gl.TEXTURE2);if(!o.t||o.w!==W||o.h!==H){if(!o.t)o.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);o.w=W;o.h=H}
        gl.bindTexture(gl.TEXTURE_2D,o.t);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,box[0],box[1],box[0],box[1],box[2],box[3]);common(u);look(u);gl.activeTexture(gl.TEXTURE2);gl.uniform1i(u.uSee,2);gl.uniform4f(u.uBox,0,0,W,H);gl.uniform3fv(u.uO,at);gl.uniform1f(u.uR0,m.R);gl.uniform1f(u.uT,m.run%1000);gl.uniform1f(u.uBend,(.5+.25*m.step)*(1+.8*m.in))
        gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.enable(gl.SCISSOR_TEST);gl.scissor(...box);quad();gl.disable(gl.SCISSOR_TEST);gl.bindTexture(gl.TEXTURE_2D,null);stats.dots+=box[2]*box[3]}}
      const box=boxOf(at,m.R*1.55,bag);if(!box||!(u=k.use(k.disc)))continue;const z=m.axis,[x,y]=frame(z),to=v=>[dot(v,x),dot(v,y),dot(v,z)];common(u);look(u,to);gl.uniform3fv(u.uO,to(at.map(v=>-v)));gl.uniform3fv(u.uC,m.one);gl.uniform3fv(u.uD,m.two);gl.uniform4f(u.uS,m.R,m.lean*.85*m.R,min(m.feed,m.R*.5),m.shake);gl.uniform4f(u.uG,m.light,m.ring,m.in,m.run%1000);gl.uniform2f(u.uE,gain,0);gl.uniform1i(u.uSteps,steps)
      gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.enable(gl.SCISSOR_TEST);gl.scissor(...box);quad();gl.disable(gl.SCISSOR_TEST);stats.dots+=box[2]*box[3]}
    for(const g of gone){const S=g.S,at=put(g.at),mid=put(add(g.at,[0,S.rise,0])),box=S.white>.01?[0,0,W,H]:boxOf(at,max(S.cloud*1.5+S.rise,S.edge>.01?S.shell*1.02:0),bag);if(!box||!(u=k.use(k.blast)))continue
      common(u);look(u);gl.uniform3fv(u.uO,at.map(v=>-v));gl.uniform3fv(u.uQ,mid.map(v=>-v));gl.uniform3fv(u.uC,g.one);gl.uniform3fv(u.uD,g.two);gl.uniform3fv(u.uAx,g.axis);gl.uniform4f(u.uS,S.cloud,S.shell,S.thick,S.glow);gl.uniform4f(u.uG,S.white,S.edge,calm?0:g.t,glassWhite(bag.fieldView,calm));gl.uniform2f(u.uE,gain,0);gl.uniform1i(u.uSteps,phone?9:calm?16:22);gl.uniform4fv(u.uSee,seesOf(folk,put));gl.uniform2fv(u.uWhite,whiteOf(S.cloud,len(at),bag.fieldView))
      gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.enable(gl.SCISSOR_TEST);gl.scissor(...box);quad();gl.disable(gl.SCISSOR_TEST);stats.dots+=box[2]*box[3]}
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,bag.into);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
  }
  return {stats,left,
    // One entry of look(). true: it is drawn here, and the old drawing may rest.
    has:q=>mine.has(q),
    add(q,o){
      const {pen,tint,time=0,after=q.gone,body=()=>null,eye=null,calm=false}=o
      if(q.gone){const b=q.fight?.blast??null,how=q.over?.how;if(!b&&!['burst','reached'].includes(how))return false
        const at=b?.at??q.over?.at??q.at,key=at.map(v=>v.toFixed(1)).join();if(!at.every(Number.isFinite))return false
        if(!left.some(g=>g.key===key)){const ids=[0,1].map(k=>(q.who??[]).find(w=>w.side===k)?.id),hues=ids.map(i=>tint(i??0)),x=ids.map(i=>i===undefined?null:body(i));left.push({key,transfer:q.fight?.front?.phase==='drive',at:[...at],axis:x[0]&&x[1]?unit(sub(x[1],x[0])):[1,0,0],one:hues[0],two:hues[1],energy:num(b?.energy,num(q.over?.energy,joules(q))),reach:num(b?.reach,0),born:time-max(0,num(b?.ago,after))});while(left.length>FEW)left.shift()}
        mine.add(q);return true}
      const m=meetOf(q,{tint,calm,time,body});if(!m||![...m.at,...m.axis,m.R,m.light].every(Number.isFinite))return false
      if(q.fight?.front){const k=q.fight.front.disc;m.R*=k;m.light*=k;m.dark*=k;m.shake*=k}
      meets.push(m);mine.add(q);if(pen){drawTorn(pen,m,{eye,time,calm});pen.lamp?.(m.at,(120+90*m.step)*m.light,mix(m.one,m.two,.5))}return true},
    // The stream of whoever is losing goes thin and dim, and both run dry in the last quarter of a second.
    pressed(q){if(q.gone||!q.lines)return q.lines??[];const g=q.fight,p=g?.power,u=g?.step===3&&typeof g.to==='number'&&g.to<DRAWN?1-max(0,g.to)/DRAWN:0;return q.lines.map(was=>{const l=straight(was,q.at),mine=p?.[l.side],foe=p?.[1-l.side],worse=Number.isFinite(mine)&&Number.isFinite(foe)?clip((foe-mine)*2.5):0;return worse||u?{...l,power:l.power*(1-.35*worse)*(1-.7*u)}:l})},
    clear(){meets=[];left.length=0},
    show(view,{time=0,calm=false,air=1,folk=null}={}){
      const first=view.old??view,list=meets.slice(0,FEW);meets=[];now=time;for(let i=left.length-1;i>=0;i--)if(time-left[i].born>LASTS||time<left[i].born-.5)left.splice(i,1)
      const gone=left.map(g=>({...g,t:max(0,now-g.born),S:blastOf(g,max(0,now-g.born),calm)}));stats.meets=list.length;stats.blasts=gone.length
      if((list.length||gone.length)&&air>.02){const had=first.beams;first.beams=bag=>{had?.(bag);paint(bag,list,gone,calm,folk)}}
    }}
}
