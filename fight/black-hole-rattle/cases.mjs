// Independent reference oracle for black-hole-rattle, written before compilation.
export const cases = Object.freeze({
  ray_fate(impact_tenths, open_pct) {
    if (open_pct <= 50 || open_pct > 100) return 0
    if (impact_tenths <= 25) return 1
    if (impact_tenths <= 35) return 2
    return 3
  },
})
