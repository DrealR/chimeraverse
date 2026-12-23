// The independent answer for each rule. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // Which city a picture shows. facts, one bit each: 1 nothing has failed, 2 the card's programs are ready, 4 the walls are dressed,
  // 8 the town across the water is there, 16 this machine keeps up. Any other bit is a fact nobody knows. shown is how far the skin has faded in, 255 is all of it.
  // 0 only the blocks, 1 the skin with the blocks behind it, 2 only the skin.
  coat(facts,shown){
    const names=['sound','brewed','dressed','across','quick'],has=new Set(names.filter((_,i)=>facts>>i&1)),strange=facts>=Math.pow(2,names.length)
    if(strange||!names.slice(0,4).every(n=>has.has(n))||shown===0)return 0
    return has.has('quick')&&shown===255?2:1
  }
})
