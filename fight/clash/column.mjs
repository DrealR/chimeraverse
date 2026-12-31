// Takeover already supplies sqrt(watts / 6 MW) for each side, including
// shared fronts and the dying tail. Never size a side from its opponent.
// One ray slot for the white heart, moving coat and threads together.
const {min,max,exp}=Math
export const radius=w=>.12+.43*(1-exp(-.61*max(0,w)))
export function section(w,hit,gap=Infinity){
 const size=min(2.65,1.28*w),left=hit?0:gap
 const near=left>=0&&left<2.6*size
 return {kind:'full',clash:true,fine:!!hit,w:size,tip:near?min(size,.85*radius(w)):0,
   gap:near?left:0,open:size>0?min(1,.23/size):1,head:false}
}
// The same column from plain bars, when the round lights are full: one
// width from the hand to the plate, and round at both ends. A capsule's
// cap must also clear each hand, so an end is laid as three short cones.
export function strips(pen,a,b,v,long,beam,hue,k){
 const {w,open}=beam,r=min(beam.r??1.6*w,long*.24)
 const along=s=>a.map((x,i)=>x+v[i]*s)
 const start=r,end=long-r
 const cuts=.13*r<.01?[[0,.5*r],[long*.5,r],[long,.12*r]]
   :[[0,min(open*w,.4*r)],[.13*r,.5*r],[.5*r,.87*r],[start,r],[end,r],[long-.5*r,.87*r],[long-.13*r,.5*r],[long,.12*r]]
 function coat(scale,colour){
   for(let j=1;j<cuts.length;j++){
     const [s,one]=cuts[j-1],[t,two]=cuts[j]
     if(t-s<.01)continue
     const wider=max(one,two),ratio=min(one,two)/wider
     const p=along(s),q=t===long?b:along(t)
     pen.glow(...(one>two?[q,p]:[p,q]),wider*scale,8-(1-max(.02,ratio))*.5,...colour,k)
   }
 }
 if(r>.03)pen.glow(along(start),along(end),1.45*r,0,...hue.map(x=>x*.20*k))
 coat(.84,hue.map(x=>x*1.07))
 coat(.27,hue.map(x=>.47*x+.91))
}

// Both colors of a moving front approach one breastplate. The center of
// the collision envelope is lower. Waiting until impact to add the joint
// offset makes the light jump from the belt to the chest in one tick.
export function leadIn(t,r,from){
 if(r.phase!=='run'||t.fixed||!(t.id>=0)||!t.end||!from)return null
 const gap=Math.hypot(...t.end.map((v,i)=>v-t.at[i]))
 if(!(gap<8))return null
 return {gap,goal:{id:t.id,from:[...from],at:[...t.end]}}
}
export function mouth(l,pen){
 const end=l.points[1],goal=l.goal
 if(!goal||!pen.fineFront||!pen.plate)return end
 const p=pen.plate(goal.id,goal.from)
 if(!p?.every(Number.isFinite))return end
 const u=max(0,min(1,1-l.gap/8)),k=u*u*(3-2*u)
 return end.map((x,i)=>x+(p[i]-goal.at[i])*k)
}
