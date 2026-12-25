// Black lightning. The page's side: the law (verge.mjs) says when, how close and with which seed. This file only draws it.
//  A bolt is a jagged path with branches, black, with a thin bright edge: red, and gold when they are nearly there. On a dark sky the edge is what you see, on a bright one the black is.
//  It goes in three short jumps, breaks once into another shape, and is gone in a fifth of a second.
// Rule: seed in, the same bolt out. Mass: the branches.
import {dice} from './build.mjs'
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
const {min,max,hypot,cos,sin,floor,PI}=Math,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=hypot(...a);return l>1e-9?a.map(v=>v/l):[0,1,0]},mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const sides=d=>{const e=unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0]));return [e,cross(d,e)]}
export const LIFE=.21,LONG=.34,CLEAR=1.7,MOST=48,GOLD=205 // s, s for a calm one, m from a body's middle nothing comes nearer when two meet, pieces in one drawing, how close the edge turns to gold
export const RED=[2.9,.14,.07],BRIGHT=[2.7,1.55,.22]
// From a to b in n sharp turns. Each piece knows how far along it is, so the bolt can jump. floor_: a height it stays on.
export function path(r,a,b,{wide=.075,n=8,jag=.34,out=[],from=0,to=1,depth=0,flat=null}={}){
  const way=sub(b,a),l=hypot(...way),d=unit(way),[e,f]=sides(d);let p=a,turn=r()<.5?1:-1
  for(let k=1;k<=n;k++){
    const t=k/n,last=k===n,o=last?0:(.18+1.15*r()*r())*jag*l/Math.sqrt(n)*turn,c=(r()-.5)*jag*l/Math.sqrt(n)*(last?0:1.2);if(r()<.72)turn=-turn
    let q=add(add(add(a,way,last?1:t+(r()-.5)*.5/n),e,o),f,c);if(flat!==null)q=[q[0],flat+(last?0:.02+.22*r()*r()),q[2]]
    const w0=wide*(1-.72*(k-1)/n),w1=wide*(1-.72*t);out.push({a:p,b:q,w0,w1,at:from+(to-from)*t})
    if(depth<2&&!last&&r()<(depth?.12:.30)){const s=(.22+.26*r())*l*(1-.45*t),g=unit(add(add(d,e,turn*-(.7+.5*r())),f,(r()-.5)*1.2)),z=add(q,g,s);path(r,q,flat!==null?[z[0],flat,z[2]]:z,{wide:w1*.62,n:3+floor(r()*2),jag:jag*1.1,out,from:from+(to-from)*t,to:min(1.15,from+(to-from)*t+.3),depth:depth+1,flat})}
    p=q
  }
  return out
}
const STARTS=['head','shoulderA','shoulderB','wristA','wristB','elbowA','elbowB','hipA','kneeB','chest','back'],REST={head:[0,1.1,0],shoulderA:[-.6,.8,0],shoulderB:[.6,.8,0],wristA:[-.8,-.1,.4],wristB:[.8,-.1,.4],elbowA:[-.8,.2,.1],elbowB:[.8,.2,.1],hipA:[-.25,-.4,0],kneeB:[.4,-1.2,0],chest:[0,.2,0],back:[0,.6,-.3]}
export const placeOf=(bones,n)=>{const o=bones?SLOTS[n]*BONE:-1;return o>=0&&Number.isFinite(bones[o])?[bones[o],bones[o+1],bones[o+2]]:REST[n]}
// The bolts of one saying, all of them measured from the middle of the body they come from, or from the place where two of them meet.
export function boltsOf(e,shape,{bones=null,ground=null,a=null,b=null}={}){
  const r=dice((e.seed^Math.imul(shape+1,0x9E3779B1))>>>0),out=[]
  if(e.type==='verge-meet'){ // from both sides to the middle, where they burst. They start clear of the bodies
    for(const x of [a,b]){if(!x)continue;const w=sub(x,e.at),l=hypot(...w);if(l<CLEAR+.6)continue;const start=add([0,0,0],unit(w),l-CLEAR);path(r,add(start,[0,(r()-.5)*1.2,0]),[0,0,0],{wide:.11,n:9,jag:.26,out})}
    for(let k=0;k<4;k++){const t=r()*2*PI,u=(r()-.5)*1.6;path(r,[0,0,0],[cos(t)*1.5,u,sin(t)*1.5],{wide:.07,n:4,out,from:.85,to:1.1,depth:1})}
    return keepOff(out,[a,b].filter(Boolean).map(x=>sub(x,e.at)))
  }
  const n=2+(e.close>=GOLD?1:0)
  for(let k=0;k<n;k++){const name=STARTS[floor(r()*STARTS.length)],s=placeOf(bones,name),t=r()*2*PI,up=(r()-.35)*1.5,way=unit([cos(t)+s[0]*.9,up+s[1]*.35,sin(t)+s[2]*.9]),l=1.5+1.9*r();path(r,s,add(s,way,l),{wide:.055+.03*r(),n:6+floor(r()*3),out})}
  if(ground!==null&&ground>-5.5){const t=r()*2*PI,l=2.6+3.4*r();for(const g of [t,t+2.2+r()])path(r,[cos(g)*.35,ground+.05,sin(g)*.35],[cos(g)*l,ground+.05,sin(g)*l],{wide:.085,n:8,jag:.34,out,flat:ground+.05})}
  return out
}
// Rule of two who meet: nothing of it comes nearer to a body than CLEAR.
function keepOff(list,bodies){return list.map(q=>{const off=p=>{for(const x of bodies){const w=sub(p,x),l=hypot(...w);if(l<CLEAR)return add(x,l>1e-6?w.map(v=>v/l):[0,1,0],CLEAR)}return p};return {...q,a:off(q.a),b:off(q.b)}})}
// Which part of it is there after `age` seconds: three jumps, all of it, and then it breaks away from where it began.
export function shownAt(age,life=LIFE){const u=age/life;if(!(u>=0&&u<1))return null;const head_=u<.12?.36:u<.24?.7:1.2;return {from:u<.66?-1:(u-.66)/.34*1.05,to:head_,thick:u<.66?1:1-.65*(u-.66)/.34,shape:u<.48?0:1}}

const head='#version 300 es\nprecision highp float;precision highp int;\n'
const VS=head+`uniform mat4 uVP;uniform vec4 uA[${MOST}],uB[${MOST}],uPen;out vec3 vL;out vec2 vW;
void main(){vec4 a=uA[gl_InstanceID],b=uB[gl_InstanceID];int k=gl_VertexID;float s=k==1||k==2||k==4?1.:-1.,t=k==2||k==4||k==5?1.:0.;vec3 d=b.xyz-a.xyz,m=mix(a.xyz,b.xyz,t);float l=length(d);d/=max(l,1e-4);vec3 e=cross(d,normalize(m));float z=length(e);e=z>1e-4?e/z:vec3(1,0,0);
 vec2 w=max(vec2(a.w,b.w),vec2(length(a.xyz),length(b.xyz))*uPen.z)*uPen.x+vec2(uPen.y);float W=max(w.x,w.y)*1.3;vL=vec3(t*l+(t*2.-1.)*W,s*W,l);vW=w;gl_Position=uVP*vec4(m+d*(t*2.-1.)*W+e*s*W,1.);}`
const FS=head+`in vec3 vL;in vec2 vW;out vec4 oC;uniform vec4 uCol;void main(){float x=clamp(vL.x,0.,vL.z),d=length(vec2(vL.x-x,vL.y)),w=mix(vW.x,vW.y,x/max(vL.z,1e-4)),p=fwidth(vL.y)*1.2+1e-5,a=(1.-smoothstep(w-p,w+p*.2,d))*uCol.a;if(a<.01)discard;oC=vec4(uCol.rgb*a,a);}`
export const sources=Object.freeze({bolt:[VS,FS]})
const made=new WeakMap
function kit(gl){let k=made.get(gl);if(k)return k;const p=gl.createProgram(),none=gl.createVertexArray();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);made.set(gl,k={p,none,u:null,dead:false});gl.canvas?.addEventListener?.('webglcontextlost',()=>made.delete(gl),{once:true});return k}
function paint(b,lists){
  const {gl}=b,k=kit(gl);if(k.dead)return;if(!k.u){if(!gl.getProgramParameter(k.p,gl.LINK_STATUS)){k.dead=true;console.error('No black lightning here:',gl.getProgramInfoLog(k.p),gl.getAttachedShaders?.(k.p)?.map(h=>gl.getShaderInfoLog(h)).join('\n'));return}k.u={};for(const n of ['uVP','uA','uB','uPen','uCol'])k.u[n]=gl.getUniformLocation(k.p,n)}
  gl.useProgram(k.p);gl.bindVertexArray(k.none);gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.viewport(0,0,b.W,b.H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.uniformMatrix4fv(k.u.uVP,false,b.VP)
  const gain=1/min(3,max(.35,b.gain??1))
  // The edge of the whole bolt first and the black over it, so that where two pieces join there is no line.
  for(const l of lists)for(const [pen,col] of [[[1.72,.012,.0026],[...l.edge.map(v=>v*gain),.96]],[[1.5,0,.0015],[.004,.002,.006,1]]]){gl.uniform4f(k.u.uPen,...pen,0);gl.uniform4f(k.u.uCol,...col)
    for(let i=0;i<l.list.length;i+=MOST){const n=min(MOST,l.list.length-i),A=new Float32Array(MOST*4),B=new Float32Array(MOST*4);for(let j=0;j<n;j++){const q=l.list[i+j];A.set([...add(add(q.a,l.at),b.off),q.w0*l.thick],j*4);B.set([...add(add(q.b,l.at),b.off),q.w1*l.thick],j*4)}gl.uniform4fv(k.u.uA,A);gl.uniform4fv(k.u.uB,B);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n)}}
}
export function makeVergeShow({calm=false,phone=false}={}){
  const live=[],life=calm?LONG:LIFE;let time=0,lists=[]
  return {
    get live(){return live},get lists(){return lists},
    // {bones(i), ground(x): the height under a place, or null}
    hear(events,s,{bones=()=>null,ground=()=>null}={}){for(const e of events){if(e.type!=='verge-bolt'&&e.type!=='verge-meet')continue;if(live.length>=(phone?4:8))live.shift()
      const f=s.f[e.by],o=e.type==='verge-meet'?s.f[e.to]:null,y=o?null:ground(f.x),of={bones:bones(e.by),ground:y===null?null:y-f.x[1],a:o?[...f.x]:null,b:o?[...o.x]:null};live.push({e,at:o?[...e.at]:null,born:time,shapes:[boltsOf(e,0,of),calm?null:boltsOf(e,1,of)]})}},
    draw(view,pen,{time:now,at}){
      time=now;lists=[];for(let i=live.length-1;i>=0;i--){const q=live[i],w=shownAt(now-q.born,life);if(!w){if(now-q.born>=life||now<q.born)live.splice(i,1);continue}
        const x=q.at??at(q.e.by);if(!x)continue;const all=q.shapes[calm?0:w.shape]??q.shapes[0],list=all.filter(p=>p.at<=w.to&&p.at>w.from),edge=q.e.close>=GOLD?BRIGHT:RED;if(!list.length)continue;lists.push({at:x,list,edge,thick:w.thick});pen.lamp(x,70*w.thick,edge.map(v=>v*.5))}
      const both=view?.old??view;if(both)both.verge=lists.length?b=>paint(b,lists):null
    },
  }
}
