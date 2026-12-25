// Who is racing at whom, right now. A blow asked for on the way waits and lands on arrival (weight.mjs, fists.mjs), so the button should say so,
// and the one it is meant for should see Block. Pure: only read, from the same rule the fight goes by.
import {races,due} from './weight.mjs'
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
export const PART=.4 // whoever does this much of the closing is coming. The other one is being come at. (The fight tells people by the same number.)
// Is a racing at b? What b does of it counts as well, but a has to do their part.
const goes=(a,b)=>{const d=sub(b.x,a.x),v=sub(a.v,b.v);return dot(a.v,d)>=dot(v,d)*PART&&races(d,v)}
const nears=(a,b)=>{const d=sub(b.x,a.x),v=sub(a.v,b.v);return dot(a.v,d)>=dot(v,d)*PART&&due(d,v)!==null}
const free=f=>!f.out&&!(f.down>0)&&!f.hold&&!f.heldBy?.length&&!f.seam&&!f.step
// racing: a blow you ask for now waits until you are there. coming: somebody races at you, or already has a blow waiting for you.
export function arrivals(s,f){
  const no={racing:false,coming:false};if(!f||s.phase!=='fight'||!free(f))return no
  const o=s.f[1-f.i],foes=s.f.filter(q=>q!==f&&q.side!==f.side&&free(q)) // the fight sends a waiting blow to the other one of the first two
  const meant=q=>!s.climb||q.target===f.i||f.target===q.i||!!s.flown?.[q.i]||s.minds?.[q.i]===false // in the open world somebody who fights you, or a person. Of anybody else only when they are very fast
  return {
    racing:!!f.fist&&foes.includes(o)&&(!!f.fist.spear||!f.act&&!(f.fist.reel>0)&&goes(f,o)),
    coming:foes.some(q=>!!q.fist?.spear&&1-q.i===f.i||meant(q)&&goes(q,f)||nears(q,f))
  }
}
