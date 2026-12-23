// The independent answer for each rule. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // How far one finger has gone, in points of the screen, and how quick it is now, in tens of points a second.
  // 0 it has not left the spot, 1 it strikes, 2 it looks, 3 too early to say.
  thumb(far,fast){if(far<9)return 0;return fast>=70?1:fast<=14?2:3},
  // Two fingers that landed together, and how far each has gone. 0 too early to say, 1 one pair, 2 two hands.
  duo(a,b){const [less,more]=[a,b].sort((p,q)=>p-q);if(less>=3)return 1;return more>=24?2:0},
  // How many people and hands have a claim on the view, and tenths of a second since the last hand let go. 1 the director films.
  film(claims,still){return Number(claims===0&&still>30)}
})
