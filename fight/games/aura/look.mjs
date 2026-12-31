// The fire round somebody who is really gathering strength (games/aura/law.mjs says how strong).
// A volume, not a ring: tongues of light climb off the body and end in points. In flight the same fire streams back.
// Light falls in from outside, stones leave the ground. It only reads the fight.
import {STONES,MOTES,effort,follow,rest,mote,stone,carry} from './law.mjs'
const {hypot,min,max,floor}=Math
export const MOST=32,SIZE=1.75
/** A body that stands in its own fire covers some of it: CALM is how much less light the fire has there. All of it up to the first distance
 *  from the middle of the body, nothing at the second, in parts of SIZE. Only for whom the stage says so (covers). */
export const CALM=.3,NEAR=Object.freeze([.6,1.3])
export const LEGACY_STYLE=Object.freeze({size:2.35,loStand:-1.12,loFly:-1.12,hiBase:1.35,hiP:1.05,hiK:2.6,wBase:.80,wP:.22,wK:.22,eMul:1.55,frontCarve:false,areaCap:0,desat:.78,hotMul:2.3,baseMul:1.25,rimMix:0,midDepth:false})
export const AURA_STYLE=Object.freeze({size:SIZE,loStand:-.82,loFly:.08,hiBase:1.28,hiP:.32,hiK:1.45,wBase:.68,wP:.06,wK:.20,eMul:1.45,frontCarve:true,areaCap:.19,desat:.32,hotMul:1.48,baseMul:.95,rimMix:.55,midDepth:true})
const cl01=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{const t=cl01((x-a)/(b-a));return t*t*(3-2*t)}
/** Shared geometry/optics evaluator used by tests to verify both legacy and fixed aura styles on the same math. */
export function evaluateAuraStyle({style=AURA_STYLE,dist=5,p=.9,k=0,fov=.9,aspect=16/9,crowd=1,hue=[1.25,1.05,.25],gain=1,robot=[.18,.52,.82],size=1}={}){
 const R0=style.size*size,lo=style.loStand+(style.loFly-style.loStand)*k,hi=style.hiBase+style.hiP*p+style.hiK*k,W=(style.wBase+style.wP*p)*(1-style.wK*k),E=W*style.eMul
 const pb=1/Math.tan(fov/2),pa=pb/aspect,proj=pa*pb*.25,d=max(1,dist),rawCov=(2*E*R0)*((hi-lo)*R0)*proj/(d*d)
 const cap=style.areaCap>0?style.areaCap/min(3.2,max(1,crowd)):1e9
 const scale=style.areaCap>0?min(1,Math.sqrt(cap/max(rawCov,1e-4))):1,R=R0*scale
 const cov=min(1,(2*E*R)*((hi-lo)*R)*proj/(d*d))
 // Front veil directly in front of chest/face (u=0.65, along=-0.45, perp=0.12)
 const frontSee=style.frontCarve?(sm(.38,.72,.12)*(1-.04)+.04)*(1-sm(-.14,.20,-.45))+sm(-.14,.20,-.45):1-(1-(.34+(1-.34)*sm(.45,.75,.65)))*.95
 const bodyDepthPass=style.midDepth?0:1 // midplane depth rejects flame behind solid face/chest/hands via LEQUAL
 const frontOpacity=bodyDepthPass>0?1-Math.exp(-frontSee*3.2*p):0
 // Flight nose coverage: negative lo in flight puts flame ahead of machine nose (along +F = backward)
 const noseOverlapMeters=k>.5?max(0,-lo*R):0
 // Color & robot preservation under bloom/film curve
 const peak=max(hue[0],hue[1],hue[2]),baseCol=style.frontCarve?hue.map(v=>v/max(1,peak*.85)):hue
 const top=max(baseCol[0],baseCol[1],baseCol[2]),hot=baseCol.map(v=>v+(top-v)*style.desat)
 const invG=style.frontCarve?1/max(.45,min(2.5,gain)):1
 const emit=baseCol.map((v,i)=>(v*style.baseMul+(hot[i]*style.hotMul-v*style.baseMul)*.65)*invG)
 const sum=style.frontCarve?.72:.50,bleed=style.frontCarve?frontSee*.18:.88
 const shownRobot=robot.map((v,i)=>v*(1-bleed*sum)+emit[i]*bleed*gain)
 const edgeTrough=style.rimMix>0?1-style.rimMix*.55:1
 return {R,cov,frontOpacity,noseOverlapMeters,peakEmit:max(...emit)*gain,shownRobot,edgeTrough}
}
/** The top of the ground under a point, or null when it is too far down for a pull to reach. */
export function under(grid,p,reach=12){
 const c=grid?.cell??2,x=floor(p[0]/c+grid.X/2),z=floor(p[2]/c+grid.Z/2)
 for(let y=floor(p[1]/c);y>=0&&(y+1)*c>=p[1]-reach;y--)if(grid.get(x,y,z)&&!grid.get(x,y+1,z)&&(y+1)*c<=p[1])return (y+1)*c
 return null
}
const VS=`#version 300 es
precision highp float;layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;uniform mat4 uVP;uniform vec3 uOff;uniform float uCrowd;out vec3 vP;flat out vec4 v0,v1,v2;
void main(){float R0=a0.w,p=a1.w,k=mod(floor(a2.w),128.)/64.;float lo=mix(-.82,.08,k),hi=1.28+.32*p+1.45*k,W=(.68+.06*p)*(1.-.20*k),E=W*1.45;
 vec3 rawC=a0.xyz+uOff;float dist=max(length(rawC),1.);float pa=length(vec3(uVP[0].x,uVP[1].x,uVP[2].x)),pb=length(vec3(uVP[0].y,uVP[1].y,uVP[2].y));
 float cov=(2.*E*R0)*((hi-lo)*R0)*pa*pb*.25/(dist*dist),budget=.19/min(3.2,max(1.,uCrowd)),R=R0*min(1.,sqrt(budget/max(cov,1e-4)));
 vec3 ax=a1.xyz,c=rawC+ax*R*((lo+hi)*.5),z=normalize(c),x=normalize(cross(z,vec3(0.,1.,.001))),y=cross(x,z);float s=R*max(E*1.35,(hi-lo)*.62+.25);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 vP=c+(x*q.x+y*q.y)*s;v0=vec4(rawC,R);v1=a1;v2=a2;gl_Position=uVP*vec4(vP,1.);}`
const FS=`#version 300 es
precision highp float;in vec3 vP;flat in vec4 v0,v1,v2;out vec4 oC;uniform mat4 uVP;uniform float uT,uCalm,uGain;uniform sampler2D uNoise;
void main(){vec3 d=normalize(vP),c=v0.xyz,F=v1.xyz,A=normalize(cross(F,vec3(.31,.17,.93))),B=cross(F,A),col=v2.rgb;float R=v0.w,p=v1.w,k=mod(floor(v2.w),128.)/64.,ph=fract(v2.w),T=uT*mix(1.,.4,uCalm)*(.70+1.05*p+1.2*k);
 float lo=mix(-.82,.08,k),hi=1.28+.32*p+1.45*k,W=(.68+.06*p)*(1.-.20*k),mid=(lo+hi)*.5,H=(hi-lo)*.5+.12,E=W*1.45; // behind and beside the body; strength moves speed and shape, not area
 vec3 o=-c/R,oo=vec3(dot(o,A),dot(o,F)-mid,dot(o,B)),dd=vec3(dot(d,A),dot(d,F),dot(d,B));vec3 s=vec3(E,H,E),a=oo/s,b=dd/s;float q=dot(b,b),m=dot(a,b)/q,h=m*m-(dot(a,a)-1.)/q;if(h<=0.)discard;h=sqrt(h);float t0=max(0.,-m-h),t1=-m+h;if(t1<=t0)discard;
 vec3 sd=normalize(dd);const int N=22;float dt=(t1-t0)/float(N),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.,heat=0.,veil=0.;
 for(int i=0;i<N;i++){float t=t0+dt*(float(i)+j);vec3 x=oo+dd*t;float y=x.y+mid,u=clamp((y-lo)/(hi-lo),0.,1.),r=length(x.xz);vec2 n2=x.xz/max(r,1e-3);n2*=n2;
  float w=W*pow(max(1e-4,sin(3.14159*pow(max(1e-4,u),.56))),.72);if(r>w*1.5+.16)continue;
  vec2 g=vec2(x.xz/max(r,1e-3));float along=dot(x,sd),perp=length(x-sd*along);
  float see=mix(mix(.04,1.,smoothstep(.38,.72,perp)),1.,smoothstep(-.14,.20,along));float yy=y*(.11+.03*p)-T*.52;
  float n=n2.x*textureLod(uNoise,vec2(g.y*.42+ph,yy),0.).r+n2.y*textureLod(uNoise,vec2(g.x*.42+ph+.41,yy),0.).r,f=n2.x*textureLod(uNoise,vec2(g.y*1.35+ph,yy*2.2),0.).g+n2.y*textureLod(uNoise,vec2(g.x*1.35+ph+.17,yy*2.2),0.).g;
  float edge=w*(1.+(n-.5)*(.45+1.7*u)+(f-.5)*(.18+.85*u)),z=r-edge,cut=smoothstep(u*1.0-.22,u*1.0-.06,n*.70+f*.46); // crisp rising tongues
  float th=.036+.040*u,skin=exp(-z*z/(th*th))*cut,out_=z>0.?exp(-z/.055)*cut*.32:exp(z/.24)*cut*.14;
  float foot=smoothstep(0.,.10,u);sum+=(skin+out_)*foot*see;heat+=skin*foot*see*smoothstep(.42,.80,f+.26*p);veil+=out_*foot*see;}
 float D=dt*5.8*p,rawSum=sum;sum=1.-exp(-sum*D);heat=1.-exp(-heat*D*1.1);if(sum<.004)discard;
 float peak=max(col.r,max(col.g,col.b));vec3 baseCol=col/max(1.,peak*.85);float top=max(baseCol.r,max(baseCol.g,baseCol.b));
 vec3 hot=mix(baseCol,vec3(top),.32);float invG=1./clamp(uGain,.45,2.5),rim=smoothstep(.15,.60,veil/max(rawSum,1e-4));
 vec3 e=mix(mix(baseCol*.95,hot*1.48,heat),baseCol*.45,rim*.55)*invG;float front=smoothstep(.9,2.3,length(c)/R);
 // Midplane depth keeps solid face, chest, hands and robot plates crisp in front of the aura while walls still occlude it.
 float tz=max(1e-4,-m);vec4 z=uVP*vec4(d*tz*R,1.);gl_FragDepth=z.w>0.?clamp(z.z/z.w*.5+.5,0.,1.):0.;if(v2.w>=128.)e*=1.-${CALM.toFixed(3)}*(1.-smoothstep(${NEAR[0].toFixed(3)},${NEAR[1].toFixed(3)},length(o-d*dot(o,d))));oC=vec4(e*sum,sum*.72)*front;}`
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
 const start=gl=>{const p=program(gl,VS,FS),r=program(gl,RV,RF);if(!dead)G={gl,p,r,pu:at(gl,p,['uVP','uOff','uT','uCalm','uGain','uCrowd','uNoise']),ru:at(gl,r,['uVP','uOff']),fire:bed(gl,fires,3),rock:bed(gl,rocks,2)}}
 return {
  get dead(){return dead},get count(){return n},get stones(){return m},
  begin(on=false){n=m=0;calm=on},
  /** One fighter for one picture. Gives back how strong its fire is, so the lamp beside it can follow. */
  add(view,f,{at,hue,time,dt,grid,whole=1,near=true,ground=null,vent=0,covers=false}){
   let q=mem.get(f);if(!q||time<q.t-.2)mem.set(f,q={...rest(),t:time,rocks:[]});const speed=hypot(...f.v),sz=f.size??1,dt_=max(0,min(.1,dt));q.t=time
   Object.assign(q,follow(q,f.out?0:effort({gather:!!f.gather,draw:f.draw?f.draw.age/whole:0,live:!!f.act?.live,speed,share:f.charge/4e7}),dt_))
   const p=q.p;if(p<.015&&!q.rocks.some(s=>s.seen>0)||n>=MOST)return p
   const k=max(0,min(1,(speed-14)/150)),e=k*k*(3-2*k),way=speed>1?f.v.map(x=>-x/speed):[0,1,0],mix=min(1,e*3),ax=[way[0]*mix,way[1]*mix+(1-mix),way[2]*mix],l=hypot(...ax)||1
   fires.set([at[0],at[1],at[2],SIZE*sz,ax[0]/l,ax[1]/l,ax[2]/l,p*(1-.7*max(0,min(1,vent))),hue[0],hue[1],hue[2],max(1,floor(e*64))+(f.i*.618)%1*.98+(covers?128:0)],n++*12)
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
   if(n){let crowd=0;for(let i=0;i<n;i++){const x=fires[i*12]+b.off[0],y=fires[i*12+1]+b.off[1],z=fires[i*12+2]+b.off[2],w=b.VP[3]*x+b.VP[7]*y+b.VP[11]*z+b.VP[15];if(w>.5&&w<48){const nx=(b.VP[0]*x+b.VP[4]*y+b.VP[8]*z+b.VP[12])/w,ny=(b.VP[1]*x+b.VP[5]*y+b.VP[9]*z+b.VP[13])/w;if(Math.abs(nx)<1.35&&Math.abs(ny)<1.35)crowd++}}
    gl.disable(gl.CULL_FACE);gl.useProgram(G.p);gl.uniformMatrix4fv(G.pu.uVP,false,b.VP);gl.uniform3fv(G.pu.uOff,b.off);gl.uniform1f(G.pu.uT,time%997);gl.uniform1f(G.pu.uCalm,calm?1:0);gl.uniform1f(G.pu.uGain,b.gain>0?b.gain:1);gl.uniform1f(G.pu.uCrowd,max(1,crowd));gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,b.noise);gl.uniform1i(G.pu.uNoise,0);gl.bindVertexArray(G.fire.vao);gl.bindBuffer(gl.ARRAY_BUFFER,G.fire.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,fires,0,n*12);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
   gl.bindVertexArray(null)}
 }
}
