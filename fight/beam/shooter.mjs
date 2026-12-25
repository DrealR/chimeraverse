// A pretend player who aims with a real stick, to measure how a beam goes. Only for the tests here.
//
// The eyes are .18 s late, the thumb trembles, and the stick is the game's own: its curve, its camera, its clock. What this player wants is one thing:
// to bring the dot on the glass onto somebody, and to press the blast when it seems to be there. Everything after that is the game's.
import {arena,STEP,FULL} from '../arena.mjs'
import {worlds,heart,lens,opening} from '../voyage.mjs'
import {near as townOf} from '../skyline.mjs'
import {makeReins} from '../reins.mjs'
import {REST_TILT,turn} from '../freelook.mjs'
import {nothingBroken} from '../planet/breaker.mjs'
export const {hypot,min,max,abs,exp,log,sin,cos,tan,acos,atan2,asin,PI,floor,sqrt}=Math
export const len=a=>hypot(...a),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=len(a);return a.map(v=>v/l)}
export const angle=(a,b)=>atan2(len([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]),dot(a,b))*180/PI
export {worlds,FULL,STEP}
export const C=1200,FRAME=2*STEP,ASPECT=1.6,HOME=worlds[0],K=1/(2*HOME.R)
export const dice=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
// The world as it is drawn lies lower to the side, because it is round (layers.gate.mjs). What the eye sees of a place that the fight has at p:
export const shown=(eye,p,k=K)=>[p[0],p[1]-k*(Math.pow((p[0]-eye[0]),2)+Math.pow((p[2]-eye[2]),2)),p[2]]
export function game({minds=[false,false],seed=5,home=0}={}){
  const a=arena({seed,endless:{broken:nothingBroken(worlds.length),worlds,heart:heart.at},climb:{home,worlds},minds,pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,city:townOf(worlds[home].key,worlds[home].seed).grid}),s=a.s
  s.climb&&(s.climb.atoms[0]=s.climb.atoms[1]=12);for(const i of [0,1])a.climb().fly(i,true);for(let i=0;i<900&&s.phase!=='fight';i++)a.step([{},{}]);const log=[]
  return {a,s,log,step(u){a.step(u);for(const e of s.events)log.push({...e,t:s.time});return s}}
}
export const has=(g,t,f=()=>true)=>g.log.filter(e=>e.type===t&&f(e)),still=Object.freeze({move:[0,0,0]})
// A body goes where we say, at the speed that says so.
export function put(g,i,x,v=[0,0,0]){const f=g.s.f[i],b=dot(v,v)/(C*C);f.x=[...x];f.v=[...v];f.p=v.map(q=>q*f.mass/sqrt(1-b));f.down=0;f.act=null}
const QUIET=()=>({drag:[0,0],turn:[0,0],zoom:1,face:false,size:[1280,720]}),EYES={asks:false,fingers:0,take:QUIET}
const curve=(s,k)=>{const far=min(1,abs(s));return Math.sign(s)*(.3*far+.7*Math.pow(far,3))*k},inverse=(r,k)=>{let a=0,b=1;const w=min(abs(r),k);for(let i=0;i<20;i++){const m=(a+b)/2;if(curve(m,k)<w)a=m;else b=m}return Math.sign(r)*(a+b)/2}
export const ACROSS=2.6*1.35,UP=1.8*1.2 // rad/s: the stick all the way, before the hold at the edge makes it faster (pad.mjs)
// The page: the game's own camera on a stick, and which way the hands of this body are told to go. `rule` is the page's own rule for that.
export function page({g,i=0,rule,yaw=0,tilt=REST_TILT,lock=false,calm=false}){
  const reins=makeReins({calm,touch:false,store:null,page:null});let shot={x:g.s.f[i].x,yaw,tilt,dist:10,wide:.12,lean:0,side:0},now=null
  const solid=p=>p[1]<0||!!g.s.grid.get(floor(p[0]/2+72),floor(p[1]/2),floor(p[2]/2+72))
  const others=()=>g.s.f.filter(q=>q.i!==i&&!q.out).map(q=>({i:q.i,x:q.x,v:q.v,friend:false}))
  if(lock)reins.ask('lock')
  return {reins,solid,others,get now(){return now},
    picture(dt,look=[0,0]){
      const f=g.s.f[i];shot=reins.step(dt,{look:EYES,keys:new Set,pad:{x:0,y:0},rise:0,boost:false,stick:{look},inside:true,mine:true,trip:false,hero:{x:f.x,v:f.v,face:f.face},thrown:false,busy:false,foes:others(),target:1-i,solid,low:.4,aspect:ASPECT,shot,idle:0})??shot
      const q=lens(shot),{ty}=opening(shot.wide,ASPECT),arm=reins.state,up=arm.lock?0:max(-.8,min(.8,tan(turn(shot.tilt,arm.tilt-REST_TILT))/ty)),u=[q.r[1]*q.f[2]-q.r[2]*q.f[1],q.r[2]*q.f[0]-q.r[0]*q.f[2],q.r[0]*q.f[1]-q.r[1]*q.f[0]]
      now={eye:q.eye,f:q.f,r:q.r,ty,up,d:unit(add(q.f,u,up*ty)),lock:reins.lock,arm};rule.sees?.(now,{i,x:f.x,v:f.v,dt,others:others(),s:g.s});return now
    },
    hands(out){const f=g.s.f[i];return rule.hands({out,f,now,reins,others:others(),solid,s:g.s,i})}
  }
}
// How the game before this block told the hands where to go (play.mjs, hands): the middle of the picture, 90 m out, while nobody is marked.
export const OLD={hands({out,f,now,reins,others}){if(f.target<0&&out.along===undefined)out.along=unit(sub(add(now.eye,now.f,90),f.x));return Object.assign(out,reins.mean(f.x,others))}}
// The player. Knows where the dot is, sees late, and knows how fast its own thumb turned the view.
export function player({r,late=11,tremble=.05,skill=4.5,sees=()=>null}){
  const seen=[],turned=[0,0],noise=[0,0],slow=[0,0];let bias=[(r()-.5)*.005,(r()-.5)*.005],rate=[0,0],calm=0
  return {step(dt,now,where){
      const t=unit(sub(where,now.eye)),b=[atan2(t[0],-t[2]),asin(max(-1,min(1,t[1])))],d=now.d,l=[atan2(d[0],-d[2]),asin(d[1])];seen.push({b,l});if(seen.length>late+1)seen.shift()
      const o=seen[0],p=seen[Math.min(5,seen.length-1)],span=max(1,Math.min(5,seen.length-1))*dt
      for(const k of [0,1]){const w=(k?p.b[1]-o.b[1]:turn(o.b[0],p.b[0]))/span;rate[k]+=((seen.length>late?w:0)-rate[k])*(1-exp(-dt*9))}
      const guess=[0,1].map(k=>o.b[k]+rate[k]*(seen.length-1)*dt),err=[turn(l[0],guess[0])+bias[0],guess[1]-l[1]+bias[1]] // where it must be by now
      const out=[0,1].map(k=>{noise[k]+=((r()-.5)*2-noise[k])*(1-exp(-dt*50));const top=k?UP:ACROSS,want=max(-top,min(top,err[k]*skill+rate[k]))/(k?1:max(.2,cos(l[1]))),s=inverse(want,top);return max(-1,min(1,s+noise[k]*(tremble+.05*abs(s))*2))})
      calm=hypot(...err)<max(.010,.9/len(sub(where,now.eye)))?calm+dt:0
      return {look:[curve(out[0],ACROSS),curve(out[1],UP)],ready:calm>.1,err:hypot(...err)*180/PI}
    }}
}
// One shot. kind: still, walks or flies. marked: a fight is on, so the fight itself means the other one. Gives back what came of it.
export function shot({n,kind,marked,D,rule,self='still',press='quick'}){
  const r=dice(n*7919+11),g=game({seed:n%97+1}),s=g.s,a0=.9*PI*r()-.45*PI+PI // off the town, over open water
  const out=[sin(a0),0,-cos(a0)],side=[-out[2],0,out[0]],own=self==='still'?0:self==='fast'?900:150+100*r(),home=add([0,40+60*r()+D*D/40000,0],out,190) // from far off you only see each other over the round of the sea when you are up high
  const lift=(r()-.4)*min(D*.5,400),at0=add(home,out,sqrt(max(1,D*D-lift*lift)));at0[1]=max(12+D*D/40000,home[1]+lift)
  const v=kind==='still'?0:kind==='walks'?4+3*r():min(300,D*.6)*(.5+.5*r()),dirv=unit(add(add(side,out,(r()-.5)*.8),[0,1,0],kind==='flies'?(r()-.5)*.5:0)),V=dirv.map(q=>q*v*(r()<.5?1:-1)),U=side.map(q=>q*own)
  const from=marked?'fight':'calm',c=a0+(r()<.5?1:-1)*(.35+.7*r());let T=0;if(at0[1]+V[1]*9<8+D*D/40000)V[1]=abs(V[1]);const spot=()=>add(at0,V,T),mine=()=>add(home,U,T)
  put(g,0,mine(),U);put(g,1,spot(),V);s.f[0].charge=FULL;const p=page({g,rule,yaw:c}),who=player({r});p.picture(FRAME)
  let fired=-1,left=-1,off=null,near=1e9,look=[0,0],lookAt=null;const S=g.a.climb().state.S
  for(let k=0;k<60*9;k++){
    const w=who.step(FRAME,p.now,shown(p.now.eye,s.f[1].x));look=w.look;if(fired<0&&(w.ready||k>60*4))fired=k
    for(let q=0;q<2;q++){
      S.mood=from;s.f[0].target=marked?1:-1;put(g,0,mine(),U);put(g,1,spot(),V);s.f[1].charge=1e6
      const n0=s.beams.length;g.step([p.hands({move:[0,0,0],power:k===fired&&q===0?'beam':null,pouring:press==='pour'&&fired>=0}),still]);T+=STEP
      const b=s.beams.find(b=>b.by===0&&!b.piece);if(b&&left<0){left=k;off=angle(b.dir,p.now.d);lookAt=angle(sub(shown(p.now.eye,s.f[1].x),p.now.eye),p.now.d)}
      for(const b of s.beams)if(b.by===0&&!b.done)near=min(near,len(sub(add(b.from,b.dir,b.head),s.f[1].x)))
      if(has(g,'burn',e=>e.by===0).length)return {n,kind,marked,D,hit:true,off,lookAt,wait:fired/60,near}
    }
    if(left>=0&&!s.beams.some(b=>b.by===0&&!b.done)&&k>left+2)break
    p.picture(FRAME,look)
  }
  return {n,kind,marked,D,hit:false,off,lookAt,wait:fired/60,near:+near.toFixed(1),never:left<0}
}
export const RANGE=[20,3000],KINDS=['still','walks','flies']
export const card=n=>{const r=dice(n*104729+3);return {n,kind:KINDS[n%3],marked:(floor(n/3)&1)===1,D:RANGE[0]*Math.pow((RANGE[1]/RANGE[0]),r())}}
