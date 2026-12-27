// Reference oracle for true-reach-rattle/src/lib.rt across all 65,536 byte pairs.
export const cases = {
  reach_reason(flags, situation) {
    if (flags > 63 || situation > 3) return 0
    if (flags >= 32) return 1
    if (flags >= 16) return 2
    if (flags >= 8) return 3
    if (flags >= 4) return 4
    if (flags >= 2) return 5
    if (flags === 1) return 12
    if (situation === 0) return 0
    if (situation === 1) return 6
    if (situation === 2) return 10
    return 11
  },
}
