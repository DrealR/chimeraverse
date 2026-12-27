// Reference oracle for up-always-rattle/src/lib.rt across all 65,536 byte pairs.
export const cases = {
  up_state(block, mode) {
    if (block >= 128) return 1
    if (block >= 64) return 2
    if (block >= 32) return 3
    if (block >= 16) return 4
    if (block >= 8) return 5
    if (mode <= 5) return 10 + mode
    return 0
  },
}
