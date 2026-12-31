// The same light on the graphics card. Every step here is done the same way, in the same order, by `light` in daylight.mjs.
//
// Whoever joins this in defines `struct Matter{vec3 color;float rough;float metal;float clear;vec3 bump;vec3 glow;}` first.
// It gives:  vec3 light(vec3 at,vec3 n,vec3 v,Matter m)   the whole answer. `v` points from the eye to the surface.
//            vec3 daylightMirror(vec3 at,vec3 d)          what a line meets: for water, or anything else that shines
//            float daylightSun(vec3 at)                   how much of the sun a point in the open can see: for haze, smoke and shafts
//            vec3 daylightSky(vec3 d)                     the sky, without the sun's disc
//            vec3 daylightFilm(vec3 c,float gain)         light in, a picture out
//            vec3 daylightFlare(vec3 c,float gain)        what goes into the blur, so that lamps get their halo
//            vec3 daylightGlare(vec3 sharp,vec3 soft)     and vec3 daylightGrain(vec3 shown,ivec2 pixel,int frame,float gain)
//            daylightHere, daylightRound, daylightRim, daylightApart   the parts of it that stand people in the light (flesh/look.mjs)
//            int daylightSpent()                          reads since `light` began
import {STEPS,PLACES} from './daylight.steps.mjs'
import {APART,HARD,LIFT,SPREAD,FLARE,TURN} from './daylight.camera.mjs'
const f=x=>Number.isInteger(x)?x+'.':String(x)
// The lens alone, for the last pass. `glsl` holds it too.
export const lens=/* glsl */`
float daylightBright(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 daylightReal(vec3 c,float top){return mix(vec3(0),min(c,vec3(top)),greaterThan(c,vec3(0)));} // light is never less than nothing, and what is no number is none
float daylightCurve(float x){x=min(100.,${f(LIFT)}*pow(max(x,0.),${f(HARD)}));return min(1.,x*(2.51*x+.03)/(x*(2.43*x+.59)+.14));}
float daylightTone(float x){return pow(daylightCurve(x),1./2.2);}
float daylightUntone(float v){float y=pow(clamp(v,0.,.985),2.2),a=2.51-2.43*y,b=.03-.59*y;return pow(max(0.,(-b+sqrt(b*b+.56*a*y))/(2.*a*${f(LIFT)})),${f(1/HARD)});}
vec3 daylightFilm(vec3 c,float gain){ // light in, a picture out: 0 to 1, ready for the screen
  float l=daylightBright(c)*gain;if(!(l>0.))return vec3(0);float t=daylightCurve(l);vec3 b=pow(max(c*gain,0.),vec3(${f(HARD)}));b*=t/daylightBright(b);float top=max(b.r,max(b.g,b.b));
  if(top>1.){b/=top;b+=max(vec3(0),vec3(daylightCurve(c.r*gain),daylightCurve(c.g*gain),daylightCurve(c.b*gain))-b)*(1.-1./(1.+(top-1.)*(1.+.1*l*l)));}return pow(clamp(b,0.,1.),vec3(1./2.2));
}
vec3 daylightFlare(vec3 c,float gain){return c*(1.+${f(FLARE)}*smoothstep(.7,2.,max(c.r,max(c.g,c.b))*gain));}
vec3 daylightGlare(vec3 sharp,vec3 soft){return mix(sharp,soft,${f(SPREAD)});}
vec3 daylightGrain(vec3 v,ivec2 at,int frame,float gain){
  uint h=uint(at.x)*0x1f1f1f1fu^uint(at.y)*0x2c1b3c6du^uint(frame)*0x3d4d51cbu;h=(h^h>>16)*0x7feb352du;h=(h^h>>15)*0x297a2d39u;h=h^h>>15;
  float n=float((h&0xffffu)+(h>>16))/65535.-1.;return clamp(v+min(.024,.01*sqrt(sqrt(gain)))*2.*n*sqrt(v)*(1.-v),0.,1.);
}
`
export const glsl=lens+/* glsl */`
uniform highp usampler3D uDaylightCity;
uniform highp sampler2D uDaylightKept;
uniform highp uvec4 uDaylightPaint[32];
uniform highp vec3 uDaylightSky[8];
uniform highp vec4 uDaylightSun;
uniform highp ivec4 uDaylightStep;
uniform highp vec4 uDaylightMore;
uniform highp ivec4 uDaylightSize;
uniform highp int uDaylightFolk;
uniform highp vec4 uDaylightBody[16];
uniform highp vec4 uDaylightStand[3];
uniform highp vec3 uDaylightCube[24];
const vec2 DAYLIGHT_PLACES[12]=vec2[12](${PLACES.map(p=>`vec2(${p.map(x=>f(+x.toFixed(7))).join(',')})`).join(',')});
struct DaylightHit{uint id;float t;int axis;ivec3 cell;uint word;bool away;};
int daylightLeft=0;
float daylightSpin=-1.;
int daylightSpent(){return uDaylightStep.w-daylightLeft;}
vec3 daylightSky(vec3 d){
  vec3 s=uDaylightSky[0];float w=dot(d.xz,s.xz)/(max(length(d.xz),1e-4)*max(length(s.xz),1e-4))*.5+.5,h=pow(clamp(d.y,0.,1.),.42),g=clamp(-d.y/.16,0.,1.);g=g*g*(3.-2.*g)*.85;
  float e=max(0.,dot(d,s));e*=e;e*=e;float e8=e*e;e=e8*e8*e8*e*.10;
  vec3 c=mix(uDaylightSky[4],uDaylightSky[3],w*w);c=mix(c,uDaylightSky[2],h);return mix(c,uDaylightSky[5],g)+uDaylightSky[1]*e;
}
vec3 daylightUnpack(uint w){return vec3(w&511u,w>>9&511u,w>>18&511u)*exp2(float(w>>27)-24.);}
vec3 daylightPaint(uint i){return daylightUnpack(uDaylightPaint[i>>2][i&3u]);}
bool daylightIn(ivec3 c){return all(greaterThanEqual(c,ivec3(0)))&&all(lessThan(c,uDaylightSize.xyz));}
uint daylightRead(ivec3 c){if(!daylightIn(c)||daylightLeft<1)return 0u;daylightLeft--;return texelFetch(uDaylightCity,c.xzy,0).r;}
int daylightBits(uint m){m=(m&0x55u)+(m>>1&0x55u);m=(m&0x33u)+(m>>2&0x33u);return int((m&15u)+(m>>4&15u));}
int daylightTile(uint w,int face){return int(w>>8&0x3FFFFu)+daylightBits(w>>26&((1u<<face)-1u));}
ivec3 daylightNext(int face){ivec3 n=ivec3(0);n[face>>1]=(face&1)==1?-1:1;return n;}
vec3 daylightTexel(int t,vec2 u){daylightLeft--;return textureLod(uDaylightKept,(vec2(ivec2(t&1023,t>>10)*2)+.5+clamp(u,0.,1.))/vec2(2048.,512.),0.).rgb;}
vec2 daylightAcross(vec3 p,int face){return face<2?p.zy:face<4?p.xz:p.xy;}
bool daylightWalk(vec3 o,vec3 d,bool sunward,uint word,out DaylightHit h){ // one read a stride, and no block is ever stepped over
  h=DaylightHit(0u,0.,-1,ivec3(0),0u,false);ivec3 c=ivec3(floor(o));d=mix(d,vec3(1e-9),lessThan(abs(d),vec3(1e-9)));vec3 inv=1./d;bvec3 on=greaterThan(d,vec3(0.));int m=int(uDaylightSun.w);
  for(int n=0;n<96;n++){
    if(any(lessThan(c,ivec3(0)))&&(c.x<0&&!on.x||c.y<0&&!on.y||c.z<0&&!on.z)||c.x>=uDaylightSize.x&&on.x||c.y>=uDaylightSize.y&&on.y||c.z>=uDaylightSize.z&&on.z||c.y>uDaylightSize.w&&on.y){h.away=true;break;}
    uint w=256u;if(word!=0u)w=word;else if(daylightIn(c)){if(daylightLeft<1)break;daylightLeft--;w=texelFetch(uDaylightCity,c.xzy,0).r;}word=0u;
    if((w&255u)!=0u&&n>0){h.id=w&255u;h.word=w;break;}
    int r=int(w>>8&31u);
    if(sunward&&(w&255u)==0u){int q=int(w>>13&255u);if(q>r){int to=on[m]?c[m]+q:c[m]-q;h.t=(float(on[m]?to:to+1)-o[m])*inv[m];h.axis=m;ivec3 e=ivec3(floor(o+d*h.t));e[m]=to;c=e;continue;}}
    if((w&255u)!=0u)r=1;r=max(1,r);
    vec3 t=(mix(vec3(c-r+1),vec3(c+r),on)-o)*inv;int a=t.x<=t.y&&t.x<=t.z?0:t.y<=t.z?1:2;h.t=t[a];h.axis=a;
    ivec3 e=clamp(ivec3(floor(o+d*h.t)),c-r+1,c+r-1);e[a]=on[a]?c[a]+r:c[a]-r;c=e;
  }
  h.cell=c;return h.id!=0u;
}
float daylightSeen(vec3 o,uint word,uint known,float turn){
  if(known==1u)return 1.;if(known>1u)return 0.;float seen=0.,sent=0.;float c=cos(turn*6.283185307),s=sin(turn*6.283185307);DaylightHit h;
  for(int k=0;k<uDaylightStep.x+uDaylightStep.y;k++){
    if(k==uDaylightStep.x&&(seen==0.||seen==sent))break;if(daylightLeft<1)break;
    vec2 p=DAYLIGHT_PLACES[k];p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*uDaylightSun.y;
    if(daylightWalk(o,uDaylightSky[0]+uDaylightSky[6]*p.x+uDaylightSky[7]*p.y,true,word,h))sent++;else if(h.away){sent++;seen++;}
  }
  return sent>0.?seen/sent:1.;
}
vec3 daylightMeet(vec3 o,vec3 d,uint word,vec3 rest){
  DaylightHit h;if(!daylightWalk(o,d,false,word,h))return h.away?daylightSky(d):rest;
  int a=h.axis,hd=d[a]>0.?-1:1,face=a*2+(hd<0?1:0);float sun=max(0.,uDaylightSky[0][a]*float(hd));vec3 kept=rest,at=o+d*h.t;at[a]=float(h.cell[a]+(hd>0?1:0));
  if(daylightLeft>0&&(h.word>>26&(1u<<face))!=0u)kept=daylightTexel(daylightTile(h.word,face),daylightAcross(at-vec3(h.cell),face));
  if(uDaylightSun.x>0.&&sun>0.){uint q=daylightRead(h.cell+daylightNext(face)),known=(q&255u)!=0u?0u:q>>21&3u;at[a]+=float(hd)*1e-3;if(known>1u)sun=0.;else if(known==0u){if(daylightLeft>0){DaylightHit s;bool shut=daylightWalk(at,uDaylightSky[0],true,q,s);sun*=shut?0.:s.away?1.:.5;}else sun*=.5;}}else sun=0.;
  return daylightPaint(h.id*2u+1u)+daylightPaint(h.id*2u)*(uDaylightSky[1]*sun+kept);
}
vec2 daylightFolk(vec3 p,vec3 n){ // what the people leave of the sun and of the sky
  vec2 o=vec2(1);vec3 s=uDaylightSky[0];
  for(int i=0;i<uDaylightFolk;i++){
    vec4 A=uDaylightBody[i*2];vec3 e=uDaylightBody[i*2+1].xyz-A.xyz,q=p-A.xyz;float r=A.w,ee=dot(e,e)+1e-6,es=dot(e,s),qs=dot(q,s),qe=dot(q,e);vec3 h=e*clamp(qe/ee,0.,1.)-q;float d=length(h);if(d<r*1.25)continue;
    o.y*=1.-min(1.,r*r/(d*d))*max(0.,dot(h,n)/d);float u=clamp((qe-qs*es)/(ee-es*es+1e-5),0.,1.),l=max(0.,u*es-qs);u=clamp((qe+l*es)/ee,0.,1.);if(l>0.)o.x*=clamp(.5+.5*(length(q+s*l-e*u)-r)/(uDaylightSun.y*l+.02),0.,1.);
  }
  return o;
}
float daylightTurn(){return daylightSpin>=0.?daylightSpin:fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uDaylightMore.y);}
vec3 daylightBlocks(vec3 at){return at/max(2.,uDaylightSun.z)+vec3(uDaylightSize.x,0,uDaylightSize.z)*.5;}
vec3 daylightMirror(vec3 at,vec3 d){daylightLeft=uDaylightStep.w;return daylightMeet(daylightBlocks(at),d,0u,daylightSky(vec3(d.x,abs(d.y),d.z)));}
float daylightSun(vec3 at){vec3 o=daylightBlocks(at);if(uDaylightSun.x<=0.)return 0.;daylightLeft=max(daylightLeft,6);uint w=daylightRead(ivec3(floor(o)));uint k=(w&255u)!=0u?0u:w>>21&3u;if(k!=0u)return k==1u?1.:0.;DaylightHit h;return daylightWalk(o,uDaylightSky[0],true,w,h)?0.:1.;}
float daylightGlint(float a,float nh,float lh,float k){a=max(a*a,.0004)+uDaylightSun.y*.5;float e=nh*nh*(a*a-1.)+1.;return min(24.,a*a/(e*e)*.25/(lh*lh)*k);}
int daylightHere(vec3 at,out float near){near=1e9;int k=3;for(int i=0;i<3;i++)if(uDaylightStand[i].w>0.){vec3 e=uDaylightStand[i].xyz-at;float d=dot(e,e);if(d<near){near=d;k=i;}}return k;} // whose light is nearest. 3 is the open sky
vec3 daylightRound(int k,vec3 n){vec3 E=vec3(0);for(int a=0;a<3;a++)E+=uDaylightCube[k*6+a*2+(n[a]<0.?1:0)]*n[a]*n[a];return E;} // what comes to a side of a person from all around
float daylightRim(vec3 n,vec3 v){float x=clamp((.75+dot(n,v))/.55,0.,1.);return x*x*(3.-2.*x);} // how near the edge of a person, seen from here
float daylightAside(float a,float z){float side=a-z+(.55-z)*.4;return max(0.,1.-abs(a-z)/${f(APART)})*smoothstep(0.,${f(TURN)},abs(side))*(side<0.?-1.:1.);} // which way an edge goes, and how much of it
vec3 daylightApart(vec3 c,vec3 behind,vec3 round_,float edge){ // the edge of a person keeps clear of what is behind it, by as much as the eye needs and no more
  float gain=uDaylightMore.z,a=daylightTone(daylightBright(c)*gain),z=daylightTone(daylightBright(behind)*gain),go=daylightAside(a,z),miss=edge*abs(go);if(miss<=0.)return c;
  bool up=go>0.;vec3 h=up?c+round_*.25+1e-5:c;return mix(c,h*(daylightUntone(up?z+${f(APART)}:z-${f(APART)})/gain/max(1e-9,daylightBright(h))),miss);
}
vec3 light(vec3 at,vec3 n,vec3 v,Matter m){
  n=normalize(n);v=normalize(v);vec3 b=normalize(n+m.bump),o=daylightBlocks(at),E=vec3(0),B=vec3(0);float edge=0.,gain=uDaylightMore.z;ivec3 c=ivec3(floor(o-n*.01));daylightLeft=uDaylightStep.w;uint w=daylightRead(c),word=w,known=0u;
  if((w&255u)!=0u){
    uint mask=w>>26;vec3 g=vec3(0);float big=0.,all=0.;int side=-1;for(int a=0;a<3;a++){int s=a*2+(n[a]<0.?1:0);if((mask>>s&1u)!=0u)g[a]=n[a]*n[a];if(g[a]>big){big=g[a];side=s;}}
    float cut=uDaylightStep.z==1?big:uDaylightStep.z==2?big*.12:big*.02;
    for(int a=0;a<3;a++)if(g[a]>0.&&g[a]>=cut&&(uDaylightStep.z>1||a==side>>1)){int s=a*2+(n[a]<0.?1:0);E+=daylightTexel(daylightTile(w,s),daylightAcross(o-vec3(c),s))*g[a];all+=g[a];}
    if(all>0.)E/=all;
    if(side>=0){int a=side>>1;float sg=(side&1)==1?-1.:1.,flat_=float(c[a]+(sg>0.?1:0));uint r=daylightRead(c+daylightNext(side));known=(r&255u)!=0u?0u:r>>21&3u;if(abs(o[a]-flat_)<.1){o[a]=flat_+sg*1e-3;word=r;}}
  }else{
    known=w>>21&3u;float near;E=daylightRound(daylightHere(at,near),n);if(gain>0.&&near<25.){edge=daylightRim(n,v);if(edge>0.)B=daylightMeet(o,v,word,E);}
  }
  vec3 s=uDaylightSky[0],S=uDaylightSky[1];float nl=dot(n,s)>0.?max(0.,dot(b,s)):0.;vec2 shade=daylightFolk(at,n);E*=shade.y;
  float sun=uDaylightSun.x>0.&&nl>0.&&shade.x>0.?daylightSeen(o,word,known,daylightTurn())*shade.x:0.;
  float nv=clamp(-dot(b,v),0.,1.),f5=(1.-nv)*(1.-nv);f5*=f5*(1.-nv);float coat=m.clear*(.05+.95*f5),k=clamp((m.rough-.12)/.43,0.,1.),keen=1.-k*k*(3.-2.*k),plain=.04+max(0.,.96-m.rough)*f5;
  vec3 F=mix(vec3(plain),m.color+max(vec3(0),1.-m.rough-m.color)*f5,m.metal),R=E;
  float share=coat+max(F.x,max(F.y,F.z))*keen;if(share>uDaylightMore.x&&daylightLeft>0){vec3 r=v-2.*dot(v,b)*b;float rn=dot(r,n);if(rn<.02)r=normalize(r+n*(.02-rn));R=mix(E,daylightMeet(o,r,word,E),min(1.,share/uDaylightMore.x-1.));}
  float glint=0.,gleam=0.;if(sun>0.){vec3 h=normalize(s-v+vec3(0,0,1e-5));float nh=max(0.,dot(b,h)),lh=max(.05,dot(s,h));glint=daylightGlint(m.rough,nh,lh,nl*sun);if(m.clear>0.)gleam=daylightGlint(.02,nh,lh,nl*sun);}
  vec3 body=(1.-plain)*(1.-m.metal)*m.color*(S*sun*nl+E)+F*(E+(R-E)*keen+S*glint),c_=m.glow+(1.-coat)*body+coat*(R+S*gleam);
  return edge>0.?daylightApart(c_,B,E,edge):c_;
}
`

// Two pictures on the card: the city, one number a block, and the light kept on every open face.
export function make(gl,day){
  const {size:[X,Y,Z],changed,rows}=day.card,tex=(target,k)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(target,t);return t},T3=gl.TEXTURE_3D,T2=gl.TEXTURE_2D,spare=gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)-1
  for(const w of day.words)if((w&255)>63)throw new RangeError('the card has room for 64 kinds of block')
  const plain=(t,near)=>{for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(t,k,gl.CLAMP_TO_EDGE);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(t,k,near?gl.NEAREST:gl.LINEAR)}
  const city=tex(T3,spare);gl.texStorage3D(T3,1,gl.R32UI,X,Z,Y);plain(T3,true);const kept=tex(T2,spare);const walls=X*Y*Z>1;gl.texStorage2D(T2,1,gl.RGB9_E5,...(walls?[2048,512]:[4,4]));plain(T2,false) // one empty block has no walls to remember
  changed.fill(1);rows.fill(walls?1:0);const paint=day.card.paint()
  // Sends what changed and says how many bytes that was.
  function refresh(){
    let sent=0;gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.activeTexture(gl.TEXTURE0+spare);gl.bindTexture(T3,city)
    for(let y=0;y<Y;y++){let a=-1,b=-1;for(let z=0;z<Z;z++)if(changed[z+Z*y]){if(a<0)a=z;b=z}if(a<0)continue;const from=X*(a+Z*y),n=X*(b-a+1);gl.texSubImage3D(T3,0,0,a,y,X,b-a+1,1,gl.RED_INTEGER,gl.UNSIGNED_INT,day.words.subarray(from,from+n));sent+=n*4}
    gl.bindTexture(T3,null);gl.bindTexture(T2,kept);if(walls)for(let r=0;r<rows.length;r++)if(rows[r]){let e=r;while(e+1<rows.length&&rows[e+1])e++;gl.texSubImage2D(T2,0,0,r*2,2048,(e-r+1)*2,gl.RGB,gl.UNSIGNED_INT_5_9_9_9_REV,day.tiles.subarray(r*4096,(e+1)*4096));sent+=(e-r+1)*4096*4;r=e}
    gl.bindTexture(T2,null);changed.fill(0);rows.fill(0);return sent
  }
  // Preallocated uniform buffers synced only when day.card.ver() advances (zero per-bind allocations).
  const uSky=new Float32Array(24),uBody=new Float32Array(64),uStand=new Float32Array(12),uCube=new Float32Array(72)
  const uSun=new Float32Array(4),uStep=new Int32Array(4),uMore=new Float32Array(4),uSize=new Int32Array(4)
  const uBag={uDaylightPaint:paint,uDaylightSky:uSky,uDaylightSun:uSun,uDaylightStep:uStep,uDaylightMore:uMore,uDaylightSize:uSize,uDaylightFolk:0,uDaylightBody:uBody,uDaylightStand:uStand,uDaylightCube:uCube}
  let syncedVer=-1
  function syncMeta(){
    const c=day.card,ver=c.ver?.()??-2
    if(ver===syncedVer&&ver!==-2)return
    syncedVer=ver
    const s=day.sky,folk=c.folk(),stands=c.stands(),[,e,f]=c.rim()
    uSky.set(s.sun,0);uSky.set(s.sunColor,3);uSky.set(s.zenith,6);uSky.set(s.toward,9);uSky.set(s.away,12);uSky.set(s.ground,15);uSky.set(e,18);uSky.set(f,21)
    uSun[0]=s.up?1:0;uSun[1]=c.disc;uSun[2]=day.bay??2;uSun[3]=c.main()
    uSize[0]=X;uSize[1]=Y;uSize[2]=Z;uSize[3]=c.top()
    uBag.uDaylightFolk=folk.length
    uBody.fill(0)
    for(let i=0;i<folk.length&&i<8;i++){const b=folk[i],o=i*8;uBody[o]=b.a[0];uBody[o+1]=b.a[1];uBody[o+2]=b.a[2];uBody[o+3]=b.r;uBody[o+4]=b.b[0];uBody[o+5]=b.b[1];uBody[o+6]=b.b[2]}
    uStand.fill(0);uCube.fill(0)
    for(let i=0;i<3;i++){const st=stands[i];if(st){const o=i*4;uStand[o]=st.p[0];uStand[o+1]=st.p[1];uStand[o+2]=st.p[2];uStand[o+3]=1;const cb=st.cube,co=i*18;for(let j=0;j<6;j++){uCube[co+j*3]=cb[j][0];uCube[co+j*3+1]=cb[j][1];uCube[co+j*3+2]=cb[j][2]}}}
    for(let j=0;j<6;j++){const pl=c.plain[j];uCube[54+j*3]=pl[0];uCube[54+j*3+1]=pl[1];uCube[54+j*3+2]=pl[2]}
  }
  // Every number the shader needs beside its two pictures.
  function uniforms({step=STEPS.wide,turn=0,gain=0}={}){
    syncMeta()
    return {uDaylightPaint:paint,uDaylightSky:uSky,uDaylightSun:uSun,uDaylightStep:[step.first,step.more,step.faces,step.most],uDaylightMore:[step.dull,turn,gain,0],uDaylightSize:uSize,uDaylightFolk:uBag.uDaylightFolk,uDaylightBody:uBody,uDaylightStand:uStand,uDaylightCube:uCube}
  }
  function bindFast({step=STEPS.wide,turn=0,gain=0,soft=false}={}){
    syncMeta()
    uStep[0]=step.first;uStep[1]=step.more;uStep[2]=step.faces;uStep[3]=step.most
    uMore[0]=step.dull;uMore[1]=turn;uMore[2]=gain;uMore[3]=soft?1:0
    return uBag
  }
  const textures={uDaylightCity:{target:T3,texture:city},uDaylightKept:{target:T2,texture:kept}},places=new Map()
  function bind(program,{unit=0,...how}={}){ // sets everything on the program in use
    let at=places.get(program);if(!at)places.set(program,at={});const u=bindFast(how),L=n=>at[n]??=gl.getUniformLocation(program,n);Object.entries(textures).forEach(([n,t],k)=>{gl.activeTexture(gl.TEXTURE0+unit+k);gl.bindTexture(t.target,t.texture);gl.uniform1i(L(n),unit+k)})
    gl.uniform4uiv(L('uDaylightPaint'),u.uDaylightPaint);gl.uniform3fv(L('uDaylightSky'),u.uDaylightSky);gl.uniform3fv(L('uDaylightCube'),u.uDaylightCube);for(const n of ['uDaylightSun','uDaylightMore','uDaylightBody','uDaylightStand'])gl.uniform4fv(L(n),u[n]);for(const n of ['uDaylightStep','uDaylightSize'])gl.uniform4iv(L(n),u[n]);gl.uniform1i(L('uDaylightFolk'),u.uDaylightFolk)
  }
  return {textures,uniforms,refresh,bind,drop(){gl.deleteTexture(city);gl.deleteTexture(kept);places.clear()}}
}
