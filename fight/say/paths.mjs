// One trajectory per saying, in the local seconds of the air it crosses.
import {Same as M} from '../same.mjs'
import {C,laws} from '../clash.mjs'
import {add,sub,unit,len,coupling} from './law.mjs'
const {min,max,sqrt,cos,sin,abs}=M
const up=[0,1,0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const gap=(a,b)=>len(sub(a,b))
export const side=d=>abs(d[1])<.99?unit([-d[2],0,d[0]]):[1,0,0]
export const still=verb=>verb==='hide'||verb==='hold'||verb==='grow'
export const gentle=verb=>verb==='mend'||verb==='hide'||verb==='carry'
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export const born=q=>smooth(q.age/.21)
export const forked=q=>q.fanned===undefined?1:smooth((q.age-q.fanned)/.15)
export const HOLD=1.35
export const remaining=seconds=>smooth(seconds/.28)
export const grip=q=>q.heldBy>=0?smooth(q.hold/.2):
  q.squeezed&&q.age<q.released+.18?q.squeezed*(1-smooth((q.age-q.released)/.18)):0

// radius is the spread the remaining energy could fill. Only the part
// already open can touch a body, a beam or a second word. The pen uses
// this exact same edge, right down to a quick release from a guard.
export function edge(q){
  let r=q.radius
  if(q.age<.21)r*=.095+.905*born(q)
  if(q.branch&&q.age<q.fanned+.15)r*=forked(q)
  if(r>.74&&(q.heldBy>=0||q.squeezed))r-=(r-.74)*grip(q)
  return r
}

// A chosen focus, or the last speaker when the hand is still. Only the
// part of the lean across this line changes the direction of the throw.
export function returnAim(q,u,people){
  const o=people[u.target],back=o&&!o.out&&!(o.within>=0)?o:people[q.by]
  const d=u.aim??unit(sub(back.x,q.x))
  const lean=u.move
  if(!lean||len(lean)<.16)return d
  const across=add(lean,d,-dot(d,lean))
  return unit(add(d,across,.83))
}

// Turn a passing word with the sideways component of a standing wind.
// Bending preserves its speed. The momentum spent turning it cannot
// exceed what the gust's light supplies, even on the last weak stroke.
export function gust(wind,q,dt){
  const axis=direction(wind),across=add(axis,q.dir,-dot(axis,q.dir))
  const k=len(across)*coupling(wind,q.power.body)
  if(k<1e-8||dt<=0)return null
  const momentum=q.mass*q.speed*laws.weight(q.speed)
  const cost=min(wind.energy*min(1,dt*.54),momentum*dt*5.2*C/k)
  if(cost<=0)return null
  const turn=laws.beam(cost)*k/momentum
  return {cost,dir:unit(add(q.dir,unit(across),turn))}
}

// A path can bend only so many radians in one step. Opposite directions
// need a plane of their own or a returning word would never turn around.
export function curve(d,to,limit){
  const n=unit(to),along=max(-1,min(1,dot(d,n)))
  if(along>=cos(limit))return n
  const across=along<-.99999?side(d):unit(add(n,d,-along))
  return unit(add(d.map(x=>x*cos(limit)),across,sin(limit)))
}
export function reach(q){
  const w=q.width*sqrt(q.energy/q.initial),v=q.form.verb,age=q.age
  const spread=v==='grow'?1+2.8*smooth(age/1.38):v==='hide'?1+1.12*smooth(age/.6):
    v==='hold'?1+.68*smooth(age/.56):q.form.root==='seed'?1+.57*smooth(age/1.2):1
  return w*spread
}
export function stride(q,dt){
  const n=q.speed*min(1,q.age/.21)*dt
  if(still(q.form.verb))return min(n,max(0,q.range-q.travel))
  return n
}
export function direction(q,f){
  const d=q.form.verb==='grow'?unit(sub(f.x,q.x)):q.dir
  if(q.form.root==='dark'||q.form.verb==='call')return d.map(x=>-x)
  if(q.form.root==='wind')return unit(add(d,up,.39))
  return d
}
// An expanding disturbance works over a larger face. A sound is a wave
// and falls off by the arena's own inverse square rule at the skin.
export function landsOn(q,f){
  const J=q.energy*coupling(q,'flesh')*q.power.share
  const far=gap(q.x,f.x)
  return q.form.root==='sound'?min(J,laws.boom(J,far)*12):J
}
