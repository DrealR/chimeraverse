// The fire round somebody who is really gathering strength (games/aura/law.mjs says how strong).
// A volume, not a ring: tongues of light climb off the body and end in points. In flight the same fire streams back.
// Light falls in from outside, stones leave the ground. It only reads the fight.
import {STONES,MOTES,effort,follow,rest,mote,stone,carry} from './law.mjs'
const {hypot,min,max,floor}=Math
export const MOST=32,SIZE=2.35
/** The top of the ground under a point, or null when it is too far down for a pull to reach. */
export function under(grid,p,reach=12){
 const c=grid?.cell??2,x=floor(p[0]/c+grid.X/2),z=floor(p[2]/c+grid.Z/2)
 for(let y=floor(p[1]/c);y>=0&&(y+1)*c>=p[1]-reach;y--)if(grid.get(x,y,z)&&!grid.get(x,y+1,z)&&(y+1)*c<=p[1])return (y+1)*c
 return null
}
const VS=`#version 300 es
precision highp float;layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;uniform mat4 uVP;uniform vec3 uOff;out vec3 vP;flat out vec4 v0,v1,v2;
void main(){float R=a0.w,p=a1.w,k=floor(a2.w)/64.;vec3 ax=a1.xyz,c=a0.xyz+uOff+ax*R*(.35+.35*p+1.1*k),z=normalize(c),x=normalize(cross(z,vec3(0.,1.,.001))),y=cross(x,z);float s=R*(1.75+.75*p+1.5*k);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 vP=c+(x*q.x+y*q.y)*s;v0=vec4(a0.xyz+uOff,R);v1=a1;v2=a2;gl_Position=uVP*vec4(vP,1.);}`
const FS=`#version 300 es
precision highp float;in vec3 vP;flat in vec4 v0,v1,v2;out vec4 oC;uniform mat4 uVP;uniform float uT,uCalm;uniform sampler2D uNoise;
void main(){vec3 d=normalize(vP),c=v0.xyz,F=v1.xyz,A=normalize(cross(F,vec3(.31,.17,.93))),B=cross(F,A),col=v2.rgb;float R=v0.w,p=v1.w,k=floor(v2.w)/64.,ph=fract(v2.w),T=uT*mix(1.,.4,uCalm)*(1.+1.3*k);
 float lo=-1.12,hi=1.35+1.05*p+2.6*k,W=(.80+.22*p)*(1.-.22*k),mid=(lo+hi)*.5,H=(hi-lo)*.5+.12,E=W*1.55; // in body sizes: under the feet, the point of the fire, its half width
 vec3 o=-c/R,oo=vec3(dot(o,A),dot(o,F)-mid,dot(o,B)),dd=vec3(dot(d,A),dot(d,F),dot(d,B))/R*R;vec3 s=vec3(E,H,E),a=oo/s,b=dd/s;float q=dot(b,b),m=dot(a,b)/q,h=m*m-(dot(a,a)-1.)/q;if(h<=0.)discard;h=sqrt(h);float t0=max(0.,-m-h),t1=-m+h;if(t1<=t0)discard;
 vec3 sd=normalize(dd);const int N=22;float dt=(t1-t0)/float(N),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),near=1e9,sum=0.,heat=0.,veil=0.;
 for(int i=0;i<N;i++){float t=t0+dt*(float(i)+j);vec3 x=oo+dd*t;float y=x.y+mid,u=clamp((y-lo)/(hi-lo),0.,1.),r=length(x.xz);vec2 n2=x.xz/max(r,1e-3);n2*=n2;
  float w=W*pow(max(0.,sin(3.14159*pow(u,.56))),.72);if(r>w*1.5+.16)continue;
  vec2 g=vec2(x.xz/max(r,1e-3));float face=abs(dot(g,sd.xz)),see=mix(1.,mix(.34,1.,smoothstep(.45,.75,u)),face*face);float yy=y*.105-T*.47;
  float n=n2.x*textureLod(uNoise,vec2(g.y*.40+ph,yy),0.).r+n2.y*textureLod(uNoise,vec2(g.x*.40+ph+.41,yy),0.).r,f=n2.x*textureLod(uNoise,vec2(g.y*1.25+ph,yy*2.1),0.).g+n2.y*textureLod(uNoise,vec2(g.x*1.25+ph+.17,yy*2.1),0.).g;
  float edge=w*(1.+(n-.5)*(.45+1.7*u)+(f-.5)*(.16+.75*u)),z=r-edge,cut=smoothstep(u*1.0-.22,u*1.0-.08,n*.72+f*.42); // higher up the fire falls apart into tongues
  float th=.040+.045*u,skin=exp(-z*z/(th*th))*cut,out_=z>0.?exp(-z/.06)*cut*.34:exp(z/.26)*cut*.17;
  float foot=smoothstep(0.,.10,u);sum+=(skin+out_)*foot*see;heat+=skin*foot*see*smoothstep(.42,.80,f+.22*p);veil+=out_*foot;if(skin>.35&&near>1e8)near=t;}
 float D=dt*6.0*p;sum=1.-exp(-sum*D);heat=1.-exp(-heat*D*1.1);if(sum<.004)discard;
 float top=max(col.r,max(col.g,col.b));vec3 hot=mix(col,vec3(top),.78),e=mix(col*1.25,hot*2.3,heat);float front=smoothstep(.9,2.3,length(c)/R);
 float tz=near<1e8?near:-m;vec4 z=uVP*vec4(d*tz*R,1.);gl_FragDepth=clamp(z.z/z.w*.5+.5,0.,1.);oC=vec4(e*sum,sum*.50)*front;}`
const RV=`#version 300 es
precision highp float;layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uVP;uniform vec3 uOff;out vec3 vP;flat out vec4 v1;
const vec3 P[6]=vec3[](vec3(1.,.1,.2),vec3(-.9,.2,-.1),vec3(.1,.8,.1),vec3(-.1,-.7,.2),vec3(.2,.1,1.1),vec3(0.,-.1,-.95));const int I[24]=int[](0,2,4,4,2,1,1,2,5,5,2,0,4,3,0,1,3,4,5,3,1,0,3,5);
void main(){vec3 p=P[I[gl_VertexID]];float a=a1.w*6.2831853,c=cos(a),s=sin(a);p.xz=mat2(c,s,-s,c)*p.xz;p.xy=mat2(cos(a*.7),sin(a*.7),-sin(a*.7),cos(a*.7))*p.xy;vP=a0.xyz+uOff+p*a0.w;v1=a1;gl_Position=uVP*vec4(vP,1.);}`
const RF=`#version 300 es
precision highp float;in vec3 vP;flat in vec4 v1;out vec4 oC;
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,vP)>0.)n=-n;float rim=pow(1.-abs(dot(n,normalize(vP))),2.);oC=vec4(vec3(.19,.175,.17)*(.45+.55*max(0.,n.y))+v1.rgb*(.10+.5*rim+.35*max(0.,-n.y)),1.);}`
const below=(grid,at,ground)=>{const y=under(grid,ground??at);return y==null?y:ground?y+at[1]-ground[1]:y} // a city may stand somewhere else than its fight counts
export function makeAura(){
 const fires=new Float32Array(MOST*12),rocks=new Float32Array(MOST*STONES*8),mem=new WeakMap();let n=0,m=0,G=null,dead=false,calm=false
 const program=(gl,v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){dead=true;console.error('No fire here:',gl.getProgramInfoLog(p),(gl.getAttachedShaders?.(p)??[]).map(h=>gl.getShaderInfoLog(h)).join('\n'))}return p}
 const bed=(gl,data,parts)=>{const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<parts;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,parts*16,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);return {vao,buf}}
 const at=(gl,p,names)=>Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]))
 const start=gl=>{const p=program(gl,VS,FS),r=program(gl,RV,RF);if(!dead)G={gl,p,r,pu:at(gl,p,['uVP','uOff','uT','uCalm','uNoise']),ru:at(gl,r,['uVP','uOff']),fire:bed(gl,fires,3),rock:bed(gl,rocks,2)}}
 return {
  get dead(){return dead},get count(){return n},get stones(){return m},
  begin(on=false){n=m=0;calm=on},
  /** One fighter for one picture. Gives back how strong its fire is, so the lamp beside it can follow. */
  add(view,f,{at,hue,time,dt,grid,whole=1,near=true,ground=null}){
   let q=mem.get(f);if(!q||time<q.t-.2)mem.set(f,q={...rest(),t:time,rocks:[]});const speed=hypot(...f.v),sz=f.size??1,dt_=max(0,min(.1,dt));q.t=time
   Object.assign(q,follow(q,f.out?0:effort({gather:!!f.gather,draw:f.draw?f.draw.age/whole:0,live:!!f.act?.live,speed,share:f.charge/4e7}),dt_))
   const p=q.p;if(p<.015&&!q.rocks.some(s=>s.seen>0)||n>=MOST)return p
   const k=max(0,min(1,(speed-14)/150)),e=k*k*(3-2*k),way=speed>1?f.v.map(x=>-x/speed):[0,1,0],mix=min(1,e*3),ax=[way[0]*mix,way[1]*mix+(1-mix),way[2]*mix],l=hypot(...ax)||1
   fires.set([at[0],at[1],at[2],SIZE*sz,ax[0]/l,ax[1]/l,ax[2]/l,p,hue[0],hue[1],hue[2],max(1,floor(e*64))+(f.i*.618)%1*.98],n++*12)
   if(!near)return p
   if(e<.35)for(let j=0;j<MOTES;j++){const o=mote(f.i,j,time,p*(1-e/.35));if(o.light<.02)continue;const a=[at[0]+o.at[0]*sz,at[1]+o.at[1]*sz,at[2]+o.at[2]*sz],g=o.light*.55;view.glow(a,a,.055+.05*(1-o.r/7),0,hue[0]*g,hue[1]*g,hue[2]*g)}
   const y=below(grid,at,ground);if(y!=null&&speed<16){if(!q.rocks.length)q.rocks=Array.from({length:STONES},(_,j)=>stone(f.i,j));q.at=[at[0],y,at[2]]}
   q.rocks=q.rocks.map(s=>carry(s,p,dt_,y!=null&&speed<16))
   if(q.at)for(const s of q.rocks)if(s.seen>0&&m<MOST*STONES)rocks.set([q.at[0]+Math.cos(s.a)*s.r*sz,q.at[1]+s.h*sz+s.size*.4,q.at[2]+Math.sin(s.a)*s.r*sz,s.size*min(1,s.seen*1.5)*(.8+.35*sz),hue[0]*p,hue[1]*p,hue[2]*p,s.spin],m++*8)
   return p},
  draw(b,time){
   if(!n&&!m||dead)return;const gl=b.gl;if(!G||G.gl!==gl)start(gl);if(dead)return
   gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.viewport(0,0,b.W,b.H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
   if(m){gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.useProgram(G.r);gl.uniformMatrix4fv(G.ru.uVP,false,b.VP);gl.uniform3fv(G.ru.uOff,b.off);gl.bindVertexArray(G.rock.vao);gl.bindBuffer(gl.ARRAY_BUFFER,G.rock.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,rocks,0,m*8);gl.drawArraysInstanced(gl.TRIANGLES,0,24,m);gl.depthMask(false)}
   if(n){gl.disable(gl.CULL_FACE);gl.useProgram(G.p);gl.uniformMatrix4fv(G.pu.uVP,false,b.VP);gl.uniform3fv(G.pu.uOff,b.off);gl.uniform1f(G.pu.uT,time%997);gl.uniform1f(G.pu.uCalm,calm?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,b.noise);gl.uniform1i(G.pu.uNoise,0);gl.bindVertexArray(G.fire.vao);gl.bindBuffer(gl.ARRAY_BUFFER,G.fire.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,fires,0,n*12);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
   gl.bindVertexArray(null)}
 }
}
