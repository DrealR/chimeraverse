// The Games Keeper. The arena decides every contact. A just-finished swing can
// start and finish between two film frames, so remember its world point here.
import {flash} from './flash-check/laws.mjs'
import {wrist_phase} from './arc-rule/laws.mjs'
import {chain} from '../harbor/rush-motion.mjs'
const {hypot,min,max,abs,sqrt}=Math
const prints=new WeakMap(),starts=new WeakMap()
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const smooth=t=>t*t*(3-2*t)
const point=p=>[p.x,p.y,p.z]
const write=(p,v)=>{p.x=v[0];p.y=v[1];p.z=v[2]}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s]
const len=v=>hypot(v[0],v[1],v[2])
const sub=(a,b)=>add(a,b,-1)
const mix=(a,b,t)=>add(a,sub(b,a),t)
const unit=(v,f=[0,1,0])=>{const l=len(v);return l>.00001?[v[0]/l,v[1]/l,v[2]/l]:f}
export function receipt(s,e){
 if(!['hit','soak','clash','spring'].includes(e?.type)||!valid(e.at)||!Number.isFinite(e.tip)||e.tip<0||
    !Number.isInteger(e.by)||!Number.isInteger(e.to)||e.by===e.to||
    !s.f[e.by]||!s.f[e.to]||!Number.isFinite(s.time)||e.tick!==s.tick)return false
 const save=i=>{
   const who=s.f[i]
   prints.set(who,{time:s.time,kind:e.type,tick:e.tick,at:e.at.slice(),arm:starts.get(who)?.arm})
   starts.delete(who)
 }
 save(e.by)
 if(e.type==='clash')save(e.to)
 return true
}
function elbow(arm,target){
 const pole=sub(point(arm.joint),point(arm.base))
 write(arm.hand,target)
 chain(arm.base,arm.joint,arm.hand,arm.upper,arm.lower,...pole)
}
function place(b,h,d,grip,length){
 const p=add(h,d,grip)
 write(b.base,p);write(b.tip,add(p,d,length))
}
function nearest(beam,at){
 const p=point(beam.base),v=sub(point(beam.tip),p),q=sub(at,p)
 return len(sub(q,add([0,0,0],v,clamp(dot(q,v)/max(.000001,dot(v,v))))))
}
function choose(r,mark){
 const saved=mark.arm
 if(Number.isInteger(saved)&&r.beams[saved]?.lit&&(mark.act||nearest(r.beams[saved],mark.at)<.43))return saved
 let best=-1,low=Infinity
 for(let j=0;j<r.beams.length;j++){
   const b=r.beams[j]
   if(!b.lit)continue
   const edge=nearest(b,mark.at),n=unit(sub(point(b.tip),point(b.base)))
   const toward=unit(sub(mark.at,point(r.arms[j].hand)),n)
   const distance=edge+.48*(1-dot(n,toward))-(b.live?.17:0)-(j===saved?.22:0)
   if(distance<low){low=distance;best=j}
 }
 mark.arm=best
 return best
}

// For a chosen direction, slide the grip along the edge until both
// shoulders can reach it. Intersecting a line with each reach sphere gives
// a closed interval. Out-of-reach targets go through the ordinary clamp.
function lineFit(arms,at,axis,root,start,end,spread=0,sign=1){
 let lo=start,hi=end
 const dir=sign===1?axis:axis.map(x=>-x)
 for(let i=0;i<arms.length;i++){
   const arm=arms[i],shift=spread*(i?-1:1)
   const v=add(sub(at,point(arm.base)),axis,shift),long=dot(v,dir)
   const outer=arm.upper+arm.lower-.025
   const gap=outer*outer-dot(v,v)+long*long
   if(gap<0)return null
   const step=sqrt(gap)
   lo=max(lo,long-step);hi=min(hi,long+step)
   if(lo>hi)return null
 }
 const goal=add(at,dir,-clamp(dot(sub(at,root),dir),lo,hi))
 for(let i=0;i<arms.length;i++){
   const arm=arms[i],hand=add(goal,axis,spread*(i?-1:1))
   if(len(sub(hand,point(arm.base)))<abs(arm.upper-arm.lower)+.016)return null
 }
 return goal
}
function link(arms,at,root,axis,grip,span,spread=0,sign=1,old=null){
 const o=arms.length===1?point(arms[0].base):mix(point(arms[0].base),point(arms[1].base),.5)
 const towards=unit(sub(at,o),axis).map(v=>v*sign)
 const straight=unit(sub(at,root),axis).map(v=>v*sign)
 let best=null,cost=Infinity
 for(const n of [axis,straight,turn(axis,towards,4,.25),turn(axis,towards,4,.5),turn(axis,towards,4,.75),towards]){
    const p=lineFit(arms,at,n,root,grip+.026,grip+span-.034,spread,sign)
    if(!p)continue
    const v=sub(p,root),c=dot(v,v)+2.02*(1-dot(n,axis))
    if(c<cost){best={p,n};cost=c}
 }
 return old?.dir?fitArc(best,old,arms,at,root,axis,grip,span,spread,sign,o,towards,straight):best
}
// The Games Keeper. fitArc gets the current pose and the previous picture
// relative to these shoulders. The answer must still pass lineFit at the
// exact world point chosen by the referee. No change to combat or reach.
function fitArc(best,old,arms,at,root,axis,grip,span,spread,sign,o,towards,straight){
 const last=add(o,old.grip)
 const rank=(p,n)=>{
   const hand=sub(p,last),draw=sub(p,root)
   const d2=dot(hand,hand),arc=1-dot(n,old.dir)
   // An angle can look gentle while the whole fist jumps across the
   // chest. Price both extremes, relative to the moving shoulder.
   return d2+.14*dot(draw,draw)+2.10*arc+.25*(1-dot(n,axis))+
     1.25*max(0,d2-.48)+4.9*max(0,arc-.91)+6*max(0,arc-1.59)
 }
 let low=best?rank(best.p,best.n):Infinity
 // Try sliding the old hilt along its existing ray and seek the edge of
 // its reach cone. Split the arc only for actual, paid contacts.
 const test=n=>{
   const p=lineFit(arms,at,n,last,grip+.026,grip+span-.034,spread,sign)
   if(!p)return false
   const price=rank(p,n)
   if(price<low){low=price;best={p,n}}
   return true
 }
 const free=test(old.dir)
 if(low<.002)return best
 const source=best?.n??axis
 const line=unit(sub(at,last),towards).map(v=>v*sign)
 for(const end of [line,towards,source,straight]){
   if(dot(old.dir,end)>.9999)continue
   test(end)
   let lower=0,upper=1
   // A multi-grip ray can enter and leave its interval twice. Always
   // retain the original verified fit and sample interior directions.
   for(const t of [.25,.5,.75]){
     if(test(turn(old.dir,end,4,t)))upper=min(upper,t)
     else if(t<upper)lower=t
   }
   if(free)continue
   for(let i=0;i<3;i++){
     const t=(lower+upper)*.5
     if(test(turn(old.dir,end,4,t)))upper=t
     else lower=t
   }
 }
 return best
}
// An unjudged swing can finish its arc over multiple drawings. Limit the
// combined result of the free gesture and the anticipation pass only once.
function wind(r,j,kind,h,dt){
 const omega=24,rate=16
 if(kind===1){
   if(h.dir)restoreStaff(r,h,dt,1,omega,rate)
   return
 }
 const last=h.arms[j],arm=r.arms[j],b=r.beams[j]
 if(!last?.dir||!arm||!b?.lit)return
 const hand=point(arm.hand),shoulder=point(arm.base),offset=sub(hand,shoulder)
 const base=point(b.base),line=sub(point(b.tip),base),n=unit(line)
 if(dot(last.dir,n)>=Math.cos(min(Math.PI,omega*dt))&&len(sub(offset,last.grip))<=rate*dt)return
 elbow(arm,add(shoulder,catchUp(last.grip,offset,rate*dt,1)))
 place(b,point(arm.hand),turn(last.dir,n,omega*dt,1),len(sub(base,hand)),len(line))
}
// One mark belongs to the fighter, not to an individual emitter. If a
// pinned hand would whip back across the body, check the other lit blades.
// Reject alternatives that fail the very same reach and contact test.
function bestHand(r,preferred,mark,h){
 const at=mark.at
 let cost=Infinity,index=preferred
 for(let k=-1;k<r.beams.length;k++){
   if(k===preferred)continue
   const j=k===-1?preferred:k
   const a=r.arms[j],b=r.beams[j],old=h.arms[j]
   if(!old?.dir||!b?.lit||!a)continue
   const root=point(a.hand),base=point(b.base),v=sub(point(b.tip),base)
   const fit=link([a],at,root,unit(v),len(sub(base,root)),len(v),0,1,old)
   if(!fit)continue
   const delta=sub(sub(fit.p,point(a.base)),old.grip)
   const arc=1-dot(fit.n,old.dir),d=dot(delta,delta)
   const price=d+2.3*arc+max(0,d-.48)+4*max(0,arc-.91)+(k<0?0:.27)
   if(price<cost){cost=price;index=j}
   if(cost<.62)break
 }
 mark.arm=index
 return index
}
// The hand moves as little as possible. The elbow solver clamps its reach.
// All blade lengths and grip offsets come from the current authored pose.
function single(r,j,at,w,previous){
 const arm=r.arms[j],blade=r.beams[j],o=point(arm.base),h=point(arm.hand)
 const p=point(blade.base),v=sub(point(blade.tip),p),d=unit(v)
 const span=len(v),grip=len(sub(p,h)),toward=sub(at,h)
 const fit=link([arm],at,h,d,grip,span,0,1,previous)
 if(fit){
   elbow(arm,mix(h,fit.p,w))
   place(blade,point(arm.hand),turn(d,fit.n,4,w),grip,span)
   return
 }
 const goal=unit(toward,d)
 const old=unit(sub(h,o),[1,0,0])
 const reserve=clamp(len(toward),grip+span*.17,grip+span*.86)
 const proposed=add(at,goal,-reserve)
 const flex=arm.upper+arm.lower-.025
 const delta=sub(proposed,o)
 const reach=add(o,unit(delta,old),clamp(len(delta),abs(arm.upper-arm.lower)+.03,flex))
 elbow(arm,mix(h,reach,w))
 const hand=point(arm.hand),dir=unit(sub(at,hand),goal)
 place(blade,hand,unit(mix(d,dir,w),dir),grip,span)
}
// The two-handed staff keeps its two grips and both ends on one axis.
// The centre must remain reachable for both shoulders simultaneously.
function staff(r,j,at,w,old){
 const [a,b]=r.arms,ha=point(a.hand),hb=point(b.hand)
 const centre=mix(ha,hb,.5),axis=unit(sub(ha,hb)),spread=len(sub(ha,hb))*.5
 const edge=r.beams.map(s=>[len(sub(point(s.base),centre)),len(sub(point(s.tip),point(s.base)))])
 const sign=j?-1:1
 const [hilt,span]=edge[j]
 const fit=link([a,b],at,centre,axis,hilt,span,spread,sign,old)
 const dir=turn(axis,fit?.n??unit(sub(at,centre),axis).map(v=>v*sign),4,w)
 const aim=clamp(len(sub(at,centre)),hilt+span*.15,hilt+span*.88)
 let mid=mix(centre,fit?.p??add(at,dir,-sign*aim),w)
 for(let k=0;k<5;k++)for(const [arm,s] of [[a,1],[b,-1]]){
    const o=add(point(arm.base),dir,-s*spread),v=sub(mid,o),l=len(v)
    const v2=clamp(l,abs(arm.upper-arm.lower)+.013,arm.upper+arm.lower-.013)
    if(l!==v2)mid=add(o,unit(v),v2)
 }
 elbow(a,add(mid,dir,spread))
 elbow(b,add(mid,dir,-spread))
 const final=mix(point(a.hand),point(b.hand),.5),along=unit(sub(point(a.hand),point(b.hand)),dir)
 place(r.beams[0],final,along,...edge[0])
 place(r.beams[1],final,along.map(v=>-v),...edge[1])
}
function strike(f,r,kind,now,opponent){
 if(f.out||!r?.beams?.length)return
 const hit=prints.get(f),age=now-hit?.time
 let mark,w,paid=false
 if(hit&&age>=0&&age<=.052){
   // The body travels on after a blow. Never drag it back to a mark
   // after that mark has already appeared in a picture.
   if(hit.seen){
     if(hit.arm>=0){
       const b=r.beams[hit.arm]
       if(b?.lit&&flash(Math.ceil(age*1000),min(255,Math.ceil(nearest(b,hit.at)*1000))))b.live=true
     }
     return
   }
   hit.seen=true
   mark=hit
   w=1
   paid=true
 }else if(f.act?.kind==='strike'&&valid(opponent)&&valid(f.x)){
   // Wind up toward the chosen body. No contact or glow is awarded here.
   const act=f.act,q=clamp((act.age??0)/max(.04,act.ready||.2))
   w=.62*smooth(clamp((q-.12)/.84))
   if(!(w>.001)||len(sub(f.x,opponent))>7.4)return
   mark=starts.get(f)
   if(mark?.act!==act){mark={act};starts.set(f,mark)}
   mark.at=mix(f.x,opponent,.5)
 }else{
   if(hit)prints.delete(f)
   starts.delete(f)
   return
 }
 let j=choose(r,mark)
 if(j<0)return
 const h=history.get(f),dt=now-h?.time
 const phase=wrist_phase(Number.isFinite(dt)&&dt>0?min(255,Math.ceil(dt*1000)):0,+paid)
 if(phase===2&&kind>1)j=bestHand(r,j,mark,h)
 const old=phase===2?(kind===1?{grip:h.mid,dir:h.dir}:h.arms[j]):null
 if(kind===1)staff(r,j,mark.at,w,old)
 else single(r,j,mark.at,w,old)
 if(phase===1)wind(r,j,kind,h,dt)
 if(paid){
   const mm=Math.ceil(nearest(r.beams[j],mark.at)*1000)
   if(Number.isFinite(mm)&&flash(Math.ceil(age*1000),min(255,mm)))r.beams[j].live=true
 }
}

// Carry the prior wrist frame relative to the shoulder, never in world
// space. A dash can cover a street while the grip still travels a short arc.
// On the impact frame only the striking edge owns its exact receipt.
const history=new WeakMap()
function turn(a,b,maxTurn,blend){
 const cosine=clamp(dot(a,b),-1,1)
 if(cosine>.999997)return b
 const theta=Math.acos(cosine),q=min(maxTurn,theta*blend)
 const side=abs(a[0])<.75?[1,0,0]:[0,0,1]
 const pole=unit(sub(b,add([0,0,0],a,cosine)),unit(add(side,a,-dot(a,side))))
 return add(add([0,0,0],a,Math.cos(q)),pole,Math.sin(q))
}
function catchUp(prev,next,travel,blend){
 const gap=len(sub(next,prev))
 return gap<.000001?next:mix(prev,next,min(blend,travel/gap))
}
function restoreStaff(r,old,dt,alpha,omega,speed){
 const [a,b]=r.arms,ha=point(a.hand),hb=point(b.hand)
 const centre=mix(ha,hb,.5),axis=unit(sub(ha,hb)),spread=len(sub(ha,hb))*.5
 const joint=mix(point(a.base),point(b.base),.5)
 const along=turn(old.dir,axis,omega*dt,alpha)
 const offset=catchUp(old.mid,sub(centre,joint),speed*dt,alpha)
 let mid=add(joint,offset)
 const edges=r.beams.map(s=>[len(sub(point(s.base),centre)),len(sub(point(s.tip),point(s.base)))])
 for(let k=0;k<6;k++){
   let changed=false
   for(const [arm,s] of [[a,1],[b,-1]]){
      const o=add(point(arm.base),along,-s*spread),v=sub(mid,o),l=len(v)
      const distance=clamp(l,abs(arm.upper-arm.lower)+.02,arm.upper+arm.lower-.02)
      if(l!==distance){mid=add(o,unit(v),distance);changed=true}
   }
   if(!changed)break
 }
 elbow(a,add(mid,along,spread));elbow(b,add(mid,along,-spread))
 const final=mix(point(a.hand),point(b.hand),.5),dir=unit(sub(point(a.hand),point(b.hand)),along)
 place(r.beams[0],final,dir,...edges[0])
 place(r.beams[1],final,dir.map(v=>-v),...edges[1])
}
function remember(f,r,kind,now){
 let h=history.get(f)
 if(!h){h={time:-1,arms:[]};history.set(f,h)}
 h.time=now
 if(kind===1){
    const [a,b]=r.arms
    h.dir=unit(sub(point(a.hand),point(b.hand)))
    h.mid=sub(mix(point(a.hand),point(b.hand),.5),mix(point(a.base),point(b.base),.5))
 }else{
   for(let j=0;j<r.arms.length;j++){
     const a=r.arms[j],b=r.beams[j],old=h.arms[j]??={}
     old.grip=sub(point(a.hand),point(a.base))
     if(b)old.dir=unit(sub(point(b.tip),point(b.base)))
   }
 }
}
export function finishBlade(f,r,kind,now,opponent,reach){
 if(f.out||!r?.beams?.length){history.delete(f);return}
 const h=history.get(f),dt=h?now-h.time:0
 const counted=Number.isFinite(reach)&&reach>=-.05&&reach<=.05
 if(!counted&&h&&dt>=0&&dt<.18){
   const swing=f.act?.kind==='strike'
   const alpha=1-Math.exp(-(swing?38:22)*dt),omega=swing?21:13,rate=swing?14:9
   if(kind===1&&h.dir)restoreStaff(r,h,dt,alpha,omega,rate)
   else for(let j=0;j<r.arms.length;j++){
      const old=h.arms[j]
      if(!old)continue
      const a=r.arms[j],b=r.beams[j],p=point(a.base),hand=point(a.hand)
      const want=catchUp(old.grip,sub(hand,p),rate*dt,alpha)
      elbow(a,add(p,want))
      if(!b||!old.dir)continue
      const base=point(b.base),line=sub(point(b.tip),base),grip=len(sub(base,hand))
      place(b,point(a.hand),turn(old.dir,unit(line),omega*dt,alpha),grip,len(line))
   }
 }
 const age=now-prints.get(f)?.time
 if(!counted||(age>=0&&age<=.052))strike(f,r,kind,now,opponent)
 remember(f,r,kind,now)
}
