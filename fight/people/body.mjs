// The people on the graphics card. All of them in one go: one small mesh of round pieces, and a picture of numbers that says where each piece of each person is (pose.mjs).
// It is given what to draw and decides nothing. Called where grown things stand in both picture makers (fight/dragon/draw.mjs asks it first).
import {PARTS,TINTS,WIDE} from './pose.mjs'
const {sin,cos,sqrt,PI,max,min}=Math
export const MOST=64,LEVEL=[[[-1,-.72,-.30,0,.5,0,.30,.72,1],12],[[-.95,-.35,0,.5,0,.45,.95],7],[[-.8,0,0,.8],5]],FAR_PARTS=[0,1,3,4,6,7,8,9,12,13,14,15,22], // rings along a piece and corners round it, for near, further and far; and what is still there when they are far
  CLOTH=[[[0,.08,.17,.26,.35,.44,.53,.62,.71,.80,.89,.96,1],26],[[0,.25,.5,.75,1],12],[[0,.55,1],7]] // the coat has more rings, because it lies over the knees
// One piece: a round rod with round ends. For each corner: which end, how far along the round end, the angle, the piece.
export function mesh(level){const parts=level<2?[...Array(PARTS).keys()]:FAR_PARTS,V=[],I=[];let base=0
  for(const p of parts){const [rings,n]=p===1?[[-1,...CLOTH[level][0],2],CLOTH[level][1]]:LEVEL[level],half=rings.length>>1
    for(let i=0;i<rings.length;i++)for(let k=0;k<n;k++){const mid=rings.length%2&&i===half;if(p===1)V.push(min(1,max(0,rings[i])),rings[i]<0?-1:rings[i]>1?1:0,k/n*2*PI,p);else V.push(mid?.5:i<half?0:1,mid?0:rings[i],k/n*2*PI,p)}
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<n;k++){const a=base+i*n+k,b=base+i*n+(k+1)%n,c=a+n,d=b+n;I.push(a,b,c,b,d,c)}
    for(let k=1;k<n-1;k++){I.push(base,base+k+1,base+k);const e=base+(rings.length-1)*n;I.push(e,e+k,e+k+1)}base+=rings.length*n}
  return {V:new Float32Array(V),I:new Uint16Array(I)}}
export const TRIANGLES=[0,1,2].map(k=>mesh(k).I.length/3)

const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'
const PLACE=`uniform mat4 uVP;uniform vec3 uAt;uniform vec2 uJit;uniform float uFlip,uSea;uniform sampler2D uRows;uniform int uFrom;
vec4 set(vec3 p,out vec3 seen){vec3 e=p+uAt;if(uFlip>.5)e.y=2.*uSea-e.y;seen=e;vec4 q=uVP*vec4(e,1.);q.xy+=uJit*q.w;return q;}
vec4 row(int k){return texelFetch(uRows,ivec2(k,uFrom+gl_InstanceID),0);}
`
const TINT=PARTS*2+2
const VS=head+PLACE+`layout(location=0)in vec4 aV;out vec3 vE,vN,vH;flat out vec3 vC,vC2;flat out vec4 vF,vG;flat out int vP;flat out float vFight;out float vUp;
const vec3 SHAPE[${PARTS}]=vec3[](vec3(1.22,.86,.7),vec3(1.),vec3(1.),vec3(.94,1.02,1.),vec3(1.,1.02,1.),vec3(1.,1.,.55),vec3(1.),vec3(1.),vec3(1.),vec3(1.),vec3(.8,1.05,1.),vec3(.8,1.05,1.),vec3(1.),vec3(1.),vec3(1.),vec3(1.),vec3(1.05,.95,1.),vec3(1.05,.95,1.),vec3(1.,.26,.16),vec3(1.,.26,.16),vec3(1.12,1.,.5),vec3(1.),vec3(1.35,.62,.18)); // wide, deep, how round its ends are
const int WEAR[${PARTS}]=int[](1,1,0,0,3,5,1,1,1,1,0,0,2,2,2,2,2,2,4,4,4,6,6);
// The coat is cloth. It hangs from the waist, lies over whatever thigh or shin is under it, and from a knee it falls straight down.
vec4 L[6];
float most(float a,float b,float k){float d=max(k-abs(a-b),0.)/k;return max(a,b)+d*d*k*.25;}
float leg(vec2 w,vec2 c,float y,vec4 a,vec4 b,vec4 d,float m){float t=a.y>b.y+.01?clamp((a.y-y)/(a.y-b.y),0.,1.):1.;float r=dot(mix(a.xz,b.xz,t)-c,w)+mix(a.w,b.w,t)+m;
 if(y<b.y&&d.y<b.y-.01){float s=clamp((b.y-y)/(b.y-d.y),0.,1.);r=max(r-m*2.*s,dot(mix(b.xz,d.xz,s)-c,w)+mix(b.w,d.w,s)+m);}return r;}
vec3 cloth(vec4 A,vec4 B,vec2 side,float e,float an,float h,float seed){vec3 c=mix(A.xyz,B.xyz,e);vec2 w=side*cos(an)*1.06+vec2(-side.y,side.x)*sin(an)*.98;float r=mix(A.w,B.w,e*e*.4+e*.6),m=.023*h,k=.05*h,on=smoothstep(.0,.30,e);
 float q=max(leg(w,c.xz,c.y,L[0],L[1],L[2],m),leg(w,c.xz,c.y,L[3],L[4],L[5],m));r=mix(r,most(r,q,k),on);r=min(r,.40*h);r*=1.+.055*sin(an*5.+seed*30.)*e*e;return vec3(c.x+w.x*r,c.y,c.z+w.y*r);}
void main(){int p=int(aV.w);vec4 A=row(p*2),B=row(p*2+1),sd=row(p>=3&&p<=5?${PARTS*2+1}:${PARTS*2});vec3 side=sd.xyz,s=SHAPE[p];vec4 f=row(${WIDE-1});vF=f;vP=p;vUp=aV.x;vG=vec4(row(${TINT}).a,row(${TINT+1}).a,row(${TINT+2}).a,row(${TINT+3}).a);
 vC=row(${TINT}+WEAR[p]).rgb;vC2=row(${TINT+4}).rgb;vFight=row(${TINT+5}).a<-100.?1.:0.;vec3 at;float u=aV.y,co=cos(aV.z),si=sin(aV.z);
 if(p==1){for(int i=0;i<2;i++){L[i*3]=row((12+i)*2);L[i*3+1]=row((12+i)*2+1);L[i*3+2]=row((14+i)*2+1);}
  float e=aV.x,d=e<.5?.03:-.03;at=cloth(A,B,side.xz,e,aV.z,sd.w,f.w);vec3 t1=cloth(A,B,side.xz,e,aV.z+.06,sd.w,f.w)-at,t2=(cloth(A,B,side.xz,e+d,aV.z,sd.w,f.w)-at)/d;vN=normalize(cross(t2,t1));vec3 mid=mix(A.xyz,B.xyz,e);if(dot(vN,at-mid)<0.)vN=-vN;
  if(u!=0.){at=mix(at,mid,.92);at.y+=u<0.?.2*A.w:.35*B.w;vN=vec3(0.,-u,0.);}vH=vec3(co,u,-si);gl_Position=set(at,vE);return;}
 float l=length(B.xyz-A.xyz);vec3 x=l>1e-5?(B.xyz-A.xyz)/l:vec3(0.,1.,0.);vec3 a=side-x*dot(side,x);a=dot(a,a)>1e-6?normalize(a):vec3(0.,0.,1.);vec3 b=cross(x,a);
 float r=mix(A.w,B.w,aV.x),c=sqrt(max(0.,1.-u*u));at=mix(A.xyz,B.xyz,aV.x)+x*(u*r*s.z)+(a*(co*s.x)+b*(si*s.y))*(r*c);if(r<=0.)at=A.xyz;
 vN=normalize(x*(u/s.z+(u==0.?(A.w-B.w)/max(l,.02):0.))+(a*(co/s.x)+b*(si/s.y))*c);vH=vec3(co*c,u,si*c);gl_Position=set(at,vE);}`
const FS=head+`uniform vec3 uSun,uSunCol,uZen,uHorA,uHorB,uGnd;uniform float uFlip;in vec3 vE,vN,vH;flat in vec3 vC,vC2;flat in vec4 vF,vG;flat in int vP;flat in float vFight;in float vUp;out vec4 oC;
vec3 air(vec3 d){float w=dot(d.xz,uSun.xz)/(max(length(d.xz),1e-4)*max(length(uSun.xz),1e-4))*.5+.5;return mix(mix(uHorB,uHorA,w*w),d.y>0.?uZen:uGnd,smoothstep(0.,1.,abs(d.y)));}
void main(){if(vF.x<.995){float t=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(t>vF.x)discard;} // out of the way of the lens, a little at a time
 float far=length(vE);vec3 e=vE;if(uFlip>.5)e.y=-e.y;vec3 v=e/far,n=normalize(vN);if(dot(n,v)>0.)n=n-v*dot(n,v)*1.02;n=normalize(n);
 vec3 c=vC;float ro=1.;
 if(vP==3){vec3 h=normalize(vH);float front=-h.z,on=smoothstep(.28,.48,front); // the face: eyes that blink, brows that say how they feel, a nose, a warm cheek, and a mouth that opens when they shout
  if(front>.2){float y=(vUp-.5)*1.1+h.y*.5,ax=abs(h.x);vec2 q=vec2(ax-.33,y-.08);float shut=vG.x,eye=smoothstep(.155,.118,length(q*vec2(1.,mix(.72,6.,shut))));vec2 g=(vec2(h.x,y)-vec2(sign(h.x)*.33+.028,.115))*vec2(1.,.9);
   c=mix(c,c*vec3(1.16,.78,.72),smoothstep(.27,.0,length(vec2(ax-.46,y+.14)))*.5);c*=1.-.22*smoothstep(.095,.03,length(vec2(h.x*1.1,(y+.085)*1.5)))+.12*smoothstep(.10,.02,length(vec2(h.x*1.7,y+.015)));
   c=mix(c,vec3(.012,.010,.012),eye*on);c=mix(c,vec3(.80,.77,.72),smoothstep(.052,.030,length(g))*on*(1.-shut));
   float bw=y-.285-vG.z*(.10-ax*.30);c=mix(c,vC*.28,smoothstep(.044,.022,abs(bw))*smoothstep(.20,.14,abs(ax-.34))*on*.9);
   float open=vF.z;vec2 m=vec2(h.x,(y+.33)/max(.30,.38+open*1.1));m.y-=(1.-open)*(h.x*h.x*3.2-.05);c=mix(c,vec3(.10,.018,.016),smoothstep(.20,.13,length(m*vec2(.8,1.6)))*on*(.62+.38*open));}}
 else if(vP==1||vP==0){float cut=vG.y,up=vP==1?vUp:0.,ax=abs(vH.x);if(vP==1){c*=mix(1.04,.80,vUp);if(vH.y>.5)c*=.35;}
  if(vP==1){float an=atan(vH.z,vH.x);c*=1.-.20*max(0.,sin(an*5.-vF.w*30.+.9))*vUp*vUp;} // the inside of a fold
  if(cut<.5)c=mix(c,vC2*.8,vP==1?smoothstep(.90,.94,vUp)*.75:0.); // a coloured hem
  else if(cut<1.5){if(vP==1&&vH.z<-.45)c=mix(c,vec3(.52,.48,.40),smoothstep(.62,.52,ax)*smoothstep(.95,.90,vUp)*.9);} // an apron
  else if(cut<2.5){float b=vP==1?vUp*3.2+.5:vUp*2.;c=mix(c,vC2*.55,smoothstep(.06,.10,abs(fract(b)-.5)-.18)*.55);} // knitted bands
  else if(cut<3.5){c=mix(c,c*.35,smoothstep(.045,.02,ax)*step(vH.z,-.3));if(vP==0){float b=abs(fract(vUp*4.)-.5);c=mix(c,vec3(.42,.33,.16),smoothstep(.055,.035,length(vec2(vH.x-.10,b*.34)))*step(vH.z,-.3));}} // open down the front, with buttons
  if(vP==1)c=mix(c,vec3(.035,.022,.016),smoothstep(.075,.055,vUp)*(cut>.5?.9:.35));} // a belt
 float low=1.;if(vP>=12&&vP<=17)low=.72;if(vP==2)low=.6;
 vec3 S=uSunCol*vF.y;float nl=dot(n,uSun),wrap=clamp(nl*.80+.20,0.,1.);vec3 E=mix(uGnd,uZen,n.y*.5+.5)*.55+air(n)*.45;
 c=c*(S*wrap*wrap*.62+E*low*(.72+.28*n.y)+vec3(1.,.60,.29)*vG.w*(.70+.30*dot(n,-v)));float rim=pow(1.-clamp(-dot(n,v),0.,1.),3.);c+=(air(reflect(v,n))*.13+S*.05*max(0.,dot(v,uSun)))*rim*low;
 if(vFight>.5){float nv_=clamp(-dot(n,v),0.,1.),sf_=smoothstep(-.25,.75,n.y)*.78+.22*smoothstep(-.2,.8,dot(n,uSun));c+=max(uZen*.85+uHorA*.35,vec3(.16,.22,.30))*pow(1.-nv_,2.4)*sf_*.62*mix(.45,1.,low);}
 oC=vec4(clamp(c,0.,6e4),1.);} // 1: they belong to the town. The thin line of light round a body is for those who fight`
const SPOT_VS=head+PLACE+`out vec2 vQ;out float vK;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 a=row(${14*2+1}),b=row(${15*2+1}),s=row(${PARTS*2}),f=row(${WIDE-1});vec3 e,m=(a.xyz+b.xyz)*.5;float h=s.w,foot=row(${TINT+5}).a;m.y=foot;vQ=c;vK=.62*f.x;
 float up=clamp((min(a.y,b.y)-foot)/h*2.-.05,0.,1.);vK*=1.-up;gl_Position=set(m+vec3(c.x,0.,c.y)*(.21*h),e);gl_Position.z-=.00006*gl_Position.w;}`
const SPOT_FS=head+`in vec2 vQ;in float vK;out vec4 oC;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float k=(1.-r);oC=vec4(vec3(1.-vK*k*k),1.);}`
const NONE=head+'void main(){}'

export const show={on:false,dead:false,frame:0,rows:new Float32Array(MOST*WIDE*4),n:0,from:[0,0,0],many:[0,0,0],seen:null,stats:{draws:0,people:0,triangles:0}}
export function hide(){show.on=false;show.n=0}
const cards=new WeakMap,at=new Float32Array(3),J=new Float32Array(2),NO=new Float32Array(2),SKY=['uSun','uSunCol','uZen','uHorA','uHorB','uGnd']
function card(gl){
  let c=cards.get(gl);if(c)return c;c={dead:false,ready:false,sent:-1};cards.set(gl,c);gl.canvas?.addEventListener?.('webglcontextlost',()=>{c.dead=true;cards.delete(gl)},{once:true})
  c.ext=gl.getExtension('KHR_parallel_shader_compile')
  const start=(vs,fs)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,u:null}}
  c.all=[c.body=start(VS,FS),c.cast=start(VS,NONE),c.spot=start(SPOT_VS,SPOT_FS)];return c
}
function ready(gl,c){
  if(c.ready)return true;const done=c.ext?.COMPLETION_STATUS_KHR;if(done!==undefined&&c.all.some(o=>!gl.getProgramParameter(o.p,done)))return false
  for(const o of c.all){if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){c.dead=show.dead=true;console.warn('The street stays empty:',gl.getProgramInfoLog(o.p),...(gl.getAttachedShaders(o.p)??[]).map(s=>gl.getShaderInfoLog(s)));return false}
    o.u={};for(const n of ['uVP','uAt','uJit','uFlip','uSea','uRows','uFrom',...SKY])o.u[n]=gl.getUniformLocation(o.p,n)}
  c.levels=[0,1,2].map(k=>{const {V,I}=mesh(k),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindVertexArray(null);return {vao,n:I.length}})
  c.none=gl.createVertexArray();gl.activeTexture(gl.TEXTURE0);c.rows=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,c.rows);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,WIDE,MOST,0,gl.RGBA,gl.FLOAT,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  return c.ready=true
}
export function paint(gl,how,b){
  if(!show.on||!show.n)return;if(how==='main')show.seen?.(b);const c=card(gl);if(c.dead||!ready(gl,c))return
  const flip=how==='mirror',cast=how==='cast',off=b.off,culled=gl.isEnabled(gl.CULL_FACE);at[0]=off[0];at[1]=off[1];at[2]=off[2]
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,c.rows)
  if(c.sent!==show.frame){c.sent=show.frame;gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,WIDE,show.n,gl.RGBA,gl.FLOAT,show.rows)}
  const use=o=>{const u=o.u;gl.useProgram(o.p);gl.uniformMatrix4fv(u.uVP,false,b.VP);gl.uniform3fv(u.uAt,at);gl.uniform2fv(u.uJit,!flip&&!cast&&b.jit?(J[0]=b.jit[0],J[1]=b.jit[1],J):NO);gl.uniform1f(u.uFlip,flip?1:0);gl.uniform1f(u.uSea,off[1]-.35);gl.uniform1i(u.uRows,0);return u}
  const all=(u,least)=>{for(let k=0;k<3;k++)if(show.many[k]){const m=c.levels[max(k,least)];gl.uniform1i(u.uFrom,show.from[k]);gl.bindVertexArray(m.vao);gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0,show.many[k]);show.stats.draws++;show.stats.triangles+=m.n/3*show.many[k]}}
  if(cast){gl.disable(gl.CULL_FACE);all(use(c.cast),1)}
  else{
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND)
    if(!flip){const u=use(c.spot);gl.uniform1i(u.uFrom,0);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ZERO,gl.SRC_COLOR,gl.ZERO,gl.ONE);gl.bindVertexArray(c.none);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,show.n);gl.disable(gl.BLEND);gl.depthMask(true);show.stats.draws++}
    const u=use(c.body);for(const k of SKY)gl.uniform3fv(u[k],b.sky[k]);gl.disable(gl.CULL_FACE);all(u,flip?1:0)
  }
  gl.bindVertexArray(null);gl.bindTexture(gl.TEXTURE_2D,null);if(culled)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE)
}
