// Reference specification for mend-rattle laws (all 196,608 u8 x u8 pairs).
export const cases = {
  mend_reach(holdSec, mode) {
    if (mode === 3) return holdSec >= 6 ? 120 : 36 + holdSec * 14
    if (mode === 2) return 48
    return 0
  },
  mend_cap(holdSec, mode) {
    if (mode !== 3) return 0
    return holdSec >= 4 ? 48 : 12 + holdSec * 9
  },
  mend_cone(holdSec, mode) {
    if (mode !== 3) return 200
    if (holdSec === 0) return 145
    if (holdSec === 1) return 125
    if (holdSec === 2) return 100
    if (holdSec === 3) return 60
    return 0
  },
}
