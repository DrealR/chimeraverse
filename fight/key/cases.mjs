// The independent answer for each rule. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // Rows are what the hands do: nothing, a guard, a wind-up, a blow or a beam on its way. Past twelve
  // hundredths of a second of falling the body is thrown, whatever the hands were doing.
  // 0 rest, 1 guard, 2 wind-up, 3 strike, 4 thrown.
  doing(fall,hands){return fall>=13?4:[0,1,2,3][hands]??0},
  // The light goes to whoever has more at stake. 0 the first, 1 the second, 2 nobody, or both alike.
  whose(first,second){return first===second?2:Number(second>first)},
  // Three jumps of light may be out in any one second. `ask` 0 is an everyday one, 1 the biggest hit,
  // 2 the dark before it and the hit together, 3 an everyday one while something big is near. The answer is how many are handed over: all of them or none.
  gate(out,ask){
    const left=3-Math.min(3,out)
    if(ask===0)return left>=2?1:0 // an everyday flash never takes the last one
    if(ask===1)return left>=1?1:0
    if(ask===3)return left===3?1:0 // it leaves room for the dark and the hit
    return ask===2&&left>=2?2:0
  }
})
