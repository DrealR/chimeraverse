// Stand-ins for the daylight law and the air law.
//
// Rule: light arrives from the star, from the sky, and from whatever it struck on the
// way. What is polished shows you the place it stands in. Mass: the rooms behind the
// glass, the lamp behind the paper, the person who walks past it.
import {PARTS as P} from './shape.mjs'
import {MAT} from '../../fight/flesh/body.mjs'
export const env=`
uniform vec3 uSun,uSunCol,uZen,uHorA,uHorB,uGnd;uniform float uDay;
vec3 env(vec3 d){float s=max(dot(d,uSun),0.);vec2 f=d.xz/max(length(d.xz),1e-4),g=uSun.xz/max(length(uSun.xz),1e-4);float w=dot(f,g)*.5+.5;
 vec3 h=mix(uHorB,uHorA,w*w),c=mix(h,uZen,pow(clamp(d.y,0.,1.),.42));return mix(c,uGnd,smoothstep(.0,-.16,d.y)*.85);}
vec3 skyLight(float y){return mix(uGnd*.8+uHorA*.12,uZen*.85+uHorB*.35,y*.5+.5);}
`
export const light=`
uniform sampler2D uMat;uniform sampler2DShadow uShade;uniform mat4 uSunVP;uniform vec4 uLamp[8];uniform vec3 uLampC[8];uniform float uSoft,uCheap;uniform vec3 uBy;
vec3 lampBy=vec3(0.); // on the way between worlds the walls are measured from one place and the lamps, with the fighters, from another: how far apart
vec4 lookA(int id){return RD(texelFetch(uMat,ivec2(id,0),0));}
vec4 lookE(int id){return RD(texelFetch(uMat,ivec2(id,1),0));}
float sunMap(vec3 p,vec3 n,int taps,float turn){vec4 q=uSunVP*vec4(p+n*.10,1.);vec3 s=q.xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;
 float a=0.;for(int i=0;i<taps;i++){float r=sqrt((float(i)+.5)/float(taps)),g=float(i)*2.39996+turn;a+=RD(texture(uShade,vec3(s.xy+vec2(cos(g),sin(g))*r*uSoft,s.z-.0004)));}return a/float(taps);}
// light that comes round corners: a few wide looks through the 4 m picture of the city
vec4 cone(vec3 p,vec3 d,float open){vec3 c=vec3(0.);float a=0.,t=3.4;for(int i=0;i<CONE;i++){float w=max(t*open*2.,4.);vec4 g=glowAt(p+d*t,log2(w*.25));c+=(1.-a)*g.rgb;a+=(1.-a)*clamp(g.a*1.15,0.,1.);if(a>.97)break;t+=w*.95;}return vec4(c,1.-a);}
vec3 around(vec3 p,vec3 n,float turn,out float sky){vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):vec3(1.,0.,0.)),B=cross(n,T),c=vec3(0.);float all=0.;sky=0.;
 for(int i=0;i<CONES;i++){vec3 d=n;float w=.34;if(i>0){float g=float(i)*6.2831853/float(CONES-1)+turn;d=normalize(n*.62+(T*cos(g)+B*sin(g))*.78);w=.66/float(CONES-1);}vec4 k=cone(p,d,i>0?.52:.45);c+=w*(k.rgb*1.7+k.a*skyLight(d.y));sky+=w*k.a;}
 return c;}
vec3 seenIn(vec3 o,vec3 r,Hit h){ // a quick answer for what a mirror shows
 vec3 p=o+r*h.t;settle(p,max(h.t*uPx*8.,.05),h);vec4 A=lookA(h.id),E=lookE(h.id);float nl=max(dot(h.n,uSun),0.);vec3 b=glowAt(p+h.n*4.,1.).rgb;return A.rgb*(uSunCol*nl*.9*(nl>0.?sunMap(p,h.n,1,0.):0.)+skyLight(h.n.y)*.6+b)+E.rgb*(h.part==${P.frame}||h.part==${P.spandrel}?.1:.6);}
float ggx(vec3 n,vec3 v,vec3 l,float rough,float f0,out float fr){vec3 h=normalize(l-v);float a=max(rough*rough,.004),nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,-v),.02),d=nh*nh*(a*a-1.)+1.;fr=f0+(1.-f0)*pow(max(0.,1.-dot(-v,h)),5.);float k=a*.5;return a*a/(3.14159*d*d)*fr*nl/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 light(vec3 at,vec3 n,vec3 flat_,vec3 v,Matter m,float px,float turn,float near_,bool man){
 vec3 N=normalize(n+m.bump);float nl=dot(N,uSun);if(dot(flat_,uSun)<=0.)nl=min(nl,0.);float sh=0.;
 if(nl>0.){sh=sunMap(at,flat_,TAPS,turn);if(sh>.01&&near_>0.){Hit q;if(march(at+flat_*max(.03,px),uSun,0.,8.,CONTACT,4.,false,q))sh=0.;}}
 vec3 S=uSunCol*sh;vec4 q=man?beside(at,N,60.):bounced(at,N);if(q.w<.98&&!man){vec4 b=beside(at,N,26.);q=mix(b,vec4(q.rgb,1.),q.w);}
 vec3 sky=q.rgb;if(q.w<.98){float open;vec3 k=around(at+flat_*1.2,N,turn,open)*1.55+skyLight(N.y)*.26;sky=mix(k,sky,q.w);}
 // small corners: how much room there is right in front of the surface
 float ao=1.;if(near_>0.){Lot L=lotAt(ivec2(floor((at.xz*.5+66.)/12.)));OPEN=0;float a=0.;a+=max(0.,.25-building(L,at+flat_*.25,px))*1.5;a+=max(0.,.8-building(L,at+flat_*.8,px))*.55;ao=clamp(1.-a*1.1,.18,1.);}
 vec3 base=m.color*(1.-m.metal),c=base*(S*max(nl,0.)*.9+sky*ao*1.05);
 vec3 r=reflect(v,N);float f0=mix(.04,.0,m.metal),gloss=1.-m.rough;vec3 F0=mix(vec3(.04+.03*m.clear),m.color,m.metal);float nv=max(dot(-v,N),0.);vec3 fr=F0+(max(vec3(gloss),F0)-F0)*pow(max(0.,1.-nv),5.);
 vec3 mir;if(m.rough<.30&&uCheap<.5&&near_>0.){Hit q;q.id=0;if(march(at+flat_*.08,r,0.,240.,MIRROR,10.,false,q))mir=mix(seenIn(at+flat_*.08,r,q),env(vec3(r.x,abs(r.y)+.02,r.z)),1.-exp(-q.t*.0016));else mir=env(vec3(r.x,abs(r.y)*.98+.01,r.z));}
 else{vec4 k=cone(at+flat_*1.5,r,mix(.12,.6,m.rough));mir=k.rgb*1.7+k.a*env(normalize(vec3(r.x,mix(r.y,abs(r.y)+.05,.6),r.z)));}
 c+=mir*fr*mix(1.,ao,.7)*(m.metal>.5?1.15:1.);
 float f;if(nl>0.){float g=ggx(N,v,uSun,max(m.rough,.05),.04+.03*m.clear,f);c+=S*min(g,18.)*mix(vec3(1.),m.color*22.,m.metal)*.9;}
 for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-lampBy-at;float d2=dot(l,l);l*=inversesqrt(max(d2,1e-4));float q=uLamp[i].w/(d2+16.);c+=uLampC[i]*q*(base*(max(dot(N,l),0.)+.06)+fr*pow(max(dot(r,l),0.),mix(60.,8.,m.rough))*.6*(gloss+.2))*mix(.5,1.,ao);}
 c+=m.glow;if(man){float sf_=smoothstep(-.25,.75,N.y)*.78+.22*smoothstep(-.2,.8,dot(N,uSun));c+=max(uZen*.85+uHorA*.35,vec3(.16,.22,.30))*pow(max(0.,1.-nv),2.4)*sf_*.62*mix(.45,1.,ao);}return man?parted(c,sky,at,N,v):c;}

// Rule: a person is lit by the flesh law's laws, with the city's own sun, its bounced light and its lamps in place of the flesh law's plain sky.
vec3 person_(vec3 at,vec3 N,vec3 V,int tag,vec3 al,float rough,float metal,float ao,float sh,float seed,bool own){
 bool hair=tag==${MAT.hair}||tag==${MAT.brow},skin=tag==${MAT.skin}||tag==${MAT.lid},eye=tag==${MAT.eye};vec3 T=vec3(0.);if(hair){vec3 X=lieX(N);float a=(rough-.5)*6.2831853;T=X*cos(a)+cross(N,X)*sin(a);rough=.35;}
 float clear=tag==${MAT.plate}?.9*smoothstep(1.,.75,metal):eye||tag==${MAT.light}?1.:0.,velvet=tag==${MAT.body}?.6*(1.-metal):tag==${MAT.sheet}?.75*(1.-metal):0.;
 float nv=max(dot(N,-V),1e-3);vec3 L=uSun,H=normalize(L-V),S=uSunCol*sh,R=reflect(V,N);float ln=dot(N,L),nl=max(ln,0.),occ=mix(.18,1.,ao*ao*(3.-2.*ao));
 vec3 up=skyLight(N.y),round_=skyLight(R.y);if(!own){vec4 a=beside(at,N,60.),b=beside(at,R,60.);up=mix(up,a.rgb,a.w);round_=mix(round_,b.rgb,b.w);}
 vec3 far_;if(own||rough>.55&&clear<=0.)far_=round_;else{vec4 k=cone(at+N*.6,R,.14);far_=min(k.rgb*1.7+k.a*env(R),vec3(4.));}
 vec3 f0=mix(vec3(.034),al,metal),df=al*(1.-metal),col;float a2=rough*rough;a2*=a2;float nh=max(dot(N,H),0.),lh=max(dot(L,H),0.),g=nh*nh*(a2-1.)+1.,D=a2/(g*g),k=rough*rough*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);vec3 F=f0+(1.-f0)*pow(max(0.,1.-lh),5.);
 vec4 r4=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a4+r4.zw;float hood=clamp(pow(nv+occ,exp2(-16.*rough-1.))-1.+occ,0.,1.);
 if(hair){float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),s1=(seed-.5)*.16;vec3 A=normalize(T+N*(-.10+s1)),B=normalize(T+N*(.12+s1));float h1=dot(A,H),h2=dot(B,H),p1=pow(sqrt(max(0.,1.-h1*h1)),110.),p2=pow(sqrt(max(0.,1.-h2*h2)),22.),wrap=clamp(ln*.6+.4,0.,1.),back=pow(clamp(dot(V,L),0.,1.),4.)*.5;
  col=al*(S*(sl*wrap*.62+back)+up*occ*.95)+S*wrap*(p1*.34+p2*al*1.5)*occ+(up*.35+min(far_,vec3(1.6))*.10)*occ*pow(sv,3.)*(.10+al*.6)*(.4+.6*(1.-nv));
 }else{vec3 d;
  if(skin){vec3 w=vec3(.28,.12,.07);d=clamp((ln+w)/(1.+w),0.,1.);d*=d;d=mix(d,vec3(nl),.45)*mix(pow(vec3(sh),vec3(.55,.9,1.)),vec3(sh),.5);col=df*(uSunCol*d*.9+up*mix(vec3(occ),pow(vec3(occ),vec3(.75,1.,1.1)),.8)*1.05);}
  else{float w=velvet*.25;d=vec3(clamp((ln+w)/(1.+w),0.,1.)*sh);if(tag==${MAT.sheet})d+=clamp(-ln,0.,1.)*sh*.55*(1.-metal)*vec3(1.1,1.,.95);col=df*(uSunCol*d*.9+up*occ*1.05);}
  col+=min(D*G*F,vec3(9.))*S*nl+mix(far_,round_,clamp(rough*1.35-.18,0.,1.))*(f0*ab.x+ab.y)*hood*1.05;
  if(clear>0.){float c2=.0036,q=nh*nh*(c2-1.)+1.,fc=.04+.96*pow(max(0.,1.-nv),5.);col=col*(1.-fc*clear)+clear*(far_*fc*hood*(eye?1.:.8)+S*min(c2/(q*q)*.012,eye?20.:7.)*nl);}
  if(velvet>0.)col+=al*velvet*(S*nl*1.3+up*occ)*pow(max(0.,1.-nv),3.)*1.5;
 }
 for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-lampBy-at;float d2=dot(l,l),q=uLamp[i].w/(d2+16.);l*=inversesqrt(max(d2,1e-4));vec3 h=normalize(l-V);float n2=max(dot(N,h),0.),g2=n2*n2*(a2-1.)+1.;col+=uLampC[i]*q*(clamp(dot(N,l)*.85+.15,0.,1.)*df+min(a2/(g2*g2),9.)*(f0+.02)*.35*max(dot(N,l),0.)+al*.05)*mix(.45,1.,occ);}
 if(!own&&!eye){float sf_=smoothstep(-.25,.75,N.y)*.78+.22*smoothstep(-.2,.8,dot(N,uSun));col+=max(uZen*.85+uHorA*.35,vec3(.16,.22,.30))*pow(max(0.,1.-nv),2.4)*sf_*.62*mix(.45,1.,occ);}
 return own?col:parted(col,up,at,N,V);}

// ---- rooms. A pane is lit by the block it stands in, so the lights are the same lights.
vec3 person(vec2 q,float seed,out float a){float x=q.x-sin(uT*.13+seed*40.)*.9;vec2 e=vec2(x,q.y);float b=min(length(e-vec2(0.,1.62))-.13,max(abs(e.x)-.21+.05*e.y,abs(e.y-.75)-.75));a=smoothstep(.03,-.03,b)*uW[5];return vec3(.05,.03,.02);}
vec3 room(vec3 v,vec3 n,vec2 q,vec2 size,float deep,vec3 lamp,float seed,float px){ // q: metres from the middle of the pane
 vec3 T=normalize(vec3(-n.z,0.,n.x));vec3 r=vec3(dot(v,T),v.y,max(-dot(v,n),.02)),o=vec3(q,0.),b=vec3(size*.5,deep);vec2 s=vec2(r.x<0.?-1.:1.,r.y<0.?-1.:1.);r.xy=s*max(abs(r.xy),1e-5);vec3 k=(b*vec3(s,1.)-o)/r;float t=min(k.x,min(k.y,k.z));vec3 h=o+r*t;
 float lampy=exp(-3.2*length(vec2(h.x/size.x*1.6,(h.y-size.y*.5)/size.y*.8))),wall=t==k.z?1.:t==k.y?(r.y>0.?1.5:.55):.72;vec3 paint=mix(vec3(1.,.93,.80),vec3(.86,.72,.60),fract(seed*7.3));
 vec3 c=lamp*paint*wall*(.30+1.25*lampy);if(t==k.y&&r.y>0.)c+=lamp*2.2*smoothstep(.34,.22,max(abs(h.x)/size.x*1.4,abs(h.z-deep*.45)/deep));
 if(t==k.z){float shelf=step(.55,fract(seed*13.1))*step(abs(h.y+.2*size.y)-.42*size.y,0.)*(.35+.65*step(.12,abs(fract(h.y*2.2)-.5)));c*=1.-.5*shelf;}
 float z=deep*.45;vec2 at=(o+r*(z/r.z)).xy;if(z/r.z<t&&fract(seed*23.7)>.62){float a;vec3 w=person(vec2(at.x,at.y+size.y*.5),seed,a);c=mix(c,w*lamp,a);}
 float drape=step(.7,fract(seed*31.))*step(size.x*(.5-.33*fract(seed*3.)),abs(q.x));c=mix(c,lamp*vec3(.6,.32,.2)*(.4+.3*sin(q.x*38.)),drape*.8);
 return c;}
vec3 lantern(vec3 v,vec3 n,float up,vec3 lamp){float f=max(dot(-v,n),0.);return lamp*(.35+.75*f*f)*(1.05-.35*abs(up));}
`
export const air=`
uniform float uFog,uFogH;uniform float uHigh;
vec3 air(vec3 c,vec3 at,vec3 d,float t){float h0=max(0.,uHigh),h1=max(0.,at.y),dh=h1-h0,dens=abs(dh)<1.?exp(-h0/uFogH):(exp(-h0/uFogH)-exp(-h1/uFogH))*uFogH/dh;float f=1.-exp(-max(0.,t-12.)*uFog*dens);
 vec3 e=env(normalize(vec3(d.x,max(d.y,.03),d.z)));float s=max(dot(d,uSun),0.);e+=uSunCol*uW[4]*(pow(s,8.)*.05+pow(s,60.)*.12);return mix(c,e,f*.88);}
`
