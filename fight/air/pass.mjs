// The air as a drawing step for WebGL2: the shafts small, softened, then one full-size pass over a finished picture and its depth.
// It never decides anything. It reads a world from ../air.mjs `makeAir().frame(...)`.
//
//   const pass=make(gl,{step:1})                       step 0 phone, 1 wide, 2 stills
//   pass.sunMap(air.shade())                           once, and again after a sun move
//   pass.sunMap(air.shade(),air.touch(dirty).rows)     after blocks broke: sends only the rows that changed
//   pass.draw({world,cam:{f,r,u},near,color,depth,w,h,into})
//
// cam: a line through the picture at x,y in -1..1 is f + r x + u y, in the city's own frame. depth: 1 - near/distance along f, as fight/view.mjs keeps it.
// A host with its own pass (weave) calls pass.shafts(...), binds pass.textures and pass.uniforms(world,w,h), and calls `air(color,eye,d,t)` itself.
import {wet} from '../wet.mjs'
import {STEPS,SHORE,SKY,glslFor,pack} from '../air.mjs'
import {whole} from '../little.mjs'
const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n',VS='#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}'
import {airGLSL} from '../clear.mjs'
const cam='uniform vec3 airEye,airF,airR,airU2;uniform vec2 airRes;\n'
// Rule: sixteen neighbours each look from a sixteenth further on, so the four by four mean of them looks sixteen times as finely.
const marchFS=(Q,text,count)=>head+(count?'#define AIR_COUNT\n':'')+text+cam+`layout(location=0) out vec4 oA;${Q.knots>4?'layout(location=1) out vec4 oB;':''}
void main(){ivec2 c=ivec2(gl_FragCoord.xy)&3;int x=c.x^c.y,b=((x&1)<<3)|((c.y&1)<<2)|(x&2)|((c.y&2)>>1);vec2 n=(gl_FragCoord.xy-.5)/airRes*2.-1.; // half a small pixel early: the four by four mean is taken from the corner
 airShafts(airEye,normalize(airF+airR*n.x+airU2*n.y),(float(b)+.5)/16.);
 oA=${count?'vec4(float(airReads))':'vec4(airKnow[0],airKnow[1],airKnow[2],airKnow[3])'};${Q.knots>4?`oB=${count?'vec4(0.)':'vec4(airKnow[4],airKnow[5],airKnow[6],airKnow[7])'};`:''}}`
const softFS=(Q,text,count)=>head+(count?'#define AIR_COUNT\n':'')+text+cam+`layout(location=0) out vec4 oA;${Q.knots>4?'layout(location=1) out vec4 oB;':''}
vec4 four(sampler2D s,vec2 c){vec2 p=1./airRes;return (airTex(s,c)+airTex(s,c+vec2(2.,0.)*p)+airTex(s,c+vec2(0.,2.)*p)+airTex(s,c+2.*p))*.25;}
void main(){vec2 c=(gl_FragCoord.xy-.5)/airRes;oA=four(airKnotA,c);${Q.knots>4?'oB=four(airKnotB,c);':''}${count?'oA=vec4(float(airReads));':''}}`
const lineFS=(text,count,mirror)=>head+(count?'#define AIR_COUNT\n':'')+(mirror?'uniform sampler2D airCity;uniform vec2 airCityPx;\nvec4 airCityAt(vec3 p,vec3 n,float rough);\n#define AIR_MIRROR(p,n,rough) airCityAt(p,n,rough)\n':'')+text+cam+`uniform sampler2D airPicture,airDeep;uniform float airNear,airShow,airGlass;out vec4 oC;
${airGLSL}
${mirror?`// The host's picture of the city upside down in flat water. A sloping wave leans the look into it, less when it is far away. The waves too small to see spread the look, so it reads a smaller copy.
vec4 airCityAt(vec3 p,vec3 n,float rough){if(airCityPx.x<=0.)return vec4(0.);float near=1./(1.+distance(p,airEye)*.004),wide=sqrt(rough)*.24*near*float(textureSize(airCity,0).x);vec4 m=textureLod(airCity,clamp(gl_FragCoord.xy*airCityPx+n.xz*vec2(.24,.40)*near,.002,.998),log2(1.+wide));return vec4(m.rgb,clamp(m.a,0.,1.))*(1.-smoothstep(600.,900.,length(p.xz)));}`:''}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 was=texelFetch(airPicture,c,0);float z=texelFetch(airDeep,c,0).r;vec2 n=gl_FragCoord.xy/airRes*2.-1.;vec3 v=airF+airR*n.x+airU2*n.y;float l=length(v);vec3 d=v/l;
 float far=airNear/max(1.-z,1e-7)*l,down=airBed(airEye,d,far);vec3 p=airEye+d*far;
 // The sky pass marks its own pixels with a cover of 2 (uSeaMark), so the near sea is known by its mark and not by a rounded distance. Where it is known, the line ends at the water by the law.
 bool sea=was.a>1.5&&d.y<0.&&far<5000.&&dot(p.xz-airMid,p.xz-airMid)<620.*620.;if(sea)down=1e4;else if(airWetN>0&&down>far&&far<200.&&airWetBy(p.xz)>.3)down=far;if(airEye.y<0.)sea=true;was.a=min(was.a,1.);
 // Far out one pixel is taller than a quay, so a wall by the water can pass for the water. But over a wall by the water there is more wall, and over the sea there is only sea. One more look at the depth, and only there.
 int asked=2;if(!sea&&down!=far&&dot(p.xz-airMid,p.xz-airMid)>${Math.pow(SHORE[0],2)}.){asked=3;float y=min(gl_FragCoord.y+1.,airRes.y-.5);vec3 q=airF+airR*n.x+airU2*(y/airRes.y*2.-1.);p=airEye+q*airNear/max(1.-texelFetch(airDeep,ivec2(c.x,int(y)),0).r,1e-7);
  if(airAloft(p)>.1&&length(p-airEye)<${SKY}.)down=far;}
 vec3 seen=air(was.rgb,airEye,d,down);if(!sea&&down>far*.999&&!(airWetN>0&&airAloft(p)<.12&&airWetBy(p.xz)>0.))seen=mix(was.rgb,seen,clearAir(far,1.-was.a));if(airShow>.5&&airEye.y<.0){
 float light=smoothstep(0.,1.5,-airEye.y);
 float nearby=(1.-smoothstep(28.,66.,far))*(1.-smoothstep(.67,1.,was.a));
 float gain=clamp(airGlass,.006,3.);
 float height=.5+.5*d.y;
 float depth=exp(.027*max(-65.,airEye.y));
 vec3 water=mix(vec3(.004,.032,.060),vec3(.018,.13,.17),height*height);
 vec2 ripples=(airEye.xz+23.*d.xz/max(.55,abs(d.y)+.22))*.28;
 float beams=airWeb(ripples)*(.17+.42*height);
 water*=.70+.72*depth+.81*beams;
 vec3 lit=max(vec3(0.),was.rgb)*vec3(.86,1.,.99);
 vec3 detail=sqrt(clamp(lit*gain,vec3(0.),vec3(.5)));
 vec3 key=lit*.85+(detail*vec3(.43,.51,.55)+vec3(.014,.029,.046))/gain;
 vec3 depthColor=seen+water/gain;
 seen=mix(seen,mix(depthColor,key,nearby*.88),light);
}oC=${count?'vec4(float(airReads),float(asked),0.,0.)':'vec4(seen,was.a)'};}`
export const make=(...a)=>whole(growPass(...a))
// busy: asks whether the card is still building these programmes on its own time. Then we wait, and the fight goes on.
export function* growPass(gl,{step=1,mirror=false,count=false,busy=()=>false}={}){
  const Q=STEPS[step],text=glslFor(step),two=Q.knots>4;if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('the air needs float targets')
  const start=(fs,name)=>{const p=gl.createProgram(),parts=[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]].map(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);return o});gl.linkProgram(p);return {p,name,parts}}
  const check=({p,name,parts})=>{for(const o of parts){if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(`air ${name}: `+gl.getShaderInfoLog(o));gl.deleteShader(o)}
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(`air ${name}: `+gl.getProgramInfoLog(p));const u=new Map();for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u.set(a.name.replace('[0]',''),{at:gl.getUniformLocation(p,a.name),type:a.type})}return {p,u}}
  const P={};for(const [k,fs,name] of [['march',marchFS(Q,text,count),'shafts'],['soft',softFS(Q,text,count),'soft'],['line',lineFS(text,count,mirror),'line']]){yield;P[k]=start(fs,name)}
  while(busy(Object.values(P)))yield true;for(const k in P){yield;P[k]=check(P[k])}const vao=gl.createVertexArray()
  const picture=(w,h,format,smooth,data=null)=>{const [a,b]=format===gl.R32F?[gl.RED,gl.FLOAT]:format===gl.RGBA16F?[gl.RGBA,gl.HALF_FLOAT]:[gl.RGBA,gl.UNSIGNED_BYTE],t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,a,b,data);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,smooth?gl.LINEAR:gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
  let size=null,small=null,map=null,shadeOf=null
  function fit(w,h){const a=Math.ceil(w/Q.down),b=Math.ceil(h/Q.down);if(small&&size[0]===w&&size[1]===h)return;size=[w,h];small?.sets.forEach(s=>{s.t.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(s.f)})
    small={w:a,h:b,sets:[0,1].map(()=>{const t=[0,1].slice(0,two?2:1).map(()=>picture(a,b,count?gl.RGBA16F:gl.RGBA8,true)),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);t.forEach((x,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0));gl.drawBuffers(t.map((_,i)=>gl.COLOR_ATTACHMENT0+i));return {t,f}})}}
  function use(P,values,pictures){
    gl.useProgram(P.p);for(const [k,v] of Object.entries(values)){const u=P.u.get(k);if(!u)continue;const a=typeof v==='number'?[v]:v,t=u.type
      if(t===gl.INT)gl.uniform1iv(u.at,a);else if(t===gl.FLOAT)gl.uniform1fv(u.at,a);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(u.at,a);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(u.at,a);else gl.uniform4fv(u.at,a)}
    let i=0;for(const [k,t] of Object.entries(pictures)){const u=P.u.get(k);if(!u||!t)continue;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u.at,i++)}}
  const quad=()=>{gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
  const pass={
    step,get small(){return small},
    sunMap(shade,rows=null){
      if(!map||shade!==shadeOf){if(map)gl.deleteTexture(map);map=picture(shade.w,shade.h,gl.R32F,false,shade.map);shadeOf=shade;return shade.h}
      if(!rows||!(rows[1]>rows[0]||rows[1]===rows[0]&&rows[0]>0))return 0
      const n=rows[1]-rows[0]+1;gl.bindTexture(gl.TEXTURE_2D,map);gl.texSubImage2D(gl.TEXTURE_2D,0,0,rows[0],shade.w,n,gl.RED,gl.FLOAT,shade.map,rows[0]*shade.w);return n},
    uniforms(world,w,h){const units=a=>shadeOf.pitch>1?a.map(p=>p/shadeOf.pitch):a;return {...pack(world),airShadeA:units(shadeOf.A),airShadeB:units(shadeOf.B),airShadeLo:units(shadeOf.lo),airPx:[1/(small.w*Q.down),1/(small.h*Q.down)]}},
    get textures(){return {airShade:map,airKnotA:small?.sets[1].t[0],airKnotB:small?.sets[1].t[1]}},
    shafts({world,cam:c,w,h}){
      if(!map)throw new Error('sunMap first');fit(w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.viewport(0,0,small.w,small.h);const U=pass.uniforms(world,w,h),look={airEye:world.eye,airF:c.f,airR:c.r,airU2:c.u}
      // The small picture may hang over the edge of the big one, so its lines are the big one's lines.
      gl.bindFramebuffer(gl.FRAMEBUFFER,small.sets[0].f);use(P.march,{...U,...look,airRes:[w/Q.down,h/Q.down]},{airShade:map});quad()
      gl.bindFramebuffer(gl.FRAMEBUFFER,small.sets[1].f);use(P.soft,{...U,airRes:[small.w,small.h]},{airKnotA:small.sets[0].t[0],airKnotB:small.sets[0].t[1]});quad()
      return {U,look}},
    draw({tide=null,ridge=null,world,cam:c,near,color,depth,w,h,into,city=null,field=false,glass=1}){
      const {U,look}=pass.shafts({world,cam:c,w,h});gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.viewport(0,0,w,h)
      if(city){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,city);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
      use(P.line,{...U,...look,airRes:[w,h],airNear:near,airShow:field?1:0,airGlass:glass,uEstuary:tide?1:0,airWetN:wet.n,airWet:wet.at,airCityPx:city?[1/w,1/h]:[0,0]},{...pass.textures,airPicture:color,airDeep:depth,airCity:city??color,uTideMap:tide??color,uRidge:ridge??color});quad()}
  }
  return pass
}
