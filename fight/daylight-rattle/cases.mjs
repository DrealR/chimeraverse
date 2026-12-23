// The independent answer for how far a line of light may jump. Written before the rule, and never read from it.
// `block` is what stands here, 0 for air. `least` is the shortest jump that any of the 26 cells around here may make.
// A cell that may jump n promises that every cell closer than n, straight or slantwise, is air.
// So count outwards: each ring the neighbours all vouch for is one more. Four bits hold the answer, so it stops at 15.
export const FAR=15
export const cases=Object.freeze({
  stride(block,least){
    if(block!==0)return 0
    let jump=1;for(let ring=1;ring<=least;ring++)if(jump<FAR)jump++
    return jump
  }
})
