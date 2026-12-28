// What lets one person follow thirty: marks of light that stand in the city with the fighters. Nothing is laid over the picture.
//
//   a ring round everybody     how much coat is left. It breaks in three and beats when that one is about to fall
//   the colour of the ring     whose side they are on. Sparks wander between those who stand together
//   an open hand               sparks run from who asks to who is asked, with a loop where they are
//   beads round your own one   the nearest others, each in its direction. Closer is bigger. A thorn: that one is aiming at you
//   small figures overhead     the ways somebody knows. A second and a third stroke: finer. A new one rises out of them, big, and shrinks into place
//   rings round a body         climbing: somebody grew. Running out over the ground: somebody fell (from far away also a tall light)
//   the wide circle            how much of the city is left
//
// Rule: signs read and never change anything. In calm mode nothing beats, runs or shoots up.
import {OUT} from './ways.mjs'
import {wheel} from './far.mjs'
const {sin,cos,hypot,min,max,PI,ceil,abs,floor}=Math
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const clamp=x=>max(0,min(1,x)),ease=t=>{const a=clamp(t);return a*a*(3-2*a)},far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const HERE=3 // m before the lens the marks of a lock hang
export const IVORY=[1,.87,.55],WARN=[1.5,.22,.08]
export function inks(view){
  const line=(a,b,w,c,k=1)=>view.glow(a,b,w,9,c[0]*k,c[1]*k,c[2]*k,.8)
  const bead=(a,w,c,k=1)=>{view.glow(a,a,3.2*w,0,c[0]*k*.5,c[1]*k*.5,c[2]*k*.5);view.glow(a,a,w,8,c[0]*k*2,c[1]*k*2,c[2]*k*2,.7)}
  const curve=(where,n,w,c,k=1)=>{let a=where(0);for(let i=1;i<=n;i++){const b=where(i/n);view.glow(a,b,w,6,c[0]*k,c[1]*k,c[2]*k);a=b}}
  return {line,bead,curve}
}
// One small figure for every way, drawn in a square from -1 to 1: strokes of points.
const arc=(x,y,r,a,b,n=7)=>Array.from({length:n+1},(_,i)=>[x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n)])
export const FIGURES=Object.freeze({
  cut:[[[-.8,-.8],[-.1,.1],[.85,.8]]],
  ram:[[[-.9,.7],[.85,0],[-.9,-.7]],[[-.9,0],[.2,0]]],
  hold:[arc(0,0,.8,.7,5.6,10)],
  beam:[[[-1,0],[1,0]],arc(-.55,0,.42,0,6.29,8)],
  stone:[arc(0,-.15,.62,0,6.29,9),[[-.5,.85],[.5,.85]]],
  push:[arc(-.9,0,.6,-.9,.9,5),arc(-.9,0,1.15,-.8,.8,6),arc(-.9,0,1.7,-.7,.7,7)],
  step:[arc(-.65,-.5,.24,0,6.29,6),[[-.3,-.22],[.25,.2]],arc(.6,.5,.34,0,6.29,7)],
  well:[Array.from({length:15},(_,i)=>{const a=i*.75,r=.95*(1-i/16);return [r*cos(a),r*sin(a)]})]
})
// Two who stand together: sparks wander from one to the other. Never a line, and nothing close to a body: a line out of a hip looks like a blade.
export function thread({line},way,l,w,c,k,t=0,phone=false){
  const free=l-6;if(free<=0)return;const n=min(phone?7:14,max(1,floor(free/3.5)))
  for(let i=0;i<n;i++){const u=(3+free*((i+t*.6)%n)/n)/l,e=min(u+.4/l,1-3/l);line(way(u),way(e),w*1.3,c,k*(.5+.8*sin(PI*u)))}
}
// A hand held out, or two who strike the same one: a short run of sparks goes over there. The runners are as long as a finger, whatever the way.
export function asks({line},a,b,run,c,k){
  const l=far(a,b);if(l<7)return
  for(let i=0;i<7;i++){const s=l*run*.94-i*.9;if(s<3||s>l-1)continue;line(mix(a,b,s/l),mix(a,b,(s+.35)/l),.1*(1-i*.1),c,k*(1-i*.13))}
}
// Somebody learned something: two rings climb round the body and close above the head. Never a pole: a pole beside a hand looks like a blade.
export function rising({curve},at,u,w,c){
  const k=1-u,ring=(y,r)=>curve(q=>[at[0]+r*cos(q*6.283),at[1]+y,at[2]+r*sin(q*6.283)],18,w*k,c,1.5*k)
  ring(-1+3.6*ease(u),1.15-.6*ease(u));if(u>.15)ring(-1+3.6*ease(u-.15),1.15-.6*ease(u-.15))
}
// Somebody fell: a ring runs out over the ground. The tall light says so to those far away, and whoever is near does not see a stick.
export function fallen({line,curve},at,u,d,c){
  const k=1-ease(u),tall=clamp((d-45)/40)
  if(tall>0)line(at,plus(at,[0,60*k,0]),max(.16,d*.004)*k,c,1.1*k*tall)
  curve(q=>[at[0]+(3+10*ease(u))*cos(q*6.283),at[1],at[2]+(3+10*ease(u))*sin(q*6.283)],22,.16*k,c,1.3*k)
}
export function makeSigns({many=30,calm=false,phone=false}={}){
  const seen=Array.from({length:many},()=>({hue:null,left:1})),shows=[] // shows: things that last a moment
  const add=e=>{shows.push(e);if(shows.length>24)shows.shift()}
  return {hear(told){for(const e of told){
      if(e.type==='hand')add({kind:'hand',by:e.by,to:e.to,age:0,long:1.3})
      if(e.type==='grow')add({kind:'grow',by:e.by,way:e.way,level:e.level,age:0,long:1.7})
      if(e.type==='fall')add({kind:'fall',by:e.to,age:0,long:1.5})
      if(e.type==='pair'&&e.kind!=='given')add({kind:'pair',by:e.by,to:e.with,at:e.to,age:0,long:.7})}},
    get live(){return shows.length},
    // body(i): where the picture has somebody. follow: whom you stand by, or -1. hot: whose figures are shown.
    draw(view,g,cam,{body,follow=-1,time=0,dt=0,playing=false,lock=null,means=-1}){
      const {line,bead,curve}=inks(view),{s}=g,broadcast=s.grid.district&&!playing,{eye,r}=cam,up=[r[1]*cam.f[2]-r[2]*cam.f[1],r[2]*cam.f[0]-r[0]*cam.f[2],r[0]*cam.f[1]-r[1]*cam.f[0]]
      const beat=calm?1:.55+.45*sin(time*2*PI),t=calm?0:time
      const tilted=(at,R,a)=>[at[0]+(r[0]*cos(a)+up[0]*.42*sin(a)+cam.f[0]*.9*sin(a))*R,at[1]+(r[1]*cos(a)+up[1]*.42*sin(a)+cam.f[1]*.9*sin(a))*R,at[2]+(r[2]*cos(a)+up[2]*.42*sin(a)+cam.f[2]*.9*sin(a))*R]
      const figure=(at,way,size,c,k,level=1)=>{const put=([x,y])=>plus(plus(at,r,x*size),up,y*size);for(const l of FIGURES[way])for(let n=1;n<l.length;n++)line(put(l[n-1]),put(l[n]),size*.13,c,k)
        for(let n=1;n<level;n++)line(put([-.45,-1.1-.32*n]),put([.45,-1.1-.32*n]),size*.13,c,k)}
      for(const f of s.f){const i=f.i,o=seen[i],to=wheel(f.side);o.hue=o.hue?mix(o.hue,to,1-Math.exp(-dt*3)):to;if(f.out)continue
        const at=body(i),d=far(at,eye),me=i===follow,R=max(me?1.9:1.7,d*(cam.whole?.022:.017)),w=max(.045,d*.0009),n=d<70?18:d<170?12:8,left=clamp((g.left(i)-OUT)/(1-OUT)),low=left<.28;o.left+=(left-o.left)*(1-Math.exp(-dt*8))
        if(broadcast&&(!low||d>60))continue
        const c=low?WARN:o.hue,k=(low?.8+.9*beat:1.15)*(d>120?1.25:1),part=low?3:1,whole=2*PI*max(.05,o.left)
        for(let q=0;q<part;q++){const a0=PI/2-whole/2+(q+.08*(part>1))*whole/part,a1=a0+whole/part*(part>1?.72:1);curve(u=>tilted(at,R,a0+(a1-a0)*u),max(2,ceil(n*(a1-a0)/(2*PI))),w,c,k)}
        if(me)curve(u=>tilted(at,R*1.2,u*2*PI),24,w*.5,IVORY,playing?1.3:.8)}
      // The one your hands mean, while you fly: four short marks. Locked on them, the marks close in and stay,
      // and they hang right before the lens, so no wall and no body hides where that one is.
      const aim=lock??means;if(playing&&aim>=0&&s.f[aim]&&!s.f[aim].out){const x=body(aim),d=far(x,eye),on=lock===aim,near=on?min(1,HERE/d):1,at=mix(eye,x,near),R=max(2.5,d*.034)*(on?1:1.25)*near,w=max(.05,d*.0011)*(on?1.7:1)*near,long=on?.95:.3
        for(let n=0;n<4;n++){const a=PI/4+n*PI/2;curve(u=>{const b=a+(u-.5)*long;return plus(plus(at,r,R*cos(b)),up,R*sin(b))},on?6:3,w,IVORY,on?1.5:.8)}}
      // Threads between those who stand together.
      for(const team of g.bond.teams()){const live=team.filter(i=>!s.f[i].out);for(let n=1;n<live.length;n++)for(let m=0;m<n;m++){if(live.length>3&&m!==n-1)continue
        const a=body(live[m]),b=body(live[n]),l=far(a,b),c=wheel(s.f[live[n]].side),d=min(far(a,eye),far(b,eye)),w=max(.05,d*.0008),bow=min(6,l*.08),way=u=>{const p=mix(a,b,u);p[1]+=bow*sin(PI*u);return p}
        if(broadcast&&l>30)continue;thread({line},way,l,w,c,broadcast?.19:.75,t,phone);if(!broadcast&&!calm)for(let q=0;q<2;q++)bead(way((t*.45+q/2)%1),max(.16,w*2.4),c,.8)}}
      const me=follow>=0&&!s.f[follow]?.out?s.f[follow]:null
      if(me&&!broadcast){const at=body(follow),others=s.f.filter(f=>f!==me&&!f.out).map(f=>({f,d:far(body(f.i),at)})).sort((a,b)=>a.d-b.d).slice(0,phone?4:7)
        for(const {f,d} of others){if(d<9)continue;const p=body(f.i),v=[(p[0]-at[0])/d,(p[1]-at[1])/d,(p[2]-at[2])/d],q=plus(at,v,3),big=.09+.17*clamp(1-d/130),c=wheel(f.side),aims=f.target===follow&&f.side!==me.side
          bead(q,big,c,f.side===me.side?1.3:.85);if(aims)line(plus(q,v,.2),plus(q,v,.55+big*4),big*.5,WARN,1.5);if(f.side===me.side)curve(u=>plus(plus(q,r,big*2.1*cos(u*6.283)),up,big*2.1*sin(u*6.283)),8,.045,c,1.3);if(f.i===lock)curve(u=>plus(plus(q,r,big*2.9*cos(u*6.283)),up,big*2.9*sin(u*6.283)),8,.06,IVORY,1.4)}}
      // What they know, over the one you follow, the ones beside them and whoever they face.
      const near=s.f.filter(f=>!f.out).map(f=>({f,d:far(body(f.i),eye)})).filter(q=>q.d<75||q.f.i===follow).sort((a,b)=>(b.f.i===follow)-(a.f.i===follow)||a.d-b.d).slice(0,phone?2:4)
      if(!broadcast)for(const {f,d} of near){const ways=g.grow.ways(f.i),size=max(.2,d*.0075),at=plus(body(f.i),up,1.9+size*2.4),w=wheel(f.i)
        ways.forEach((way,n)=>figure(plus(at,r,(n-(ways.length-1)/2)*size*2.7),way,size,w,f.i===follow?1.25:.7,g.grow.knows(f.i,way)))
        const burn=g.grow.who[f.i].kindle;if(burn){const u=burn.age/.7;curve(q=>tilted(body(f.i),1.5+.5*u,q*2*PI*u),16,.07,IVORY,1.8);figure(plus(at,up,size*3),burn.way,size*(1+u),IVORY,.6+u)}}
      for(const e of shows){e.age+=dt;const u=e.age/e.long,at=body(e.by);if(u>=1||!at)continue
        if(e.kind==='hand'){const b=body(e.to),k=ease(u*2.2),p=mix(at,b,k*.94),c=wheel(s.f[e.by].side);asks({line},at,b,k,c,1.6*(1-u*.6));curve(q=>plus(plus(p,r,.7*cos(q*5+.6)),up,.7*sin(q*5+.6)),8,.09,c,1.6*(1-u*.6))}
        else if(e.kind==='grow'){const k=1-u,d=far(at,eye),big=1+1.1*ease(1-abs(u*2-1)),c=wheel(e.by);rising({curve},at,calm?.5:u,max(.07,d*.002),c);figure(plus(at,up,2.6+max(.3,d*.02)+.8*ease(u)),e.way,max(.34,d*.011)*big,IVORY,1.6*k,e.level)}
        else if(e.kind==='fall')fallen({line,curve},at,u,far(at,eye),wheel(e.by))
        else if(e.kind==='pair'&&e.to>=0){const b=body(e.to),c=wheel(s.f[e.by].side),k=1-u;for(const q of [at,b])if(e.at>=0)asks({line},q,body(e.at),1.6*u,c,1.8*k)}}
      for(let n=shows.length-1;n>=0;n--)if(shows[n].age>=shows[n].long)shows.splice(n,1)
      circle(view,g.ring(),eye,t,{line,curve})
    }}
}
// The edge of what is left of the city: a low band, and thin tall strokes that are only there where the eye is near.
export function circle(view,R,eye,t,{line,curve}){
  const c=[.95,.72,1.35],n=64;for(const y of [3.2,26])curve(u=>[R*cos(u*2*PI),y,R*sin(u*2*PI)],n,y<9?.32:.14,c,y<9?.8:.45)
  for(let k=0;k<n;k++){const a=k/n*2*PI,x=R*cos(a),z=R*sin(a),d=hypot(x-eye[0],z-eye[2]),near=clamp(1.25-d/220);if(near<=0)continue;const h=24+16*sin(a*5+t*.4);line([x,2,z],[x,h,z],.09+.1*near,c,.4*near)}
}
