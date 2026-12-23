// The independent answer. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // What may be said about a chain after `over` acts have rung out and started `kids` others.
  // 0 too soon, 1 it is dying out, 2 one act starts about one, 3 it is spreading.
  // At least 64 acts, and more than a whole quarter of them to one side, or it is called even.
  word(kids,over){
    if(over<64)return 0
    const lean=kids-over,room=Math.floor(over/4)
    return Math.abs(lean)<=room?2:lean>0?3:1
  }
})
