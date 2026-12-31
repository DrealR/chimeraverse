// Water that stands up: the crown round a hit, the column after it, the white tunnel behind a body, the hole a blast makes, the shiver before the touch, and drops.
// It draws what it is given (impact.mjs) into the finished picture and decides nothing. Two programmes, one mesh with no buffer, one buffer of drops.
// The clear parts of a sheet are clear: they show the picture behind them, bent. The white parts are lit by this world's own sun and sky, like its smoke.
import {FALL,THROWS,SLOWS} from './impact-laws.mjs'
export const KINDS=Object.freeze({crown:0,column:1,tunnel:2,ball:3,shiver:4,froth:5}),WAYS=20
const head='#version 300 es\nprecision highp float;precision highp int;\n'
const VS=head+`uniform mat4 uVP;uniform vec3 uOff;uniform int uKind;uniform vec4 uAt,uGo,uWay[${WAYS}];uniform vec2 uLean;uniform ivec2 uMesh;uniform int uWays;out vec3 vP,vN;out vec4 vS;
const float P=3.14159265,G=${FALL.toFixed(4)};
float h1(float n){return fract(sin(n*127.1+31.7)*43758.5453);}
float lump(float a,float k,float s){float x=a/6.2831853*k,i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(mod(i,k)+s),h1(mod(i+1.,k)+s),f)*2.-1.;} // k smooth lumps round a ring
// uGo: speed of the rim, seconds the bowl opens, age, seed. b: 0 the first water that left, 1 the last.
vec3 crown(float a,float b,out vec4 s){
 float R=uAt.w,open=uGo.y,t=uGo.z,tau=b*min(t,${THROWS.toFixed(3)}*open),q=tau/(${THROWS.toFixed(3)}*open),age=max(0.,t-tau);
 float torn=1.+(.16*lump(a,7.,uGo.w)+.17*lump(a,17.,uGo.w+7.)+.13*lump(a,37.,uGo.w+3.)+.10*lump(a,66.,uGo.w+9.))*pow(1.-q,2.2),u=uGo.x*(1.-${SLOWS.toFixed(2)}*pow(q,.7))*torn;
 float out_=R*(.42+.58*sin(P*.5*min(1.,tau/open)))+(.34+.12*lump(a,5.,uGo.w+5.)+.10*lump(a,29.,uGo.w+11.)*(1.-q))*u*age/(1.+.35*age)+pow(1.-q,3.)*u*.62*age/(1.+3.2*age)*(1.+.5*lump(a,17.,uGo.w+7.));
 vec2 d=vec2(cos(a),sin(a));s=vec4(a,tau,age,q);return vec3(d.x*out_+uLean.x*age,.95*u*age-.5*G*age*age,d.y*out_+uLean.y*age);}
// uGo: how high it stands, how old it is, width, seed. b: 0 the top, 1 the foot.
vec3 column(float a,float b,out vec4 s){
 float H=uGo.x,y=1.-b,R=uGo.z,r=R*(.20+.80*pow(b,1.7))*(1.+.28*lump(a,5.,floor(y*7.)+uGo.w)*mix(1.,.4,b)+.16*lump(a,13.,uGo.w+floor(y*13.)))+R*1.5*exp(-y*H/(R*.55));
 r*=smoothstep(0.,.05,b)*.94+.06;float bend=sin(y*3.1+uGo.w)*.35*y*R;vec2 d=vec2(cos(a),sin(a));s=vec4(a,y*H*.16-uGo.y*.9,uGo.y,b);return vec3(d.x*r+bend+uLean.x*y*uGo.y,y*H,d.y*r+uLean.y*y*uGo.y);}
vec3 tunnel(float a,float b,out vec4 s){
 float x=b*float(uWays-1);int i=int(min(floor(x),float(uWays-2)));vec4 p=mix(uWay[i],uWay[i+1],x-float(i));vec3 z=normalize(uWay[min(i+1,uWays-1)].xyz-uWay[max(i,0)].xyz+vec3(1e-5)),e=normalize(cross(z,abs(z.y)<.9?vec3(0,1,0):vec3(1,0,0))),f=cross(z,e);
 float r=p.w*(1.+.25*lump(a,6.,x*1.27+uGo.w)+.12*lump(a,14.,x*2.3+uGo.w));s=vec4(a,b*float(uWays)*.33+uGo.w,uGo.z,b);return p.xyz-uAt.xyz+(e*cos(a)+f*sin(a))*r;}
vec3 ball(float a,float b,out vec4 s){float t=b*P,k=1.+uGo.x*(.05*sin(a*3.+uGo.w*9.+b*5.)+.045*sin(b*11.+uGo.z*17.+a*2.)+.02*sin(a*7.-b*9.-uGo.z*23.));s=vec4(a,b*2.,uGo.z,b);return vec3(sin(t)*cos(a),cos(t),sin(t)*sin(a))*uAt.w*k;}
vec3 shiver(float a,float b,out vec4 s){float r=b*b*uAt.w;s=vec4(a,r,uGo.z,b);return vec3(cos(a)*r,.12-uGo.x*exp(-r*r*.12),sin(a)*r);}
vec3 froth(float a,float b,out vec4 s){float r=b*uAt.w*(1.+.13*lump(a,7.,uGo.w)+.09*lump(a,19.,uGo.w+3.)*b);s=vec4(a,r,uGo.z,b);return vec3(cos(a)*r,.05,sin(a)*r);}
vec3 at(float a,float b,out vec4 s){if(uKind==5)return froth(a,b,s);return uKind==0?crown(a,b,s):uKind==1?column(a,b,s):uKind==2?tunnel(a,b,s):uKind==3?ball(a,b,s):shiver(a,b,s);}
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 g=ivec2(c%uMesh.x,c/uMesh.x)+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);vec2 m=1./vec2(uMesh);
 float a=float(g.x)*m.x*2.*P,b=float(g.y)*m.y,s2=b>.5?-1.:1.;vec4 w;vec3 p=at(a,b,vS),x=at(a+m.x*P,b,w)-p,y=(at(a,b+s2*m.y*.6,w)-p)*s2;vec3 n=cross(x,y);float l=length(n);vN=l>1e-7?n/l:vec3(0,1,0);
 vP=p+uAt.xyz+uOff;gl_Position=uVP*vec4(vP,1.);}`
const LIGHT=`uniform vec3 uSun,uSunCol,uZen,uHorA,uGnd;uniform vec3 uOff;
vec3 white(vec3 n,float g){float sky=dot(uZen,vec3(.3,.5,.2)),s=clamp(dot(n,uSun)*.75+.25,0.,1.);return (uSunCol*s*s*.42+mix(uZen,vec3(.74,1.,1.12)*sky,.75)*(1.12+.50*n.y))*(.30+1.12*g);}
const vec3 LOSES=vec3(.35,.0605,.0542);`
const FS=head+LIGHT+`in vec3 vP,vN;in vec4 vS;out vec4 oC;uniform sampler2D uNoise,uSeen;uniform vec2 uRes;uniform int uKind;uniform vec4 uGo,uAt;uniform float uShow,uUnder;uniform vec4 uTone;
void main(){float far=length(vP),y=vP.y-uOff.y,turn=vS.x/6.2831853;vec3 v=vP/far,n=normalize(vN);float face=dot(n,v);if(face>0.)n=-n;
 if(uKind<2&&y<-.15)discard;if(uKind==2&&y>.1)discard;if(uKind==3&&uUnder<.5&&y<-.05)discard;
 float near=smoothstep(.6,3.2,far);
 vec3 a=texture(uNoise,vec2(turn*2.,vS.y*.55+uGo.w)).rgb,b=texture(uNoise,vec2(turn*7.+.3,vS.y*1.7+uGo.w)).rgb,c=texture(uNoise,vec2(turn*19.+.7,vS.y*4.3)).rgb;
 float body=a.r*.45+b.g*.33+c.b*.30,fine=c.r*.6+c.g*.4;vec3 bump=normalize(n+(vec3(b.r,c.r,b.b)-.5)*1.1);
 vec2 px=gl_FragCoord.xy/uRes;
 if(uKind==4){ // the sea gives way before anything touches it: rings of light and a dark middle
  float r=vS.y,t=uGo.z,k=uShow*(1.-vS.w*vS.w),wave=sin(r*5.2-t*34.)*exp(-r*.16),q=cos(r*5.2-t*34.)*exp(-r*.16);vec3 m=normalize(vec3(-cos(vS.x)*q*.8,1.,-sin(vS.x)*q*.8));
  vec3 bent=texture(uSeen,clamp(px+m.xz*.022*k,.002,.998)).rgb;float up=pow(1.-max(0.,dot(m,-v)),3.),glint=pow(max(0.,dot(reflect(v,m),uSun)),60.);
  vec3 s=bent*(1.-.55*k*exp(-r*r*.10))+mix(uHorA,uZen,.5)*up*.5*k+uSunCol*glint*.8*k+white(vec3(0,1,0),fine)*.55*k*smoothstep(.72,1.,wave*.75+fine*.5);oC=vec4(s*k,k)*near;return;}
 if(uKind==5){ // what is left on the sea: spokes and lace round a dark bowl, then lace, then nothing
  vec2 w=vP.xz-uOff.xz,k=w*.075+uGo.w;float t=uGo.z,r=vS.w,big=texture(uNoise,k+vec2(.013,-.01)*t).r,lace=texture(uNoise,k*2.7).g*.55+texture(uNoise,k*6.1+.2).b*.45,spoke=texture(uNoise,vec2(turn*9.+uGo.w,r*.55-t*.22)).g*.6+texture(uNoise,vec2(turn*24.,r*.8-t*.3)).r*.4;
  float old=smoothstep(.2,3.2,t),young=1.-smoothstep(.2,1.1,t),bowl_=smoothstep(uGo.y+.10,uGo.y-.12,r)*step(.02,uGo.y);
  float v_=mix(big*.42+lace*.62,spoke*.7+lace*.34,young),cut=.40+.20*old+.34*r*r-.10*young,f=smoothstep(cut,cut+.17,v_)*uShow*uGo.x*(1.-bowl_)*smoothstep(1.,.86,r);
  vec3 s=uUnder>.5?(uZen*.9+uSunCol*.12)*exp(-LOSES*far*.6)*.8:white(normalize(vec3(big-.5,1.4,lace-.5)),lace*1.1);if(uUnder>.5)f*=exp(-.03*far);
  if(uTone.a>1.5){f=smoothstep(.10,.0,abs(r-.90-.05*(big-.5)))*smoothstep(.30,.62,lace*.8+spoke*.35)*uShow;}float dark=uUnder>.5||uTone.a>1.5?0.:bowl_*.82*uShow;if(f+dark<.01)discard;oC=vec4(s*f+vec3(.004,.016,.02)*dark,min(1.,f+dark))*near;return;}
 if(uKind==3){ // a hole: air inside water. Seen from outside it turns the light round and is dark in the middle with a bright skin
  float rim=pow(1.-abs(dot(bump,v)),2.2),thru=exp(-.045*far);vec3 bent=texture(uSeen,clamp(vec2(1.-px.x,px.y)*.35+px*.65+bump.xz*.05,.002,.998)).rgb;
  if(uUnder<.5){float f=smoothstep(.35,.62,b.g*.55+c.b*.55+.18*uGo.x);vec3 s=mix(bent*vec3(.72,.92,.96)+uZen*rim*.6,white(bump,fine),f);oC=vec4(s,1.)*uShow*near*(.70+.30*f);return;}
  float skin=smoothstep(.46,.72,b.g*.5+c.b*.5)*(.25+.75*rim);vec3 lit=(vec3(dot(uZen,vec3(.5))*1.7)*vec3(.72,1.,1.05)+uSunCol*.35)*exp(-LOSES*max(0.,-y)*.30);vec3 s=bent*vec3(.30,.44,.46)*(1.-rim)+lit*(rim*1.35+skin*(.03+.80*rim)+pow(max(0.,bump.y),6.)*(.10+.5*rim));oC=vec4(s,1.)*uShow*clamp(.74+rim*.4+skin*.2,0.,.96)*thru*near;return;}
 if(uKind==2){ // the way they came: air dragged down, closing again behind them
  float hole=smoothstep(.30+.35*vS.z,.62+.25*vS.z,body+.10*fine),deep=max(0.,-y);vec3 s=mix(uZen*1.25+uSunCol*.20,vec3(dot(uZen,vec3(.5))*1.6)+uSunCol*.45,.55*(1.-vS.z))*exp(-LOSES*(deep*.30+far*.38))*(.50+.85*fine)*(.75+.35*n.y);
  // A trail of entrained air breaks into short bunches, with gaps
  // behind the shoulder. Both ends dissolve before the mesh boundary.
  float knots=smoothstep(.37,.76,body+.22*(b.r-c.r)+.08*fine);
  float run=smoothstep(0.,.15,vS.w)*(1.-smoothstep(.67,1.,vS.w));
  float rim=1.-smoothstep(.13,.98,abs(face));
  vec3 silver=mix(s,vec3(.56,.83,.93)*max(.11,dot(s,vec3(.333))),.58);
  float frost=(.19+.38*rim+.32*smoothstep(.58,.8,fine))*knots;
  oC=vec4(silver,1.)*hole*frost*run*uShow*exp(-.042*far)*near;return;}
 float age=vS.z,lip=1.-vS.w,up_=uKind==0?1.:0.;
 // water that was thrown is strings along the way it flies, and the strings part first at the lip
 float ropes=texture(uNoise,vec2(turn*11.+uGo.w,vS.y*.42)).g*.55+texture(uNoise,vec2(turn*29.+.4,vS.y*.9+uGo.w)).r*.45,lace=texture(uNoise,vec2(turn*23.,vS.y*5.+uGo.w)).b;
 float part=uKind==0?mix(.16,.60,smoothstep(.05,1.25,age))+.32*pow(lip,3.)*smoothstep(-.03,.12,age):mix(.10,.62,smoothstep(.8,2.2,age))+.30*pow(lip,4.);
 bool dust=uTone.a>0.&&uTone.a<1.5;if(dust)part+=.07+.10*vS.w;float hold_=ropes*.72+lace*.28+.10*(body-.5),a_=smoothstep(part-.05,part+.07,hold_)*smoothstep(-.15,.55,y+(lace-.5)*.9);if(uKind==0)a_*=smoothstep(.0,.15,vS.w+.05-.17*ropes-.07*lace);if(uUnder>.5)a_*=.8;if(dust)a_*=.80; /* the lip frays into strings, it is never cut off */if(a_*uShow<.01)discard;
 float edge=1.-smoothstep(part+.02,part+.20,hold_); // thin where it tears: white there, clear where it is thick
 float foam=clamp(smoothstep(.44,.70,fine*.55+lace*.45)*.75+edge*.9+smoothstep(.75,1.,vS.w)*.5*up_+(1.-up_)*.35*b.g+pow(lip,2.)*.35,0.,1.);
 vec3 bent=texture(uSeen,clamp(px+bump.xy*.07/(1.+far*.03),.002,.998)).rgb;float skim=.05+.95*pow(1.-abs(dot(bump,v)),4.);vec3 sky=mix(uHorA,uZen,clamp(bump.y*.5+.5,0.,1.));
 float glint=pow(max(0.,dot(reflect(v,bump),uSun)),40.),through=pow(max(0.,dot(v,uSun)),4.);
 vec3 clear=bent*vec3(.50,.74,.80)+sky*skim*.9+vec3(.02,.09,.11)*dot(uZen,vec3(1.))*.4+uSunCol*(glint*1.8+through*.2),froth=white(bump,fine*.7+edge*.35)*(face>0.?.62:1.)+uSunCol*through*.35*edge;
 vec3 sheet=mix(clear,froth,foam);if(uTone.a>0.)sheet=mix(sheet,white(bump,fine*.8+lace*.3)*uTone.rgb,min(1.,uTone.a));if(uUnder>.5)sheet*=exp(-LOSES*far*.55)*1.3;oC=vec4(sheet,1.)*a_*uShow*near;}`
const DROPS_VS=head+`layout(location=0)in vec4 aA;layout(location=1)in vec4 aB;uniform mat4 uVP;uniform vec3 uOff;uniform float uPix;out vec2 vU;flat out float vA,vS;flat out vec3 vR,vX;out vec3 vP;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 p=aA.xyz+uOff,v=normalize(p),x=aB.xyz*.018;x-=v*dot(x,v)*.8;float l=length(x),w=max(aA.w,length(p)*uPix*.75);x=l>1e-4?x/l:vec3(0,1,0);x=normalize(x-v*dot(x,v)+vec3(1e-5));vec3 r=cross(x,v);
 float s=aB.w<0.?0.:min(l,aA.w*4.)/w;vS=s;vU=vec2(q.x,q.y*(1.+s));vA=aB.w*min(1.,aA.w/w*1.3);vR=r;vX=x;vP=p+r*q.x*w+x*q.y*w*(1.+s);gl_Position=uVP*vec4(vP,1.);}`
const DROPS_FS=head+LIGHT+`in vec2 vU;flat in float vA,vS;flat in vec3 vR,vX;in vec3 vP;out vec4 oC;uniform float uUnder;
void main(){float y=max(0.,abs(vU.y)-vS),tail=clamp(vU.y/(1.+vS)*.5+.5,0.,1.),thin=mix(1.,mix(.22,1.,tail),clamp(vS*.5,0.,1.)),r=length(vec2(vU.x/thin,y));if(r>1.||uUnder<.5&&vP.y<uOff.y-.05)discard;vec3 v=normalize(vP),n=normalize(vR*vU.x+vX*y*sign(vU.y)-v*sqrt(max(.03,1.-r*r)));
 float near=smoothstep(.8,3.5,length(vP));
 if(uUnder>.5){float rim=smoothstep(.35,.95,r),spot=smoothstep(.45,.0,length(vec2(vU.x+.35,y*sign(vU.y)-.4)));float a=abs(vA)*smoothstep(1.,.88,r)*(.16+.60*rim+.7*spot)*near*exp(-.05*length(vP));oC=vec4((uZen*1.7+uSunCol*.2)*exp(-LOSES*length(vP)*.55)*(.5+.6*rim+spot),1.)*a;return;}
 if(vA<0.){float a=-vA*pow(1.-r,1.6)*near;oC=vec4(white(vec3(0,.6,0),.55)*a,a);return;}
 float a=vA*smoothstep(1.,.45,r)*near*mix(1.,tail*tail*.9+.1,clamp(vS*.5,0.,1.)),g=pow(max(0.,dot(reflect(v,n),uSun)),20.),t=pow(max(0.,dot(v,uSun)),4.);vec3 c=white(n,.70)*(.65+.7*(1.-r))+uSunCol*(g*1.2+t*.4);oC=vec4(c*a,a*.86);}`
export function makeCrest(gl,{most=1500,fine=true}={}){
  const RIM=fine?[132,26]:[72,18]
  const start=(vs,fs)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,u:null}}
  const A=start(VS,FS),D=start(DROPS_VS,DROPS_FS),none=gl.createVertexArray(),vao=gl.createVertexArray(),buf=gl.createBuffer(),data=new Float32Array(most*8);let dead=false
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}gl.bindVertexArray(null)
  // A link asked about too early holds the page, so it is asked at the first use. One that failed leaves the game without this water, and says so once.
  const ready=o=>{if(o.u)return true;if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){dead=true;const why=gl.getAttachedShaders?.(o.p)?.map(s=>gl.getShaderInfoLog(s)).join('\n');console.error('No standing water here:',gl.getProgramInfoLog(o.p),why);return false}o.u={};const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i);o.u[a.name.replace('[0]','')]=gl.getUniformLocation(o.p,a.name)}return true}
  // shapes: {kind, at, size, go:[4], lean:[2], way, show}. drops: Float32Array of 8 for each: place, width, velocity, how much of it is there.
  return {most,data,get dead(){return dead},stats:{shapes:0,drops:0},
    draw(b,shapes,drops){
      this.stats.shapes=shapes.length;this.stats.drops=drops;if(dead||!shapes.length&&!drops)return;if(!ready(A)||!ready(D))return
      const under=b.sea>0?1:0,common=o=>{const u=o.u;gl.useProgram(o.p);gl.uniformMatrix4fv(u.uVP,false,b.VP);gl.uniform3fv(u.uOff,b.off);gl.uniform1f(u.uUnder,under);for(const k of ['uSun','uSunCol','uZen','uHorA','uGnd'])if(u[k])gl.uniform3fv(u[k],b.sky[k])}
      gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.viewport(0,0,b.W,b.H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
      if(shapes.length){common(A);const u=A.u;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,b.noise);gl.uniform1i(u.uNoise,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b.seen);gl.uniform1i(u.uSeen,1);gl.uniform2f(u.uRes,b.W,b.H);gl.uniform2i(u.uMesh,...RIM);gl.bindVertexArray(none);gl.enable(gl.CULL_FACE)
        const far=s=>Math.hypot(s.at[0]+b.off[0],s.at[1]+b.off[1],s.at[2]+b.off[2])
        for(const s of [...shapes].sort((p,q)=>far(q)-far(p))){gl.uniform1i(u.uKind,KINDS[s.kind]);gl.uniform4f(u.uAt,...s.at,s.size);gl.uniform4f(u.uGo,...s.go);gl.uniform2f(u.uLean,...(s.lean??[0,0]));gl.uniform1f(u.uShow,s.show);gl.uniform4f(u.uTone,...(s.tone??[0,0,0,0]));if(s.way){gl.uniform4fv(u.uWay,s.way);gl.uniform1i(u.uWays,s.way.length/4)}
          for(const side of s.kind==='shiver'||s.kind==='froth'?[0]:[gl.FRONT,gl.BACK]){if(side)gl.cullFace(side);else gl.disable(gl.CULL_FACE);gl.drawArrays(gl.TRIANGLES,0,RIM[0]*RIM[1]*6)}gl.enable(gl.CULL_FACE)} // the far wall first, then the near one
        gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0)}
      if(drops){common(D);gl.uniform1f(D.u.uPix,b.pix);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,drops*8);gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,drops)}
      gl.bindVertexArray(null)
    }}
}
