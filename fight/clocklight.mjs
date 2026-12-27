// What time looks like when somebody holds it (clocks.mjs decides, nothing is written back).
//
// The seconds in the hand, in a wall and on somebody are drawn by secondlight.mjs.
// Slow   it flies out of your hand, small, and opens there. First a thin ring runs out over the ground and the walls, so everybody sees how far it will reach. Then the colour runs out of
//        what is in it, from the middle to the edge, and the edge stands in the air like the skin of water, with slow rings on it.
// Hold   the same, small and hard, round the one thing that stops.
// Again  while your hand is on it, the way you came lies in the air, with you standing at the end of it, three seconds ago. Then you run back
//        along it, truly backwards, and what broke off you flies home. After that the one you were stands beside you, with an edge of silver.
//        Hold it, and your echo steps out (echolight.mjs). Then the way in the air is the way to it, however far.
// Rule: silver is the colour of time, for all three and for nobody's side. Mass: one pass over the part of the picture the place covers.
// Rule: calm, the edge and the ring stand still. Nothing here flashes: the brightest part grows and goes over a quarter of a second.
import {SLOTS} from './flesh/body.mjs'
import {turned} from './morelight.mjs'
import {makeSecondLight,makeYears} from './secondlight.mjs'
import {makeEchoLight,tells as tellsEcho,ago,NOTES as echoNotes} from './echolight.mjs'
import {newest} from './echo.law.mjs'
import {OPEN,SHOWS,BACK,BESIDE,READY,AGAIN,SLOW,HOLD} from './clocks.mjs'
const {min,max,hypot,exp,atan2,sin,cos,abs,PI}=Math,B=8,ROWS=1080
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),lerp=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)}
export const SILVER=[.92,1.08,1.34]
const LIMBS=[['pelvis','chest'],['chest','head'],['shoulderA','elbowA'],['elbowA','wristA'],['shoulderB','elbowB'],['elbowB','wristB'],['hipA','kneeA'],['kneeA','ankleA'],['hipB','kneeB'],['kneeB','ankleB']].map(l=>l.map(n=>SLOTS[n]*B))

// ---- the picture of a slow place, laid over what is already drawn
const VS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`
const FS=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D uPic,uDeep,uNoise;uniform vec2 uRes;uniform vec3 uF,uR,uU,uC;uniform vec4 uGo,uFree;uniform float uN,uT,uUnit,uHard;out vec4 oC;
// uGo: how wide it will be, how wide it is, how far the first ring has run (0 to 1), how much of it all there is.
float away(vec2 px){float d=texture(uDeep,px).r;return d>=.9999999?1e6:uN/(1.-d);}
void main(){vec2 px=gl_FragCoord.xy/uRes,c=px*2.-1.;vec3 ray=uF+uR*c.x+uU*c.y;float L=length(ray);vec3 v=ray/L;
 float t=away(px)*L,b=dot(uC,v),big=uGo.x,d2=dot(uC,uC)-b*b,h=big*big-d2;vec3 was=texture(uPic,px).rgb;oC=vec4(was,1.);
 if(h<=0.)return;float s=sqrt(h),t0=b-s,t1=b+s;if(t1<0.||t<t0)return; // beside it, behind you, or something stands in front of it
 vec3 n=(v*max(t0,0.)-uC)/big;float out_=step(0.,t0),skim=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.4)*out_,far=max(t0,1.);
 float w=texture(uNoise,n.xz*.21+vec2(n.y*.17,uT*.011)).r+.5*texture(uNoise,n.zy*.47-vec2(uT*.017,n.x*.2)).g;
 float ring=sin((1.-n.y)*(9.+8.*uHard)+w*5.-uT*1.5);
 // the skin bends what is behind it a little, most where you look along it
 vec2 side=vec2(dot(n,uR)/dot(uR,uR),dot(n,uU)/dot(uU,uU));vec2 to=px+side*(.5*skim*(.030+.022*ring)+.0035*ring*out_)*uGo.w*min(1.,big/far*1.6);to=clamp(to,.001,.999);
 vec3 col=away(to)*L<t0?was:texture(uPic,to).rgb;
 // what is in it, and what is only seen through it
 float l=length(v*t-uC),r=uGo.y,k=0.;
 if(r>.05){float q=r*r-d2;if(q>0.){float z=sqrt(q),a=max(b-z,0.),e=min(b+z,t);k=clamp((e-a)/(1.4*r),0.,1.)*mix(.72,.5,uHard);}k=max(k,(1.-smoothstep(r*.90,r,l+(w-.75)*r*.10))*.96);}
 float g=dot(col,vec3(.27,.62,.11));vec3 mine=v*t-uC-uFree.xyz;mine.y*=.62;k*=mix(1.,smoothstep(1.1,2.1,length(mine)),uFree.w);vec3 still=g*vec3(.86,.97,1.13);still*=mix(1.,.80,k);col=mix(col,still,k*uGo.w);
 // where the skin meets the ground and the walls: a thin bright line, and rings behind it like round a stone in water
 float near=.05+.0016*t,one=uGo.z*big,dl=(l-one)/(near*2.2+.10),line=exp(-dl*dl)*(t<1e5?1.:0.);
 float in_=max(0.,one-l),rip=exp(-in_*(.55+.8*uHard))*pow(.5+.5*sin(in_*(3.4+3.*uHard)-uT*2.1+w*3.),4.)*step(l,one)*(t<1e5?1.:0.);
 float front=r<big*.985&&r>.05?exp(-pow((l-r)/(.35+.06*r),2.)):0.;
 float glow=line*1.15+rip*.34+front*.9+skim*(.34+.20*ring)*mix(.55,1.,uGo.z);
 col+=vec3(.80,.95,1.20)*glow*uUnit*uGo.w;oC=vec4(col,1.);}`
function makePass(gl){
  const p=gl.createProgram(),none=gl.createVertexArray();let u=null,dead=false,S=[]
  for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p)
  const ready=()=>{if(u)return true;if(!gl.getProgramParameter(p,gl.LINK_STATUS)){dead=true;console.error('No slow light here:',gl.getProgramInfoLog(p),gl.getAttachedShaders?.(p)?.map(s=>gl.getShaderInfoLog(s)).join('\n'));return false}
    u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return true}
  // A sheet of its own to read from, because nobody can read and write the same one.
  const sheet=(pic,W,H)=>{const had=S.find(q=>q.pic===pic&&q.W===W&&q.H===H);if(had)return had;for(const q of S.filter((q,i)=>q.pic===pic||S.length>1&&!i)){gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f);gl.deleteFramebuffer(q.on);S.splice(S.indexOf(q),1)}
    const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,W,H);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
    const make=x=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return f},q={W,H,pic,t,f:make(t),on:make(pic)};S.push(q);return q}
  return {get dead(){return dead},sheet,draw(b,list,unit){
    if(dead||!list.length||!ready())return;const {W,H}=b,q=sheet(b.pic,W,H),wx=len(b.r),wy=len(b.u),X=times(b.r,1/wx),Y=times(b.u,1/wy)
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.viewport(0,0,W,H);gl.enable(gl.SCISSOR_TEST)
    for(const s of list){const C=add(s.at,b.off),z=dot(C,b.f),R=s.r*1.02
      let box=[0,0,W,H];if(z<-R)continue;if(z>R*1.15){const m=1/z,cx=dot(C,X)*m/wx,cy=dot(C,Y)*m/wy,far=hypot(dot(C,X),dot(C,Y))*m,e=R/Math.sqrt(max(1e-6,dot(C,C)-R*R))*(1+far*far)*1.15,x0=max(0,Math.floor((cx-e/wx+1)/2*W)-3),x1=min(W,Math.ceil((cx+e/wx+1)/2*W)+3),y0=max(0,Math.floor((cy-e/wy+1)/2*H)-3),y1=min(H,Math.ceil((cy+e/wy+1)/2*H)+3);if(x1<=x0||y1<=y0)continue;box=[x0,y0,x1-x0,y1-y0]}
      gl.scissor(...box);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,q.on);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,q.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,q.on);gl.useProgram(p);gl.uniform3fv(u.uF,b.f);gl.uniform3fv(u.uR,b.r);gl.uniform3fv(u.uU,b.u);gl.uniform3fv(u.uC,C);gl.uniform2f(u.uRes,W,H);gl.uniform1f(u.uN,b.near);gl.uniform1f(u.uT,s.t);gl.uniform1f(u.uUnit,unit);gl.uniform1f(u.uHard,s.hard);gl.uniform4f(u.uGo,s.r,s.now,s.ring,s.show);gl.uniform4f(u.uFree,...(s.free?sub(s.free,s.at):[0,0,0]),s.free?1:0)
      ;[[0,q.t,'uPic'],[1,b.depth,'uDeep'],[2,b.noise,'uNoise']].forEach(([i,t,n])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[n],i)});gl.activeTexture(gl.TEXTURE0)
      gl.bindVertexArray(none);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
    gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.enable(gl.BLEND)
  }}
}

// ---- the page's side
export function makeClockLight({calm=false,phone=false}={}){
  const kept=new Map(),marks=[],want=new Map();const second=makeSecondLight({calm}),late_=makeEchoLight({calm});let years=null,pass=null,list=[],time_=0,unit=1
  const room=(i,n)=>{let k=kept.get(i);if(!k||k.n!==n){k={n,at:-1,full:0,ring:null,echo:null,way:null,ghost:[0,1,2].map(()=>new Float32Array(n))};kept.set(i,k)}return k}
  const body=(k,n)=>({kind:'',bones:new Float32Array(n),at:[0,0,0],rig:null,health:null,glow:0,charge:0,bare:false,slight:true})
  // How you stood, once for each picture. Law time, so a picture that takes long writes no more than it saw.
  function write(i,p,f,time){
    if(!p?.rig?.bones)return;const k=room(i,p.rig.bones.length);k.ring??=[]
    while(k.full&&k.ring[k.at].time>time){k.at=(k.at-1+ROWS)%ROWS;k.full--} // somebody went back in time: what came after has not happened
    if(k.full&&time-k.ring[k.at].time<1/75)return
    const r=k.ring[k.at=(k.at+1)%ROWS]??={time:-1,bones:new Float32Array(k.n),hand:[0,0,0],tip:[0,0,0],yaw:0,x:[0,0,0]},x=f.x;r.time=time;r.bones.set(p.rig.bones);for(let j=0;j<3;j++){r.hand[j]=p.hand[j]-k.drawn[j];r.tip[j]=p.tip[j]-k.drawn[j];r.x[j]=x[j]}r.yaw=atan2(f.face[0],f.face[2]);k.full=min(ROWS,k.full+1)
  }
  // How you stood at a time, between the two pictures next to it.
  function stood(k,time,to){
    if(!k?.full)return null;const at=n=>k.ring[(k.at-n+ROWS)%ROWS],j=min(k.full-1,newest(k.full,n=>at(n).time,time))
    const a=at(j),b=j?at(j-1):a,u=b===a?0:min(1,max(0,(time-a.time)/max(1e-6,b.time-a.time))),A=a.bones,C=b.bones
    for(let i=0;i+7<A.length;i+=B){for(let q=0;q<4;q++)to[i+q]=A[i+q]+(C[i+q]-A[i+q])*u;let d=0;for(let q=4;q<8;q++)d+=A[i+q]*C[i+q];const s=d<0?-1:1;let l=0;for(let q=4;q<8;q++){const v=A[i+q]*(1-u)+C[i+q]*s*u;to[i+q]=v;l+=v*v}l=1/Math.sqrt(l||1);for(let q=4;q<8;q++)to[i+q]*=l}
    return {hand:lerp(a.hand,b.hand,u),tip:lerp(a.tip,b.tip,u),yaw:a.yaw,time:a.time}
  }
  // Somebody made of nothing but soft silver light: the limbs and the head.
  function trace(pen,bones,x,k,wide){const at=n=>add(x,[bones[n],bones[n+1],bones[n+2]]),h=at(SLOTS.head*B);for(const [a,b] of LIMBS)pen.glow(at(a),at(b),wide*2.4,0,...times(SILVER,k*1.2*unit));pen.glow(h,h,max(.62,wide*4),0,...times(SILVER,k*1.1*unit))}
  const spin=(p,t)=>{const c=cos(t),s=sin(t);return [p[0]*c+p[2]*s,p[1],p[2]*c-p[0]*s]}
  function limbs(pen,bones,x,k,{wide=.5,eye=null}={}){const back=eye?times(sub(x,eye),.34/max(1e-6,len(sub(x,eye)))):[0,0,0];for(const [a,b] of LIMBS)pen.glow(add(x,[bones[a]+back[0],bones[a+1]+back[1],bones[a+2]+back[2]]),add(x,[bones[b]+back[0],bones[b+1]+back[1],bones[b+2]+back[2]]),wide,0,...times(SILVER,k*unit))}
  function figure(view,pen,L,p,hand,tip,x,h,{eye,edge=.5,hue}){
    for(let j=0;j<3;j++)L.at[j]=x[j];L.kind=p.kind;L.wrap=p.wrap;L.rig=p.rig;L.health=p.health;const off=len(sub(x,eye));if(off>1.1)view.flesh?.put?.(L);if(off<90&&off>3)limbs(pen,L.bones,x,edge,{eye,wide:.62})
    if(h.has>=0&&h.blade&&off<220)h.blade(pen,add(x,hand),add(x,tip),{hue:hue(h.has),eye,hot:h.hot,on:h.on})}
  const clear=()=>{second.clear();late_.clear();for(const k of kept.values()){k.full=0;k.way=null}list=[];marks.length=0;want.clear()}
  return {clear,get list(){return list},get marks(){return marks},stood:(i,t,to)=>stood(kept.get(i),t,to),
    // how plainly the way back lies in the air for body i, 0 to 1
    asks(i,on){want.set(i,on)},
    hear(e){if(e.type!=='slow'&&e.type!=='hold'&&e.type!=='again')return;second.hear(e);late_.hear(e);if(['back','there','hit','turned','gone','out','open','ends'].includes(e.part)){marks.push({type:e.type,part:e.part,by:e.by,at:[...(e.into&&e.part==='there'?e.into:e.at)],age:0});if(marks.length>10)marks.shift()}},
    // Going back is a film that runs backwards, so the body is drawn from what was written down, and nothing else draws it. true: done.
    back(view,pen,i,x,{s,law,puppet:p,hold,hue,eye}){
      const q=law?.all()[i],k=kept.get(i);if(!q||q.again!==BACK||!k?.full||!p?.rig?.bones)return false
      const u=min(1,q.a/AGAIN.takes),e=u*u*(3-2*u),t=q.from-(q.from-q.to)*e,L=k.echo??=body(k,k.n),r=stood(k,t,L.bones);if(!r)return false
      L.glow=.8;L.charge=.6;figure(view,pen,L,p,r.hand,r.tip,x,hold,{eye,edge:.9,hue})
      // Where you were a blink ago hangs behind you, thinner and thinner.
      if(!calm)for(let n=0;n<3;n++){const T=t+(n+1)*.11*(q.from-q.to)/3,w=law.at(i,T);if(!w||T>q.from)continue;stood(k,T,k.ghost[n]);trace(pen,k.ghost[n],w.x,.8*(1-n*.3),max(.09,len(sub(w.x,eye))*.004))}
      ribbon(pen,law,i,q.to,t,1.1,eye);return true
    },
    draw(view,pen,{me=-1,s,law,at,puppets,hue,hold,dt=0,lag=1,step=1/120,time=0,eye=[0,0,0],puff=null}){
      list=[];if(!law)return;const st=law.all();time_=time
      const first=view.old??view;if(first.clock!==paint)first.clock=paint // the closer picture lies over the first one, and the first one makes the light
      for(const p of law.places()){const K=p.kind==='hold'?HOLD:SLOW,x=p.of>=0?at(p.of):p.at;list.push({at:x,r:p.r,now:p.r*ease(p.open),ring:p.stage===SHOWS?ease(p.t/(p.of<0&&K.soon||K.shows)):1,show:p.stage===SHOWS?min(1,p.t*8):p.stage===OPEN?1:ease(p.open),hard:p.kind==='hold'?1:0,t:calm?0:time%4096,free:p.kind==='slow'&&s.f[p.by]&&!s.f[p.by].out?at(p.by):null})
        if(p.stage===SHOWS&&p.kind==='slow'&&p.go){const u=min(1,p.t/K.shows),from=puppets[p.by]?.hand??p.go,x=add(lerp(from,p.at,ease(u)),[0,1,0],sin(u*PI)*2.5),r=.35+2.1*u;list.push({at:x,r,now:r,ring:1,show:min(1,u*9),hard:1,t:calm?0:time%4096,free:null});const y=add(lerp(from,p.at,ease(max(0,u-.16))),[0,1,0],sin(max(0,u-.16)*PI)*2.5);pen.glow(y,x,.12+.22*u,5,...times(SILVER,1.4*unit))}}
      second.draw(pen,{s,law,at,puppets,eye,unit,dt,time,puff})
      for(let i=0;i<st.length;i++){const q=st[i],p=puppets[i],f=s.f[i];if(!p?.rig?.bones||f.within>=0)continue;const k=room(i,p.rig.bones.length);k.drawn=[...at(i)]
        if(q.again!==BACK&&!f.out)write(i,p,f,s.time)
        // the way back, while your hand is on it
        const asks=want.get(i)??0;k.open=(k.open??0)+(asks-(k.open??0))*(1-exp(-dt*12));if(k.open>.02&&q.again===READY){const to=law.goal(i);if(to>=0)way(view,pen,law,i,k,p,f,s,to,k.open,eye,hue)}
        late_.draw(pen,{i,own:i===me,open:k.open,s,law,q,n:k.n,stood:(t,to)=>stood(k,t,to),eye,unit,dt,time,step,lag})
        // the one you were
        if(q.again===BESIDE&&q.echo&&k.full){const e=q.echo,L=k.echo??=body(k,k.n),r=stood(k,q.to+e.t,L.bones);if(r){const x=e.was?lerp(e.was,e.x,lag):e.x,turn=atan2(e.face[0],e.face[2])-r.yaw;turned(L.bones,L.bones,turn)
          const left=max(0,q.from-q.to-e.t),born=min(1,q.a*4)*min(1,left*3);L.glow=.55;L.charge=.35;const h=hold(i);if(born>.25)figure(view,pen,L,p,spin(r.hand,turn),spin(r.tip,turn),x,{...h,on:h.on*born,hot:e.blow>0?1:.25},{eye,edge:.42+.9*(1-born),hue});else limbs(pen,L.bones,x,1.4*born)
          if(e.blow>0&&e.was){const d=sub(x,e.was),l=len(d);if(l>.4)pen.glow(x,add(x,d,-min(7,l*4)/l),.8,5,...times(SILVER,.8*unit))}}}
      }
      late_.rings(pen,{unit,dt})
      for(let j=marks.length-1;j>=0;j--){const m=marks[j],long=m.part==='open'?.5:.4;m.age+=dt;const u=m.age/long;if(u>=1){marks.splice(j,1);continue}const w=Math.pow((1-u),2),x=['back','there','out'].includes(m.part)?at(m.by):m.at
        if(m.part==='open'||m.part==='ends')continue
        pen.glow(x,x,1.2+(m.part==='hit'?2.6:1.6)*u,0,...times(SILVER,(m.part==='hit'?1.7:.8)*w*unit));if(m.part==='hit'||m.part==='out')pen.shell?.(x,.8+3.4*ease(u),SILVER,.55*w)
        if(m.part==='hit')for(let a=0;a<5;a++){const g=a*1.2566+j,d=[cos(g),.5*sin(g*2.3),sin(g)];pen.glow(add(x,d,.4+2.4*u),add(x,d,.7+3.4*u),.12,6,...times([1.4,1.5,1.7],w*unit))}}
    }}
  // The line of your way between two times.
  function ribbon(pen,law,i,from,to,k,eye){let was=null,n=0;for(let t=from;t<=to+.001;t+=.09,n++){const w=law.at(i,t);if(!w)continue;if(was){const u=(t-from)/max(.1,to-from),far=len(sub(w.x,eye)),b=k*(.42+.58*(1-u));pen.glow(was,w.x,max(.16,far*.0032),5,...times(SILVER,b*.85*unit));pen.glow(was,w.x,max(.05,far*.0011),6,...times([1.5,1.6,1.8],b*.9*unit))}was=w.x}}
  function way(view,pen,law,i,k,p,f,s,to,open,eye,hue){
    ribbon(pen,law,i,to,s.time,open,eye)
    for(let n=0;n<3;n++){const T=to+(s.time-to)*n/3,w=law.at(i,T);if(!w||!stood(k,T,k.ghost[n]))continue;const far=len(sub(w.x,eye));if(n||open<.5||far>90||len(sub(w.x,f.x))<3)trace(pen,k.ghost[n],w.x,open*(n?.5:1.1),max(n?.07:.11,far*.0035))
      else{const L=k.echo??=body(k,k.n),r=stood(k,T,L.bones);L.glow=.7;L.charge=.5;figure(view,pen,L,p,r.hand,r.tip,w.x,{has:-1},{eye,edge:.55+(calm?0:.15*sin(s.time*5)),hue})} // you, as you stood there
      if(!n)pen.glow(w.x,w.x,max(2.2,far*.03),0,...times(SILVER,.30*open*unit))}
    // What would come home lights up where it lies.
    let n=0;for(const c of f.chips)if((c.fell??-9)>to&&n++<26)pen.glow(c.x,c.x,max(.3,len(sub(c.x,eye))*.008),0,...times(hue(i),1.1*open*unit))
  }
  function paint(b){pass??=makePass(b.gl);years??=makeYears(b.gl);unit=.62/max(1e-4,b.gain??1);years.draw(b,second.walls,unit,pass.sheet);pass.draw(b,list,unit)}
}
// Whose way back lies in the air, and how plainly: [[body, 0 to 1]]. With the third three in your hand and L2 down it is all there. With other powers
// in your hand it is a hint, and only when going back would bring something home.
export function wayBack(law,s,{me,mine=true,pads=[]}={}){
  if(!law||s.phase!=='fight')return s.f.map((f,i)=>[i,0]);const out=new Map(s.f.map((f,i)=>[i,0]))
  const lost=i=>{let n=0;for(const c of s.f[i].chips)if((c.fell??-9)>s.time-(law.look(i)?.echo?.late||AGAIN.back))n++;return n}
  const one=(i,held)=>{const f=s.f[i],l=law.look(i);if(!f||!l?.again?.ready)return;out.set(i,max(out.get(i),held&&f.gather?1:lost(i)>=WORTH?.34:0))}
  for(const p of pads)if(s.f[p.body]&&(p.body!==me||mine))one(p.body,p.powers?.includes('again')||p.device==='keys')
  if(mine&&!pads.some(p=>p.body===me))one(me,true)
  return [...out]
}
const WORTH=8 // plates
// What the page says about it, in few words. null: nothing to say.
export function words(e,{me,mine,who=[]}){
  if(e.type!=='slow'&&e.type!=='hold'&&e.type!=='again')return null;const you=mine&&e.by===me,one=mine&&e.to===me,name=who[e.by]??'They'
  if(e.part==='rests')return you?[`${e.type==='again'?'Again':e.type==='slow'?'Slow':'Hold it'}: in ${Math.max(1,Math.ceil(e.left))} s`,1.2]:null
  if(e.part==='poor')return you?['Not enough light. Hold L2 or G to fill up',2]:null
  if(e.part==='nothing')return you?['Nothing there to stop',1.4]:null
  if(e.part==='years')return you?[`${Math.round(e.years/10)*10} years in one blow`,2]:null
  if(e.part==='push')return you?['All the seconds in one push',1.6]:one?[`${name} gave you all those seconds at once`,1.8]:null
  if(e.type==='slow')return e.part==='open'?you?['Slow. What they lose loads your next heavy blow',3]:[`${name} takes your seconds in there. Fly out of it, or dodge to break it with your light`,2.6]:e.part==='out'&&you?['You run on your own clock again',1.8]:null
  if(e.type==='hold')return e.part==='open'?one?['You are held. Dodge!',1]:you&&e.what!=='body'?['Stopped. Hold to keep, or press again to go on',2]:null:null
  if(echoNotes[e.part])return tellsEcho(e,{me,mine,who});const then=ago(e.long??AGAIN.back)
  return e.part==='wait'&&you?['Not now: there must be a second of your way behind you',1.8]:e.part==='there'?you?[e.plates?`${then}, and ${e.plates} plates are whole again`:`${then}. The one you were fights beside you`,2.6]:[`${name} went back ${then.replace(' ago','').toLowerCase()}. There are two of them now`,2.4]:null
}
// Notes for the ear, high to low when time goes slow and the other way when it comes back.
export const NOTES=Object.freeze({slow:{shows:[587,440,294],ends:[294,440],years:[196,147,110,73],push:[294,587,1175]},hold:{open:[784,392],ends:[392,784]},again:{back:[880,740,587,440,370,294],there:[587,880],...echoNotes}})
