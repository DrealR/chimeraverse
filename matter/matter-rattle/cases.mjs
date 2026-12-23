// What the two small rules must answer, written before the rules and without looking at them.
export const cases=Object.freeze({
  // Soot on soot: a wall can be black, never blacker than black, and never cleaner for being burned again.
  settle(was,more){return Math.min(255,was+more)},
  // Rain on soot: takes at most what is there, and where no rain reaches nothing leaves.
  wash(soot,rain){return Math.max(0,soot-rain)}
})
