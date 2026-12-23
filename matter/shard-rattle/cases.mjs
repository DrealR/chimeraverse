// The independent answer for each rule. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // What is in the place next door? 0 nothing, 1 a block that stands, 2 one that lies in pieces, 3 one that let go in this very step.
  // Ticks are 120ths of a second since the one in pieces broke, held at 255. A tenth of a second later the gap it left is open air.
  hides(next,ticks){
    const shut=[()=>false,()=>true,()=>[...Array(12).keys()].includes(ticks),()=>true][next]
    return Number(shut?shut():false)
  }
})
