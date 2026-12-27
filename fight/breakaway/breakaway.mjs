// One physical grip, one escape clock. A first press survives a few missed
// samples. Long pauses and an open hand cannot bank progress for another grab.
import {energyOf,velocity} from '../clash.mjs'
const away=(a,b)=>a.map((x,i)=>x-b[i])
const len=a=>Math.hypot(...a)
const offset=(v,n,j)=>v.map((x,i)=>x+j*n[i])
const norm=(v,d=len(v))=>d<1e-6?[1,0,0]:v.map(x=>x/d)
export const effort=.32,empty=.55,grace=.78
export function breakGrip(s,held,holder,letGo,say,from=-1){
  const h=holder?.hold
  if(!h||h.to!==held.i||h.piece||holder.side===held.side||held.out||held.within>=0||s.phase!=='fight'||!s.holds.includes(h))return false
  // The separation impulse is paired. Do not erase their flight or pay for a
  // speed change they cannot afford. Empty hands can still open the joint.
  const d=away(held.x,holder.x),n=norm([d[0],d[1]+Math.min(1,.23*len(d)),d[2]])
  const relative=away(held.v,holder.v).reduce((a,b,i)=>a+b*n[i],0)
  const intend=Math.max(0,Math.min(46,28-relative))/(1/held.mass+1/holder.mass)
  const old=energyOf(held)+energyOf(holder)
  const bill=j=>energyOf({mass:held.mass,p:offset(held.p,n,j)})+energyOf({mass:holder.mass,p:offset(holder.p,n,-j)})-old
  const budget=Math.max(0,Math.min(held.charge,1.6e5))
  let lo=0,hi=intend
  if(bill(hi)<=budget)lo=hi
  else if(budget>0)for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(bill(mid)<=budget)lo=mid;else hi=mid}
  const diff=bill(lo),paid=Math.max(0,diff)
  letGo(h,from>=0?'rescued':'escaped')
  held.p=offset(held.p,n,lo);holder.p=offset(holder.p,n,-lo)
  held.v=velocity(held);holder.v=velocity(holder)
  held.charge=Math.max(0,held.charge-paid);s.total.paid+=paid
  if(diff<0)s.total.heat-=diff
  holder.handWait=Math.max(holder.handWait,grace)
  held.breakUntil=s.time+grace;held.braced=Math.max(held.braced??0,s.time+.25)
  if(held.fist){
    held.fist.proof=Math.max(held.fist.proof??0,s.time+.24)
    held.fist.reel=0;held.fist.taken=0
  }
  say('breakout',held.x,{by:held.i,to:holder.i,grip:true,from,paid:paid>0,energy:paid})
  return true
}
export function struggle(s,u,dt,letGo,say){
  if(!s.holds.length||s.phase!=='fight')return
  for(let i=s.holds.length-1;i>=0;i--){
    const h=s.holds[i],victim=s.f[h.to],holder=s.f[h.by]
    if(!victim||h.piece||holder?.hold!==h||holder.side===victim.side||victim.out||!s.flown?.[victim.i])continue
    const w=u[victim.i],down=w?.jobs?.out||w?.jobs?.dodge||w?.guard&&!(victim.sea?.wet>.5)
    if(!down&&!h.escape)continue
    const cost=victim.charge>50000?effort:empty
    h.escape=Math.max(0,(h.escape??0)+Math.min(1/30,dt)*(down?1/cost:-2))
    if(h.escape>=1-1e-7)breakGrip(s,victim,holder,letGo,say)
  }
}
// Only recent witnessed aggression warrants a rescue. Someone standing nearby
// or a player simply selecting a target cannot cause a twin to attack.
export function protect(s,f,q,t,dt,solid){
  t.cover=Math.max(0,(t.cover??0)-dt)
  if(t.stage!==2||t.wait>=0||t.cover>0||t.J<250000||s.phase!=='fight'||f.out||f.within>=0||q.ask)return null
  const by=f.heldBy.find(i=>s.f[i]?.hold?.to===f.i&&s.f[i].side!==f.side)
  const target=by??(q.hitFor>0?q.hitBy:-1),r=s.f[target]
  if(!r||r===f||r.side===f.side||r.out||r.within>=0||len(away(r.x,f.x))>18||len(away(r.x,t.x))>25)return null
  if(!clearLine(t.x,r.x,solid))return null
  return r
}
export function clearLine(a,b,solid){
  const delta=away(b,a),steps=Math.min(36,Math.ceil(len(delta)/.8))
  for(let i=1;i<steps;i++)if(solid(offset(a,delta,i/steps)))return false
  return true
}
// Four existing banks. At split, the two adjacent banks travel with the two
// twins. Keep the bank in hand playable. Both gone locks that bank until split.
export function bank(current,step,count,twins,seat,body){
  const next=(n,d)=>((n+d)%count+count)%count
  if(!twins?.gift||!twins.round||count<3){seat.link=null;return {index:next(current,step)}}
  if(!seat.link||seat.link.body!==body||seat.link.round!==twins.round)
    seat.link={body,round:twins.round,right:next(current,1),left:next(current,-1)}
  const lost=twins.fallen??0,link=seat.link
  if(lost===3)return {index:current,locked:true}
  if(!step)return {index:current}
  let index=next(current,step)
  const closed=lost===1?link.right:lost===2?link.left:-1
  if(index===closed)return {index:next(index,step),skipped:true}
  return {index}
}
