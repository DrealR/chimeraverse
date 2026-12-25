// The round square in the middle of every town: flat ground to land on, to run on, to meet and to fight on.
//
// Rule: it is as wide as the open middle of the town was, and nothing stands on it, so from anywhere on it the four streets are open to the landmarks at their ends.
// Rule: the middle of it stays water. The sea is still under the town, and you can dive in there.
// Rule: every quay runs on until it meets the square. So the whole town hangs together on foot.
// Rule: a row of single lights in the floor leads to each street and its landmark. Whoever is lost comes here and sees the way. Single ones, because a line laid in squares has steps in it.
// Mass: the rings, the stones between them, and which light each town has.
//
// Only + - * / and a square root, which every machine rounds the same way. u and v: cells from the middle of the town.
import {hash} from './build.mjs'
import {paints as P} from './city.mjs'
const {sqrt,floor,abs}=Math
export const SQUARE=Object.freeze({out:15,pool:4.6,ring:9.6,quay:20,free:17,lights:Object.freeze([6.4,9.3,12.2])}) // cells of two metres: the rim, the water in the middle, the ring between, where the quays began before, and how far out each light of a row lies
const looks=Object.freeze({
  spark:Object.freeze({deck:P.pier,other:P.stone,ring:P.sand,rim:P.bronze,light:P.strip}),
  lantern:Object.freeze({deck:P.cedarDark,other:P.cedarRed,ring:P.cedarRed,rim:P.cedarRed,light:P.paperLit}),
  bell:Object.freeze({deck:P.sand,other:P.pier,ring:P.stone,rim:P.patina,light:P.bell})
})
/** What the floor is made of here, or 0 where there is none. streets: the ways to the landmarks, each {toward:[x,z],open}. */
export function paving(key,u,v,streets,seed=1){
  const k=looks[key];if(!k)return 0;const d=sqrt(u*u+v*v),S=SQUARE;if(d<S.pool)return 0
  if(d<S.out){
    if(d<S.pool+1||d>=S.out-1)return k.rim
    for(const m of streets)for(const l of S.lights)if(floor(u)===floor(m.toward[0]*l)&&floor(v)===floor(m.toward[1]*l))return k.light
    if(abs(d-S.ring)<.5)return k.ring
    return hash(floor(u/2),floor(v/2),seed+17)<.3?k.other:k.deck
  }
  for(const m of streets){const [a,c]=m.toward,s=u*a+v*c,o=abs(u*c-v*a);if(s>0&&s<S.quay&&o>=m.open-3&&o<m.open+2.5)return k.deck}
  return 0
}
