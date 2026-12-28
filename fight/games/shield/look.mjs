// A held guard is a body of force round a fighter, never a drawn circle.
// Law (tested): it leans into the way you fly, a blow dents it exactly where it landed, and a dent is gone within a second.
// Picture: a real volume. The rim bends the city behind it, light climbs its skin like fire, and in fast flight its front presses the air together.
// Nothing here changes the fight. It reads bodies and events and draws.
const {hypot,min,max,exp}=Math
export const SIZE=2.35,MOST=40,DENTS=2,LIFE=1 // metres round the middle of a body, drawn at once, dents remembered on one body, seconds a dent lives
const step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
/** How far the round body is drawn out by speed: 0 standing, 1 as far as it goes. */
export const lean=v=>step(12,190,hypot(...v))
/** What the air in front of anybody fast does, with no guard held at all. */
export const press=v=>.6*step(70,190,hypot(...v))
/** How strong a field looks for the light that is left. It thins, it never goes out while the guard holds. */
export const body=share=>.42+.58*step(0,.45,share)
/** A blow on somebody's guard, kept as the side it came from. Only the newest DENTS stay. */
export function strike(list,from,at,time,power=1){
 const d=[from[0]-at[0],from[1]-at[1],from[2]-at[2]],l=hypot(...d)
 if(!Number.isFinite(l)||l<1e-6)return list
 // Two blows in one breath are one light: thirty people hammering a guard may not make it flash.
 if(list.some(q=>q.t>time))list=[] // the fight was wound back: a dent from later never happened
 const last=list.at(-1);if(last&&time-last.t<.34)return list
 return [...list.filter(q=>time-q.t<LIFE),{way:d.map(x=>x/l),t:time,power:max(.25,min(1,power))}].slice(-DENTS)
}
/** Whom an event of the fight struck, and from where. */
export function blow(e,where){
 if(e.type==='turn'&&e.by>=0&&e.to>=0&&where(e.to))return {i:e.by,from:where(e.to),power:.5+min(.5,(e.speed??0)/120)}
 if(!(e.to>=0)||!['hit','slam','blast','cut','push','beam'].includes(e.type))return null
 const from=e.by>=0&&e.by!==e.to&&where(e.by)||e.at
 return from?{i:e.to,from,power:.4+min(.6,(e.speed??40)/160)}:null
}
const VS=`#version 300 es
precision highp float;layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;layout(location=4)in vec4 a4;layout(location=5)in vec4 a5;
uniform mat4 uVP;uniform vec3 uOff;out vec3 vP;flat out vec4 v0,v1,v2,v3,v4,v5;
void main(){vec3 c=a0.xyz+uOff,z=normalize(c),x=normalize(cross(z,vec3(0.,1.,.001))),y=cross(x,z);float s=${SIZE.toFixed(2)}*floor(a5.w)/16.*(1.5+1.7*a1.w);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 vP=c+(x*q.x+y*q.y)*s;v0=vec4(c,a0.w);v1=a1;v2=a2;v3=a3;v4=a4;v5=a5;gl_Position=uVP*vec4(vP,1.);}`
const FS=`#version 300 es
precision highp float;in vec3 vP;flat in vec4 v0,v1,v2,v3,v4,v5;out vec4 oC;uniform mat4 uVP;uniform vec3 uR,uU;uniform vec2 uRes;uniform float uT,uFoc,uGain,uCalm;uniform sampler2D uSeen,uNoise;
float R,ph;
// Half an egg each way along the flight: blunt in front, long behind. t of the near side, of the far side, and how near a ray that misses came.
vec4 egg(vec3 o,vec3 d,vec3 ax,float L,float W){float oa=dot(o,ax),da=dot(d,ax);vec3 p=(o-ax*oa)/W+ax*oa/L,q=(d-ax*da)/W+ax*da/L;float A=dot(q,q),B=dot(p,q)/A,C=(dot(p,p)-1.)/A,h=B*B-C;float s=sqrt(max(h,0.));return vec4(-B-s,-B+s,h,sqrt(max(0.,dot(p,p)-B*B*A)));}
// Streaks that climb along F. Round the body they go by the angle. Close to the pole, where every angle meets, and outside the skin they go straight on, so nothing ties itself into a knot.
float streak(float x,float y,float T){return smoothstep(.47,.74,textureLod(uNoise,vec2(x*2.+ph,y*.13-T*.31),0.).r*.62+textureLod(uNoise,vec2(x*7.,y*.20-T*.83+ph),0.).g*.38);}
float fire(vec3 p,vec3 F,float k){vec3 a=normalize(cross(F,vec3(.31,.17,.93))),b=cross(F,a);float x=dot(p,a)/R,y=dot(p,b)/R,v=dot(p,F)/R,T=uT*mix(1.,.45,uCalm)*(1.+k*2.2),far=length(vec2(x,y)),pole=smoothstep(.72,.34,far);
 float s=pole<1.?streak(atan(y,x)*.15915494,v,T):0.;return pole>0.?mix(s,streak(x*.21+y*.13,far*1.6-v*.2,T)*.8,pole):s;}
float tongue(vec3 p,vec3 F,vec3 d,float k){vec3 s=cross(F,d);float l=length(s);return streak(dot(p,s/max(l,.2))/R*.24,dot(p,F)/R,uT*mix(1.,.45,uCalm)*(1.+k*2.2));}
void main(){R=${SIZE.toFixed(2)}*floor(v5.w)/16.;ph=fract(v5.w);vec3 d=normalize(vP),c=v0.xyz,o=-c,ax=v1.xyz;float k=v1.w,open=v0.w,press=v5.x,full=v2.w,Lf=R*(1.-.14*k),Lb=R*(1.+1.55*k),W=R*(1.-.10*k),oa=dot(o,ax),da=dot(d,ax);
 vec4 f=egg(o,d,ax,Lf,W),b=egg(o,d,ax,Lb,W);float tn=1e9,tf=-1.;
 if(f.z>0.){if(oa+da*f.x>=0.)tn=f.x;if(oa+da*f.y>=0.)tf=f.y;}if(b.z>0.){if(oa+da*b.x<0.)tn=min(tn,b.x);if(oa+da*b.y<0.)tf=max(tf,b.y);}
 vec3 F=normalize(mix(vec3(0.,1.,0.),-ax,smoothstep(.05,.5,k))),col=v2.rgb,e=vec3(0.);float al=0.,t;vec2 bend=vec2(0.);float near=smoothstep(2.5,8.,length(c)),slow=1.+.13*(1.-full)*sin(uT*5.1+ph*40.);
 if(tn<1e8&&tn>0.){t=tn;
  for(int side=0;side<2;side++){float tt=side==0?tn:tf;if(tt<=0.)continue;vec3 p=o+d*tt;float s=dot(p,ax),L=s>0.?Lf:Lb;vec3 n=normalize((p-ax*s)/(W*W)+ax*s/(L*L)),m=normalize(p);
   float rise=smoothstep(-.12,.12,open*2.5-1.25-p.y/R),on=open>.999?1.:rise*open,st=fire(p,F,k),up=smoothstep(-1.1,.9,dot(p,F)/R);float ring=0.,dent=0.;vec3 tilt=vec3(0.);
   for(int i=0;i<2;i++){vec4 h=i==0?v3:v4;if(h.w>=${LIFE.toFixed(1)})continue;float a=acos(clamp(dot(m,h.xyz),-1.,1.)),pw=i==0?v5.y:v5.z,w=exp(-h.w*3.4)*exp(-pow((a-h.w*4.2)/.17,2.))*pw,q=smoothstep(0.,.05,h.w)*exp(-h.w*5.5)*exp(-a*a*8.)*pw;ring+=w;dent+=q;tilt+=(m-h.xyz*dot(m,h.xyz))*(w*.9-q*1.4);}
   vec3 N=normalize(n+tilt);float face=abs(dot(N,d)),rim=pow(1.-face,2.1),bow=smoothstep(.10,.95,dot(n,ax))*k,skin=(.035+.30*st*st*up)+rim*(.42+1.7*st);
   float g=(skin*full*slow+ring*1.1+dent*1.9)*on*(side==0?1.:.42);float air=max(press,open*k)*bow*(.10+.9*rim+.55*st*rim)*(side==0?1.:.25);
   e+=col*g*1.35+mix(col,vec3(max(col.r,max(col.g,col.b))),.72)*(on*(pow(rim,3.)*st*1.5*full+dent*1.4+ring*.35)+air*1.1)*(side==0?1.:.4);
   if(side==0){float w=clamp(on*rim*1.5+ring*.7+dent+air*1.2,0.,1.);bend=vec2(dot(N,normalize(uR)),dot(N,normalize(uU)));al=w*near;}}
 }else{ // past the edge: tongues of light that leave the skin and go with the flow
  float tc=-dot(o,d);vec3 p=o+d*tc;vec4 q=dot(p,ax)>0.?f:b;t=max(tc,.1);float off=max(0.,q.w-1.),st=tongue(p,F,d,k),up=smoothstep(-.7,1.,dot(p,F)/R),on=clamp(open*2.5-1.25-p.y/R+.5,0.,1.)*open;float far=.34+.62*up*(.35+.65*st);if(off>far)discard;
  float a=pow(max(0.,1.-off/far),2.4);vec3 hot=mix(col,vec3(max(col.r,max(col.g,col.b))),.45*a*st);e=hot*a*(.10+1.9*st*up)*on*full*slow+col*a*st*press*k*.35;}
 vec2 px=gl_FragCoord.xy/uRes;vec3 back=vec3(0.);if(al>.01){float w=R*uFoc/length(c)*.5;vec2 off=-bend*w*.30*al*vec2(uRes.y/uRes.x,1.);off=clamp(off,-.05,.05);vec2 u=clamp(px+off,.002,.998);back=vec3(texture(uSeen,clamp(u+off*.10,.002,.998)).r,texture(uSeen,u).g,texture(uSeen,clamp(u-off*.10,.002,.998)).b);}
 e*=near*uGain;if(max(e.r,max(e.g,e.b))<.003&&al<.01)discard;vec4 z=uVP*vec4(d*t,1.);gl_FragDepth=clamp(z.z/z.w*.5+.5,0.,1.);oC=vec4(back*al+e,al);}`
/** The picture. add() while a picture is laid out, draw(b) is what view.shield calls. */
export function makeShield(){
 const data=new Float32Array(MOST*24),mem=new Map();let n=0,G=null,dead=false,calm=false
 const start=gl=>{
  const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){dead=true;console.error('No field here:',gl.getProgramInfoLog(p),(gl.getAttachedShaders?.(p)??[]).map(h=>gl.getShaderInfoLog(h)).join('\n'));return}
  const u={};for(const k of ['uVP','uOff','uR','uU','uRes','uT','uFoc','uGain','uCalm','uSeen','uNoise'])u[k]=gl.getUniformLocation(p,k)
  const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
  for(let i=0;i<6;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,96,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);G={gl,p,u,vao,buf}}
 return {
  get dead(){return dead},get count(){return n},
  hear(events,where,time){for(const e of events){const q=blow(e,where),at=q&&where(q.i);if(at)mem.set(q.i,strike(mem.get(q.i)??[],q.from,at,time,q.power))}},
  begin(on=false){n=0;calm=on},
  add(f,{at,open,hue,time,share=1,size=1}){
   const k=lean(f.v),air=press(f.v);if(n>=MOST||open<.01&&air<.02)return
   const s=hypot(...f.v),ax=s>1?f.v.map(x=>x/s):[0,1,0],d=(mem.get(f.i)??[]).filter(q=>time-q.t<LIFE&&time>=q.t).slice(-2),j=n++*24
   data.set([at[0],at[1],at[2],open,...ax,k,hue[0],hue[1],hue[2],body(share)],j)
   for(let i=0;i<2;i++){const q=d[i];data.set(q?[...q.way,time-q.t]:[0,1,0,9],j+12+i*4)}
   data.set([air,d[0]?.power??0,d[1]?.power??0,max(1,Math.round(min(60,size)*16))+(f.i*.618)%1*.98],j+20)},
  draw(b,time){
   if(!n||dead)return;const gl=b.gl;if(!G||G.gl!==gl)start(gl);if(dead)return;const {p,u,vao,buf}=G
   gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.viewport(0,0,b.W,b.H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
   gl.uniformMatrix4fv(u.uVP,false,b.VP);gl.uniform3fv(u.uOff,b.off);gl.uniform3fv(u.uR,b.r);gl.uniform3fv(u.uU,b.u);gl.uniform2f(u.uRes,b.W,b.H);gl.uniform1f(u.uT,time%997);gl.uniform1f(u.uFoc,b.foc);gl.uniform1f(u.uGain,1);gl.uniform1f(u.uCalm,calm?1:0)
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b.seen);gl.uniform1i(u.uSeen,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,b.noise);gl.uniform1i(u.uNoise,0)
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*24);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.bindVertexArray(null)}
 }
}
