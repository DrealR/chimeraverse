// A piece of a building on its way down. The law carries it as blocks, each knowing where it was built.
//
// Rule: each block shows its own part of the building's plan, turned the way the piece has turned,
// so forty blocks falling together are one wall falling. Mass: the torn edge all the way round.
import {head,oct,march} from './march.mjs'
import {helpers,form,lots,PARTS as P} from './shape.mjs'
import {matter} from './matter.mjs'
import {back,fresh} from './mesh.mjs'
export const FALL=12 // numbers for each block. The last is how much of it is drawn: 1, and less where it flies between the lens and a fighter (../../fight/clearing.mjs)
export const fallVS=head+`
layout(location=0)in vec4 aP;layout(location=1)in vec4 aQ;layout(location=2)in vec4 aI;
uniform mat4 uVP;uniform vec3 uOff;uniform float uFlip,uGrow;flat out vec4 vP,vQ,vI;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int f=gl_VertexID/6,k=gl_VertexID%6;vec2 q=k==0?vec2(0,0):k==1||k==3?vec2(1,0):k==2||k==5?vec2(0,1):vec2(1,1);
 vec3 n=vec3(0.),U,V;float s=(f&1)==0?1.:-1.;if(f<2){n.x=s;U=vec3(0,0,1);V=vec3(0,1,0);}else if(f<4){n.y=s;U=vec3(1,0,0);V=vec3(0,0,1);}else{n.z=s;U=vec3(1,0,0);V=vec3(0,1,0);}
 if((f<4)==((f&1)==0))q.x=1.-q.x;vP=aP;vQ=aQ;vI=aI;vec3 w=aP.xyz+turn(aQ,(n+U*(q.x*2.-1.)+V*(q.y*2.-1.))*(1.+uGrow*(aI.y>.5?1.:0.))*aI.w)+uOff;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`
export const fallFS=head+helpers+form+lots+march+matter+oct+back+fresh+`
flat in vec4 vP,vQ,vI;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
// Whose is this bit? The same tear the wall it left is cut by (march.mjs), so the two edges would still fit together.
bool mine(ivec3 C,vec3 k,vec3 q,int kind){ivec3 c=cellOf(k+uW[6]*tear(kind,q));if(stateAt(c)==0)c=cellOf(k);return c==C;}
float box_(vec3 p,float r){vec3 q=abs(p)-1.+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
void main(){vec2 at_=gl_FragCoord.xy/uRes*2.-1.+uJit;vec3 r=uF+uR*at_.x+uU*at_.y;float L_=length(r);vec3 d=r/L_;vec4 iq=vec4(-vQ.xyz,vQ.w);vec3 o=turn(iq,uEye-vP.xyz),e=turn(iq,d);
 // A smaller piece is the whole piece, smaller. So the look comes to it from further off, in its own measure, and t is in that measure until it is drawn.
 float sc=max(vI.w,1e-4);o/=sc;bool plan=vI.y>.5;float b=plan?1.8:1.;vec3 iv=1./(e+vec3(lessThan(abs(e),vec3(1e-6)))*1e-6),a=(-b*sign(iv)-o)*iv,z=(b*sign(iv)-o)*iv;float t=max(max(a.x,max(a.y,a.z)),.05/sc),far=min(z.x,min(z.y,z.z));if(t>far)discard;
 int h=int(vP.w+.5),id=int(vI.x+.5);ivec3 C=ivec3(h%144,h/20736,(h/144)%144);vec3 O=middle(C),p,N=vec3(0.);float px=max(t*uPx,.0012),eps=max(px*.5,.003);bool on=false,torn=false;int part=${P.block};
 if(plan){ivec2 l=ivec2(floor((O.xz*.5+66.)/12.));Lot Q=lotAt(l);Lot G,H;guests(Q,l,G,H);Q=whose(Q,G,H,O);
  bool past_=false;for(int i=uNil;i<64;i++){p=o+e*t;if(t>far)break;float s=building(Q,O+p,px);if(s>=eps){t+=s;continue;}
   vec3 q=O+p,k=anchor(Q,q);if(mine(C,k,q,int(Q.a.z+.5))){on=true;torn=past_&&s<-eps*4.;break;}past_=true;t+=max(.12,px);}
  if(!on)discard;part=int(PART+.5);
  if(torn){vec3 k=abs(p);N=normalize(sign(p)*vec3(greaterThanEqual(k,vec3(max(k.x,max(k.y,k.z))-.25)))-e*.35+.55*tear(int(Q.a.z+.5),(O+p)*1.7));}
  else{float w=max(px*.5,.004);for(int i=uNil;i<4;i++){vec3 k=vec3(i==0||i==3?1.:-1.,i==2||i==3?1.:-1.,i==1||i==3?1.:-1.);N+=k*building(Q,O+p+k*w,px);}N=normalize(N+1e-9);id=dress(Q,part,l,id,C);}
 }else{float rr=soft(id);for(int i=uNil;i<24;i++){p=o+e*t;if(t>far)break;float s=box_(p,rr);if(s<eps){on=true;break;}t+=s;}if(!on)discard;vec2 q=vec2(1.,-1.)*max(px*.5,.004);N=normalize(q.xyy*box_(p+q.xyy,rr)+q.yyx*box_(p+q.yyx,rr)+q.yxy*box_(p+q.yxy,rr)+q.xxx*box_(p+q.xxx,rr)+1e-9);}
 int m=id&7;Matter M=matter(id,part,O+p,N,.4,px);if(torn)fresh(m,id,N,p,px,M);
 t*=sc;vec3 n=normalize(turn(vQ,normalize(N+M.bump)));if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.02));
 paint(t,n,4,part==${P.glass}||part==${P.ribbon}||part==${P.niche}?1:m==1?0:m,id,0,0.,M.color,M.rough,M.metal,torn?.7:1.);gl_FragDepth=clamp(1.-uN*L_/t,0.,.9999999);}`
