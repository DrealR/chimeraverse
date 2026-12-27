// What a well looks like, and where you look when you put one. The page's side: it reads the fight (f.star, s.wells) and never writes to it.
//  held   a clear ring where it will be, as wide as what it will catch. A line down to the ground says how high it hangs. Your own light runs
//         from your hand into it, and threads show the way the others will fall. Space already bends a little.
//  open   the dark, and the light of what lies behind coming round it in one ring. What falls in goes round in a disc and gets hot.
//  end    the disc lets go.
// Rule: every size and every way comes from well.law.mjs. Mass: how many motes the disc has, and how warm they are.
import {G,WELL,softOf,ringOf,darkOf,heartOf,openAt,gAt,pullAt,swirl,onRay,firstWall} from './well.law.mjs'
const {min,max,hypot,exp,sin,cos,sqrt,abs,PI,floor}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},sides=d=>{const e=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0]));return [e,cross(d,e)]}
export const WARM=Object.freeze([1.5,1.16,.74]),HOT=Object.freeze([2.1,1.85,1.5]) // dust in the sun, and dust that has fallen far
export const SHAKES=3000 // m/s² that would shake the lens as hard as a blow. The heaviest there is comes to less than half of it

// Where the others will go: from where they are, with the speed they have, for `time` seconds.
export function fallOf(w,x,v,time=1,n=16){const dt=time/n,out=[[...x]],R=softOf(w.m??1);let p=[...x],u=[...v];for(let i=0;i<n;i++){const was=len(sub(p,w.at));for(let k=0;k<3;k++){const a=pullAt([w],p,1);u=add(u,a,dt/3);p=add(p,u,dt/3)}const l=len(sub(p,w.at));if(l<R&&l>was)break;out.push(p);if(l<2)break}return out}
// How a well is handed to the last pass: as wide as its ring of light from here, and how much of that is dark.
export const lensOf=(m,D,k=1)=>({size:ringOf(m,max(8,D))*k,dark:clamp(darkOf(m)/ringOf(m,max(8,D)),.02,.6)})

export function makeWellShow({calm=false,phone=false,r=()=>.5,tint=()=>[1,1,1],palm=()=>null,reach=()=>{},solid=()=>false,feel=()=>{},hear=()=>{},say=()=>{},most=calm?46:phone?80:170}={}){
  const motes=[];let sight=null,felt=0,due=0,told=0,shown=new Map()
  const look=(eye,f)=>{sight=[[...eye],[...f]]}
  // The small dot in the picture, if the hand has the camera: that is where everything of yours goes. Without it the middle of the picture,
  // seen from your own chest, at the distance it hangs now.
  const gaze=(f,dot=null)=>{if(dot)return dot;if(!sight)return undefined;const d=sub(onRay(sight[0],sight[1],f.x,f.star?.far??60),f.x);return len(d)>1e-6?unit(d):undefined}
  // Smoke, sparks and drops have no weight in the fight. Here they fall like everything else.
  function pulls(list,wells,time,dt,k=1){if(wells.length)for(const p of list){const a=pullAt(wells,p.x,time);for(let q=0;q<3;q++)p.v[q]+=a[q]*dt*k}}

  function lenses(s,eye){
    const out=[];for(const w of s.wells){const t=s.time-w.born,g=min(1,t*3)*min(1,(w.life-t)*7),q=lensOf(w.m??1,len(sub(w.at,eye)));out.push({at:w.at,size:max(.1,q.size*g),dark:q.dark,a:1.1*g,g:0,lean:(w.m??1)*openAt(w,t)*(calm?.5:1),axis:w.axis??[0,1,0]})}
    for(const f of s.f)if(f.star){const q=lensOf(f.star.m,len(sub(f.star.at,eye)),.55*smooth(0,.4,f.star.age));out.push({at:f.star.at,size:max(.1,q.size),dark:.02,a:.12,g:0,lean:.10*f.star.m*smooth(0,.4,f.star.age)*(calm?.5:1)})}
    return out
  }
  function circle(view,at,a,b,R,w,c,{kind=9,o=.9,n=56,gap=0,turn=0}={}){let was=null;for(let i=0;i<=n;i++){const t=i/n*2*PI+turn,p=add(add(at,a,cos(t)*R),b,sin(t)*R);if(was&&!(gap&&i%gap===0))view.glow(was,p,w,kind,...c,o);was=p}}
  function held(view,s,f,x,eye,time,me){
    const q=f.star,hue=tint(f.i),R=softOf(q.m),D=max(1,len(sub(q.at,eye))),v=unit(sub(q.at,eye)),[a,b]=sides(v),k=smooth(0,.18,q.age),thin=max(.05,D*.0016),inside=me&&me!==f&&len(sub(me.x,q.at))<R*1.6,c=hue.map(v=>v*(inside?1.9:1.25)+.12)
    circle(view,q.at,a,b,R*(.6+.4*k),thin,c,{o:.92*k,gap:14,turn:calm?0:time*.35})
    {const [e,g]=sides([0,1,0]);circle(view,q.at,e,g,R*k,thin*.6,c.map(v=>v*.7),{o:.5*k,n:40})} // the same one lying flat: which way is down
    // How heavy: one more small ring inside for every weight it has.
    for(let n=1;n<=floor(q.m+.02);n++)circle(view,q.at,a,b,R*(.10+.07*n),thin*.8,c,{o:.8*k,n:30})
    {const down=firstWall(q.at,[0,-1,0],solid,150),y=min(q.at[1],down),foot=add(q.at,[0,-1,0],max(0,y-.4)),[e,g]=[[1,0,0],[0,0,1]];if(y>R*.5){view.glow(add(q.at,[0,-1,0],R),foot,thin*.45,9,...c.map(v=>v*.6),.34*k);circle(view,foot,e,g,2.4,thin*.7,c,{o:.6*k,n:22})}}
    // Your light goes into it, from your hand.
    const hand=palm(f.i)??x,way=sub(q.at,hand),L=len(way),n=phone?7:12;for(let i=0;i<n;i++){const t=((i+.5)/n+(calm?0:time*.9))%1,p=add(hand,way,t),z=.10+.0022*len(sub(p,eye));view.glow(p,add(p,unit(way),-min(4,L*.05)),z,7,...hue.map(v=>v*1.7*sin(PI*t)*k))}
    reach(f.i,q.at,.12)
    // What will fall, and which way.
    const w={at:q.at,m:q.m,born:-9,life:99},list=[];for(const o of s.f)if(o!==f&&!o.out)list.push([o.x,o.v,1]);for(const p of s.slabs??[])list.push([p.at,p.v,.7]);for(const t of s.things??[])if(t.at&&list.length<9)list.push([t.at,[0,0,0],.7])
    const L_=s.loose;for(let i=0,e=0;i<L_.n&&e<(phone?6:12);i+=max(1,floor(L_.n/14))){const j=i*3,p=[L_.x[j],L_.x[j+1],L_.x[j+2]];if(len(sub(p,q.at))<70){list.push([p,[L_.v[j],L_.v[j+1],L_.v[j+2]],.5]);e++}}
    for(const [p,u,bright] of list){if(gAt(q.m,len(sub(p,q.at)))<14)continue;const path=fallOf(w,p,u,.9);for(let i=1;i<path.length;i+=2){const e=1-i/path.length,z=max(.05,len(sub(path[i],eye))*.0014);view.glow(path[i-1],path[i],z,9,...mix(c,WARM,.4),.75*bright*e*k)}}
  }

  // The disc: motes that fall by the same law, and three bands of their light.
  function disc(view,s,w,i,dt,eye){
    const m=w.m??1,t=s.time-w.born,g=openAt(w,t),a=softOf(m),axis=w.axis??[0,1,0],[e,f]=sides(axis),hue=tint(w.by),mine=motes.filter(p=>p.w===w).length,want=most/max(1,s.wells.length)*g
    if(t<w.life-.2)for(let n=mine;n<want&&n<mine+(calm?2:9);n++){const q=r()*2*PI,R=a*(.55+1.9*sqrt(r())),out=add(add(add([0,0,0],e,cos(q)*R),f,sin(q)*R),axis,(r()-.5)*R*.16);motes.push({w,x:add(w.at,out),v:swirl(w,out).map(v=>v*(.82+.2*r())),age:0,life:.8+1.5*r(),size:.05+.10*r()*r()})}
    // The disc itself: each strand goes round as fast as the law says for its place, so the inner ones overtake the outer ones. The side that comes toward you is brighter (Doppler).
    const M=phone?7:calm?9:15,N=phone?7:10,mid=a*.62;for(let n=0;n<M;n++){const u=(n+.5)/M,z0=(n*.618)%1,R=a*(.20+1.05*u*u+.05*z0),turn=(calm?.25:1)*sqrt(gAt(m,R)/R)*t+n*2.4,long=1.5+1.1*z0,hot=smooth(mid*1.5,mid*.3,R),c=mix(mix(WARM,hue.map(v=>v*1.35),.6),HOT,hot);let was=null
      for(let k=0;k<=N;k++){const q=turn-long*(1-k/N),r_=R*(1+.10*(1-k/N)),p=add(add(add(w.at,e,cos(q)*r_),f,sin(q)*r_),axis,sin(q*2+n)*a*.02);if(was){const go=unit(sub(p,was)),near=1.5+.5*dot(go,unit(sub(eye,p))),z=max(a*(.010+.016*z0),len(sub(p,eye))*.0011);view.glow(was,p,z,5,...c.map(v=>v*g*near*(k/N)*(.35+.65*hot)*.8))}was=p}}
  }
  function tick(s,dt){
    for(let i=motes.length-1;i>=0;i--){const p=motes[i],w=p.w,on=s.wells.includes(w);p.age+=dt;if(p.age>p.life||on&&len(sub(p.x,w.at))<darkOf(w.m??1)){motes[i]=motes.at(-1);motes.pop();continue}
      if(on){const n=max(1,Math.ceil(dt*120)),h=dt/n;for(let k=0;k<n;k++){p.v=add(p.v,pullAt([w],p.x,s.time),h).map(v=>v*exp(-.5*h));p.x=add(p.x,p.v,h)}}else{if(!p.free){p.free=true;p.life=p.age+.5+.5*r()}p.x=add(p.x,p.v,dt)}}
  }
  function draw(view,{s,at=i=>s.f[i].x,eye=[0,0,0],time=0,dt=0,me=-1}){
    tick(s,dt);const you=s.f[me];s.wells.forEach((w,i)=>disc(view,s,w,i,dt,eye))
    for(const p of motes){const m=p.w.m??1,q=len(sub(p.x,p.w.at)),hot=smooth(softOf(m)*1.1,softOf(m)*.2,q),k=smooth(0,.12,p.age)*(1-smooth(p.life*.7,p.life,p.age)),c=mix(mix(WARM,tint(p.w.by).map(v=>v*1.4),.25),HOT,hot),z=max(p.size,len(sub(p.x,eye))*.0011);view.glow(p.x,add(p.x,p.v,-.032),z,7,...c.map(v=>v*k*(.55+.75*hot)))}
    for(const f of s.f)if(f.star)held(view,s,f,at(f.i),eye,time,you)
    // What it does to you: the lens and your hands shake as hard as you are pulled.
    if(you&&s.wells.length){const g=len(pullAt(s.wells,you.x,s.time));felt=g;due-=dt;if(!calm&&g>40){feel(min(.42,g/SHAKES));if(due<=0){due=.12;hear({type:'well-pull',at:you.x,by:me,pull:g})}}}else felt=0
  }
  function hears(e,me){if(e.type==='well-held'&&e.by===me&&told<3){told++;say(told===1?'Look where you want it. Let go to open it.':told===2?'Hold it longer and it gets heavier.':'Forward sends it farther, back brings it nearer.')}}
  return {look,gaze,pulls,lenses,draw,hears,motes,get felt(){return felt}}
}
