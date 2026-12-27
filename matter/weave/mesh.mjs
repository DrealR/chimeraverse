import {KINDS as FOLK,cutBag} from '../../fight/flesh/look.mjs'
import {dollVS} from '../../fight/flesh/doll.mjs'
// People and broken things are made of triangles. This lays them into the same facts the walls are in,
// so one light falls on everything. Shapes come from the flesh law and the shard law; nothing here moves them.
//
// Rule: a bone says where, the picture says what of. Mass: cloth, pores, worn gold, the green edge of glass.
import {head,oct} from './march.mjs'
import {helpers,form,lots,PARTS as P} from './shape.mjs'
import {matter} from './matter.mjs'
import {glsl as shardWords,makeShards} from '../shard.gl.mjs'
import {UNITS} from '../../fight/flesh/face.mjs'
import {fleshVS,fleshFS,paintOf,PAINT,places as formPlaces} from '../../fight/flesh/look.mjs'
import {MAT,MATS,SLOTS,slots,stand} from '../../fight/flesh/body.mjs'
import {makeBodies} from '../../fight/flesh/draw.mjs'
import {way} from '../../fight/clearing.mjs'
import {worn} from '../../fight/flesh/wraps/show.mjs'
import {joints,marks} from '../../fight/flesh/sculpt.mjs'
export const MOST=10,ROWS=256 // people at once, bones each

const eye=`uniform mat4 uVP;uniform vec3 uOff;uniform vec2 uJit;uniform float uFlip;
vec4 set(vec3 w){w+=uOff;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;vec4 q=uVP*vec4(w,1.);q.xy-=uJit*q.w;return q;}
`
// Rule: what is made of triangles brings its own paint, so the light need not ask again what it is.
export const back=`uniform vec3 uEye,uF,uR,uU;uniform vec2 uRes,uJit;uniform float uN;layout(location=0)out uvec4 oG;
vec3 look(out float t){vec2 n=gl_FragCoord.xy/uRes*2.-1.+uJit;vec3 r=uF+uR*n.x+uU*n.y;float L=length(r);t=uN/max(1.-gl_FragCoord.z,1e-7)*L;return r/L;}
void paint(float t,vec3 n,int kind,int tag,int id,int by,float heat,vec3 c,float rough,float metal,float ao){uvec3 q=uvec3(sqrt(clamp(c,0.,1.))*255.+.5);
 oG=uvec4(floatBitsToUint(t),packN(n),uint(tag&15)|uint(clamp(metal,0.,1.)*15.+.5)<<4|uint(id)<<8|uint(kind)<<14|uint(clamp(heat,0.,255.))<<17|uint(by)<<25|uint(clamp(ao,0.,1.)*31.+.5)<<27,q.x|q.y<<8|q.z<<16|uint(clamp(rough,0.,1.)*255.)<<24);}
`
// ---- people
// Rule: the flesh law says what skin, enamel, gold, cloth and hair are. This takes its words as they stand, up to where its own light begins.
const cut=(text,from,to)=>{const a=text.indexOf(from),b=text.indexOf(to,a+1);if(a<0||b<0)throw new Error(`flesh/look.mjs no longer has "${a<0?from:to}"`);return text.slice(a,b)}
export const folkVS=cut(fleshVS,'#version','\nout vec3 vP')+`
uniform vec2 uJit;out vec3 vP,vL,vN,vT,vR,vDoll;out vec2 vE;flat out uvec3 vI;
void main(){vec3 p,n,t,r;body(p,n,t,r);vL=p+uAt;vP=vL+uOff;vN=n;vT=t;vR=r;vE=vec2(aPos.w/8192.,float(aTag.z)/255.);vI=aTag.xyw;vDoll=aTan.xyz*.5+.5;${dollVS({lid:SLOTS.lidUA,eye:SLOTS.eyeA,head:SLOTS.head})}

 vec3 w=vP;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);gl_Position.xy-=uJit*gl_Position.w;}`
// How a lock lies is one angle about its own facing, kept where the roughness of hair would be.
export const lie=`vec3 lieX(vec3 n){return normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.)));}
`
export const folkFS=(phone=false)=>{const own=fleshFS(phone?'phone':'wide');return head+helpers+oct+back+lie+`
in vec3 vP,vL,vN,vT,vR,vDoll;in vec2 vE;flat in uvec3 vI;
uniform vec4 uForm;uniform vec3 uAtom[12];
float formLoose(int k){return clamp(uForm.x*12.-float(k),0.,1.);}
void formNear(vec3 r,out int one,out int two,out float gap){float a=1e9,b=1e9;one=two=0;for(int k=0;k<12;k++){float d=distance(r,uAtom[k]);if(d<a){b=a;two=one;a=d;one=k;}else if(d<b){b=d;two=k;}}gap=b-a;}
uniform float uFlip,uEmit,uHot,uCharge,uWho;uniform vec4 uKin;uniform vec2 uFoot;uniform vec3 uHeadAt,uHead,uHue,uEye_;uniform vec4 uPaint[${MATS.length*2}];uniform float uHealth[17],uFeel[${UNITS.length}];
`.replace('uEye_','uIn')+cut(own,'float sat(','float sunlit(')+cut(own,'vec3 bend(','// ---- light').replaceAll('uEye','uIn').replaceAll('uGlow','uHot')+`
 float t;look(t);vec3 q=openN(packN(N)),X=lieX(q);if(m==${MAT.hair}u||m==${MAT.brow}u)rough=atan(dot(vT,cross(q,X)),dot(vT,X))/6.2831853+.5;
 em+=uHue*formGlow*uEmit*(1.-.4*uForm.z);
 paint(t,N,5,int(m),0,uWho<.5?0:1,max(em.r,max(em.g,em.b))*20.,al,rough,metal,ao);}`}

// ---- broken things
// Rule: a shard that comes to the lens, or between the lens and a fighter, grows smaller about its own middle until it is gone (../../fight/clearing.mjs).
// It is drawn whole or not at all, never as a screen of dots. Its shadow stays as it is.
const near=`uniform float uSmall;
`+way.replace('uniform float uFlip;','')+`float small(vec3 mid){return uSmall>.5?clearOf(mid+uOff):1.;}
`
const put=' at+=turnS(q,r);';if(shardWords.split(put).length!==2)throw new Error('shard.gl.mjs no longer turns a shard about its middle in one place')
const words=near+shardWords.replace(/precision highp float;precision highp int;/,'').replace(put,' at+=turnS(q,r)*small(at);')
// What each stuff is like inside, seen for the first time.
export const fresh=`
void fresh(int m,int id,vec3 N,vec3 h,float px,inout Matter M){vec2 u=abs(N.y)>.6?h.xz:abs(N.x)>.6?h.zy:h.xy;vec4 g=noiseAt(u*1.9+.37,px*1.9),f=noiseAt(u*8.3,px*8.3);vec3 T=normalize(abs(N.y)<.9?cross(N,vec3(0.,1.,0.)):vec3(1.,0.,0.)),B=cross(N,T);float deep=.10;
  if(m==1){M.color=vec3(.10,.34,.27)*(.7+.6*g.r);M.rough=.10;M.metal=0.;deep=.25;}                                   // glass is green along its edge
  else if(m==2){float s=noiseAt(vec2(dot(h,vec3(.2,3.1,2.7))*2.,dot(h,vec3(1.,.1,.1))*.16),px*4.).r;M.color=mix(vec3(.50,.29,.13),vec3(.72,.50,.27),s)*(.75+.5*f.g);M.rough=.88;M.metal=0.;deep=.55;} // the heart of the timber was never painted
  else if(m==3){M.color=vec3(.80,.73,.58)*(.8+.3*g.r);M.rough=.95;deep=.3;}
  else if(m==5||m==4){M.color=m==4?vec3(.86,.55,.27):vec3(.62,.63,.65);M.color*=.7+.5*f.r;M.metal=1.;M.rough=.30+.25*g.g;deep=.22;} // a fresh tear is bright metal
  else if(m==7){M.color=vec3(.62,.80,.86)*(.75+.4*g.r);M.rough=.12;M.metal=0.;deep=.35;}
  else{M.color=(id==14?vec3(.66,.55,.40):id==30?vec3(.26,.265,.27):vec3(.60,.53,.43))*(.62+.55*g.r+.22*(f.b-.5));M.rough=.93;M.metal=0.;deep=.85;}
  M.bump=(T*(g.a-.5)+B*(g.g-.5))*deep+(T*(f.a-.5)+B*(f.g-.5))*deep*.6*clamp(.02/px,0.,1.);}
`
export const brokeVS=head+eye+words+`out vec3 vN,vH,vC,vW,vB;out vec4 vK;flat out uint vPart,vId;
void main(){vec3 at,n,home,cell;vec4 k;uint part,id;shard(at,n,home,cell,k,part,id);vN=n;vH=home;vC=aN;vW=at;vB=cell;vK=k;vPart=part;vId=id;gl_Position=set(at);}`
// A torn face shows what the thing is all the way through. An old face still wears the wall it came from.
export const brokeFS=head+helpers+form+lots+matter+oct+back+fresh+`
in vec3 vN,vH,vC,vW,vB;in vec4 vK;flat in uint vPart,vId;
void main(){float t;vec3 d=look(t);
 vec3 n=normalize(vN);if(dot(n,d)>0.)n=-n;int id=int(vId)&63,m=id&7;float px=max(t*uPx,6e-4);vec3 N=normalize(vC),at=vB+vH;bool torn=vPart==1u,bar=vPart==2u;
 int part=m==1?${P.glass}:m==2?${P.beam}:m==3?${P.paper}:m==5?${P.panel}:${P.block};Matter M=matter(id,part,at,N,.4,px);vec4 g=noiseAt((abs(N.y)>.6?vH.xz:abs(N.x)>.6?vH.zy:vH.xy)*1.9+.37,px*1.9),f=noiseAt((abs(N.y)>.6?vH.xz:abs(N.x)>.6?vH.zy:vH.xy)*8.3,px*8.3);
 if(torn)fresh(m,id,N,vH,px,M);
 else if(bar){M.color=vec3(.20,.085,.045)*(.6+.8*g.r);M.rough=.8;M.metal=.3;M.bump=vec3(0.);}
 else if(m==1){M.color=mix(M.color,vec3(.055,.115,.105),.75);M.rough=.05;}
 if(m==5&&!torn){M.rough=max(M.rough,.55);M.metal*=.6;} // a plate that has been through this no longer mirrors the street
 // a crack is dark where it has opened
 float line=vK.x>=0.&&vK.y>0.&&vK.z<1.6&&!torn?1.-smoothstep(.003,.003+max(px,.004),vK.x):0.;M.color=mix(M.color,m==1?vec3(.5,.6,.58):M.color*.12,line*.9);M.rough=mix(M.rough,.8,line);
 // Dust lies in a soft film, thick on stone and thin on what is smooth. Never in spots.
 if(!torn&&vK.z>1.){float film=clamp(.35+.9*(noiseAt(at.xz*.31+at.y*.23,px*.31).r-.5)+.25*(f.r-.5),0.,1.);M.color=mix(M.color,vec3(.34,.30,.26),film*(m==6?.6:m==2||m==3?.3:.14));M.rough=mix(M.rough,.85,film*(m==6?.6:.3));}
 // The paint's slope was worked out where the piece came from. Turn it with the piece.
 vec3 hx=dFdx(vH),hy=dFdy(vH),wx=dFdx(vW),wy=dFdy(vW);float a=dot(hx,hx),b=dot(hx,hy),c=dot(hy,hy),q=a*c-b*b;if(q>1e-12*a*c){vec2 r=vec2(dot(M.bump,hx),dot(M.bump,hy));vec2 s=vec2(c*r.x-b*r.y,a*r.y-b*r.x)/q;vec3 k=wx*s.x+wy*s.y;float l=length(k);n=normalize(n+k*min(1.,1.2/max(l,1e-4)));}
 if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.02));
 paint(t,n,4,m,id,0,0.,M.color,M.rough,M.metal,torn?.8:1.);}`

export function makeMeshes(gl,{phone=false,flesh=null}={}){
  // One set of grown bodies on the card: the first picture's own when it has people. Without them they are grown beside the page, and the plates stand in until then.
  const bodies=flesh?.bodies??makeBodies(gl),best=flesh?bodies.get:bodies.near,bones=gl.createTexture(),data=new Float32Array(ROWS*2*4*MOST);let people=[]
  gl.bindTexture(gl.TEXTURE_2D,bones);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,ROWS*2,MOST);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
  const row=(p,i)=>{const S=stand(p.kind),n=slots(p.kind),b=p.bones;for(let s=0;s<n;s++){const o=s*8,q=(i*ROWS+s)*8,[x,y,z,w]=[b[o+4],b[o+5],b[o+6],b[o+7]],k=b[o+3],a=S[s*3]*k,c=S[s*3+1]*k,e=S[s*3+2]*k,tx=2*(y*e-z*c),ty=2*(z*a-x*e),tz=2*(x*c-y*a)
      data[q]=b[o]-(a+w*tx+y*tz-z*ty);data[q+1]=b[o+1]-(c+w*ty+z*tx-x*tz);data[q+2]=b[o+2]-(e+w*tz+x*ty-y*tx);data[q+3]=k;data[q+4]=x;data[q+5]=y;data[q+6]=z;data[q+7]=w}}
  const about=Object.fromEntries(FOLK.map(k=>{const J=joints(k).head,M=marks(k);return [k,{uHeadAt:J,uHead:M.scale,uIn:M.eye,uHue:PAINT[k].light.slice(0,3),uAtom:formPlaces(joints(k)),uPaint:paintOf(k),...cutBag(k),uEmit:1}]}))
  const shards=makeShards(gl,phone?{pieces:6000,vertices:160000,blocks:2560}:{})
  const self={shards,bones,about,get people(){return people},get grown(){return bodies.grown},ready:kind=>!!bodies.near(kind,2),ask:bodies.ask,
    begin(){people=[]},
    // One body for this moment. Its bones are copied, so the same moment can be drawn again.
    put(p){if(people.length>=MOST)return;row(p,people.length);people.push({size:p.size??1,kind:p.kind,i:p.index,at:[...p.at],glow:p.glow,alarm:p.alarm,wrap:p.wrap,charge:Math.min(1,Math.max(0,p.charge||0)),feel:Float32Array.from(p.rig.face.units),health:Float32Array.from(p.health),row:people.length})},
    ship(eye,px){gl.activeTexture(gl.TEXTURE0);if(people.length){gl.bindTexture(gl.TEXTURE_2D,bones);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,ROWS*2,people.length,gl.RGBA,gl.FLOAT,data,0)}
      for(const p of people){const d=Math.hypot(...p.at.map((v,k)=>v-eye[k]))/p.size,want=(d*px<.0042&&!phone?0:d*px<.024?1:2);p.level=want;for(let l=2;l>=want;l--)bodies.ask(p.kind,l)}},
    draw(use,prog,...bags){let tri=0;const o=self.aside;for(const p of people){if(o&&Math.hypot(p.at[0]-o[0],p.at[1]-o[1],p.at[2]-o[2])<.6)continue;const m=best(p.kind,p.level??1);if(!m)continue;use(prog,...bags,about[p.kind],{uBones:bones,uRow:p.row,uAt:p.at,uHot:Math.min(1,p.glow+p.alarm*.3),uCharge:p.charge,uFeel:p.feel,uForm:self.form?.[p.kind]??[0,0,0,0],uHealth:p.health});gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.all,m.type,0);tri+=m.triangles+worn(gl,m,p.wrap)}gl.bindVertexArray(null);return tri}}
  return self
}
void SLOTS
