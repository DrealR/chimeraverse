// An empty light. Two small laws, so a press is never thrown away while you are doing the right thing.
// 1. Holding L2 fills you. The long hand (L2 and R2) takes that light for itself, but a hand with nothing behind it holds nothing:
//    below FIRST the door stays open and the light comes in while you reach. Standing still it comes in faster than a pull burns it.
// 2. A power you ask for while the light is still coming in waits for it, and goes by itself. Let go of L2, fall, or ask for another, and it is forgotten.
export const FIRST = 11e6 // J: what the dearest power that is not a beam costs. Above it the hand has all of the light
export const AGAIN = 5e6 // J: a hand that ran dry takes hold again from here
export const WAIT = 3     // s: how long an asked power waits
export const LAG = .25    // s: the door may blink (a step, a blow) without the wish being lost
export const fills = (light, asks) => asks === true && light < FIRST

export function makeWish() {
  let wish = null, seen = -9
  return {
    get waits() { return wish?.power ?? null },
    // press: the power just asked for, or null. dim(power): too little light for it. filling: light is coming in right now. free: nothing else forbids it.
    step({press = null, dim, filling, free, time}) {
      if (filling) seen = time
      const open = time - seen <= LAG && time >= seen
      if (!free) { wish = null; return {power: press, say: false} }
      if (press) {
        if (!dim(press)) { wish = null; return {power: press, say: false} }
        if (!open) { wish = null; return {power: press, say: false} } // the page says why, as before
        const again = wish?.power === press
        wish = {power: press, until: time + WAIT}
        return {power: null, say: !again}
      }
      if (!wish) return {power: null, say: false}
      if (!dim(wish.power)) { const power = wish.power; wish = null; return {power, say: false} }
      if (!open || time > wish.until) wish = null
      return {power: null, say: false}
    },
  }
}
