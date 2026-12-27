// The independent answer. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // The size somebody wants next, in the law's twentieths of their own size: 20 is their own, 4 the smallest, 80 the largest.
  // can: 1 the small button is held, 2 the big one, 4 back to yourself, 8 nothing keeps you from changing, 16 the town has room for one more, 32 the light for it is there. Anything else is no answer.
  grow(want,can){
    const own=20,has=n=>Math.floor(can/n)%2===1;if(want<4||want>80||can>=64||!has(8)||has(4))return own
    const way=(has(2)?1:0)-(has(1)?1:0),next=Math.min(80,Math.max(4,want+way)),away=Math.abs(next-own)>Math.abs(want-own)
    if(away&&(!has(32)||next>own&&!has(16)))return want
    return next
  }
})
