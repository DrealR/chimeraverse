// A planet lights whoever flies above it.
//
// High up the sky over you is black, but the air below lies in the sun and shines back. That light was in the picture and never on a body,
// so with the sun behind them everybody turned black. `ask` is the same air the picture is painted with, so what you see below is what lights you.
export function fromBelow(ground,h,air,ask){
  const k=1-Math.exp(-Math.max(0,h)/air);if(!(k>.02))return ground
  const down=ask([0,-1,0]),toward=ask([.8,-.6,0]),away=ask([-.8,-.6,0])
  return ground.map((v,i)=>v+(down[i]*.5+(toward[i]+away[i])*.25)*k)
}
