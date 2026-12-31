// A path on the surface of the existing column. No additional lights, ray
// slots or advancing counters. Every camera reads the same simulation time.
import {arc_budget} from './budget.mjs'
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=x=>{x=clamp(x);return x*x*(3-2*x)}
const wrap=x=>x-Math.floor(x)
export function branches(q,phone=false){
  const {a,b,w,k,time,tip,gap}=q
  const valid=[a,b,w,k,time,tip,gap].every(Number.isFinite)
  const length=b-a
  const faults=Number(!valid||a<0||!(b>a)||time<0||w<=0||k<=0)
    |Number(q.clash!==true||q.liveHold!==true||q.head!==false)<<1
    |Number(tip!==0||gap!==0||q.fine!==false)<<2
    |Number(q.calm!==false)<<3
  const detail=arc_budget(faults,phone===true?1:phone===false?2:0)
  if(!detail)return [0,0,0,0]
  const gain=ramp((length-2.4)/4.6)*ramp((w-.30)/.60)*ramp(k/.6)
  if(gain===0)return [0,0,0,0]
  // Repeat in texture coordinates. A very long broadcast never puts large
  // numbers into the fragment shader. The two periods meet after 40 s.
  const phase=time%40
  return [detail,wrap(phase*.375),wrap(phase*.175),gain]
}
