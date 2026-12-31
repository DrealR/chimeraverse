// The original pair sets the axis. Helpers add light along that axis, never a new position.
import {HARD,PRESS,bodyGets} from './struggle.law.mjs'
const {min,max,hypot,sqrt}=Math
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const add=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t]
export const length=a=>hypot(...a)
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function unit(a){const l=length(a);return l?a.map(x=>x/l):[0,1,0]}
export const speed=200,window=.12
export const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function limit(from,to,dt){
  const d=sub(to,from),gap=length(d)
  return gap<=speed*dt?to:add(from,d,speed*dt/gap)
}
// Translation of the original axis at the bead, excluding the change in lead itself.
// An absent founder no longer tows the meeting along with their flight.
// Whoever comes back, or steps through space, has not carried anything: the light travels to the new line by itself.
export function carried(F,s,dt){
  const a=F.pair.map((id,k)=>s.f[id].seam?.fight===F?[...s.f[id].x]:F.last?.[k]??[...s.f[id].x])
  const prior=F.last;F.last=a
  if(!prior)return [0,0,0]
  const [d,e]=a.map((x,k)=>{const m=sub(x,prior[k]);return length(m)>speed*dt?[0,0,0]:m}),r=F.run
  const k=.5+.5*F.lead
  return add(d,sub(e,d),r?k+(r.lost-k)*ease(r.age/r.duration):k)
}
export function follow(from,to,drift,dt){
  const carried=add(from,drift,1)
  const relative=limit(carried,to,dt)
  const absolute=limit(from,relative,dt)
  return length(sub(absolute,carried))<=speed*dt+1e-9?absolute:relative
}
// A cubic begins with the actual velocity and ends at the live hand.
export function approach(r,t,end,dt){
  const u=min(1,r.age/r.duration)
  const from=t.from??r.from,velocity=t.velocity??r.velocity
  const want=add(add(from,velocity,r.duration*u*Math.pow((1-u),2)),sub(end,from),ease(u))
  // Reserve enough of this step to arrive on time, even at the edge of the speed cone.
  // Reserve a tick for a changing time scale at the limit of travel.
  const step=limit(t.at,want,dt),left=max(0,r.duration-r.age-(t.fixed?dt:0))
  if(length(sub(step,end))<=left*speed)return step
  const direct=limit(end,t.at,left)
  return limit(t.at,direct,dt)
}
export function helpers(F,hands,dt){
  const list=F.helpers
  for(const h of hands){
    if(F.pair.includes(h.id))continue
    const w=list[h.id]??={weight:0,side:h.side}
    w.weight=min(1,w.weight+dt/.25)
    h.weight=ease(w.weight)
  }
  for(const id in list){
    const w=list[id]
    if(hands.some(h=>h.id===+id))continue
    w.weight=max(0,w.weight-dt/.25)
    if(!w.weight){delete list[id];continue}
    hands.push({id:+id,side:w.side,weight:ease(w.weight),push:0,charge:0,cue:0,leaving:true})
  }
  return hands
}
export function recover(F,f,l){
  const m=F.hands[l.id]
  if(F.saved||F.run.age>window||!m)return false
  const down=f.push>=HARD,pour=!!f.pours,press=down&&!m.down||pour&&!m.pour
  m.down=down;m.pour=pour
  if(!press||l.cue<.75||!(f.charge>.02*PRESS))return false
  F.saved=true
  return true
}
// Fix the old bang's impulse ONCE. Applying the square root to every slice would multiply it.
export function budget(t,f,shock,side,direction){
  const mass=f.mass,J=bodyGets(shock,side,side,mass)*t.share,v0=dot(f.v,direction)
  Object.assign(t,{mass,J,v0,direction,total:mass*(sqrt(v0*v0+2*J/mass)-v0),impulse:0,hurt:0,chips:0})
}
