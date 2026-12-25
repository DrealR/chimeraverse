// The same answers, written before the rule and never read from it.
// later: the marks a finger passes while it stays down, counted off one by one.
const marks=[4,10,18,26,34]
const later=(down,can)=>{let n=0;for(const m of marks)if(down>=m&&n<can&&n<5)n++;return n}
// means: said as sentences, the first one that holds.
const has=(facts,bit)=>(facts&bit)!==0
const means=(was,facts)=>{
  if(was>2||facts>15)return 0
  if(has(facts,8))return 0                 // there is no echo
  if(was===2)return 2                      // whoever has seen through it stays that way
  if(has(facts,4))return was               // nobody changes their mind in the middle of a blow
  if(has(facts,2))return 2                 // it was looked at long enough, or a blow went through it
  return has(facts,1)?1:0                  // else the nearer of the two
}
export const cases=Object.freeze({later,means})
