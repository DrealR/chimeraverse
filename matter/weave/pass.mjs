// The pictures weave draws on the way to the last one.
import {head,oct,march} from './march.mjs'
import {helpers,form,lots,PARTS as P} from './shape.mjs'
import {seen} from './see.mjs'
import {WALL} from '../../fight/clearing.mjs'
import {FROM} from './loose.mjs'
import {matter} from './matter.mjs'
import {env,light,air} from './light.mjs'
import {shard,flesh,moverVS,moverFS} from './body.mjs'
import {kept} from './day.mjs'
import {MAT} from '../../fight/flesh/body.mjs'
import {PAINT} from '../../fight/flesh/look.mjs'
import {lie} from './mesh.mjs'
import {coats} from '../../fight/city.mjs'

export const RIM='.0045' // how wide the outline of a person is, as a share of the picture's height
export const quadVS=head+`void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,1.,1.);}`
export const nilFS=head+`void main(){}`
// The faces of the blocks, grown a little, say where a ray may start.
export const hullVS=head+`layout(location=0)in uvec2 a;uniform mat4 uVP;uniform vec3 uOff;uniform float uFlip,uGrow;
void main(){vec3 c=vec3(float(a.x&255u),float(a.x>>8&255u),float(a.x>>16&255u));uint f=a.x>>24&7u;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 n=vec3(0.),U,V;float s=(f&1u)==0u?1.:-1.;
 if(f<2u){n.x=s;U=vec3(0,0,1);V=vec3(0,1,0);}else if(f<4u){n.y=s;U=vec3(1,0,0);V=vec3(0,0,1);}else{n.z=s;U=vec3(1,0,0);V=vec3(0,1,0);}
 if((f<4u)==((f&1u)==0u))q.x=1.-q.x;vec3 p=c+.5+n*(.5+uGrow)+(U*(q.x-.5)+V*(q.y-.5))*(1.+2.*uGrow);if(c.y==0.&&f!=2u&&q.y==0.)p.y-=1.6;
 vec3 w=(p-vec3(72.,0.,72.))*2.+uOff;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`
export const hullFS=head+`layout(location=0)out vec4 oC;void main(){oC=vec4(gl_FrontFacing?1.:0.);}`
export const boxVS=head+moverVS
const ray=`uniform vec3 uEye,uF,uR,uU;uniform vec2 uRes,uJit;uniform float uN,uFlip;
vec3 way(out float L){vec2 n=gl_FragCoord.xy/uRes*2.-1.+uJit;vec3 r=uF+uR*n.x+uU*n.y;L=length(r);return r/L;}
`
export const cityFS=(o={})=>head+(o.count?'#define COUNT\n':'')+'#define LOOSE (uLoose>0.)\nuniform float uLoose;\n'+helpers+form+lots+march+oct+seen+ray+`
layout(location=0)out uvec4 oG;uniform sampler2D uStart,uSide;uniform int uMost;uniform float uClose;
void main(){ivec2 k=ivec2(gl_FragCoord.xy);float z=texelFetch(uStart,k,0).r,L;vec3 d=way(L);bool low=uClose>.5&&d.y<0.;if(z>=1.&&!low)discard;float t=!low&&texelFetch(uSide,k,0).r>.5?max(uN/(1.-z)*L*.998-.12,0.):0.;
 float g,s,m;bool open=uFlip<.5&&window(d,g,s,m)&&g<1.&&s-${WALL}>0.;if(open)t=max(t,s-${WALL});
 Hit h;if(!march(uEye,d,t,2e4,uMost,1.,open,h))discard;vec3 p=uEye+d*h.t;if(uFlip>.5&&p.y<-.3)discard;
 settle(p,max(h.t*uPx,.0012),h);{float b=dot(h.n,d);if(b>-.02)h.n=normalize(h.n-d*(b+.02));}
 oG=uvec4(floatBitsToUint(h.t),packN(h.n),uint(h.part)|uint(h.id)<<8|1u<<14,uint(h.lot.x>=0?h.lot.x+11*h.lot.y:127)|uint(clamp(h.c.x,0,143))<<7|uint(clamp(h.c.y,0,79))<<15|uint(clamp(h.c.z,0,143))<<22);
 gl_FragDepth=clamp(1.-uN*L/h.t,0.,.9999999);
#ifdef COUNT
 oG.y=uint(reads);oG.z=uint(steps)|1u<<14;
#endif
}`
export const thingFS=head+helpers+form+oct+shard+flesh+moverFS
export const lightFS=({phone=false,count=false}={})=>head+(count?'#define COUNT\n':'')+`#define TAPS ${phone?4:8}
#define CONES ${phone?4:6}
#define CONE ${phone?4:6}
#define CONTACT ${phone?10:22}
#define MIRROR ${phone?20:46}
`+helpers+form+lots+march+matter+kept+env+lie+light+air+oct+seen+ray+`
layout(location=0)out vec4 oC;uniform highp usampler2D uG;uniform vec3 uEyeB,uTint[4],uSeeC[2];uniform float uEmit,uApart,uTurn;
// How much of what lies close around this point is no longer a person: nothing well inside a body, all of it on the outline.
float outline(){ivec2 k=ivec2(gl_FragCoord.xy),top=ivec2(uRes)-1;float r=max(1.5,uRes.y*${RIM}),s=0.;for(int i=0;i<12;i++){float a=float(i)*2.39996;uint w=texelFetch(uG,clamp(k+ivec2(round(vec2(cos(a),sin(a))*r*sqrt((float(i)+1.)/12.))),ivec2(0),top),0).z>>14&7u;if(w!=3u&&w!=5u)s+=1.;}return smoothstep(0.,.3,s/12.);}
float line(float x,float w,float f){float d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.5,d))*clamp(1.4-f*2.4,0.,1.);}
// The corner of a block, as the first picture shaded it: from its neighbours. A worn edge counts as the face it leans to most.
float corner(ivec3 c,vec3 n,vec3 l){uint w=cellAt(c);vec3 a=abs(n);ivec3 N=a.y>=a.x&&a.y>=a.z?ivec3(0,n.y<0.?-1:1,0):a.x>=a.z?ivec3(n.x<0.?-1:1,0,0):ivec3(0,0,n.z<0.?-1:1),U=N.x!=0?ivec3(0,0,1):ivec3(1,0,0),V=N.y!=0?ivec3(0,0,1):ivec3(0,1,0);vec2 q=clamp(vec2(dot(l,vec3(U)),dot(l,vec3(V)))*.5+.5,0.,1.);float k[4];
 for(int i=0;i<4;i++){ivec3 u=U*((i&1)*2-1),v=V*((i>>1)*2-1);float x=nb(w,N+u)?1.:0.,y=nb(w,N+v)?1.:0.;k[i]=x*y>0.?0.:(3.-x-y-(nb(w,N+u+v)?1.:0.))/3.;}
 float o=mix(mix(k[0],k[1],q.x),mix(k[2],k[3],q.x),q.y);return mix(.24,1.,o*o*(3.-2.*o));}
// The pane this point belongs to: its middle, its size, where we are on it, which way it looks.
vec3 pane(Lot L,vec3 p,int part,out vec2 at,out vec2 size,out vec3 n){vec3 q=vec3(p.x-L.a.x,p.y,p.z-L.a.y);int k=int(L.a.z+.5);float c=1.,s=0.,h=L.b.x,Y=q.y*.5,D,pitch,y0,tall;
 if(k==1){float an=L.b.y*(Y-.5)/h;c=cos(an);s=sin(an);}vec3 u=vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s);bool sx=abs(u.x)>abs(u.z);float al=sx?u.z:u.x,sg=sign(sx?u.x:u.z);
 if(k==2){float t=clamp(floor((q.y-4.)/14.),0.,L.b.w-1.),w=max(2.,L.a.w-floor(t*.55));D=(w+.5)*2.-.35;pitch=2.*D/(w<2.5?3.:w<3.5?4.:5.);y0=4.+t*14.+1.1;tall=7.9;}
 else{float j=0.;for(int i=0;i<3;i++)if(Y>=tierTop(L,j))j+=1.;float W=wideAt(L,j);
  if(k==1){D=(W+.42)*2.-.7;pitch=2.*D/max(2.,floor(D*2./1.6+.5));y0=4.+floor((q.y-4.)/S)*S+.36;tall=S-.72;}
  else if(k==3){D=(W+.45)*2.-1.;pitch=2.*D/max(1.,floor(D*2./3.3+.5));y0=floor(q.y/12.)*12.+3.1;tall=5.1;}
  else{D=(W+.45)*2.;pitch=2.*D/max(2.,floor(D*2./2.4+.5));y0=4.+floor((q.y-4.)/10.)*10.+.05;tall=1.9;}}
 float i=clamp(floor((al+D)/pitch),0.,floor(2.*D/pitch-.5)),m=-D+(i+.5)*pitch;at=vec2(al-m,q.y-y0-tall*.5);size=vec2(pitch,tall);if(sx?sg>0.:sg<0.)at.x=-at.x;
 vec3 N=sx?vec3(sg,0.,0.):vec3(0.,0.,sg),o=N*(D-.3)+vec3(sx?0.:m,0.,sx?m:0.);n=vec3(N.x*c-N.z*s,0.,N.z*c+N.x*s);o=vec3(o.x*c-o.z*s,0.,o.z*c+o.x*s);return vec3(o.x+L.a.x,y0+tall*.5,o.z+L.a.y);}
vec3 oldWay(vec3 at,vec3 N,vec3 V,vec3 al,float gloss,float kind,float ao,vec3 em,float sh){
 float nl=dot(N,uSun);vec3 S=uSunCol*sh,up=mix(uGnd*.8+uHorA*.12,uZen*.85+uHorB*.35,N.y*.5+.5),c=al*(S*max(nl,0.)*.9+up*ao*1.05),r=reflect(V,N);float s=max(dot(r,uSun),0.);vec3 e=env(r)+uSunCol*(pow(s,420.)*5.+pow(s,28.)*.10);float f0=gloss>.6?.09:.035,fr=f0+(1.-f0)*pow(max(0.,1.-max(dot(-V,N),0.)),5.);
 if(kind==4.){vec3 m=e*al*2.;c=mix(c,m*ao+al*S*pow(s,22.)*4.,gloss*.7);}else c+=e*fr*gloss*ao*1.35+S*pow(s,mix(30.,380.,gloss))*gloss*1.8;
 for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-lampBy-at;float d2=dot(l,l),q2=uLamp[i].w;l*=inversesqrt(max(d2,1e-4));float a=q2/(d2+16.);c+=uLampC[i]*a*(max(dot(N,l),0.)*al+pow(max(dot(r,l),0.),30.)*gloss*.6+al*.06)*mix(.55,1.,ao);}
 return c+em;}
void main(){uvec4 g=texelFetch(uG,ivec2(gl_FragCoord.xy),0);int kind=int(g.z>>14&7u);if(kind==0)discard;
 float L_;vec3 d=way(L_);float t=uintBitsToFloat(g.x),px=max(t*uPx,.0012);vec3 n=openN(g.y);int part=int(g.z&255u),id=int(g.z>>8&63u|g.z>>21&64u);if(kind>3)id&=63; // one that brought its own paint keeps something else at bit 27
 bool own=uApart>.5&&kind>1;vec3 at=(own?uEyeB:uEye)+d*t;if(!own)lampBy=uBy;
#ifdef COUNT
 n=vec3(0.,1.,0.);
#endif
 vec4 A=lookA(id),E=lookE(id);float turn=uTurn+fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,far_=smoothstep(170.,40.,t);
 vec3 al=A.rgb,em=vec3(0.),glow=vec3(0.);float gloss=A.a,sort=E.a,ao=1.;vec3 no=n;Matter m;bool mover=kind>1;
 vec4 grain=noiseAt((abs(n.y)>.5?at.xz:abs(n.x)>.5?at.zy:at.xy)*.21,px*.21);al*=.80+.42*grain.b;
 ivec3 c=ivec3(int(g.w>>7&255u),int(g.w>>15&127u),int(g.w>>22&255u));int lot=int(g.w&127u);
 if(!mover){float hash=rnd(hash3(c));em=E.rgb*(.55+.9*hash);
  if(lot<121){ // a piece of a building
   Lot L=lotAt(ivec2(lot%11,lot/11));int k=int(L.a.z+.5);em=vec3(0.);
   if(part==${P.glass}||part==${P.ribbon}||part==${P.niche}||part==${P.paper}){vec2 q,size;vec3 pn,mid=pane(L,at,part,q,size,pn);ivec3 pc=cellOf(anchor(L,mid));int pid=int(cellAt(pc)&63u);if(k==3&&pid!=22)pid=6;if(k==3&&pid==22)pid=22;vec4 pe=lookE(pid);float seed=rnd(hash3(ivec3(floor(mid*1.7))));bool lit=dot(pe.rgb,vec3(1.))>.4;vec3 lamp=pe.rgb*(.55+.9*seed);
    if(part==${P.paper}){em=mix(lamp,lantern(d,n,q.y/size.y*2.,lamp)*1.15,uW[3]);if(lit&&uW[5]>0.&&fract(seed*41.3)>.55){float a;person(vec2(q.x*1.05,q.y+size.y*.5),seed,a);em*=1.-.62*a;}}
    else{if(!lit)lamp=skyLight(.2)*vec3(.050,.056,.066)*(.4+.6*seed);vec3 inside=lamp;if(uW[3]>0.&&t<420.&&abs(n.y)<.5)inside=mix(lamp,room(d,pn,q,size,k==4?5.:3.6,lamp*(lit?1.05:.5),seed,px),uW[3]*smoothstep(420.,200.,t));em=inside;if(pid==9)em+=pe.rgb*.35;}}
   else if(part==${P.screen}){vec2 s=floor(vec2(at.x*2.,at.y*3.));float w=fract(sin(dot(s,vec2(41.3,289.1)))*917.3),b=step(.45,fract(w+floor(uT*1.4+s.y*.13)*.271)),sw=smoothstep(.0,.08,fract(at.y*.035-uT*.22))*smoothstep(.2,.08,fract(at.y*.035-uT*.22));vec2 dotp=abs(fract(at.xy*vec2(6.,6.))-.5);em=lookE(21).rgb*(.18+.9*b*w+1.7*sw)*mix(1.,1.7*smoothstep(.45,.25,max(dotp.x,dotp.y)),uW[3]*fine(.16,px));id=21;}
   else if(part==${P.lamp}){em=k==2?lookE(19).rgb*mix(1.,.45+.75*max(dot(-d,n),0.),uW[3]):k==4?lookE(29).rgb*(.35+1.5*pow(.5+.5*sin(uT*2.6),8.)):vec3(0.);}
   else if(id==9&&part==${P.frame})em=E.rgb*.5;
   A=lookA(id);al=A.rgb*(.80+.42*grain.b);gloss=A.a;sort=lookE(id).a;if(part==${P.glass}||part==${P.ribbon}||part==${P.niche}){al=vec3(.03);gloss=.9;sort=1.;}
  }else if(part==${P.block}){ // a block by itself. Its painted lines leave as the edges join.
   vec3 l=at-middle(c);float w=1.-uW[1];if(w>0.){vec3 f=abs(n);bool side=f.y<.5;vec2 u=clamp((side?vec2(f.x>.5?l.z:l.x,l.y):l.xz)*.5+.5,0.,1.);float f1=px*.5;vec3 a0=al,e0=em;float s=0.,g0=gloss;
    if(sort==1.){s=max(line(u.x*2.,.035,f1*2.),line(u.y*2.+.5,.03,f1*2.));al=mix(al,vec3(.10,.12,.14),s);gloss=mix(gloss,.15,s);if(side&&dot(E.rgb,vec3(1.))>.4)em*=1.-.75*s;}
    else if(sort==2.){s=line((side?u.x:u.y)*5.,.07,f1*5.);al*=(1.-.55*s)*(.8+.4*fract(floor(u.x*5.)*.37+hash));al*=1.-.4*line(u.y,.02,f1);}
    else if(sort==3.){s=max(line(u.x*3.,.05,f1*3.),line(u.y*4.,.05,f1*4.));al*=1.-.75*s;em*=1.-.86*s;}
    else if(sort==4.){s=max(line(u.x,.022,f1),line(u.y*2.,.03,f1*2.));vec2 q=abs(fract(u*vec2(4.,2.))-.5);al*=1.-.5*s+smoothstep(.13,.07,length(q-vec2(0.,.36)))*far_*.5;gloss*=1.-.4*s;}
    else if(sort==5.){float y=u.y*4.,o=floor(y)*.5;s=max(line(y,.05,f1*4.),line(u.x*2.+o,.035,f1*2.));al*=(1.-.45*s)*(.78+.45*fract(sin(dot(floor(vec2(u.x*2.+o,y))+floor(at.xz),vec2(12.99,78.2)))*437.5));}
    al=mix(a0,al,w);em=mix(e0,em,w);gloss=mix(g0,gloss,w);ao=mix(1.,corner(c,n,l),w);float e=max(abs(u.x-.5),abs(u.y-.5));al*=1.+.35*smoothstep(.465,.5,e)*far_*(ao-.4)*w;}
   if(sort==6.){vec2 s=floor(vec2((abs(n.x)>.5?at.z:at.x)*2.,at.y*3.));float w=fract(sin(dot(s,vec2(41.3,289.1)))*917.3);em*=.18+.9*step(.45,fract(w+floor(uT*1.4+s.y*.13)*.271))*w;}else if(sort==7.)em*=.35+1.5*pow(.5+.5*sin(uT*2.6),8.);
   if(uW[1]>0.)ao=mix(ao,clamp(1.-.75*occ(at+n*3.,0.),.3,1.),uW[1]);
  }else if(part<${FROM})em=vec3(0.);
  if(lot<121||part>=${FROM})ao=clamp(1.-.75*occ(at+n*3.,0.),.3,1.);
 }else if(kind>=4){ // it brought its own paint
  vec3 c=vec3(float(g.w&255u),float(g.w>>8&255u),float(g.w>>16&255u))/255.;al=c*c;ao=float(g.z>>27&31u)/31.;em=vec3(0.);glow=uTint[int(g.z>>25&3u)]*float(g.z>>17&255u)/40.;gloss=1.-float(g.w>>24)/255.;sort=0.;
 }else{ // a piece, or a fighter
  float heat=float(g.z>>17&255u)/40.;vec3 q=vec3(float(g.w&255u),float(g.w>>8&255u),float(g.w>>16&255u))/255.;int by=int(g.z>>25&3u);glow=uTint[by]*heat;em=E.rgb*(kind==3?1.45:.55+.9*float(g.w>>24)/255.);
  vec3 e=abs(q-.5);float a=max(e.x,max(e.y,e.z)),b=min(e.x,min(e.y,e.z)),edge=e.x+e.y+e.z-a-b;if(part==${P.plate}&&uW[5]<.5)al*=mix(1.,1.7,smoothstep(.36,.46,edge));
  glow*=part==${P.plate}?1.:mix(smoothstep(.30,.5,edge)*1.2+.12,.35,kind==3?uW[5]:uW[2]);if(kind==3&&part!=${P.plate}&&uW[5]<.5)glow-=uTint[by]*heat*smoothstep(.30,.5,edge)*.55;
 }
 float sh=dot(n,uSun)>0.&&!own?sunMap(at,n,uW[4]>0.?TAPS:4,uW[4]>0.?turn:.785):own?1.:0.;vec3 col=vec3(0.);
 if(uW[4]<1.||own)col=oldWay(at,n,d,al,gloss,sort,ao,vec3(0.),sh);
 if(kind>=4){int tag=part&15;m.color=al;m.rough=float(g.w>>24)/255.;m.metal=float(part>>4&15)/15.;m.clear=kind==4?(tag==1?1.:0.):tag==${MAT.plate}?.8:tag==${MAT.eye}?1.:tag==${MAT.skin}||tag==${MAT.lid}?.12:0.;m.bump=vec3(0.);m.glow=vec3(0.);
 }else if(uW[3]>0.){float wear=mover?.2:clamp(.35+.5*noiseAt(at.xz*.013,.01).r-.2*at.y/160.,0.,1.);m=matter(id,part,at,n,wear,px);
  if(kind==3||worn(id)){m.color=al;m.rough=mix(.62,.24,gloss);m.metal=id==${coats.aster.trim}||id==${coats.oro.trim}?.95:part==${P.plate}?.25:0.;m.clear=.5;m.bump=vec3(0.);}
  if(uW[3]<1.){m.color=mix(al,m.color,uW[3]);m.rough=mix(1.-gloss*.9,m.rough,uW[3]);m.bump*=uW[3];m.clear*=uW[3];}
 }else{m.color=al;m.rough=1.-gloss*.9;m.metal=sort==4.?gloss*.7:0.;m.clear=0.;m.bump=vec3(0.);m.glow=vec3(0.);}
 if(kind<4&&uW[3]>0.&&(uW[4]<1.||own)){vec3 N=normalize(n+m.bump);col=mix(col,oldWay(at,N,d,m.color,1.-m.rough,m.metal>.5?4.:0.,ao,vec3(0.),sh),uW[3]);}
 if(uW[4]>0.&&!own&&kind!=5)col=mix(col,light(at,n,n,d,m,px,turn,uCheap>.5||t>260.?0.:1.,kind==3),uW[4]);
 if(kind==4&&uW[4]>0.)col*=mix(1.,ao,.55);
 if(kind==5){int tag=part&15;float h=float(g.z>>17&255u)/20.;bool same=tag==${MAT.light}||tag==${MAT.eye}||tag==${MAT.hair}||tag==${MAT.brow};glow=(same?al/max(max(al.r,max(al.g,al.b)),1e-3):(int(g.z>>25&3u)==1?vec3(${PAINT.oro.light.slice(0,3)}):vec3(${PAINT.aster.light.slice(0,3)})))*h;
  col=person_(at,n,d,tag,al,m.rough,m.metal,ao,own?1.:dot(n,uSun)>-.5?sunMap(at,n,TAPS,turn):0.,grain.b,own);}
 col+=em+uEmit*glow;
 float rim=1.-uDayOn*uW[4];if(kind==3)col+=rim*(uSunCol*.3+uHorB*.4+glow*.25)*pow(max(0.,1.-max(dot(-d,n),0.)),3.)*mix(1.,.45,uW[5]);
 if(kind==5)col+=rim*(uSunCol*.10+uHorB*.22)*pow(max(0.,1.-max(dot(-d,n),0.)),4.)*(.3+.7*al);
 float gd,s,k;if(!mover&&uFlip<.5&&window(d,gd,s,k)){if(t<s-${WALL})col+=uEmit*mix(uSeeC[0],uSeeC[1],k)*exp(-(gd-1.)*max(3.,mix(uSee[0].w,uSee[1].w,k)*2.2))*smoothstep(0.,14.,s-t)*min(1.,mix(uSee[0].w,uSee[1].w,k)*.5);}
 if(!own){vec3 v=d;if(uFlip>.5)v.y=-v.y;col=air(col,at,uFlip>.5?v:d,t);}
 oC=vec4(max(col,0.),uFlip>.5?1.:kind==3||kind==5?0.:1.);
#ifdef COUNT
 oC=vec4(float(reads)/255.,float(steps)/255.,0.,1.);
#endif
}`
// Rule: a still thing gathers many looks. A thing that moved gathers few.
export const steadyFS=head+`layout(location=0)out vec4 oC;uniform sampler2D uTex,uWasT,uDepth;uniform mat4 uWas;uniform vec3 uF,uR,uU,uMove;uniform vec2 uRes,uJit;uniform float uN,uKeep,uHeld;uniform highp usampler2D uG;
vec3 squash(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 open(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
void main(){ivec2 k=ivec2(gl_FragCoord.xy),top=ivec2(uRes)-1;vec4 now=texelFetch(uTex,k,0);vec3 a=vec3(0.),b=vec3(0.),c=squash(now.rgb);float z=1.,w=0.;vec3 sum=vec3(0.);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 q=clamp(k+ivec2(x,y),ivec2(0),top);vec3 s=squash(texelFetch(uTex,q,0).rgb);a+=s;b+=s*s;z=min(z,texelFetch(uDepth,q,0).r);vec2 o=vec2(x,y)+uJit*uRes*.5;float g=exp(-dot(o,o)*2.2);sum+=s*g;w+=g;}
 a/=9.;b=sqrt(max(b/9.-a*a,0.));c=sum/w;vec2 n=(gl_FragCoord.xy/uRes)*2.-1.;vec3 d=uF+uR*n.x+uU*n.y;vec3 p=d*min(uN/max(1.-z,1e-7),9e6);vec4 q=uWas*vec4(p+uMove,1.);vec2 was=q.xy/q.w*.5+.5;float keep=uKeep;
 if(q.w<=0.||was.x<0.||was.y<0.||was.x>1.||was.y>1.)keep=0.;if(int(texelFetch(uG,k,0).z>>14&7u)>1)keep*=uHeld>.5?1.:.55;
 vec4 h=texture(uWasT,was);vec3 o=squash(h.rgb);if(uHeld<.5)o=clamp(o,a-b*1.35,a+b*1.35);oC=vec4(open(mix(c,o,keep)),now.a);}`
export const copyFS=head+`layout(location=0)out vec4 oC;uniform sampler2D uTex;void main(){oC=texelFetch(uTex,ivec2(gl_FragCoord.xy),0);}`
