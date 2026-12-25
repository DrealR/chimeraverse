// Down, the picture: the air in front of two bodies who fall fast lights up, streams back over them and tears off in sparks.
// It reads the fight and never writes to it. Two cones of nothing but light, one draw each, no texture of its own, and lines from the page's own pen.
import {glow,capOf,roarOf,HOT} from './down-laws.mjs'
const {min,max,hypot,sin,cos,abs,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),MESH=[48,14]
const soft=t=>{t=clamp(t);return t*t*(3-2*t)},sub=(a,b)=>a.map((v,k)=>v-b[k]),mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=v=>{const l=hypot(...v)||1;return v.map(k=>k/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const head='#version 300 es\nprecision highp float;precision highp int;\n'
// b runs from the tip back. The cap is round in front and frays behind, and the fraying runs with the wind.
const VS=head+`uniform mat4 uVP;uniform vec3 uOff,uTip,uD,uE,uG;uniform vec4 uCap;out vec3 vP,vN;out vec2 vS;
vec3 at(float a,float b){float r=uCap.x*(sqrt(b)*1.15+.55*b)*(1.+.10*b*sin(a*3.+uCap.w*19.)+.07*b*sin(a*7.-uCap.w*31.)),l=uCap.y*pow(b,1.7);return uTip-uD*l+(uE*cos(a)+uG*sin(a))*r;}
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 g=ivec2(c%${MESH[0]},c/${MESH[0]})+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);float a=float(g.x)/${MESH[0]}.*${(2*PI).toFixed(6)},b=.002+.998*float(g.y)/${MESH[1]}.;
 vec3 p=at(a,b);vN=normalize(cross(at(a+.05,b)-p,at(a,b*1.04+.004)-p)+vec3(1e-6));vP=p+uOff;vS=vec2(a,b);gl_Position=uVP*vec4(vP,1.);}`
const FS=head+`in vec3 vP,vN;in vec2 vS;out vec4 oC;uniform sampler2D uNoise;uniform vec4 uCap;uniform vec3 uTint;
void main(){float far=length(vP),b=vS.y,u=vS.x/6.2831853;vec3 v=vP/far;float rim=pow(1.-abs(dot(normalize(vN),v)),1.6),front=exp(-b*7.);
 float s=texture(uNoise,vec2(u*5.,b*.55-uCap.w*2.1)).g*.6+texture(uNoise,vec2(u*13.+.3,b*.9-uCap.w*3.4)).r*.4,rag=smoothstep(.28+.42*b,.62+.38*b,s);
 vec3 hot=mix(vec3(1.05,.92,.74),vec3(1.,.50,.16),smoothstep(0.,.22,b));hot=mix(hot,uTint*.8+vec3(.25,.05,.02),smoothstep(.2,1.,b)*.75);
 float k=uCap.z*(front*(.40+.55*rim)+(1.-front)*(.10+.90*rim)*rag)*smoothstep(1.,.55,b)*smoothstep(.8,3.,far);if(k<.004)discard;oC=vec4(hot*k*1.35,k*.42);}`
// say(name): 'turned', 'turn', 'held'. calm: less motion asked for.
export function makeBow({calm=false,phone=false,say=()=>{}}={}){
  const caps=[],luck=Float32Array.from({length:240},(_,i)=>{const x=sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)});let gl=null,prog=null,u=null,none=null,dead=false,clock=0,told=false,speed=0,ride=null
  const ready=g=>{if(gl!==g){gl=g;prog=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(prog,h)}gl.linkProgram(prog);none=gl.createVertexArray();u=null;dead=false;return false}
    if(dead)return false;if(u)return true;if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){dead=true;console.error('No hot air here:',gl.getProgramInfoLog(prog));return false}u={};for(const k of ['uVP','uOff','uTip','uD','uE','uG','uCap','uTint','uNoise'])u[k]=gl.getUniformLocation(prog,k);return true}
  function paint(bag){if(bag.sea>0||!ready(gl))return;gl.bindFramebuffer(gl.FRAMEBUFFER,bag.into);gl.viewport(0,0,bag.W,bag.H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.disable(gl.CULL_FACE)
    gl.useProgram(prog);gl.uniformMatrix4fv(u.uVP,false,bag.VP);gl.uniform3fv(u.uOff,bag.off);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bag.noise);gl.uniform1i(u.uNoise,0);gl.bindVertexArray(none)
    for(const c of caps){gl.uniform3fv(u.uTip,c.tip);gl.uniform3fv(u.uD,c.d);gl.uniform3fv(u.uE,c.e);gl.uniform3fv(u.uG,c.g);gl.uniform4f(u.uCap,c.wide,c.long,c.k,clock%64);gl.uniform3fv(u.uTint,c.tint);gl.drawArrays(gl.TRIANGLES,0,MESH[0]*MESH[1]*6)}gl.bindVertexArray(null)}
  return {
    caps,get dead(){return dead},
    // For the controller, once a picture: {strong, weak} while you fall fast, or null.
    roar:()=>calm?null:roarOf(speed),
    hear(list,s,me,mine){if(mine)for(const e of list)if(e.type==='turn'&&(e.by===me||e.to===me))say(e.by===me?'turned':'turn')},
    // Two who fall together: the picture stands above and beside them and looks down past them, so the town grows under the pair. In the last second it comes down level with them.
    // q: the eye and where it looks, in the world. base: the top of this town. hand: somebody turns the camera now, and that always wins.
    lens(q,dt,{s,at,me,base,hand=false,solid=()=>false}){
      const p=s.f[me],j=p?.hold?.to>=0?p.hold.to:p?.heldBy?.length?p.heldBy[0]:-1,o=j>=0?s.f[j]:null,v=o?hypot(...p.v):0,left=o?max(0,at(me)[1])/max(1,-p.v[1]):0,on=!!o&&!calm&&v>HOT&&p.v[1]<-v*.7&&!(p.sea?.wet>0)&&left>.02
      if(on&&!ride)ride={w:0,off:false,side:null,near:0,stay:0};if(!ride)return null;if(hand)ride.off=true;if(on)ride.stay=.5;else if(ride.near>.5)ride.stay-=dt;else ride.stay=0;ride.w=clamp(ride.w+(ride.off?-dt*4:on?dt*2.6:ride.stay>0?0:-dt*4));if(ride.w<=0&&!on){ride=null;return null}
      if(o){ride.m=mix(at(me),at(j),.5);ride.near=max(ride.near,soft(1-left/.9))}else if(ride.stay>0)ride.m=mix(ride.m,at(me),clamp(dt*30));const m=ride.m,b=sub(sub(q.eye,base),m),l=hypot(b[0],b[2]);ride.side??=l>.6?[b[0]/l,b[2]/l]:(n=>[-q.f[0]/n,-q.f[2]/n])(hypot(q.f[0],q.f[2])||1)
      const a=ride.side,up=4.9-3.7*ride.near,far=4.4+1.4*ride.near;let d=0;for(let i=1;i<=far;i+=.5){if(solid([m[0]+a[0]*(i+.6),m[1]+up,m[2]+a[1]*(i+.6)]))break;d=i}if(d<2)return null
      const w=soft(ride.w),E=mix(sub(q.eye,base),[m[0]+a[0]*d,m[1]+up,m[2]+a[1]*d],w),g=unit(mix(q.f,unit(sub(add(m,[0,-1,0],2.6*(1-ride.near)),E)),w)),k=hypot(g[0],g[2])||1
      return {eye:add(E,base),f:g,r:[-g[2]/k,0,g[0]/k]}
    },
    draw(view,pen,{s,at,me,dt=0,tint=()=>[1,.6,.3]}){
      clock+=dt;caps.length=0;speed=0;const seen=new Set
      for(const f of s.f){if(seen.has(f.i)||f.within>=0||f.sea?.wet>0)continue;const j=f.hold?.to>=0?f.hold.to:f.heldBy?.length?f.heldBy[0]:-1,o=j>=0?s.f[j]:null,v=hypot(...f.v),down=-f.v[1]/max(v,1);seen.add(f.i);if(o)seen.add(j)
        const mine=f.i===me||j===me,k=(o?1:f.down>0||f.out?.7:.55)*glow(v,calm)*clamp(down*2-.6);if(mine){speed=down>.5?v:0;if(!o)told=false;else if(!told&&v>70&&at(me)[1]>130&&s.f[me].heldBy?.length){told=true;say('held')}}if(k<.03)continue
        const d=unit(f.v),a=at(f.i),b=o?at(j):a,first=(a[0]-b[0])*d[0]+(a[1]-b[1])*d[1]+(a[2]-b[2])*d[2]>=0?a:b,c=capOf(v,f.mass+(o?.mass??0)),e=unit(abs(d[1])<.9?[d[2],0,-d[0]]:[d[1],-d[0],0]),g=cross(d,e),col=tint(f.i)
        caps.push({tip:add(first,d,c.ahead+.9),d,e,g,wide:c.wide,long:c.long,k,tint:col});if(caps.length<4&&!phone)caps.push({tip:add(first,d,c.ahead+.5),d,e:g,g:e.map(q=>-q),wide:c.wide*.72,long:c.long*.6,k:k*.7,tint:[1,.8,.5]})
        const n=phone?8:22;for(let i=0;i<n;i++){const z=luck[i],w=luck[i+40],go=(clock*(2.2+1.6*luck[i+80])+w)%1,turn=(i+z)*2*PI/n,r=c.wide*(.9+1.6*go*(0.5+z)),p=add(add(add(first,e,cos(turn)*r),g,sin(turn)*r),d,1.2-(c.long+4)*go),l=k*sin(PI*go)
          pen.glow(p,add(p,d,-(1+5*k*luck[i+120])),.03+.05*z*k,7,1.25*l,(.75-.35*go)*l,.30*l*(1-go))}
      }
      const first=view.old??view;if(ready(first.gl)&&caps.length){const had=first.water;first.water=bag=>{had?.(bag);paint(bag)}} // after what the water draws, in the same place
    }
  }
}
