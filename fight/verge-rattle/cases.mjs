// The independent answers. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // Light counts up to three quarters of a body. Standing up counts five times, ten each.
  deeds(poured,rises){let n=0;for(let k=0;k<poured&&k<75;k++)n++;for(let k=0;k<rises&&k<5;k++)n+=10;return n},
  // The two halves, neither of them more than 127.
  near(done,lost){return Math.min(127,done)+Math.min(127,lost)},
  // On at 150, off under 120, and in between it stays what it was.
  mark(close,was){if(close>=150)return 1;if(close<120)return 0;return was===0?0:1}
})
