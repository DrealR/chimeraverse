// Independent reference spec for force-rattle/src/lib.rt; tests/tables.test.mjs checks all 65,536 byte pairs per rule.
export const cases = {
  refusal(state, need) {
    if (state > 63 || need > 6) return 0
    if (state & 1) return 1
    if (state & 2) return 2
    if (need === 3 && (state & 32)) return 3
    if ((need === 0 || need === 1 || need === 2 || need === 5) && (state & 8)) return 4
    if ((need === 3 || need === 4 || need === 6) && (state & 4)) return 5
    if (state & 16) {
      if (need === 1) return 7
      if (need === 4) return 8
      if (need === 2 || need === 3) return 6
      return 0
    }
    return 0
  },
  reserve_ok(chargeMj, costMj) {
    if (chargeMj > 40 || costMj > 40) return 0
    return chargeMj >= 16 + costMj ? 1 : 0
  },
}
