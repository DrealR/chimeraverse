// What your echo looks like (echo.mjs decides, nothing is written back).
//
// It is you as you stood then, made of silver light: a chest, limbs, a head and a blade, no plates and no face. So nobody takes it for a body who looks at it.
// Rule: it casts no light. A body throws its own light on the ground and on the walls and this one never does, and whoever knows that can always tell.
// Rule: the thread from it to you, and the marks that say how many seconds it still has, are only for whoever it belongs to.
// Rule: it comes and goes in a third of a second and never flickers. Calm: nothing in it moves but the way you went.
import {SLOTS} from './flesh/body.mjs'
import {marks} from './secondlight.mjs'
const {min,max,hypot,sin,cos,exp,round,PI}=Math,B=8
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=(a,or=[0,0,1])=>{const l=len(a);return l>1e-9?times(a,1/l):or}
const SILVER=[.92,1.08,1.34],PALE=[1.5,1.6,1.8],SWINGS=1
// From, to, and how broad: shoulders, a trunk, thighs and thin arms, so that it is a person at a glance and not a few lines. NECK: between the shoulders.
const NECK=-1,LIMBS=[['pelvis','neck',3],['shoulderA','shoulderB',2],['hipA','shoulderA',1.8],['hipB','shoulderB',1.8],['neck','head',1.5],['shoulderA','elbowA',1.3],['elbowA','wristA',1],['shoulderB','elbowB',1.3],['elbowB','wristB',1],['hipA','hipB',1.9],['hipA','kneeA',1.7],['kneeA','ankleA',1.25],['hipB','kneeB',1.7],['kneeB','ankleB',1.25]].map(([a,b,w])=>[...[a,b].map(n=>n==='neck'?NECK:SLOTS[n]*B),w])
export const COMES=.3,THREAD=40 // s it takes to come or go, and the most strokes in the thread
export function makeEchoLight({calm=false}={}){
  const seen=new Map(),rings=[]
  const one=(i,n)=>{let q=seen.get(i);if(!q||q.bones.length!==n){q={k:0,x:[0,0,0],bones:new Float32Array(n),hand:[0,0,0],tip:[0,0,0],hot:0};seen.set(i,q)}return q}
  function figure(pen,q,eye,unit){
    const x=q.x,far=len(sub(x,eye)),wide=max(.075,far*.0017),k=q.k*unit,A=SLOTS.shoulderA*B,Z=SLOTS.shoulderB*B,at=n=>n===NECK?add(x,[0,1,2].map(j=>(q.bones[A+j]+q.bones[Z+j])/2)):add(x,[q.bones[n],q.bones[n+1],q.bones[n+2]]),h=at(SLOTS.head*B)
    for(const [a,b,w] of LIMBS){const u=at(a),v=at(b);pen.glow(u,v,wide*w*2.6,0,...times(SILVER,.42*k));pen.glow(u,v,wide*w,5,...times(PALE,(w>1.6?.8:1.1)*k))}
    pen.glow(h,h,max(.62,wide*5.4),0,...times(SILVER,.9*k));pen.glow(h,h,max(.30,wide*2.9),0,...times(PALE,1.7*k))
    if(len(sub(q.tip,q.hand))>.3)pen.glow(add(x,q.hand),add(x,q.tip),wide*1.3,5,...times(PALE,(.55+1.5*q.hot)*k))
  }
  // From it to you, along the way you went. Thin, and a little fainter the nearer to you: it shows where to look.
  function thread(pen,law,i,from,to,k,eye,unit){let was=null;const n=min(THREAD,max(6,round((to-from)*7)));for(let j=0;j<=n;j++){const u=j/n,w=law.at(i,from+(to-from)*u);if(!w){was=null;continue}if(was&&len(sub(w.x,was))<60)pen.glow(was,w.x,max(.06,len(sub(w.x,eye))*.0022),5,...times(SILVER,k*(1-.4*u)*unit));was=w.x}}
  // One mark for each second it still has, round its head. It keeps its size on the screen, so you find your own from 200 m away.
  function count(pen,q,S,eye,unit,time){const c=add(q.x,[q.bones[SLOTS.head*B],q.bones[SLOTS.head*B+1]+.15,q.bones[SLOTS.head*B+2]]),back=norm(sub(eye,c)),far=len(sub(eye,c)),X=norm(cross([0,1,0],back),[1,0,0]),Y=cross(back,X),size=max(.62,min(9,far*.040)),turn=calm?0:time*.12
    for(const m of marks(min(12,S))){const a=turn+m.turn,d=add(times(X,sin(a)),Y,cos(a)),A=add(c,d,size),Z=add(c,d,size*(1+.34*m.full));pen.glow(A,Z,size*.10,0,...times(PALE,2.2*q.k*unit))}}
  return {clear(){seen.clear();rings.length=0},
    hear(e){if(e.type==='again'&&(e.part==='late'||e.part==='through')){rings.push({at:[...e.at],age:0,wide:e.part==='late'?2.2:3.4});if(rings.length>6)rings.shift()}},
    // stood(i,t,to): the page's own memory of how body i stood. open: how plainly its owner is shown the way now, 0 to 1.
    draw(pen,{i,own=false,open=0,s,law,q,n,stood,eye,unit=1,dt=0,time=0,step=1/120,lag=1}){
      const e=q.late,p=one(i,n);if(!e&&p.k<=0)return
      if(e){const r=stood(s.time-e.lag,p.bones);if(!r)return;p.hand=r.hand;p.tip=r.tip;p.x=add(e.x,e.v,-step*(1-lag));p.hot+=((e.is&SWINGS&&!e.hit?1:0)-p.hot)*(1-exp(-dt*12));p.k=min(1,p.k+dt/COMES)}else p.k=max(0,p.k-dt/COMES)
      if(p.k<=0)return;figure(pen,p,eye,unit)
      if(e&&own){thread(pen,law,i,s.time-e.lag,s.time,(.30+.7*open)*p.k,eye,unit);count(pen,p,law.look(i).echo.left,eye,unit,time)}
    },
    rings(pen,{unit=1,dt=0}){for(let j=rings.length-1;j>=0;j--){const r=rings[j];r.age+=dt;const u=r.age/.45;if(u>=1){rings.splice(j,1);continue}pen.shell?.(r.at,.8+r.wide*u*(2-u),SILVER,.55*Math.pow((1-u),2));pen.glow(r.at,r.at,1+r.wide*.4*u,0,...times(SILVER,.6*Math.pow((1-u),2)*unit))}}}
}
const COUNT=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten']
export const ago=S=>{const n=max(1,round(S));return `${COUNT[n]??n} second${n===1?'':'s'} ago`}
/** What the page says about an echo, in few words. null: nothing to say. */
export function tells(e,{me,mine,who=[]}){
  const you=mine&&e.by===me,one=mine&&e.to===me,name=who[e.by]??'They',other=who[e.to]??'They'
  if(e.part==='late')return you?[`Your echo, ${e.late} s behind you. Tap to go where it is`,2.8]:one?[`${name} left an echo. It casts no light on the ground`,2.6]:null
  if(e.part==='later')return you?[`${e.late} s behind you`,1.3]:null
  if(e.part==='home')return you?[e.left>=.5?`Your echo is back, with ${round(e.left)} s left`:'Your echo is back',1.6]:null
  if(e.part==='spent')return you?['Your echo has used up its seconds',1.6]:null
  if(e.part==='through')return one?['That was only an echo',1.6]:you?[`${other} went for your echo`,1.8]:null
  return null
}
export const NOTES=Object.freeze({late:[294,370,440],later:[262,330],home:[440,370,294],spent:[294,220],through:[1175,880]})
