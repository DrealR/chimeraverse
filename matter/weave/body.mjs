// Stand-ins for the flesh law and the shard law: the things that move.
//
// Rule: each moving piece is a box in the law. The picture finds a shape inside that
// box and never outside it. Mass: a plate's lip, a splinter, a chipped corner.
import {PARTS as P} from './shape.mjs'
import {makePuppet as blocks,wings,blackSun} from '../../fight/view.mjs'
import {makePuppet as plates} from '../../fight/figure.mjs'
import {makePuppet as bodies} from '../../fight/flesh.mjs'
import {RULE as BEND} from '../../fight/layers.gate.mjs'
export const WORDS=17,BYTES=WORDS*4

export const moverVS=`
layout(location=0)in vec4 aP;layout(location=1)in vec4 aQ;layout(location=2)in vec4 aS;layout(location=3)in vec4 aT;layout(location=4)in uvec4 aI;
${BEND}uniform mat4 uVP;uniform vec3 uOff;uniform float uFlip;
flat out vec4 vP,vQ,vS,vT;flat out uvec4 vI;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int f=gl_VertexID/6,k=gl_VertexID%6;vec2 q=k==0?vec2(0,0):k==1||k==3?vec2(1,0):k==2||k==5?vec2(0,1):vec2(1,1);
 vec3 n=vec3(0.),U,V;float s=(f&1)==0?1.:-1.;if(f<2){n.x=s;U=vec3(0,0,1);V=vec3(0,1,0);}else if(f<4){n.y=s;U=vec3(1,0,0);V=vec3(0,0,1);}else{n.z=s;U=vec3(1,0,0);V=vec3(0,1,0);}
 if((f<4)==((f&1)==0))q.x=1.-q.x;vec3 h=aS.xyz*.5;h.x*=max(1.,aT.x);h.z=h.z*max(1.,aT.y)+abs(aP.w)*aS.z;vec3 p=(n+U*(q.x*2.-1.)+V*(q.y*2.-1.))*(h*1.01+.004);
 vec3 at_=aP.xyz+uOff;vP=aP;vP.y+=worldBend(at_).y-at_.y;vQ=aQ;vS=aS;vT=aT;vI=aI;vec3 w=vP.xyz+turn(aQ,p)+uOff;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}
`
export const nilFS=`void main(){}`
export const shard=`
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 dirOf(uint h){float a=rnd(mixh(h))*6.2831853,z=rnd(mixh(h+77u))*2.-1.,r=sqrt(max(0.,1.-z*z));return vec3(cos(a)*r,z,sin(a)*r);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// What a two metre block of each thing is, once it has come away.
float shardD(int id,uint seed,vec3 p,float h,float px){int m=id&7;float d;
 if(m==1){d=1e9;for(int i=0;i<3;i++){uint s=mixh(seed+uint(i)*31u);vec3 n=normalize(dirOf(s)+vec3(0.,0.,1.2*sign(rnd(s)-.5))),c=(vec3(rnd(s+1u),rnd(s+2u),rnd(s+3u))-.5)*h*.8,q=p-c;vec3 a=normalize(cross(n,vec3(.31,.9,.2))),b=cross(n,a);float e=abs(dot(q,n))-.045;for(int j=0;j<3;j++){float g=(float(j)+rnd(s+uint(j)))*2.0944;e=max(e,dot(q,a*cos(g)+b*sin(g))-h*(.22+.4*rnd(s+uint(9+j))));}d=min(d,e);}
  vec3 q=p-vec3((rnd(seed+5u)-.5)*h,0.,0.);d=min(d,bx(q,vec3(.06,h*.86,.09)));}
 else if(m==2||m==3){d=1e9;for(int i=0;i<4;i++){uint s=mixh(seed+uint(i)*57u);vec3 ax=normalize(vec3(rnd(s)-.5,rnd(s+4u)-.5,1.6)),c=vec3((float(i&1)-.5)*h*.8,(float(i>>1)-.5)*h*.8,(rnd(s+1u)-.5)*h*.35),q=p-c;float al=dot(q,ax),L=h*(.55+.32*rnd(s+2u));vec3 o=q-ax*al;vec2 e=vec2(dot(o,normalize(cross(ax,vec3(0.,1.,0.)))),dot(o,normalize(cross(ax,vec3(1.,0.,0.)))));float jagd=(fract(e.x*7.+rnd(s))*.5+fract(e.y*5.3)*.5)*.45;d=min(d,max(max(abs(e.x)-.17-.10*rnd(s+6u),abs(e.y)-.10-.08*rnd(s+7u)),abs(al)-L+jagd)*.7);}}
 else if(m==5||m==4){float b=(rnd(seed)-.5)*.9/h;vec3 q=p;q.y+=b*(q.x*q.x-h*h*.35)+.3*b*q.z*q.x;d=max(abs(q.y)-.06,max(abs(q.x)-h*.93,abs(q.z)-h*(.62+.3*rnd(seed+3u))+.25*abs(sin(q.x*3.+rnd(seed)*6.))))*.62;d=min(d,max(max(abs(q.z)-.07,abs(q.y-.16)-.2),abs(q.x)-h*.95)*.62);}
 else{d=-1e9;for(int i=0;i<7;i++){vec3 n=dirOf(seed+uint(i)*13u);d=max(d,dot(p,n)-h*(.55+.38*rnd(seed+uint(i)*7u)));}d=max(d,bx(p,vec3(h*.98)));d+=px<.2?.05*(sin(p.x*5.1+seed_(seed))*sin(p.y*4.3)*sin(p.z*4.7)):0.;d*=.85;}
 return d;}
vec3 shard(int id,uint seed,vec3 p,float half_,float age,float px){return vec3(shardD(id,seed,p,half_,px),float(${P.shard}),float(id));}
`.replace('float shardD','float seed_(uint s){return rnd(s)*6.28;}\nfloat shardD')
// Plates and limbs: the law's box, with its corners drawn in and its faces filled out.
export const flesh=`
float fleshD(vec3 p,vec3 s,vec4 T,float lean,bool plate,float px){float h=clamp(p.y/s.y+.5,0.,1.);vec2 w=vec2(mix(1.,T.x,h),mix(1.,T.y,h));p.z-=lean*s.z*h;vec3 b=s*.5;b.x*=w.x;b.z*=w.y;float mn=min(b.x,min(b.y,b.z)),mx=max(b.x,max(b.y,b.z));
 if(plate){float r=mn*.45;vec3 q=abs(p)-b+r;float d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;return d*.8;}
 vec3 q=p/max(b,vec3(1e-3));float r=length(q);vec3 e=abs(p)-b+mn*.98;float round_=length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-mn*.98;return mix(round_,(r-1.)*mn,.25)*.75;}
`
export const moverFS=`
flat in vec4 vP,vQ,vS,vT;flat in uvec4 vI;layout(location=0)out uvec4 oG;
uniform vec3 uEye,uF,uR,uU;uniform vec2 uRes,uJit;uniform float uN;
float it(vec3 p,uint fl,uint seed,int id,float px){vec3 b=vS.xyz*.5;
 if((fl&8u)>0u)return uW[5]<.5&&(fl&16u)==0u?bx(p,b-.02*uW[1])-.02*uW[1]:fleshD(p,vS.xyz,vT,vP.w,(fl&4u)>0u,px);
 float r=soft(id)*uW[1]*(vS.w>.5?0.:1.);if(vS.w>.5||b.x<.3||uW[6]<=0.||rnd(mixh(seed+5u))>=uW[6])return bx(p,b-r)-r;return shardD(id,seed,p,b.x,px);}
// A wall's paint is six bits. A body's is seven, and its last one sits above whose it is, at bit 27.
void main(){vec3 r=uF+uR*((gl_FragCoord.x/uRes.x)*2.-1.+uJit.x)+uU*((gl_FragCoord.y/uRes.y)*2.-1.+uJit.y);float L=length(r);vec3 d=r/L;vec4 iq=vec4(-vQ.xyz,vQ.w);
 vec3 o=turn(iq,uEye-vP.xyz),e=turn(iq,d);vec3 h=vS.xyz*.5;h.x*=max(1.,vT.x);h.z=h.z*max(1.,vT.y)+abs(vP.w)*vS.z;h=h*1.01+.004;vec3 iv=1./(e+vec3(lessThan(abs(e),vec3(1e-6)))*1e-6),a=(-h*sign(iv)-o)*iv,b=(h*sign(iv)-o)*iv;float t=max(max(a.x,max(a.y,a.z)),0.),far=min(b.x,min(b.y,b.z));
 uint seed=mixh(vI.z*2654435u+(vI.x&63u)*97u+uint(vI.z));int id=int(vI.x);uint fl=vI.w;bool on=false;float px=max(t*uPx,.001),eps=max(px*.5,.0015);
 for(int i=0;i<34;i++){float s=it(o+e*t,fl,seed,id,px);if(s<eps){on=true;break;}t+=s;if(t>far)break;}
 if(!on)discard;vec3 p=o+e*t;vec2 q=vec2(1.,-1.)*max(px*.6,.003);vec3 n=normalize(q.xyy*it(p+q.xyy,fl,seed,id,px)+q.yyx*it(p+q.yyx,fl,seed,id,px)+q.yxy*it(p+q.yxy,fl,seed,id,px)+q.xxx*it(p+q.xxx,fl,seed,id,px)+1e-9);
 int part=(fl&4u)>0u?${P.plate}:(fl&8u)>0u?${P.flesh}:uW[6]>0.&&vS.w<.5?${P.shard}:${P.block};uint kind=(fl&8u)>0u?3u:2u;vec3 c=clamp(p/max(vS.xyz,vec3(.01))+.5,0.,1.);
 oG=uvec4(floatBitsToUint(t),packN(turn(vQ,n)),uint(part)|(vI.x&63u)<<8|kind<<14|vI.y<<17|(fl&3u)<<25|(vI.x&64u)<<21,uint(c.x*255.)|uint(c.y*255.)<<8|uint(c.z*255.)<<16|(vI.z&255u)<<24);
 gl_FragDepth=clamp(1.-uN*L/t,0.,.9999999);}
`

// Below rung 5 the blocks walk. Above it the flesh law's bodies do, and the plates stand in until those have grown.
// head: where the eyes of the page go (../../fight/eyes.mjs). Bodies and plates have a lit visor of their own, so there it is null.
// Rule: a body belongs to one person. Whoever has none yet keeps their own paint and their own dress at every rung.
export function makePuppet(i,full,kit={}){
  const kind=i?'oro':'aster',a=blocks(i,full,kit),own=i<2&&(kit.dress??(i?blackSun:wings))===(i?blackSun:wings),hand=[0,0,0],tip=[0,0,0];let b=null,c=null,worn=a
  return {hand,tip,kind,get head(){return worn===a?a.head:null},paint:a.paint,draw(view,f,x,opts){const real=own&&!opts?.bare&&view.rungs?.[5]>=.5,p=!real?a:view.flesh?.ready(kind)?c??=bodies(i,full):b??=plates(i,full);worn=p;const q=p.draw(view,f,x,opts);for(let k=0;k<3;k++){hand[k]=p.hand[k];tip[k]=p.tip[k]}return q}}
}
