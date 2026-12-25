// How close somebody is to waking, and what the world feels of it.
//
//   s.verge=beginVerge(s.f.length)      verge(s)      once at the end of every step
//
// Rule: closeness comes from what really happened: light given away, times stood up again, how much of the body is gone (verge-rattle).
//       Past the mark black bolts jump from the body and along the ground. Whoever is near is pushed a little, and broken plates that lie there hop.
//       The push is paid with the light of the one it comes from. Everybody sees it before the one who has it is told.
//       Two who are near each other: the bolts meet between them and never reach a body.
// All of it is whole numbers and the number of the step. No clock and no chance, so it can be played again and taken back.
import {deeds,near,mark} from './verge-rattle/laws.mjs'
import {velocity,energyOf} from './clash.mjs'
const {floor,min,max,round,hypot}=Math,FULL=4e7,STEP=1/120 // J a body holds and s in a step, as in arena.mjs, which reads this file first
export const SPEND=1.2e5 // J in one step that is light given away. Less than that is only what a held light leaks
export const TELL=round(2/STEP),CENT=FULL/100,FADE=round(.5/STEP),FORGET=round(40/STEP),EVERY=12 // steps until they are told, J in one hundredth, steps until a hundredth of light is forgotten, steps until a rise is, steps between two looks at the plates
export const REACH=9,MEET=26,PUSH=2.4,HOP=2.2,HOPS=6                       // m a bolt is felt, m two of them reach each other, m/s the push, m/s a plate hops, plates at a time
export const LOST=.66 // the share of the body that can go before it can not stand any more (arena.mjs)
export const beginVerge=n=>({tick:0,f:Array.from({length:n},()=>({poured:0,joules:0,rises:0,laid:0,lost:0,had:-1,whole:0,close:0,on:0,since:0,told:0,next:0,n:0}))})
// A number from two whole numbers. The same two give the same one on every machine.
export const seedOf=(a,b)=>{let h=Math.imul(a+0x9e37|0,0x85ebca6b)^Math.imul(b+0x7f4a|0,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);return (h^h>>>13)>>>0}
const plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
export function verge(s){
  const v=s.verge;if(!v)return;v.tick++
  const say=(type,at,more)=>s.events.push({type,tick:s.tick,at:[...at],...more})
  if(s.phase!=='fight'){for(const q of v.f){if(q.on)q.on=0;q.poured=q.joules=q.rises=q.laid=q.close=0;q.had=-1}return}
  for(const f of s.f){
    const q=v.f[f.i];if(!q)continue
    // light given away, in whole joules
    if(q.had>=0){const gone=round(q.had-f.charge);if(gone>SPEND){q.joules+=gone;const n=floor(q.joules/CENT);q.joules-=n*CENT;q.poured=min(255,q.poured+n)}}q.had=f.charge
    if(q.poured&&v.tick%FADE===0)q.poured--;if(q.rises&&v.tick%FORGET===0)q.rises--
    // laid down, and up again
    if(f.out)q.laid=0;else if(f.down>=.5)q.laid=1;else if(q.laid&&f.down<=0){q.laid=0;q.rises=min(255,q.rises+1)}
    if((v.tick+f.i)%EVERY===0||!q.whole){const n=plates(f);if(n>q.whole)q.whole=n;q.lost=q.whole?max(0,min(127,floor(127*(q.whole-n)/(q.whole*LOST)))):0}
    q.close=f.out||f.within>=0?0:near(deeds(q.poured,q.rises),q.lost)
    const was=q.on;q.on=mark(q.close,was)
    if(q.on&&!was){q.since=v.tick;q.told=0;q.next=v.tick;say('verge',f.x,{by:f.i,close:q.close,energy:0})}
    else if(!q.on&&was)say('verge-ends',f.x,{by:f.i,energy:0})
    if(q.on&&!q.told&&v.tick-q.since>=TELL){q.told=1;say('verge-told',f.x,{by:f.i,close:q.close,energy:0})}
  }
  for(const f of s.f){
    const q=v.f[f.i];if(!q?.on||v.tick<q.next)continue
    const seed=seedOf(q.n++,f.i*7919+q.since),far=o=>hypot(o.x[0]-f.x[0],o.x[1]-f.x[1],o.x[2]-f.x[2]);q.next=v.tick+22+seed%50-min(20,max(0,q.close-150)>>2)
    // somebody just as close: the bolts go to the middle
    let other=null,best=MEET;for(const o of s.f)if(o!==f&&v.f[o.i]?.on&&far(o)<best){best=far(o);other=o}
    if(other&&seed%3){const lo=min(f.i,other.i)===f.i;if(lo||!(seed%2)){say('verge-meet',f.x.map((x,k)=>(x+other.x[k])/2),{by:f.i,to:other.i,seed,close:q.close,energy:0});continue}}
    const pushed=[];let paid=0
    for(const o of s.f){if(o===f||o.out||o.within>=0)continue;const d=far(o);if(!(d<REACH)||d<1e-6)continue
      const k=PUSH*(1-d/REACH)*o.mass,was=energyOf(o),p=o.p.map((x,j)=>x+(o.x[j]-f.x[j])/d*k),cost=max(0,energyOf({mass:o.mass,p})-was);if(paid+cost>f.charge)continue
      paid+=cost;o.p=p;o.v=velocity(o);pushed.push(o.i)}
    let hops=0;for(const o of s.f)for(const c of o.chips){if(hops>=HOPS)break;if(!c.still||hypot(c.x[0]-f.x[0],c.x[1]-f.x[1],c.x[2]-f.x[2])>REACH)continue;const cost=2*HOP*HOP/2;if(paid+cost>f.charge)break;paid+=cost;c.still=false;c.v[1]=HOP;hops++} // a plate is about two kilograms
    f.charge-=paid;q.had=f.charge
    say('verge-bolt',f.x,{by:f.i,seed,close:q.close,energy:paid,pushed,hops})
  }
}
