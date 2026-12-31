// The Games Keeper. A shot can hold the actual exchange for a moment
// after the attack has ended, even when the pilot already has a new plan.
// Camera-only memory. No control data or random draws feed back into play.
import {subject} from './contact-shot.mjs'
import {bodyOf} from '../../say/crossing.mjs'
import {linger} from './hold-check/laws.mjs'
const recent=new WeakMap()
export function rememberPair(s,e){
 if(!['hit','soak','spring','clash'].includes(e?.type)||e.tick!==s.tick||
   !Number.isFinite(s.time)||!Number.isFinite(e.tip)||e.tip<0||!Number.isInteger(e.by)||!Number.isInteger(e.to))return
 const a=s.f[e.by],b=s.f[e.to]
 if(!a||!b||a===b||a.side===b.side)return
 // A knockout removes the victim from the pilot's opponent list on this
 // very tick. Let the spectator see the struck body finish its flight.
 recent.set(a,{other:b,at:s.time,finish:e.type==='hit'&&!!b.out})
 recent.set(b,{other:a,at:s.time})
}
export function rival(g,i,otherwise){
 if(!g?.show||g.many!==30||g.seat>=0||g.result||g.travel?.active)return otherwise
 const s=g.s,lead=s?.f?.[i]
 if(!lead||lead.out)return otherwise
 const pair=subject(g,i)
 if(pair)return pair.other
 if(s.f[otherwise]?.within>=0)otherwise=bodyOf(s,otherwise)?.i??-1
 const q=recent.get(lead),age=q?s.time-q.at:Infinity
 const gap=(p,finish=false)=>p&&s.f[p.i]===p&&!(p.within>=0)&&(!p.out||finish)&&lead.side!==p.side?
    Math.hypot(p.x[0]-lead.x[0],p.x[1]-lead.x[1],p.x[2]-lead.x[2]):Infinity
 // Stabilize decimal boundaries such as .29 * 100 = 28.999999999999996.
 const bin=n=>Number.isFinite(n)?Math.min(255,Math.floor(n+1e-10)):255
 if(q&&age>=0&&linger(bin(age*100),bin(gap(q.other,q.finish)*10)))return q.other.i
 // A beam contest may outlive the pilot's target. Only an active hand
 // on the other side of this same contest can take over the second mark.
 const ray=lead.seam?.it?.s
 if(ray&&!ray.over&&Array.isArray(ray.lean)){
   let other=null,near=Infinity
   for(const hand of ray.lean){
     const p=s.f[hand.id]
     if(!hand.on||!p||p===lead||p.seam!==lead.seam)continue
     const d=gap(p)
     if(d<near){near=d;other=p}
   }
   if(other)return other.i
 }
 const intended=lead.act?.kind==='strike'&&s.f[lead.act.at]
 return gap(intended)<15?intended.i:otherwise
}
