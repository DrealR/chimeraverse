// Which turban who wears. Reemy has six of them; Reemy wears one, and whoever steps out of Reemy wears another.
//
// Rule: it follows from who, which twin and which round alone. No clock and no dice, so two machines show the same,
//       and going back in time brings the same one back. The round is counted in the fight's own plain state (more.mjs).
// Rule: with one Reemy the other five go round in pairs, and no pair follows that shares one with the pair before.
//       With two Reemys the four that are left are two pairs, one for each, and the twins change places every round.
// Mass: which of them stand well beside each other.
export const WRAPS=Object.freeze([
  {name:'grey wool',tells:'gold, wine, olive and cream tassels'},{name:'plain black',tells:'a soft shine, the knot low at the back'},{name:'camouflage',tells:'a thick olive cord'},
  {name:'brown velvet',tells:'soft brown tassels'},{name:'black with bronze beads',tells:'a black tassel under every bead'},{name:'charcoal',tells:'long black tassels all round'}].map(Object.freeze))
export const OWN=4
const ROUND=Object.freeze([3,1,0,2,5]),OWNS=Object.freeze([OWN,0,3,2,5,1]),whole=n=>Number.isSafeInteger(n)&&n>0?n:0
// many: how many Reemys there are. rank: which of them, from 0. twin: -1 for the real one, else 0 or 1. round: how often that one's twins have stepped out before.
export function pick(many,rank,twin=-1,round=0){
  const own=OWNS[rank%6];if(twin<0)return own
  const n=whole(round),k=twin?1:0;if(many<2)return ROUND[(2*(n%5)+k)%5]
  const taken=OWNS.slice(0,Math.min(6,many)),left=ROUND.filter(w=>!taken.includes(w));if(many===2)return left[rank*2+(n+k)%2]
  const free=left.length>1?left:ROUND.concat(OWN).filter(w=>w!==own);return free[(2*(n%free.length)+k+rank)%free.length]
}
// The one that body i of a fight wears, or its twin k. Undefined: that is nobody of Reemy's.
export function wrapOf(s,i,k=-1){
  const T=s?.twins;if(!T?.[i]?.gift)return undefined
  let many=0,rank=0;for(let j=0;j<T.length;j++)if(T[j].gift){if(j<i)rank++;many++}
  return pick(many,rank,k,T[i].round)
}
