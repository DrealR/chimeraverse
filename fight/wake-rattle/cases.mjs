// The same two answers, written before the rule and never read from it.
const has=(facts,bit)=>(facts&bit)!==0
export const cases=Object.freeze({
  next(was,facts){
    if(facts>=128||has(facts,32)||![1,2,3,4].includes(was))return 0 // the round is over, or nothing we know: up
    const time=has(facts,1),held=has(facts,2),pays=has(facts,4),hard=has(facts,8),long=has(facts,16),lies=has(facts,64)
    if(was===4)return held&&!time?4:0           // let go, or fully wound: it goes off
    if(was===3)return time?0:3
    if(was===1&&hard&&!long)return 2            // the ground takes over
    if(!time&&!long)return was
    return lies?(held&&pays?4:3):0              // in the air and in the water there is nothing to get up from
  },
  out(reached,left){
    const over=reached-(22+Math.floor(left/8)) // 2.2 MJ puts out somebody with nothing left, 5.3 MJ somebody whole
    return over<0?0:Math.min(170,80+3*over)
  }
})
