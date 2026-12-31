// The body rules on the plated fighters, right after their own pose is made (harbor/paint.mjs) and before the eyes and the plates are fitted.
import {gather,FIRST,RULES} from './first.mjs'
import {trail,both,bodyOf} from './late.mjs'
import {known,hypot} from './behind.mjs'
import {strike,landing} from './blow.mjs'
import {notice,turnTo} from './notice.mjs'
import {step,glance} from './first.mjs'
const {min,max}=Math
/** a: the drawn body, b: its motion, f: the fighter shown, x: where. */
export function ownBody(a,b,f,x){
  if(!FIRST.on||!known(f)||RULES.upto<1)return
  const r=a.rig,plant=RULES.upto>1?bodyOf(f).push?.plant:null
  gather(a,b,f,x,plant)
  if(RULES.upto>2)late(a,b,f)
  let reach
  if(RULES.upto>3)reach=strike(r,f,b.t,x,{s:r.scale??1,stand:!!(a.pinL||a.pinR)||b.flight<.2,calm:a.glide?.calm?.5:1})
  const n=notice(f,x,b.t,b.yaw);if(n.chest||n.duck){const e=r.feet.map(q=>[q.ankle.x,q.ankle.y,q.ankle.z,q.toe.x-q.ankle.x,q.toe.y-q.ankle.y,q.toe.z-q.ankle.z]);if(turnTo(r,n,{s:r.scale??1,calm:a.glide?.calm?.5:1}))r.feet.forEach((q,i)=>step(q,e[i],q.thigh??1.023*(r.scale??1),q.shin??.989*(r.scale??1)))}
  const m=bodyOf(f);m.soles=r.feet.map(q=>[q.ankle.x-x[0],q.ankle.y-x[1]-.1,q.ankle.z-x[2]]);m.palms=r.arms.slice(0,2).map(q=>[q.hand.x-x[0],q.hand.y-x[1],q.hand.z-x[2]])
  if(reach!=null)return landing(f,b.t)?.u
}
function late(a,b,f){
  const m=a.glide,r=a.rig,busy=f.act?1:0,free=(1-min(1,1.4*(m?.draw??0)))*(1-min(1,b.brace))
  trail(r,f,b.t,{s:r.scale??1,stand:!!(a.pinL||a.pinR)||b.flight<.2,arms:free*(1-.75*busy),trunk:1-.5*busy,legs:max(0,min(1,(b.flight-.2)*2)),calm:m?.calm?.5:1,joined:both(r)})
}
/** Where they look: at whom they fight, first where they are about to go, and for a moment at a bang beside them. yaw: where the body faces. */
export function eyes(f,t,x,lookAt,yaw){
  const p=glance(f,t,x,lookAt),n=notice(f,x,t,yaw),k=Math.min(1,Math.abs(n.head)*3+Math.abs(n.up)*2);if(!(k>.02)||p!==lookAt)return p
  const far=lookAt?hypot(lookAt[0]-x[0],lookAt[1]-x[1],lookAt[2]-x[2]):24,q=lookAt??[x[0]+Math.sin(yaw)*24,x[1]+.6,x[2]+Math.cos(yaw)*24],a=yaw+n.head,c=Math.cos(n.up)*24,e=[x[0]+Math.sin(a)*c,x[1]+Math.sin(n.up)*24+1.3,x[2]+Math.cos(a)*c]
  return q.map((v,i)=>(x[i]+(v-x[i])/far*24)*(1-k)+e[i]*k)
}
