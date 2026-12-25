// What you see of a push and its answer: dust and small stones drawn in while the legs load, a ring that runs out over the street, and the dust that stays.
//
// Rule: nothing here decides anything. How full the legs are, how hard the ground was hit and where the ring is come from the fight (liftoff.mjs).
// Rule: calmer means fewer and slower, and a picture that stands still. Nothing here lights up the whole screen.
// Mass: how many stones, how much dust, how long it hangs there.
// ROCK: the mark of a piece that is drawn as it stands. A cube without a mark is a block of the city, and the city's own skin draws those.
import {paints,CELL,X,Z} from './city.mjs'
import {ringAt} from './liftoff.law.mjs'
const {hypot,min,max,sin,cos,PI,floor,sqrt}=Math,TAU=2*PI,FEET=2.2,ROCK=4,DUST=[.72,.66,.58],LASTS=1.1
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],frac=x=>x-floor(x),ease=(a,b,x)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
// Small stones on their way to the feet, from the middle between them: [x,y,z,size,turn]. They creep in, and the fuller the legs the higher they float.
export function stones(load,t,n=22){
  const out=[];if(!(load>0))return out
  for(let k=0;k<n;k++){const u=frac(t*(.55+.5*frac(k*.37))+k*.618),a=k*2.399963+u*.9*load,r=(1-u)*(1.6+3.2*frac(k*.754))+.7,up=.08+load*load*(.35+1.5*frac(k*.291))*u,show=min(1,load*3)*min(1,u*6)*min(1,(1-u)*5);if(show>.02)out.push([cos(a)*r,up,sin(a)*r,(.13+.26*frac(k*.913))*show,t*(1+3*frac(k*.17))+k])}
  return out
}
// Whoever comes down looks no further ahead than the floor. The window through a wall (play.mjs) looks a quarter of a second ahead of the lens, and in a fast fall that was the inside of the street: it opened under everybody's feet.
export function ahead(on,x,solid){
  if(!(on[1]<0))return on;let y=x[1]-FEET;const least=y+on[1];for(;y>least;y-=.5)if(solid([x[0],y-.05,x[2]])){const top=(floor((y-.05)/CELL)+1)*CELL;return [on[0],min(0,max(on[1],top+2.5-(x[1]-FEET))),on[2]]}
  return on
}
// The floor before the lens is not a wall either: whoever loads on it, or has just come down on it hard, gets no window through it. In a crater there is one, just wide enough for the body. null: as it was.
export const planted=(s,i)=>{const S=s?.climb,E=S?.lands?.[i],age=E?s.time-E.at:-1;return S?.legs?.[i]?.on?0:age>=0&&age<1.8&&E.k>.35?E.from-(s.f[i].x[1]-FEET)>.8?.36:0:null}
// The eye is left behind for a moment when the body goes, and catches up with it. The body is never late, only the look at it.
const FAR=4.2,STAYS=.3,COMES=5.5 // metres it is left behind at most; s; how fast it comes after
export function makeLate({calm=false}={}){
  let was=null,far=[0,0,0],o=[0,0,0]
  function behind(s,i,H,dt){
    const S=s?.climb,m=S?.legs?.[i],d=was?H.map((v,k)=>v-was[k]):[0,0,0],age=m&&m.till>s.time&&S.mode?.[i]==='air'?m.lasts-(m.till-s.time):99;was=[...H]
    if(calm||!m||hypot(...d)>12){far=[0,0,0];o=[0,0,0];return H}
    if(age<STAYS){far=far.map((v,k)=>v-d[k]);const l=hypot(...far);if(l>1e-6)o=far.map(v=>v/l*FAR*(1-Math.exp(-l/FAR)))}else{far=[0,0,0];const k=Math.exp(-COMES*max(0,dt));o=o.map(v=>v*k)}
    return hypot(...o)<.01?H:add(H,o)
  }
  return {behind}
}
export function makeAnswer({calm=false,few=1}={}){
  const cracks=[],seen=new WeakMap(),owes=new Map(),half=calm?.5:1,close=(x,eye)=>1/(1+hypot(x[0]-eye[0],x[1]-eye[1],x[2]-eye[2])/45)
  let eye_=[0,0,0]
  // out: puffs, sparks and the shaking, as free.mjs has them.
  function hear(e,s,out,play=()=>{}){
    if(e.type!=='quake')return e.type==='rocks'
    const k=min(1.4,e.p/28000),off=e.way==='off',at=e.at,n=max(3,(off?13:10)*k*few*half),near=close(at,eye_)
    for(let i=0;i<n;i++){const a=i/n*TAU+out.any(.4)[0],o=[cos(a),0,sin(a)];out.puff(add(at,o,1+1.8*k),[o[0]*(off?2.5:7)*k,(off?2.2+3.5*frac(i*.618):1.2+1.6*frac(i*.618))*k,o[2]*(off?2.5:7)*k],1.3+k,(off?3.4:3.2)*k+1,(1.9+1.5*frac(i*.37))*(calm?.8:1),DUST,off?.4:.34)} // the dust that stays
    for(let i=0;i<(calm?8:30)*k*few;i++){const a=i*2.4,w=7+14*k*frac(i*.618);out.spark(add(at,[cos(a),.2,sin(a)]),[cos(a)*w,5+15*k*frac(i*.37),sin(a)*w],.5+.6*frac(i*.29),.07,DUST.map(v=>v*.9),.5,24)}
    if(k>.6&&!calm)out.flash?.(add(at,[0,.6,0]),150*k,[1.5,1.15,.75],.16)
    if(!calm)out.feel?.((off?.42:.6)*k*near,(off?.5:.75)*k*near)
    cracks.push({at,born:s.time,k,hole:!off&&e.blocks>0,n:7+floor(4*k)});if(cracks.length>8)cracks.shift()
    if(k>.5)play({type:'crash',mat:e.mat,energy:2.4e6*k,blocks:6+e.blocks*3,speed:40+60*k,by:e.by,at},s);if(e.blocks>3)play({type:'crumble',mat:e.mat,blocks:e.blocks*4,by:e.by,at},s)
    return true
  }
  function draw(view,s,at,eye,dt,out,play=()=>{}){
    eye_=eye;const S=s.climb;if(!S?.legs)return
    for(const f of s.f){const m=S.legs[f.i],x=at(f.i),load=m.on?S.load[f.i]:0,near=close(x,eye),due=(what,every)=>{const key=what+f.i,t=(owes.get(key)??0)+dt;if(t<every){owes.set(key,t);return false}owes.set(key,min(every,t-every));return true}
      if(load>0){ // everything small on the street comes to the feet
        const o=[x[0],x[1]-FEET,x[2]];if(near<.12)continue
        for(const [a,b,c,size,turn] of stones(load,s.time*(calm?.5:1),few<1||calm?14:38)){const q=[sin(turn)*.6,cos(turn*.7)*.5,sin(turn*.4)*.5,.4],l=hypot(...q);view.cube(o[0]+a,o[1]+b,o[2]+c,size,...q.map(v=>v/l),floor(turn)%2?paints.stone:paints.pier,0,90,ROCK)}
        if(due('in',calm?.1:.025)){const a=out.any(1),l=hypot(a[0],a[2])||1,w=[a[0]/l,0,a[2]/l],r=3+2.5*load;out.puff(add(add(o,w,r),[0,.25,0]),[-w[0]*r*1.9,.3+1.6*load,-w[2]*r*1.9],.42,.9+.5*load,.4,DUST,.2+.2*load)}
        const pull=calm?0:load*load;if(pull>.05)for(let k=0;k<(few<1?8:18);k++){const u=frac(s.time*(1.1+frac(k*.41))+k*.618),a=k*2.399963,r=(1-u)*(3+3*frac(k*.27))+.8,l=.35+.9*pull*(1-u),w=[cos(a),0,sin(a)],b=.5*pull*min(1,u*5)*min(1,(1-u)*4);view.glow(add(add(o,w,r),[0,.12+.5*pull*u,0]),add(add(o,w,r+l),[0,.1,0]),.035,4,...DUST.map(v=>v*b))} // the air goes in with them
        if(!calm)out.feel?.(0,(.03+.13*load*load)*near)
        if(!seen.get(m)){seen.set(m,true);play({type:'tremor',mat:6,radius:8,energy:4e5,by:f.i,at:o},s)}
      }else{seen.delete(m)
        const age=m.lasts-(m.till-s.time);if(S.mode[f.i]==='air'&&m.till>s.time&&age<.32&&due('up',calm?.05:.022))out.puff(add(x,[0,-2.4,0]),add(out.any(1.5),m.way,m.speed*.16),.8,4.2,.8,DUST,.3*(1-age/.32)) // the body pulls it along
      }
    }
    for(const q of S.rings){const step=calm?6:3.4,n=floor(q.r/step),was=owes.get(q)??0;if(n<=was)continue;owes.set(q,n);const k=ringAt(q.r)*q.k*2.2;if(k<.05)continue
      const m=(6+n)*few*half;for(let i=0;i<m;i++){const a=(i+n*.5)/m*TAU,w=[cos(a),0,sin(a)];out.puff(add(add(q.at,w,q.r),[0,.25,0]),[w[0]*9,1.4+2*k,w[2]*9],.5+.5*k,2.6,.65,DUST,min(.4,.14+.3*k))}}
    for(const q of owes.keys())if(typeof q==='object'&&!S.rings.includes(q))owes.delete(q)
    while(cracks.length&&(s.time-cracks[0].born>LASTS||s.time<cracks[0].born))cracks.shift()
    const floor_=p=>!s.grid?.get||!!s.grid.get(floor(p[0]/CELL+X/2),floor((p[1]-.4)/CELL),floor(p[2]/CELL+Z/2)) // a crack is in a floor. Where the floor is gone, or cut open so that you can see into a crater, there is none
    for(const c of cracks){const t=s.time-c.born,k=1-t/LASTS,grow=ease(-.02,.07,t),y=[0,.07,0];for(let i=0;i<c.n;i++){let a=i/c.n*TAU+.6*sin(i*7.3+c.at[0]),p=add(c.at,y);for(let j=0;j<3;j++){a+=.55*sin(i*3.1+j*5.7);const l=(.8+1.5*c.k)*(1-.2*j)*grow,to=[p[0]+cos(a)*l,p[1],p[2]+sin(a)*l];if(floor_(p.map((v,q)=>(v+to[q])/2))&&!(c.hole&&(to[0]-c.at[0])*(eye[0]-c.at[0])+(to[2]-c.at[2])*(eye[2]-c.at[2])>0))view.glow(p,to,.055*(1-.27*j),4,.9*k*k,.5*k*k,.24*k*k);p=to}}}
    for(const q of S.rings){const k=ringAt(q.r)*q.k;if(k<.03)continue;const n=28,p=i=>[q.at[0]+cos(i/n*TAU)*q.r,q.at[1]+.12,q.at[2]+sin(i/n*TAU)*q.r];for(let i=0;i<n;i++)view.glow(p(i),p(i+1),.10+.1*k,4,...DUST.map(v=>v*.5*sqrt(k)))}
  }
  return {hear,draw}
}
