// How somebody gets better inside one match. Nothing here is given: a way becomes finer after it has really worked, and a new
// way opens after it has been seen at work, or done. Each step is paid with your own light, bright, where all can see it, and with your hands down.
// You may fly while it takes. Nothing here ever asks anybody to stand still.
//
// Rule: no step adds force. The first makes you ready again sooner, or brings back part of the price of a light that found its mark.
// The second lets one way follow another without the pause between them. Both are paid for each time they are used.
import {KEYS,WAYS,BASICS} from './ways.mjs'
const {min,max}=Math
export const NEED=Object.freeze([0,3,8])      // times a way has to work before it can become finer
export const COST=Object.freeze([0,5e6,8e6])  // J for that
export const SEEN=4,OPEN=6e6,KNOWN=4          // times you have to see a new way at work, what it costs to open it, the most one body can know
// The two bigger ways are nobody's to begin with. They grow out of two simple ones that have met in one hand, and from then on others can see them too.
export const ROOTS=Object.freeze({step:[['cut','ram'],['hold','push']],well:[['beam','stone'],['hold','push']]}),MET=2 // one of each pair, and how often it has to have worked
export const KINDLE=.7                        // s you are bright, and without a guard, while it takes
export const SOONER=.45,HASTE=1.5e6           // how much faster a pause ends, and J for every second saved
export const BACK=.2                          // the part of a price that comes home when the light found its mark
export const LINK=.55,LINKS=8e5               // s the next way stands open after a blow that landed, and what taking it costs

export function growth({s,first,news=()=>{}}){
  const who=first.map(way=>({level:{[way]:1},deeds:{},seen:{},kindle:null,link:null,steps:0})),book={learned:0,quick:0,back:0,lost:0},gave=first.map(()=>0)
  const spend=(f,J,where)=>{f.charge-=J;s.atom.home+=J;book[where]+=J}
  const knows=(i,way)=>who[i].level[way]??0
  // What it could learn next, or null. What grows out of two of your own comes first, then a finer hand, then the way seen most often.
  function next(i){
    const w=who[i];let best=null
    for(const way of KEYS){const l=w.level[way];if(!l||l>=NEED.length||(w.deeds[way]??0)<NEED[l])continue;if(!best||w.deeds[way]>w.deeds[best.way])best={way,kind:'finer',level:l+1,cost:COST[l]}}
    if(Object.keys(w.level).length>=KNOWN)return best
    const grown=Object.keys(ROOTS).find(way=>!w.level[way]&&ROOTS[way].every(pair=>pair.some(k=>w.level[k]&&(w.deeds[k]??0)>=MET)))
    if(grown)return {way:grown,kind:'new',level:1,cost:OPEN}
    if(best)return best
    for(const way of KEYS)if(!w.level[way]&&(w.seen[way]??0)>=SEEN&&(!best||w.seen[way]>w.seen[best.way]))best={way,kind:'new',level:1,cost:OPEN}
    return best
  }
  function deed(i,way,worth=1){if(!WAYS[way])return;const w=who[i];w.deeds[way]=(w.deeds[way]??0)+worth;if(!w.level[way])saw(i,way,worth) // what you do yourself you learn from as well
    w.link={way,until:s.time+LINK}
    const price=WAYS[way].light,f=s.f[i];if(price&&(w.level[way]??0)>1){const J=min(price*BACK,max(0,(f.cap??4e7)-f.charge));f.charge+=J;s.atom.lent+=J;book.back+=J;gave[i]+=J}}
  function saw(i,way,much=1){if(WAYS[way]&&!who[i].level[way])who[i].seen[way]=(who[i].seen[way]??0)+much}
  // Knocked out of it: the light that was already burning is gone, and the rest is still yours.
  function shaken(i){const w=who[i];if(!w.kindle)return;const J=min(s.f[i].charge,w.kindle.cost*min(1,w.kindle.age/KINDLE)*.5);spend(s.f[i],J,'lost');news({type:'gutter',by:i,way:w.kindle.way});w.kindle=null}
  function step(dt,hands){
    for(const f of s.f){const w=who[f.i];if(f.out){w.kindle=null;continue}
      const quiet=f.gather&&f.down<=0&&!f.act&&!f.heldBy.length
      if(w.kindle){if(!quiet){shaken(f.i);continue}
        w.kindle.age+=dt;if(w.kindle.age<KINDLE)continue
        const k=w.kindle;w.kindle=null;if(f.charge<k.cost)continue
        spend(f,k.cost,'learned');w.level[k.way]=k.level;w.steps++;news({type:'grow',by:f.i,way:k.way,level:k.level,kind:k.kind})}
      else if(quiet){const n=next(f.i);if(n&&f.charge>=n.cost)w.kindle={...n,age:0}}
      // Ready again sooner, for a hand that has done it often. What is saved is paid by the second.
      const u=hands?.[f.i],most=l=>Math.min(1,Math.max(0,l-1))
      const save=(key,way)=>{const l=most(knows(f.i,way));if(!l||!(f[key]>0))return;const cut=min(f[key],dt*SOONER),J=cut*HASTE;if(f.charge>J){spend(f,J,'quick');f[key]-=cut}}
      save('wait',knows(f.i,'ram')>knows(f.i,'cut')?'ram':'cut');save('handWait','hold')
      if(f.draw&&knows(f.i,'beam')>1){const cut=dt*SOONER,J=cut*HASTE;if(f.charge>J){spend(f,J,'quick');f.draw.age+=cut}}
      // One way after another: the pause between them is gone while the last one still rings.
      if(w.link&&s.time>w.link.until)w.link=null
      if(w.link&&(w.level[w.link.way]??0)>2&&u&&f.charge>LINKS){const cut=(u.stroke||u.power)&&w.link.way!=='cut'&&w.link.way!=='ram'&&f.wait>0,grab=u.grab===true&&w.link.way!=='hold'&&f.handWait>0
        if(cut||grab){spend(f,LINKS,'quick');if(cut)f.wait=0;if(grab)f.handWait=0;news({type:'link',by:f.i,way:w.link.way});w.link=null}}
    }
  }
  return {who,book,gave,knows,can:(i,way)=>BASICS.includes(way)||knows(i,way)>0,next,deed,saw,shaken,step,ways:i=>KEYS.filter(k=>who[i].level[k]),rank:i=>who[i].steps}
}
