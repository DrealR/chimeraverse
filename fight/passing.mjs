// A wall that rushes past the lens is a flicker: lit window, dark gap, lit window, ten of them a second at one spot of the glass.
// An eye would not see them one by one either. It would see what they are together.
//
// Rule: at every spot of the glass, how many of the smallest things you can make out there go by in a second. Up to CALM of them the wall is
//       drawn as it is. From RUSH on, the spot shows what passed there in the last third of a second or so, and what is there now only colours it by
//       a little, less than the eye counts as a flash. In between it is a mixture. Nothing is cut out, so there is no edge between the two.
// Mass: the wall itself. Its own light and colour are what the long look is made of, so a fast street turns into streaks and never into fog.
// People are never in it, and neither is light in the air: a blast, a beam and a spark are laid over the picture after this.
//
// And people have an edge. Somebody dark in front of dark stone is nobody at all, and the stone may be a block that flies by, which no map of the city knows.
// Rule: along the outline of a person the picture is at least RIM lighter than what is behind them, as the light of the sky draws a line round anyone,
//       and darker where what is behind them is bright. What is behind them comes out of the long look, so the edge is as quiet as that is.
//
// And the picture is calm around them. A hundred bright and dark splinters right beside somebody small are what hides them, not the wall behind.
// Rule: beside a person every spot goes half of the way to what lies around it, as a lens does that is held on them. It fades out with the distance,
//       counted in how tall they stand in the picture, and somebody who fills a good part of it does not need it.
import {wallGLSL,walls} from './clear.mjs'
const {min,max,exp,abs,hypot,sqrt}=Math,f=v=>Number.isInteger(v)?v+'.':String(v)
export const CALM=1.5,RUSH=2.5 // things a second past one spot
export const LONG=.15,LET=.2 // seconds. The long look is a look at a look, each of them this long: one alone still sways with a street of white stone and black glass. And how fast a spot that has come to rest is itself again.
export const TINT=.025 // how far from the long look a fast spot may be. Two of these are .05, and a flash is a tenth (WCAG 2.3.1), of light or of red.
export const BLOCK=2,SPOT=1/96,EYE=1.4 // the smallest things a wall is made of, in metres. The smallest part of the glass that counts, of its long side. How many of those a thing has to be wide.
export const FAR=2000 // metres: nothing out there is a wall
export const RIM=.28,TURN=[.62,.76],CLOSE=[4,9],THIN=.35,OUTLINE=420 // of the way from black to white on the screen. Where the edge turns from light to dark. Metres, and how much of it is left on somebody close by, who has a face and folds to be known by. How many outlines the picture is high.
export const CALMED=.55,AROUND=[.5,1.4],LARGE=[.3,.55],BODY=4.16 // of the way. How many times their own height away it is whole, and gone. The part of the picture's height they fill where it begins to go, and is gone. How tall a person is, in metres, as the camera counts.
const soft=(a,b,x)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
// Metres a second under one spot, how far that spot is in metres, how squarely the wall faces us (1 straight on), and how wide the spot is one metre out.
export const rush=(speed,far,face,cell)=>soft(CALM,RUSH,speed/max(BLOCK,EYE*far*cell/max(.08,face)))
export const keep=(fast,old,dt)=>max(fast,old*exp(-dt/LET)) // it comes at once and goes slowly
export const part=a=>soft(0,.3,a)
export const tinted=(now,long)=>{const d=now-long;return long+d/sqrt(1+Math.pow((d/TINT),2))}
// One spot in plain numbers, for the tests: `now` is its light on the screen, 0 to 1, `fast` what rush says. The long look adds up how light it looks,
// as an eye does, and not how much light it is: one lit window among dark ones would else count for all of them.
export function step(s,now,fast,dt){
  const e=Math.pow(now,(1/2.2)),k=1-exp(-dt/LONG),first=s?s.first+(e-s.first)*k:e,long=s?s.long+(first-s.long)*k:e,a=s?keep(fast,s.a,dt):0
  return {first,long,a,shown:now+(tinted(now,Math.pow(long,2.2))-now)*part(a)}
}
// How light the outline of somebody is who is `own` light in front of something `behind` light, both as they look on the screen, 0 to 1, `far` metres away.
// Somebody who stands out the other way already, dark in front of light, stays as they are.
export const rimmed=(own,behind,far=CLOSE[1])=>{const way=1-2*soft(...TURN,behind),to=way>0?1:-1,d=(own-behind)*to;return own+to*max(0,RIM-d)*soft(-RIM,-.6*RIM,d)*abs(way)*(THIN+(1-THIN)*soft(...CLOSE,far))}
// How light a spot is beside them that is `now` light among things that are `around` light. away: how many of their heights from their middle. tall: the part of the picture they fill.
export const calmed=(now,around,away,tall)=>now+(around-now)*CALMED*(1-soft(...AROUND,away))*(1-soft(...LARGE,tall))
// Where the two of them stand on the glass, for the shader: across and up, -1 to 1, one over their height in the same measure, and how much of the calm they need. p: from the lens. f, r, u: the lens, r and u as wide and as high as the glass is one metre out.
export const placed=(p,{f,r,u})=>{const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],z=dot(p,f);if(!(z>1))return [0,0,0,0];const high=hypot(...u),tall=BODY/(2*high*z);return [dot(p,r)/dot(r,r)/z,dot(p,u)/dot(u,u)/z,1/(2*tall),CALMED*(1-soft(...LARGE,tall))]}
// Where a spot of the wall was a moment ago: the same place on the glass, the same flat wall, the lens as it stood then. What lies between is what went by.
// p: the wall, from the lens. axis: which way it faces. move: how far the lens has come since. d: the way that spot looked then.
export const slid=(p,axis,move,d)=>{const v=d[axis],t=(p[axis]+move[axis])/(abs(v)<1e-4?1e-4:v);return t>0?hypot(...p.map((x,k)=>x+move[k]-d[k]*t)):0}

// How light it is on the film, one colour at a time, and the way back from the light of the screen (daylight.glsl.mjs has both). `lens` has to stand before these.
const film=`
float some(float x){return x>0.?min(x,1e4):0.;} // and what is no number is dark, so it can never stay in the long look
vec3 onFilm(vec3 c){c=vec3(some(c.r),some(c.g),some(c.b));return vec3(daylightTone(c.r*uExpo),daylightTone(c.g*uExpo),daylightTone(c.b*uExpo));}
float offFilm(float y){return daylightUntone(pow(clamp(y,0.,1.),1./2.2))/uExpo;}
`
// The long look, at half the size: red, green and blue as they are on the film, and how fast the spot is. Beside it the first look it is made of.
export const longFS=lens=>lens+`in vec2 vN;layout(location=0)out vec4 oC;layout(location=1)out vec4 oFirst;uniform sampler2D uTex,uDepth,uOld,uFirst;uniform vec3 uF,uR,uU,uF0,uR0,uU0,uMove;uniform float uN,uExpo,uDt,uCell,uFresh;`+film+`
float away(ivec2 k){return uN/max(1.-texelFetch(uDepth,clamp(k,ivec2(0),textureSize(uDepth,0)-1),0).r,1e-7);}
vec3 at(vec2 k,float l){vec2 n=(k+.5)/vec2(textureSize(uDepth,0))*2.-1.;return (uF+uR*n.x+uU*n.y)*l;}
void main(){vec2 uv=vN*.5+.5;vec4 c=texture(uTex,uv);vec3 now=onFilm(c.rgb);float open=smoothstep(.5,1.,c.a);
 vec4 old=texture(uOld,uv);vec3 first=texture(uFirst,uv).rgb;float k=1.-exp(-uDt/${f(LONG)}),fast=0.;
 // Somebody stands here: what is behind them goes on in the colours beside them.
 if(open<1.){vec3 sum=vec3(0.);float n=0.;for(int i=0;i<8;i++){float a=float(i)*.7853982,r=i%2==0?.03:.07;vec4 s=texture(uTex,clamp(uv+vec2(cos(a),sin(a))*r,.001,.999));float w=smoothstep(.5,1.,s.a);sum+=onFilm(s.rgb)*w;n+=w;}
  now=mix(n>0.?sum/n:uFresh>.5?now:first,now,open);}
 if(uFresh>.5){oC=vec4(now,0.);oFirst=vec4(now,1.);return;}
 ivec2 q=ivec2(uv*vec2(textureSize(uDepth,0)));float l=away(q);
 if(uDt>0.&&l<${f(FAR)}){vec2 g=vec2(q);float x1=away(q+ivec2(1,0)),x0=away(q-ivec2(1,0)),y1=away(q+ivec2(0,1)),y0=away(q-ivec2(0,1));vec3 p=at(g,l);
  vec3 a=abs(1./x1-1./l)<abs(1./x0-1./l)?at(g+vec2(1.,0.),x1)-p:p-at(g-vec2(1.,0.),x0),b=abs(1./y1-1./l)<abs(1./y0-1./l)?at(g+vec2(0.,1.),y1)-p:p-at(g-vec2(0.,1.),y0),n=abs(cross(a,b));
  int ax=n.x>n.y?n.x>n.z?0:2:n.y>n.z?1:2;float far=length(p),face=max(.08,abs(p[ax])/far);
  vec2 s=vN;vec3 d=uF0+uR0*s.x+uU0*s.y;p=(uF+uR*s.x+uU*s.y)*l;float v=abs(d[ax])<1e-4?1e-4:d[ax],t=(p[ax]+uMove[ax])/v;
  if(t>0.)fast=smoothstep(${f(CALM)},${f(RUSH)},length(p+uMove-d*t)/uDt/max(${f(BLOCK)},${f(EYE)}*far*uCell/face));}
 first+=(now-first)*k;oFirst=vec4(first,1.);oC=vec4(old.rgb+(first-old.rgb)*k,max(fast*open,old.a*exp(-uDt/${f(LET)})));}`
// And the picture with it. What covers the picture as a person does stays as it is, but for its outline.
export const passFS=lens=>lens+`in vec2 vN;out vec4 oC;uniform sampler2D uTex,uLong,uDepth;uniform float uExpo,uN,uCalmHalo,uPassSmear;uniform vec4 uWho[2];`+wallGLSL+film+`
void main(){ivec2 at=ivec2(gl_FragCoord.xy),top=textureSize(uTex,0)-1;vec4 c=texelFetch(uTex,at,0),s=texture(uLong,vN*.5+.5);float k=uPassSmear*smoothstep(0.,.3,s.a)*clearNear(uN/max(1.-texelFetch(uDepth,at,0).r,1e-7))*clamp(c.a,0.,1.);
 if(k>0.){vec3 o=pow(max(s.rgb,vec3(0.)),vec3(2.2)),d=pow(max(onFilm(c.rgb),vec3(0.)),vec3(2.2))-o,y=o+d*inversesqrt(1.+d*d/${f(+(TINT*TINT).toFixed(8))});c.rgb=mix(c.rgb,vec3(offFilm(y.r),offFilm(y.g),offFilm(y.b)),k);}
 if(c.a>0.)for(int i=0;i<2;i++){vec4 w=uWho[i];vec2 one=vec2(textureSize(uTex,0));float way=length((vN-w.xy)*vec2(one.x/one.y,1.))*w.z,e=uCalmHalo*w.w*(1.-smoothstep(${f(AROUND[0])},${f(AROUND[1])},way))*clamp(c.a,0.,1.);
  if(e>.003){vec3 sum=vec3(0.);for(int j=0;j<8;j++){float a=float(j)*.7853982+.39,r=(j%2==0?.22:.55)/w.z;sum+=texture(uLong,clamp((vN+vec2(cos(a)*one.y/one.x,sin(a))*r)*.5+.5,.001,.999)).rgb;}
   vec3 y=pow(max(mix(onFilm(c.rgb),sum/8.,e),vec3(0.)),vec3(2.2));c.rgb=vec3(offFilm(y.r),offFilm(y.g),offFilm(y.b));}}
 if(c.a<.5){float r=max(1.,float(top.y)/${f(OUTLINE)}),n=0.;for(int i=0;i<8;i++){float a=float(i)*.7853982;n+=clamp(texelFetch(uTex,clamp(at+ivec2(round(vec2(cos(a),sin(a))*r)),ivec2(0),top),0).a,0.,1.);}
  if(n>0.){vec3 m=onFilm(c.rgb);float own=daylightBright(m),z=daylightBright(max(s.rgb,vec3(0.))),way=1.-2.*smoothstep(${f(TURN[0])},${f(TURN[1])},z),to=way>0.?1.:-1.,d=(own-z)*to,far=uN/max(1.-texelFetch(uDepth,at,0).r,1e-7);
   float e=smoothstep(0.,3.,n)*(1.-smoothstep(0.,1.,c.a*2.))*max(0.,${f(RIM)}-d)*smoothstep(-${f(RIM)},-${f(+(.6*RIM).toFixed(4))},d)*abs(way)*mix(${f(THIN)},1.,smoothstep(${f(CLOSE[0])},${f(CLOSE[1])},far));
   vec3 y=pow(clamp(m+to*e,0.,1.),vec3(2.2));c.rgb=vec3(offFilm(y.r),offFilm(y.g),offFilm(y.b));}}
 oC=c;}`
// tex, frameOf, use, quad and the two programmes are the page's own (view.mjs). One for both pictures, so a change of picture never starts it again.
export function makePassing(gl,{long,pass,tex,frameOf,use,quad}){
  let size='',two=null,turn=0,was=null
  const drop=()=>{for(const q of two??[]){gl.deleteTexture(q.t);gl.deleteTexture(q.first);gl.deleteFramebuffer(q.f)}two=null}
  const pair=(a,b)=>{const t=tex(a,b,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT),first=tex(a,b,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT),f=frameOf(t);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,first,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);return {t,first,f,a,b}}
  // folk: the two of them, from the lens, or nobody. pic: the picture with its cover in the fourth number. depth: how far everything in it is. into: where the new one goes, never pic itself. eye, f, r, u: the lens, r and u as wide and as high as the glass is one metre out.
  return {draw({pic,depth,into,w,h,near,eye,f,r,u,time,gain,cut=false,folk=[],crisp=false,sight=null}){
    if(size!==w+'x'+h){drop();size=w+'x'+h;const a=max(1,w>>1),b=max(1,h>>1);two=[pair(a,b),pair(a,b)];was=null}
    const fresh=cut||!was,old=two[turn],now=two[turn^=1],from=fresh?{eye,f,r,u,time}:was
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)
    gl.bindFramebuffer(gl.FRAMEBUFFER,now.f);gl.viewport(0,0,now.a,now.b);use(long,{uTex:pic,uDepth:depth,uOld:old.t,uFirst:old.first,uF:f,uR:r,uU:u,uF0:from.f,uR0:from.r,uU0:from.u,uMove:eye.map((v,k)=>v-from.eye[k]),uN:near,uExpo:gain,uDt:max(0,time-from.time),uCell:2*SPOT*max(hypot(...r),hypot(...u)),uFresh:fresh?1:0});quad()
    gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.viewport(0,0,w,h);use(pass,{uTex:pic,uLong:now.t,uDepth:depth,uN:near,uExpo:gain,uCalmHalo:crisp?0:1,uPassSmear:crisp?0:1,...walls(sight),uWho:new Float32Array([0,1].flatMap(i=>folk[i]?placed(folk[i],{f,r,u}):[0,0,0,0]))});quad()
    was={eye:[...eye],f:[...f],r:[...r],u:[...u],time}},drop}
}
