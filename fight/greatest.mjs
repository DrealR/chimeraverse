// The greatest hit. The law's side: which hit decides, and time standing still for it. The picture (greatest.look.mjs) only shows it.
//  Rule: once in eight seconds at the most, and only for a hit that decides: the last one of a round, one that takes half of a whole body at once, or a line of light that goes through somebody or through a world.
//  What it took counts, never how much was in it: a dive from high up has more in it than any blow, and takes less than a third.
//  The time it takes is the arena's own hold, so two players and a step back in time agree. Nothing else of the fight changes: no energy comes or goes.
const {max,min,hypot}=Math
export const HOLD=.12,REST=960,HALF=106 // s it stands still, steps between two of them (8 s), and half of the 211 plates a body starts a round with
export const beginInk=()=>({tick:0,last:-REST,n:0})
// How much a thing decides. Nought is not at all.
export function weight(e){
  switch(e.type){
    case 'win':return 6
    case 'through':return e.what==='world'?5:e.what==='body'?4:0
    case 'dive':case 'burn':case 'hit':return e.chips>=HALF&&!e.braced?2:0
    default:return 0
  }
}
const unit=a=>{const l=hypot(...a);return l>1e-6?a.map(v=>v/l):null}
export function greatest(s){
  const k=s.ink;if(!k)return;k.tick++;if(k.tick-k.last<REST)return
  let best=null,most=0;for(const e of s.events){const w=weight(e);if(w>most){most=w;best=e}}
  if(!best)return
  const by=s.f[best.by],to=s.f[best.to],at=[...best.at];k.last=k.tick;k.n++;s.hold=max(s.hold,HOLD)
  const dir=(Array.isArray(best.dir)&&unit(best.dir))||(by&&unit(at.map((v,j)=>v-by.x[j])))||(by&&to&&unit(to.x.map((v,j)=>v-by.x[j])))||[1,0,0]
  s.events.push({type:'ink',tick:s.tick,at,by:best.by??-1,to:best.to??-1,dir,of:best.type,seed:(Math.imul(k.n,0x9E3779B1)^Math.imul(k.tick,0x85EBCA6B))>>>0,energy:0,strength:min(1,most/5)})
}
