// The independent answers. Written before the rule, and never read from it.
const ALL=['known','meant','free','chose','stands','awake','risen'].length
export const cases=Object.freeze({
  // Is the last door open? 0 no, 1 by the long road, 2 by a fall that was given.
  // `height` is how far they have come, 0 to 255. `fall` is seven answers about one fall, one bit each: we know what
  // happened, the blow was meant for somebody else, they were free, they chose it in time, the other one still stands,
  // they were awake already, and they have risen. One missing answer keeps it shut. A bit nobody defined does too.
  door(height,fall){
    if(height*5>=255*3)return 1
    let yes=0;for(let k=0;k<8;k++)if(Math.floor(fall/Math.pow(2,k))%2===1)yes+=k<ALL?1:-99
    return yes===ALL?2:0
  },
  // Does a law stay? `kept` others keep it, out of `played` others who have played it.
  // At least three, and more than half of them. Counts that cannot be true say no.
  stays(kept,played){
    if(kept>played||kept<3)return 0
    return kept*2>played?1:0
  }
})
