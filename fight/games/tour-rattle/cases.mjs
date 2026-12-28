// Exhaustive independent oracle for tour_phase and converge_choice across all 65,536 byte pairs each. Keeper: Deji.
export const cases = {
  tour_phase(stage, height) {
    const s = stage & 255
    const h = height & 255
    if (s === 0) return h < 200 ? 0 : 1
    if (s === 1) return h < 200 ? 1 : 2
    if (s === 2) return h < 220 ? 2 : 3
    if (s === 3) return h > 40 ? 3 : 4
    if (s === 4) return h < 200 ? 1 : 2
    return 5
  },
  converge_choice(signal, busy) {
    const s = signal & 255
    const b = busy & 255
    if (s < 64 || b >= 200 || s <= b) return 0
    return (s - b) & 255
  },
}
