// Independent reference oracle for hold-rattle, written before compilation.
export const cases = Object.freeze({
  hold_can_sustain(kind, guard) {
    if (kind >= 1 && kind <= 3 && guard === 2) return 1
    return 0
  },
  hold_next(stage, cmd) {
    if (stage > 3 || cmd > 5) return 0
    if (stage === 0) return cmd === 1 ? 1 : 0
    if (stage === 1) return cmd === 5 ? 3 : (cmd === 3 || cmd === 4) ? 2 : 1
    if (stage === 2) return (cmd === 2 || cmd === 3 || cmd === 5) ? 3 : 2
    return (cmd === 3 || cmd === 4) ? 0 : 3
  },
})
