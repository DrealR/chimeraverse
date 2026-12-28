export const cases={
  holds(held,hand){return held||Number(hand===3)},
  hears(held,front){return Number([front===1,true][held]??false)}
}
