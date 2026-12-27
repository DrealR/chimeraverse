// What gathering light looks like. The page's side: it reads the law (charge.mjs, aura.mjs) and never writes to it.
//  the skin     light close to the body, with tongues that rise along the body's own lines: off the shoulders, the arms, the crown. Three flat tones, one clean edge.
//  the threads  a few thin curved lines that run in to the chest, brighter the nearer they are.
//  the ground   pressed dark inside one clean ring.
//  the stones   smooth, few, and at full they hang.
//  the rest     a little darker, so that the light can be read.
// Rule: the tongues, the ring and the threads grow from the light held, by charge.steps.mjs. Mass: the three tones of the skin and the grain of the stones.
import {under} from './aura.mjs'
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {FULL} from './arena.mjs'
import {makeSteps,lookAt} from './charge.steps.mjs'
const {min,max,hypot,exp,sin,cos,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)}
const WHITE=[1.95,1.9,1.8]
// The lines of a body: from, to, how thick the flesh is there (m on a body three and a half metres tall).
const LINES=[['pelvis','chest',.34],['chest','head',.24],['shoulderA','shoulderB',.24],...['A','B'].flatMap(s=>[['shoulder'+s,'elbow'+s,.15],['elbow'+s,'wrist'+s,.13],['hip'+s,'knee'+s,.21],['knee'+s,'ankle'+s,.15],['ankle'+s,'toes'+s,.11]])]
export const SEGMENTS=LINES.length
const REST={pelvis:[0,-.26,0],chest:[0,.2,0],head:[0,1.12,.05],shoulderA:[-.5,.75,0],shoulderB:[.5,.75,0],elbowA:[-.72,.15,.1],elbowB:[.72,.15,.1],wristA:[-.66,-.35,.35],wristB:[.66,-.35,.35],hipA:[-.24,-.44,0],hipB:[.24,-.44,0],kneeA:[-.36,-1.2,.12],kneeB:[.36,-1.2,.12],ankleA:[-.42,-2,0],ankleB:[.42,-2,0],toesA:[-.44,-2.1,.27],toesB:[.44,-2.1,.27]}
const placeOf=(bones,n)=>{const o=bones?SLOTS[n]*BONE:-1;return o>=0&&Number.isFinite(bones[o])?[bones[o],bones[o+1],bones[o+2]]:REST[n]}

const head='#version 300 es\nprecision highp float;precision highp int;\n'
// ------------------------------------------------------------- the skin of light: one flat sheet that faces the eye and stands a step behind the body
const SKIN_VS=head+`uniform mat4 uVP;uniform vec3 uAt,uSide,uRise;uniform vec4 uBox;uniform float uBack;out vec2 vS;
void main(){vec2 g=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:0.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:0.);vS=mix(uBox.xy,uBox.zw,g);gl_Position=uVP*vec4((uAt+uSide*vS.x+uRise*vS.y)*uBack,1.);}`
const SKIN_FS=head+`in vec2 vS;out vec4 oC;uniform vec4 uSeg[${SEGMENTS}];uniform float uFat[${SEGMENTS}];uniform vec4 uGo,uFlame;uniform vec2 uCrown;uniform vec3 uHue;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float join(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
void main(){float t=uGo.x,seed=uGo.y,still=uGo.w,over=clamp((vS.y-uCrown.y)/(.6+uFlame.x*.5)+.5,0.,1.6);
 vec2 p=vS;p.x+=(wave(vec2(p.x*.8+seed,p.y*.7-t*2.3))-.5)*(.05+.13*uFlame.x*over)*still;
 float a=wave(vec2(p.x*uFlame.w+seed*7.,p.y*.42-t*1.5)),b=wave(vec2(p.x*uFlame.w*2.4-seed*3.,p.y*.9-t*2.7)),c=smoothstep(.30,.80,a*.72+b*.32);c*=c;
 float spire=exp(-pow((p.x-uCrown.x)/(.24+.07*uFlame.x),2.)),tall=uFlame.x*(.07+.60*c+.40*spire*(.65+.35*b)),low=tall*uFlame.z*(.6+.4*spire),wide=uFlame.y*(.72+.56*b),f=1e3,g=1e3;
 for(int i=0;i<${SEGMENTS};i++){vec2 s=uSeg[i].xy,e=uSeg[i].zw-s;float k=clamp(dot(p-s,e)/max(dot(e,e),1e-4),0.,1.);vec2 d=p-s-e*k;float r=uFat[i],u=d.y,l=length(d),x=abs(d.x),m,n;
  if(u<=0.){m=l-r-wide;n=l-r-wide*.34;}
  else{m=u<tall+r?x-(r+wide)*sqrt(max(0.,1.-u/(tall+r))):length(vec2(x,u-tall-r));n=u<low+r?x-(r+wide*.34)*sqrt(max(0.,1.-u/(low+r))):length(vec2(x,u-low-r));}
  f=join(f,m,.12);g=join(g,n,.09);}
 float px=max(fwidth(vS.y),1e-4)*1.1,rim=.022+uFlame.y*.30,A=1.-smoothstep(-px,px,f),B=1.-smoothstep(-px,px,f+rim),C=1.-smoothstep(-px,px,g);if(A<.004)discard;
 vec3 edge=uHue*.42,body=uHue*1.12,core=mix(uHue,vec3(1.95,1.9,1.8),.80)*1.12,col=mix(mix(edge,body,B),core,C*B);
 float al=A*mix(mix(.88,.80,B),.96,C*B);oC=vec4(col*al,al)*uGo.z;}`
// ------------------------------------------------------------- the ground: pressed dark, one clean ring, and the ring of the beat that runs out
const RING_VS=head+`uniform mat4 uVP;uniform vec3 uAt;uniform float uSize;out vec2 vS;
void main(){vec2 g=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vS=g*uSize;gl_Position=uVP*vec4(uAt+vec3(vS.x,0.,vS.y),1.);}`
const RING_FS=head+`in vec2 vS;out vec4 oC;uniform vec3 uHue;uniform vec4 uRing,uRun;
float line(float r,float at,float w,float px){return 1.-smoothstep(w,w+px,abs(r-at));}
void main(){float r=length(vS),px=fwidth(r)*1.3+1e-4,R=uRing.x,press=uRing.y*smoothstep(R*.12,R*.96,r)*(1.-smoothstep(R,R+px,r)),lip=uRing.y*.55*(1.-smoothstep(R,R*1.16,r))*step(R,r);
 float one=line(r,R,uRing.z,px),two=line(r,R*.74,uRing.z*.45,px)*uRing.w,go=line(r,uRun.x,uRun.y,px)*uRun.z;float lit=max(max(one,two*.8)*uRun.w,go),dark=clamp(press+lip,0.,.8);
 vec3 col=mix(uHue,vec3(1.95,1.9,1.8),.35+.35*go)*1.15;float a=max(dark*(1.-lit),lit*.95);if(a<.004)discard;oC=vec4(col*lit*.95,a);}`
// ------------------------------------------------------------- the stones: smooth, each with its own shape
export const MOST=40
const STONE_VS=head+`uniform mat4 uVP;uniform vec3 uOff;uniform vec4 uS[${MOST}],uC[${MOST}];uniform vec3 uFrom;out vec3 vN,vP,vB;out vec3 vW;
const vec2 N=vec2(12.,8.);
vec3 shape(vec2 g,vec3 k){float a=g.x*6.2831853,b=g.y*3.1415927;vec3 d=vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));float l=1.+.16*sin(d.x*2.6+k.x*19.)*sin(d.y*2.2+k.y*23.)+.09*sin(d.z*4.1+k.z*31.);return d*l*(vec3(.78,.62,.86)+.34*k);}
void main(){vec4 s=uS[gl_InstanceID],c=uC[gl_InstanceID];int q=gl_VertexID/6,v=gl_VertexID%6;vec2 g=vec2(float(q%12),float(q/12))+vec2(v==1||v==2||v==4?1.:0.,v==2||v==4||v==5?1.:0.);g/=N;vec3 k=fract(vec3(.37,.71,.13)*c.w*97.);
 vec3 p=shape(g,k),e=shape(g+vec2(.02,0.),k)-shape(g-vec2(.02,0.),k),f=shape(g+vec2(0.,.02),k)-shape(g-vec2(0.,.02),k),n=cross(e,f);float l=length(n);n=l>1e-6?n/l:normalize(p);if(dot(n,p)<0.)n=-n;
 float w=c.w*40.+s.w*0.;mat3 A=mat3(cos(w),0.,sin(w),0.,1.,0.,-sin(w),0.,cos(w)),B=mat3(1.,0.,0.,0.,cos(w*.7),sin(w*.7),0.,-sin(w*.7),cos(w*.7));p=A*B*p*s.w;vN=A*B*n;vP=s.xyz+uOff+p;vB=c.rgb;vW=uFrom-s.xyz;gl_Position=uVP*vec4(vP,1.);}`
const STONE_FS=head+`in vec3 vN,vP,vB,vW;out vec4 oC;uniform vec3 uSun,uSunCol,uZen,uHue;
void main(){vec3 n=normalize(vN),v=normalize(vP);if(dot(n,v)>.12)discard;float d=length(vW);vec3 to=vW/max(d,1e-3);float sun=max(dot(n,uSun),0.),up=.5+.5*n.y,near=max(dot(n,to)*.75+.25,0.)*min(1.,6./(1.+d*d*.35));
 vec3 col=vB*(uSunCol*sun*.33+uZen*(.35+.5*up))+uHue*(near*.55+.5*pow(1.-abs(dot(n,v)),3.)*min(1.,3./(1.+d*.4)));oC=vec4(col,1.);}`

const programs=new WeakMap
function kit(gl){
  let k=programs.get(gl);if(k)return k;const none=gl.createVertexArray(),make=(vs,fs)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,u:null,dead:false}}
  // Asked about at the first use, so nobody waits at the door. If one failed, the game goes on without it and says so once.
  const use=s=>{if(s.dead)return null;if(!s.u){if(!gl.getProgramParameter(s.p,gl.LINK_STATUS)){s.dead=true;console.error('Part of the charge is not drawn here:',gl.getProgramInfoLog(s.p),gl.getAttachedShaders?.(s.p)?.map(h=>gl.getShaderInfoLog(h)).join('\n'));return null}s.u={};const n=gl.getProgramParameter(s.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(s.p,i),m=a.name.replace('[0]','');s.u[m]=gl.getUniformLocation(s.p,a.name)}}gl.useProgram(s.p);gl.bindVertexArray(none);return s.u}
  programs.set(gl,k={skin:make(SKIN_VS,SKIN_FS),ring:make(RING_VS,RING_FS),stone:make(STONE_VS,STONE_FS),use});return k
}
export const sources=Object.freeze({skin:[SKIN_VS,SKIN_FS],ring:[RING_VS,RING_FS],stone:[STONE_VS,STONE_FS]})
// The body as flat lines on the sheet that faces the eye. b: the eye (r, u, f and off), x: where the body is, lean: which way the light rises there.
export function flat(b,x,bones,lean,K=1){
  const c=add(x,b.off),z=dot(c,b.f);if(z<.5)return null;const unit=v=>{const l=hypot(...v)||1;return v.map(q=>q/l)};b={...b,r:unit(b.r),u:unit(b.u)} // the page hands these over shortened by how wide the eye sees
  let rx=dot(lean,b.r),ry=dot(lean,b.u);const l=hypot(rx,ry);if(l<.05){rx=0;ry=1}else{rx/=l;ry/=l}
  const rise=add(b.r.map(v=>v*rx),b.u,ry),side=add(b.r.map(v=>v*ry),b.u,-rx),cs=dot(c,side),cr=dot(c,rise),on=p=>{const q=add(c,p),k=z/max(.3,dot(q,b.f));return K===1?[dot(q,side)*k-cs,dot(q,rise)*k-cr]:[(dot(q,side)*k-cs)/K,(dot(q,rise)*k-cr)/K]},there=n=>bones||K===1?placeOf(bones,n):placeOf(bones,n).map(v=>v*K)
  const segments=new Float32Array(SEGMENTS*4),box=[1e9,1e9,-1e9,-1e9];LINES.forEach(([m,n,r],i)=>{const p=on(there(m)),q=on(there(n));segments.set([...p,...q],i*4);for(const [X,Y] of [p,q]){box[0]=min(box[0],X-r);box[1]=min(box[1],Y-r);box[2]=max(box[2],X+r);box[3]=max(box[3],Y+r)}})
  return {c,z,side:K===1?side:side.map(v=>v*K),rise:K===1?rise:rise.map(v=>v*K),segments,box,crown:on(there('head')),short:max(.35,l)}
}
const FAT=new Float32Array(LINES.map(l=>l[2]))
const EARTH=[[.62,.60,.58],[.44,.33,.24],[.50,.42,.30],[.55,.53,.50]]

export function makeCharge({phone=false}={}){
  const steps=makeSteps(),shown=new Map;let skins=[],rings=[],stones=[],was=0,dark=0,hung=[]
  function paint(b){
    const {gl}=b,k=kit(gl),gain=1/clamp(b.gain??1,.35,3);gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.viewport(0,0,b.W,b.H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
    const lit=(c,m=1)=>c.map(v=>v*m*gain)
    let u=rings.length?k.use(k.ring):null;if(u){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-4);gl.uniformMatrix4fv(u.uVP,false,b.VP)
      for(const r of rings){gl.uniform3fv(u.uAt,add(r.at,b.off));gl.uniform1f(u.uSize,r.size);gl.uniform3fv(u.uHue,lit(r.hue));gl.uniform4f(u.uRing,...r.ring);gl.uniform4f(u.uRun,...r.run);gl.drawArrays(gl.TRIANGLES,0,6)}gl.disable(gl.POLYGON_OFFSET_FILL)}
    u=skins.length?k.use(k.skin):null;if(u){gl.uniformMatrix4fv(u.uVP,false,b.VP);gl.uniform1fv(u.uFat,FAT)
      for(const s of skins){const p=flat(b,s.x,s.bones,s.lean,s.k);if(!p)continue;const L=s.look.tongue*s.grow*p.short*(1+.28*s.beat),w=s.look.skin*(.35+.65*s.grow)*(1+.7*s.beat),far=max(w,.004*p.z/s.k)
        gl.uniform3fv(u.uAt,p.c);gl.uniform3fv(u.uSide,p.side);gl.uniform3fv(u.uRise,p.rise);gl.uniform1f(u.uBack,1+.42*s.k/p.z);gl.uniform4f(u.uBox,p.box[0]-far-.25-L*.12,p.box[1]-far-.1,p.box[2]+far+.25+L*.12,p.box[3]+far+L*1.15+.2)
        gl.uniform4fv(u.uSeg,p.segments);gl.uniform4f(u.uGo,s.time,s.seed,s.show,s.calm?.35:1);gl.uniform4f(u.uFlame,L,far,s.look.core+(1-s.look.core)*.35*s.beat,s.look.grain);gl.uniform2f(u.uCrown,...p.crown);gl.uniform3fv(u.uHue,lit(s.hue));gl.drawArrays(gl.TRIANGLES,0,6)}}
    if(hung.length&&(u=k.use(k.stone))){const S=new Float32Array(MOST*4),C=new Float32Array(MOST*4);gl.uniformMatrix4fv(u.uVP,false,b.VP);gl.uniform3fv(u.uOff,b.off);gl.uniform3fv(u.uSun,b.sky.uSun);gl.uniform3fv(u.uSunCol,b.sky.uSunCol);gl.uniform3fv(u.uZen,b.sky.uZen)
      for(const h of hung){h.list.forEach((s,i)=>{S.set([...s.x,s.r],i*4);C.set([...s.c,s.seed],i*4)});gl.uniform4fv(u.uS,S);gl.uniform4fv(u.uC,C);gl.uniform3fv(u.uFrom,h.from);gl.uniform3fv(u.uHue,lit(h.hue));gl.drawArraysInstanced(gl.TRIANGLES,0,12*8*6,h.list.length)}}
  }
  return {
    // How much of the picture is left while somebody gathers. The page multiplies the whole picture with it, slowly, never as a flash.
    dim:k=>k*(1-dark),
    get now(){return {skins,rings,hung,dark}},
    draw(pen,q,{at,door,tint,calm=false,time=0,eye=null,f:who=()=>null,bones=()=>null,size:large=()=>1,view=null,grid=null,aloft=false}){
      const dt=clamp(time-was,0,.1);was=time;skins=[];rings=[];hung=[];let veil=0
      for(const b of q.bodies){
        const x=at(b.id),f=who(b.id);if(!x)continue;const K=large(b.id);const o=clamp(door(b.id)),share=clamp((f?.charge??0)/(f?.cap??FULL)),m=steps.at(b.id,share,dt),hue=tint(b.id),look=lookAt(m.level),held=m.step===4?.34:0
        const goal=max(smooth(0,.55,o),held),g=shown.get(b.id)??0,grow=g+(goal-g)*(1-exp(-dt*(goal>g?15:7)));shown.set(b.id,grow)
        if(grow<.02)continue
        const v=f?.v??[0,0,0],sp=hypot(...v),drag=sp>1?min(1.3,sp*.02)/sp:0,lean=[-v[0]*drag,1-v[1]*drag,-v[2]*drag],flash=calm?0:m.beat*o
        skins.push({id:b.id,x,k:K,bones:bones(b.id),lean,look,grow,beat:flash,time:time*(calm?.45:1)*(1-.6*b.hush),seed:(b.id*1.37+.31)%9,show:smooth(.02,.16,grow),calm,hue})
        pen.lamp(x,(60+520*o)*(.35+.16*m.level)*(1+.5*flash)*grow,hue)
        const away=eye?hypot(...sub(x,eye)):0;veil=max(veil,look.dark*smooth(.1,.9,o)/(1+Math.pow((away/70),2)))
        const g0=grid&&!aloft?under(grid,x):null,down=g0?x[1]-g0.y:99
        if(g0&&down>-.2&&down/K<4.2&&o>.03&&look.ring>.2){const R=K*look.ring*(.55+.45*smooth(0,.7,o)),run=1-m.beat,flung=R*(1+1.5*(1-Math.pow((1-run),2)));rings.push({at:[x[0],g0.y+.045,x[2]],size:R*2.7,hue,ring:[R,.55*o,.030+.012*m.level,smooth(3.4,4,m.level)],run:[m.beat>0?flung:0,.09*m.beat+.01,calm?m.beat*.4:m.beat,smooth(.1,.6,o)]})}
        if(o>.03&&b.hush<.9){ // light on its way in: thin lines that curve about the body and end in the chest
          const n=Math.round(look.threads*(phone||calm?.5:1)),L=8,heart=add(x,[0,.25*K,0]);for(let i=0;i<n;i++){const turn=i/n*2*PI+b.id,life=(calm?1.5:.78)*(1+.35*((i*5)%7)/7),c=time/life+i*.381,u=c%1,h=((i*7+Math.floor(c)*3)%11)/11,far=K*(3.2+1.1*m.level+2.2*h),high=K*(-.5+3.4*(((i*5+Math.floor(c)*7)%13)/13))
            const P=k=>{const s=clamp(k),r=far*Math.pow((1-s),1.35)+.16*K,a=turn+1.5*(1-Math.pow((1-s),2));return [heart[0]+cos(a)*r,heart[1]+high*Math.pow((1-s),1.2),heart[2]+sin(a)*r]},nose=u*1.28,tail=nose-.28;let p=P(tail);if(nose>0)for(let k=1;k<=L;k++){const s=tail+(nose-tail)*k/L,e=P(s);if(s>0&&s<=1.02){const w=k/L,light=w*w*o*(1-b.hush)*(.8+.5*s);pen.glow(p,e,K*(.030+.030*w),5,...mix(hue,WHITE,.25+.6*s*w).map(v=>v*1.5*light))}p=e}}
        }
        const list=[],most=min(MOST,Math.round(look.stones*(phone?.5:1)));if(most)for(const s of q.stones)if(s.by===b.id&&s.size>.06&&list.length<most){const r=clamp(s.size*1.35,.09,.46)*min(1,s.age*4);list.push({x:s.x,r,seed:(s.size*977)%1,c:s.mat?EARTH[s.mat&3]:[.70,.86,.95]})}
        if(list.length)hung.push({list,from:x,hue})
      }
      dark+=(veil-dark)*(1-exp(-dt*(veil>dark?4:3)))
      for(const b of q.bolts){const hue=mix(tint(b.by),[2.4,2.4,2.7],.55),n=b.points.length;for(let i=1;i<n;i++){const m=b.main[i],k=b.heat*(m?1:.45);if(k<.06)continue;pen.glow(b.points[b.up[i]],b.points[i],m?.05+.05*b.heat:.028,5,...hue.map(v=>v*2.6*k))}
        if(b.done&&b.hit>=0&&n)pen.lamp(b.points[n-1],(120+700*q.light)*b.heat*(eye?min(1,Math.pow((hypot(...sub(b.points[n-1],eye))/14),2)):1),hue)}
      for(const c of q.cracks){const u=c.age/1.6;if(!(u>=0&&u<1))continue;pen.ring(c.at,c.radius*min(1,.25+c.age*4),min(1,.25+c.radius/20)*Math.pow((1-u),2))
        if(c.mat&&c.age<.5&&c.radius<30){const k=1-c.age/.5,R=min(11,c.radius)*(1-Math.pow((1-min(1,c.age*2.2)),2));rings.push({at:[c.at[0],c.at[1]+.05,c.at[2]],size:R*1.2+.3,hue:tint(c.by),ring:[.01,0,.001,0],run:[R,.03+.03*k,(calm?.3:.6)*k*k,0]})}}
      const both=view?.old??view;if(both)both.skin=skins.length||rings.length||hung.length?paint:null
    },
  }
}
