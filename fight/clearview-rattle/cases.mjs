// Exhaustive independent oracle for clear_view_rule(mode, flags) across all 65,536 byte pairs.
export const cases = {
  clear_view_rule(mode, flags) {
    const m = mode & 255
    const f = flags & 255
    if (f > 15) return 0
    if (m === 0) {
      if ((f & 4) !== 0) return 0
      if ((f & 1) === 0 || (f & 8) !== 0) return 3
      if ((f & 2) !== 0) return 1
      return 2
    }
    if (m === 1) {
      let out = 1
      if ((f & 1) !== 0 && (f & 2) !== 0) out |= 2
      if ((f & 4) !== 0 && (f & 8) !== 0) out |= 4
      return out
    }
    return 0
  },
}
