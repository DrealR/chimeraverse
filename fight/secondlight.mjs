// What the seconds look like (loaded.mjs counts them, nothing is written back).
//
// In the hand  a small clock of light round the wrist, one mark for each second. The next mark grows while the second comes in. Past twelve a wider one begins.
// On the way   small lights run from everybody who is slow to the hand that slows them.
// In a wall    the years run out over it from the blow: rain has streaked it, it cracks, dust lies on it, moss sits where water stands. Then it falls or it stays that old.
// On somebody  no year touches them. The clock breaks open along the way they fly.
// Rule: silver is the colour of time, as in clocklight.mjs. The years take light away and add none, so the dark of the evening stays dark.
// Rule: somebody who stands before an old wall is not old, and whoever is free in their own Slow keeps their colour.
import {PASS,STAIN} from './loaded.mjs'
const {min,max,hypot,sin,cos,sqrt,floor,ceil,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=(a,or=[0,0,1])=>{const l=len(a);return l>1e-9?times(a,1/l):or},ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)},lerp=(a,b,k)=>add(a,sub(b,a),k)
const SILVER=[.92,1.08,1.34],PALE=[1.5,1.6,1.8],WHO=4
const VS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`
const FS=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D uPic,uDeep,uNoise;uniform vec2 uRes;uniform vec3 uF,uR,uU,uC;uniform vec4 uGo,uWho[4];uniform float uN,uUnit;out vec4 oC;
// uGo: how wide, how far the years have run out (0 to 1), how old the middle is (0 to 1), how much of the mark is left.
float away(vec2 px){float d=texture(uDeep,px).r;return d>=.9999999?1e6:uN/(1.-d);}
vec3 at(vec2 px){vec2 c=px*2.-1.;return (uF+uR*c.x+uU*c.y)*away(px)-uC;}
void main(){vec2 px=gl_FragCoord.xy/uRes,one=1./uRes;vec3 was=texture(uPic,px).rgb;oC=vec4(was,1.);float far=away(px);if(far>1e5)return;vec3 l=at(px);float d=length(l),R=uGo.x;if(d>=R)return;
 for(int i=0;i<4;i++){vec3 q=l-uWho[i].xyz;q.y*=.62;if(uWho[i].w>0.&&length(q)<1.7)return;} // nobody grows old here
 vec3 a=at(px+vec2(one.x,0.))-l,b=l-at(px-vec2(one.x,0.)),e=at(px+vec2(0.,one.y))-l,f=l-at(px-vec2(0.,one.y));vec3 n=normalize(cross(dot(a,a)<dot(b,b)?a:b,dot(e,e)<dot(f,f)?e:f));if(dot(n,l+uC)>0.)n=-n;vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
 float side=w.x+w.z;vec2 wall=w.x>w.z?l.zy:l.xy;
 float big=texture(uNoise,l.zy*.031).r*w.x+texture(uNoise,l.xz*.031).r*w.y+texture(uNoise,l.xy*.031).r*w.z,fine=texture(uNoise,l.zy*.19).g*w.x+texture(uNoise,l.xz*.19).g*w.y+texture(uNoise,l.xy*.19).g*w.z;
 float run=uGo.y*R*1.12,edge=run-d+(big-.5)*2.2,old=smoothstep(0.,1.6,edge)*pow(1.-d*d/(R*R),.6)*uGo.w,age=clamp(old*(.45+uGo.z*1.1),0.,1.);
 // rain: long dark streaks, straight down the wall
 float drip=texture(uNoise,vec2(wall.x*.23,wall.y*.012)).r,wet=smoothstep(.42,.70,drip+.18*(fine-.5))*side;
 // cracks: the line where two slow noises are equal, thinner the older it is not
 float m1=texture(uNoise,l.zy*.083+.11).r*w.x+texture(uNoise,l.xz*.083+.11).r*w.y+texture(uNoise,l.xy*.083+.11).r*w.z,c1=abs(m1-.5+.20*(fine-.5)),c2=abs(texture(uNoise,wall*.17+.37).r-.5+.12*(fine-.5)),wide=.006+.024*age+.0006*far,crack=max(1.-smoothstep(wide*.4,wide,c1),1.-smoothstep(wide*.3,wide*.8,c2))*smoothstep(.12,.45,age);
 float up=clamp(n.y,0.,1.),moss=smoothstep(.50,.72,fine*.6+big*.5+.22*up+.10*wet-.12*(1.-age))*smoothstep(.22,.75,age);
 float lum=dot(was,vec3(.27,.62,.11));vec3 col=mix(was,lum*vec3(1.03,.96,.84),.72*age);
 col*=1.-age*(.30+.34*wet*(1.-.3*drip)+.18*fine);
 float shade=lum*mix(1.,.42,smoothstep(.5,1.5,lum/uUnit));col=mix(col,shade*vec3(.44,.62,.24)*(.55+.75*fine),moss*.86); // moss gives no light, also not on a lit window

 col*=1.-.86*crack;
 float line=exp(-pow(edge/(.10+.0035*far),2.))+.35*exp(-max(edge,0.)*1.7)*step(0.,edge);line*=(1.-smoothstep(.72,1.,uGo.y))*uGo.w;
 oC=vec4(col+vec3(.80,.95,1.20)*line*uUnit*1.1,1.);}`
export function makeYears(gl){
  const p=gl.createProgram(),none=gl.createVertexArray();let u=null,dead=false;for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p)
  const ready=()=>{if(u)return true;if(!gl.getProgramParameter(p,gl.LINK_STATUS)){dead=true;console.error('No years here:',gl.getProgramInfoLog(p),gl.getAttachedShaders?.(p)?.map(s=>gl.getShaderInfoLog(s)).join('\n'));return false}
    u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return true}
  return {draw(b,list,unit,sheet){
    if(dead||!list.length||!ready())return;const {W,H}=b,q=sheet(b.pic,W,H),wx=len(b.r),wy=len(b.u),X=times(b.r,1/wx),Y=times(b.u,1/wy)
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.viewport(0,0,W,H);gl.enable(gl.SCISSOR_TEST)
    for(const s of list){const C=add(s.at,b.off),z=dot(C,b.f),R=s.r*1.02;let box=[0,0,W,H];if(z<-R)continue
      if(z>R*1.15){const m=1/z,cx=dot(C,X)*m/wx,cy=dot(C,Y)*m/wy,far=hypot(dot(C,X),dot(C,Y))*m,e=R/sqrt(max(1e-6,dot(C,C)-R*R))*(1+far*far)*1.15,x0=max(0,floor((cx-e/wx+1)/2*W)-3),x1=min(W,ceil((cx+e/wx+1)/2*W)+3),y0=max(0,floor((cy-e/wy+1)/2*H)-3),y1=min(H,ceil((cy+e/wy+1)/2*H)+3);if(x1<=x0||y1<=y0)continue;box=[x0,y0,x1-x0,y1-y0]}
      gl.scissor(...box);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,q.on);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,q.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,q.on);gl.useProgram(p);gl.uniform3fv(u.uF,b.f);gl.uniform3fv(u.uR,b.r);gl.uniform3fv(u.uU,b.u);gl.uniform3fv(u.uC,C);gl.uniform2f(u.uRes,W,H);gl.uniform1f(u.uN,b.near);gl.uniform1f(u.uUnit,unit);gl.uniform4f(u.uGo,s.r,s.run,s.old,s.show);gl.uniform4fv(u['uWho[0]'],s.who)
      ;[[0,q.t,'uPic'],[1,b.depth,'uDeep'],[2,b.noise,'uNoise']].forEach(([i,t,n])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[n],i)});gl.activeTexture(gl.TEXTURE0)
      gl.bindVertexArray(none);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
    gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,b.into);gl.enable(gl.BLEND)
  }}
}
/** The marks of a clock for S seconds: [{ring, turn, full}]. Twelve to a ring, the one that is coming in only as long as it is full. */
export const marks=S=>{const out=[];for(let i=0;i<min(36,S-1e-6);i++)out.push({ring:floor(i/12),turn:(i%12)/12*2*PI,full:min(1,S-i)});return out}
export function makeSecondLight({calm=false}={}){
  const seen=new Map(),bursts=[];let walls=[],dusty=0
  return {get walls(){return walls},clear(){seen.clear();bursts.length=0;walls=[]},
    hear(e){if(e.type==='slow'&&e.part==='push')bursts.push({at:[...e.at],way:e.way,S:e.count,to:e.to,age:0});if(bursts.length>6)bursts.shift()},
    // law: clocks. at: where body i is drawn. puff: the page's dust.
    draw(pen,{s,law,at,puppets,eye,unit,dt=0,time=0,puff=null}){
      const load=law.load;walls=[];if(!load)return
      const all=law.all()
      // The way of the seconds: from each one who is slow, to the hand.
      for(const p of law.places()){if(!(p.open>.2)||!(p.by>=0))continue;const hand=puppets[p.by]?.hand;if(!hand)continue
        for(const o of s.f){if(o.i===p.by||o.out||o.within>=0||(o.clock??1)>.9||p.kind==='hold'&&p.of!==o.i)continue;const from=at(o.i),off=sub(hand,from),L=len(off),n=calm?1:min(5,2+floor(L/12)),lift=min(7,L*.16)
          const way=k=>add(add(from,off,ease(k)),[0,1,0],sin(k*PI)*lift);for(let j=0;j<n;j++){const k=(time*(calm?.4:.85)+j/n+o.i*.37)%1,x=way(k),far=len(sub(x,eye)),b=Math.pow(sin(k*PI),.6);pen.glow(way(max(0,k-.07)),x,max(.10,far*.0042),5,...times(SILVER,1.1*b*unit));pen.glow(x,x,max(.12,far*.0045),0,...times(PALE,1.2*b*unit))}}}
      // The clock at the wrist.
      for(const f of s.f){const S=load.held(f.i),p=puppets[f.i],q=seen.get(f.i)??{S:0,pop:0,gone:0,had:0};seen.set(f.i,q);if(S<q.S-.4){q.gone=1;q.had=q.S}if(floor(S)>floor(q.S))q.pop=1;q.S=S;q.pop=max(0,q.pop-dt*3.4);q.gone=max(0,q.gone-dt*2.6)
        if(!p?.hand||f.out||f.within>=0)continue;const show=q.gone>0?q.had:S;if(show<.08)continue;const back=norm(sub(eye,p.hand)),far=len(sub(eye,p.hand)),x=add(p.hand,back,min(.6,far*.12)),X=norm(cross([0,1,0],back),[1,0,0]),Y=cross(back,X),size=max(.36,min(1.7,far*.052)),out=q.gone>0?1+2.4*(1-q.gone):1,k=q.gone>0?Math.pow(q.gone,2):1,turn=calm?0:time*.12
        // Strokes of soft light: a thin bright one in a wide dim one. The other kinds are made to go away close to the eye.
        for(const m of marks(show)){const a=turn+m.turn,d=add(times(X,sin(a)),Y,cos(a)),r=size*(1+.44*m.ring)*out,long=size*(m.turn===0?.36:.27)*(.25+.75*m.full),A=add(x,d,r),Z=add(x,d,r+long),on=m.full<1?.35+.6*m.full:1;pen.glow(A,Z,size*.115,0,...times(PALE,2.6*on*k*unit));pen.glow(A,Z,size*.30,0,...times(SILVER,.55*on*k*unit))}
        pen.glow(x,x,size*(.95+.5*min(1,show/12)+.5*q.pop),0,...times(SILVER,(.55+.7*min(1,show/14)+.6*q.pop)*k*unit))}
      // On somebody it breaks open along the way they fly.
      for(let j=bursts.length-1;j>=0;j--){const b=bursts[j];b.age+=dt;const u=b.age/.6;if(u>=1){bursts.splice(j,1);continue}const w=Math.pow((1-u),2),X=norm(cross(b.way,[0,1,0]),[1,0,0]),Y=cross(X,b.way),n=max(6,min(24,Math.round(b.S*2)))
        for(let i=0;i<n;i++){const a=i/n*2*PI+j,d=add(times(X,cos(a)),Y,sin(a)),r=.7+5*ease(u),z=(3+(i*7%5))*u*(2+b.S*.5),y=add(add(b.at,d,r),b.way,z);pen.glow(add(y,b.way,-(1.2+b.S*.22)*(1-u*.6)),y,.09,6,...times(PALE,1.3*w*unit))}
        if(u<.5)pen.shell?.(b.at,1+(6+b.S*.6)*ease(u*2),SILVER,.7*Math.pow((1-u*2),2))}
      // Walls.
      const old=load.walls();for(const w of old){const show=min(1,(STAIN-w.t)/5);if(!(show>0))continue;const C=w.at,near=s.f.filter(f=>!f.out&&!(f.within>=0)).map(f=>sub(at(f.i),C)).filter(d=>len(d)<w.R+2).sort((a,b)=>len(a)-len(b)).slice(0,WHO),who=new Float32Array(WHO*4);near.forEach((d,i)=>who.set([...d,1],i*4));walls.push({at:C,r:w.R*1.3,run:min(1,w.t/(PASS*.9)),old:min(1,w.S/12),show,who})
        // Dust comes off where the years arrive, on the side the blow came from.
        if(puff&&w.t<PASS){dusty+=dt*(calm?8:26);const X=norm(cross(w.way,[0,1,0]),[1,0,0]),Y=cross(X,w.way);while(dusty>=1){dusty--;const a=(w.t*37.7+dusty*13.1)%(2*PI),r=w.R*min(1,w.t/(PASS*.8)),d=add(times(X,cos(a)),Y,sin(a));puff(add(add(C,d,r),w.way,-1.7),add([d[0]*1.4,d[1]*1.2-1.4,d[2]*1.4],w.way,-1.8),.5,1.5,1.5,[.66,.62,.54],.22)}}}
      if(walls.length>4)walls=walls.slice(-4)
    }}
}
