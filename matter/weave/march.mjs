// One ray, from the lens into the city.
//
// Rule: the blocks say where to look, the plan says what is there. Where nothing has
// broken the ray asks only the plan and reads nothing. Where something has, it goes
// block by block, and a wall whose block is gone is not there.
import {PARTS as P} from './shape.mjs'
const head=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp usampler2D;precision highp sampler3D;precision highp usampler3D;precision highp sampler2DShadow;
`
export {head}
export const oct=`
uint packN(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);ivec2 k=ivec2(round(clamp(e,-1.,1.)*32767.));return uint(k.x&65535)|uint(k.y&65535)<<16;}
vec3 openN(uint k){vec2 e=unpackSnorm2x16(k);vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
`
export const march=`
#ifndef LOOSE
#define LOOSE false
#endif
struct Hit{float t;vec3 n;int part;int id;ivec3 c;ivec2 lot;};
int steps=0;
// Rule: a broken edge is pushed along each way by a shape that never looks at that way itself, so it can be jagged and
// never fold into beads. Timber tears into long splinters up its grain, glass into wide wedges, stone into facets, steel hardly.
float tooth(vec2 p){vec4 e=abs(fract(vec4(dot(p,vec2(.61,.23)),dot(p,vec2(-.29,.97)),dot(p,vec2(1.93,1.31)),dot(p,vec2(-2.9,3.7)))+vec4(.1,.37,.71,.53))-.5);return dot(e,vec4(1.7,1.1,.7,.3))-.95;}
vec3 tear(int kind,vec3 p){vec4 k=kind==2?vec4(.3,.85,2.3,1.):kind==1?vec4(.9,.9,.55,1.):kind==3?vec4(.55,.45,.8,1.):vec4(.22,.22,1.,1.);
 return k.xyx*vec3(tooth(p.yz*(kind==2?vec2(.4,1.6):vec2(k.z))),tooth(p.xz*k.z),tooth(p.xy*(kind==2?vec2(1.6,.4):vec2(k.z))));}
bool plain(){return uW[2]>=1.;}
bool real(Lot L,ivec3 c,int s){return L.a.z>.5&&s!=3&&(uW[2]>=1.||(uW[2]>0.&&rnd(hash3(c))<uW[2]));}
uniform int uNil; // always 0. Keeps the compiler from writing a loop out in full.
float all_(Lot L,Lot M,Lot N,vec3 p,float px){float d=1e5,o=0.;for(int i=uNil;i<3;i++){Lot Q=L;if(i==1)Q=M;if(i==2)Q=N;if(Q.a.z<.5)continue;float e=building(Q,p,px);if(e<d){d=e;o=PART;}}PART=o;return d;}
vec3 lean(Lot L,Lot M,Lot N,vec3 p,float px){float e=max(px*.5,.004),o=PART;vec3 n=vec3(1e-9);for(int i=uNil;i<4;i++){vec3 k=vec3(i==0||i==3?1.:-1.,i==2||i==3?1.:-1.,i==1||i==3?1.:-1.);n+=k*all_(L,M,N,p+k*e,px);}PART=o;return normalize(n);}
vec3 leanForm(ivec3 c,uint w,vec3 p,float px,vec3 face){float e=max(px*.5,.004);vec3 n=face*1e-6;for(int i=uNil;i<4;i++){vec3 k=vec3(i==0||i==3?1.:-1.,i==2||i==3?1.:-1.,i==1||i==3?1.:-1.);n+=k*form(c,w,p+k*e,px).x;}return normalize(n);}
// A way so nearly along a wall that dividing by it says nothing: a hair further off, on the side it already leans to.
float off(float x){return abs(x)<1e-5?(x<0.?-1e-5:1e-5):x;}
// through_: the ray starts behind an open window, so what it starts inside of does not count.
bool march(vec3 o,vec3 d,float t,float far,int most,float wide_,bool through_,out Hit h){
 vec3 dd=vec3(off(d.x),off(d.y),off(d.z)),inv=1./dd,up=step(0.,dd),face=-d;ivec2 li=ivec2(-99);Lot L,M,N;bool through=false;ivec3 last=ivec3(-9);int st=0;uint w=0u;
 h.t=far;h.n=vec3(0.);h.part=0;h.id=0;h.c=ivec3(-1);h.lot=ivec2(-1);
 for(int i=0;i<most;i++){steps++;
  vec3 p=o+d*t;if(t>far||(p.y<-3.&&d.y<0.)||(p.y>172.&&d.y>0.))return false;
  if((p.x<-146.&&d.x<0.)||(p.x>146.&&d.x>0.)||(p.z<-146.&&d.z<0.)||(p.z>146.&&d.z>0.))return false;
  ivec2 l=ivec2(floor((p.xz*.5+66.)/12.));if(l!=li){li=l;L=lotAt(l);if(uW[2]>0.)guests(L,l,M,N);else{M=nobody();N=M;}}
  vec2 e=(vec2(l)*24.-132.+24.*up.xz-p.xz)*inv.xz;float out_=max(min(e.x,e.y),0.)+.003,top=max(L.c.x,max(M.a.z>.5?M.c.x:-9.,N.a.z>.5?N.c.x:-9.));if(uW[2]>0.&&top>0.)top+=2.;
  if(p.y>top){t+=min(out_,d.y<0.?(top-p.y)*inv.y+.002:1e9);last=ivec3(-9);continue;}
  float px=max(t*uPx*wide_,.0012),eps=max(px*.5,.003);bool free=plain()&&L.c.y<.5;float cell=out_;ivec3 c=ivec3(0);vec3 ex=vec3(0.);
  if(free){if(L.a.z+M.a.z+N.a.z<.5){t+=out_;continue;}} // nothing has changed here: ask the plan alone
  else{c=cellOf(p);if(c!=last){last=c;st=stateAt(c);w=st==1||st==3?cellAt(c):0u;}ex=((vec3(c)+up-vec3(72.,0.,72.))*2.-p)*inv;cell=max(min(ex.x,min(ex.y,ex.z)),0.)+.003;if(c.y<0)cell=max(cell,.1);}
  Lot Q=whose(L,M,N,p);
  if(free||real(Q,c,st)){float s=free?all_(L,M,N,p,px):building(Q,p,px);
   if(s<eps){if(through_){t+=max(-s,.12);continue;}
    if(free){h.t=t;h.part=int(PART+.5);h.lot=Q.i;h.c=cellOf(anchor(Q,p));return true;}
    vec3 j=uW[6]*tear(int(Q.a.z+.5),p);ivec3 k=cellOf(anchor(Q,p)+j);
    int m=L.c.y<.5?1:stateAt(k);if(m==1||m==3||(m==0&&s>-1.7&&!through)){bool torn=through&&s<-eps*4.;h.t=t;h.part=torn?${P.torn}:int(PART+.5);h.lot=torn?ivec2(-2):Q.i;if(torn)h.n=normalize(face*.6+uW[6]*.55*tear(int(Q.a.z+.5),p*1.7)+.2*(vec3(k)-vec3(cellOf(p)))+1e-6);h.c=k;return true;}
    through=true;t+=m==0?max(cell,.2):max(.14,px);continue;}
   through_=false;t+=min(max(s,eps),cell);continue;}
  if((w&63u)==0u||st==2||(st==3&&LOOSE)){ // a loose block has its own pass (loose.mjs)
   through_=false;t+=cell;face=-sign(d)*vec3(lessThanEqual(ex,vec3(min(ex.x,min(ex.y,ex.z)))));continue;}
  vec3 f=form(c,w,p-middle(c),px);if(f.x<eps){if(through_){t+=cell;continue;}h.t=t;h.part=int(f.y+.5);h.id=int(f.z+.5);h.c=c;h.lot=ivec2(-1);if(f.x<-eps*2.||uW[1]<=0.)h.n=face;return true;}
  through_=false;t+=min(max(f.x,eps),cell);if(f.x>cell)face=-sign(d)*vec3(lessThanEqual(ex,vec3(min(ex.x,min(ex.y,ex.z)))));
 }
 return false;}
// Which paint a part of a plan wears, from the block it stands in for.
int dress(Lot L,int part,ivec2 lot,int id,ivec3 c){int k=int(L.a.z+.5);
 if(k==2)id=part==${P.post}||part==${P.beam}||part==${P.rail}||part==${P.ridge}?10:part==${P.paper}?(id==11?11:3):part==${P.lamp}?19:part==${P.pier}?id:part==${P.mast}?20:part==${P.wall}?3:2;
 else if(k==3&&part==${P.lamp})id=20;else if(k==4&&part==${P.lamp})id=29;else if(k==4&&(part==${P.mast}||part==${P.column}))id=5;
 if(k==3&&part!=${P.pier}&&part!=${P.lamp})id=part==${P.dome}?12:part==${P.band}?4:(rnd(hash3(ivec3(lot,5)))<.5?14:6);
 if(id==0||(part==${P.pier}&&(id&7)!=6))id=part==${P.pier}?30:k==1?1:k==3?(part==${P.dome}?12:6):13;return id;}
void settle(vec3 p,float px,inout Hit h){ // the slope and the paint, once the place is known
 if(h.lot.x>=0){Lot L=lotAt(h.lot),O=nobody();if(dot(h.n,h.n)<.1)h.n=lean(L,O,O,p,px);uint w=cellAt(h.c);h.id=int(w&63u);
  h.id=dress(L,h.part,h.lot,h.id,h.c);}
 else if(h.lot.x==-2){uint w=cellAt(h.c);h.id=int(w&63u);if(h.id==0)h.id=6;}
 else if(dot(h.n,h.n)<.1)h.n=leanForm(h.c,cellAt(h.c),p-middle(h.c),px,vec3(0.,1.,0.));}
`
