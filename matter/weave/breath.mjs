// Who draws which cloud, now that the air between things is drawn too (../../fight/outdoors.mjs draws it for both pictures).
//
// Rule: a cloud under five metres is the air's alone (the air law). The fight's own drawing of it is then left out, so no cloud is seen twice.
import {painters} from '../air.mjs'
const {abs}=Math,LASTS=5,WIDE=9 // s and m: how long and how far around it a cloud the air drew keeps the other drawing away
export function makeSmoke(){
  const theirs=[];let clock=0
  return {
    // Told after every step of the law, because a fight forgets its events at the next one.
    hear(grid,events,now){clock=now;for(const e of events){if(!Array.isArray(e.at)||e.at.length<3)continue;const p=painters(e);if(p.air&&!p.ink)theirs.push({grid,at:[...e.at],now});if(theirs.length>64)theirs.shift()}},
    mine(grid,x){return theirs.some(t=>t.grid===grid&&clock-t.now<LASTS&&t.at.every((v,k)=>k>2||abs(v-x[k])<WIDE))}}
}
