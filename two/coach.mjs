// One word beside each fighter, next to the button that does it.
//
// Rule: only what they can do right now, only until they have done it a few times, and a fallen friend before all else.
import {price} from '../fight/arena.mjs'
import {NEARBY} from './match.mjs'
const far=(a,b)=>Math.hypot(a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2])
const say=(text,...keys)=>({text,keys}),words=Object.freeze({
  come:say('Fly to your friend','move'),stay:say('Stay close to your friend'),throwIt:say('Throw','grab'),toss:say('Throw your friend','grab'),fly:say('Fly to a rival','move'),strike:say('Strike','strike'),grab:say('Grab','grab'),beam:say('Beam','beam'),guard:say('Guard','guard'),hurl:say('Hurl the city','hurl'),push:say('Push','boost')
})
export function makeCoach({hold=.35}={}){
  let on=[null,null],since=[-9,-9]
  function best(m,p){
    const s=m.s,f=s.f[p],d=m.deeds[p],did=k=>d[k]??0;if(f.out||s.phase!=='fight')return null
    const mate=m.canLift(p);if(mate>=0)return far(f,s.f[mate])<NEARBY?words.stay:words.come
    if(f.seam)return words.push
    if(f.hold)return did('throw')<4?f.hold.to>=0&&s.f[f.hold.to].side===f.side?words.toss:words.throwIt:null
    const o=s.f[m.aim(p)];if(!o||o.out)return null;const gap=far(f,o)
    if(did('strike')<3)return gap>45?words.fly:words.strike
    if(did('grab')<2)return gap<30?words.grab:null
    if(did('beam')<2&&f.charge>=price.beam)return words.beam
    if(did('guard')<2&&o.act)return words.guard
    if(did('hurl')<1&&f.charge>=price.hurl&&f.x[1]<60)return words.hurl
    return null
  }
  return {fresh(){on=[null,null];since=[-9,-9]},word(m,p){const w=best(m,p);if(w!==on[p]&&(m.now-since[p]>=hold||!on[p]||!w||w===words.come||w===words.stay||w===words.toss||w===words.throwIt)){on[p]=w;since[p]=m.now}return on[p]}}
}
