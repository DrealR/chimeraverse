// The form law's shapes (../form.mjs) for the few blocks no plan explains: a roof edge where three towers lean into one lot,
// and whatever the fight sets down whole. Each is a box on the screen, and its own small program carves it.
//
// Rule: what a block's shape is, and what a hand left on it, is the form law's law, asked with the block's own word.
// Mass: theirs too. It has a program to itself because its text is long, and every other pixel would wait for it.
import {glsl,parts} from '../form.mjs'
import {head,oct} from './march.mjs'
import {helpers} from './shape.mjs'
import {seen} from './see.mjs'
import {WALL} from '../../fight/clearing.mjs'
// Their part numbers stand above ours, so one byte still says which shape was hit.
export const FROM=64,LOOSE=1024
export const looseParts=Object.fromEntries(parts.map((n,i)=>[n,FROM+i]))
if(FROM+parts.length>256)throw new Error('the form law has more parts than one byte holds')
export const looseVS=head+`
layout(location=0)in uvec2 aB;uniform mat4 uVP;uniform vec3 uOff;uniform float uFlip;flat out uvec2 vB;
void main(){int f=gl_VertexID/6,k=gl_VertexID%6;vec2 q=k==0?vec2(0,0):k==1||k==3?vec2(1,0):k==2||k==5?vec2(0,1):vec2(1,1);
 vec3 n=vec3(0.),U,V;float s=(f&1)==0?1.:-1.;if(f<2){n.x=s;U=vec3(0,0,1);V=vec3(0,1,0);}else if(f<4){n.y=s;U=vec3(1,0,0);V=vec3(0,0,1);}else{n.z=s;U=vec3(1,0,0);V=vec3(0,1,0);}
 if((f<4)==((f&1)==0))q.x=1.-q.x;vB=aB;int h=int(aB.x);vec3 w=(vec3(h%144,h/20736,(h/144)%144)+.5-vec3(72.,0.,72.))*2.+n+U*(q.x*2.-1.)+V*(q.y*2.-1.)+uOff;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`
export const looseFS=({count=false}={})=>head+(count?'#define COUNT\n':'')+helpers+glsl+oct+seen+`
layout(location=0)out uvec4 oG;flat in uvec2 vB;uniform vec3 uEye,uF,uR,uU;uniform vec2 uRes,uJit;uniform float uN,uFlip;uniform int uNil;
void main(){vec2 k=gl_FragCoord.xy/uRes*2.-1.+uJit;vec3 r=uF+uR*k.x+uU*k.y;float L=length(r);vec3 d=r/L;int h=int(vB.x);ivec3 c=ivec3(h%144,h/20736,(h/144)%144);vec3 o=uEye-middle(c),iv=1./(d+vec3(lessThan(abs(d),vec3(1e-6)))*1e-6),a=(-sign(iv)-o)*iv,b=(sign(iv)-o)*iv;
 float t=max(max(a.x,max(a.y,a.z)),.05)+1e-4,far=min(b.x,min(b.y,b.z));if(t>far)discard;float px=max(t*uPx,.0012),eps=max(px*.5,.003);form_in(c,vB.y);
 // One question a step, four more for the slope, all from the one place in the loop: the text is long.
 vec3 hit=vec3(0.),n=vec3(0.);bool on=false;vec3 face=-sign(d)*vec3(greaterThanEqual(a,vec3(max(a.x,max(a.y,a.z)))));int ask=0,steps=0;bool first=true;
 for(int i=uNil;i<68;i++){vec3 e=ask==0?vec3(0.):vec3(ask==1||ask==4?1.:-1.,ask==3||ask==4?1.:-1.,ask==2||ask==4?1.:-1.);vec3 f=form_at(o+d*t+e*max(px*.5,.004),px);steps++;
  if(ask>0){n+=e*f.x;if(++ask>4)break;continue;}
  if(f.x<eps){on=true;hit=f;ask=1;n=face*1e-5;if(first&&f.x<-eps*2.){n=face;break;}continue;}
  first=false;t+=max(f.x,eps);if(t>far)break;}
 if(!on)discard;n=normalize(n);float g,s,m;if(uFlip<.5&&window(d,g,s,m)&&g<1.&&t<s-${WALL})discard;if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.02));
 oG=uvec4(floatBitsToUint(t),packN(n),uint(int(hit.y+.5)+${FROM})|uint(int(hit.z+.5))<<8|1u<<14,127u|uint(c.x)<<7|uint(c.y)<<15|uint(c.z)<<22);gl_FragDepth=clamp(1.-uN*L/t,0.,.9999999);
#ifdef COUNT
 oG.y=uint(reads);oG.z=uint(steps)|1u<<14;
#endif
}`
