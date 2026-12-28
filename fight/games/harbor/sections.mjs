// Keep each setback in two metre units.
const CELL=2,{max}=Math
const SPIRES = Object.freeze({
  spark: Object.freeze({ name: 'The Crown Spire', height: 544 }),
  lantern: Object.freeze({ name: 'The Sky Pagoda', height: 524 }),
  bell: Object.freeze({ name: 'The High Campanile', height: 536 }),
})

// Target skyline plan per world: 1 beacon spire (>500m), 4 supertall (>400m), 16 tall (>200m) = 21 towers.
const ROSTER = Object.freeze([
  { role: 'spire', ring: 'inner', halfW: 14, hOff: 0, beacon: true },
  { role: 'super', ring: 'inner', halfW: 12, height: 448, beacon: false },
  { role: 'super', ring: 'inner', halfW: 12, height: 424, beacon: false },
  { role: 'super', ring: 'outer', halfW: 12, height: 460, beacon: false },
  { role: 'super', ring: 'outer', halfW: 12, height: 416, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 344, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 316, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 292, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 268, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 248, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 236, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 224, beacon: false },
  { role: 'tall', ring: 'inner', halfW: 10, height: 212, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 356, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 328, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 304, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 280, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 256, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 240, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 228, beacon: false },
  { role: 'tall', ring: 'outer', halfW: 10, height: 216, beacon: false },
])

function profileOf(height, halfW, role) {
  if (role === 'spire') {
    const h1 = Math.round((height * 0.30) / CELL) * CELL
    const h2 = Math.round((height * 0.62) / CELL) * CELL
    const h3 = Math.round((height * 0.86) / CELL) * CELL
    const h4 = height - 16
    return [
      { y0: 0, y1: 18, r: halfW, band: 'plinth' },
      { y0: 18, y1: h1, r: halfW, band: 'lower' },
      { y0: h1, y1: h2, r: max(6, halfW - 2), band: 'mid' },
      { y0: h2, y1: h3, r: max(4, halfW - 4), band: 'upper' },
      { y0: h3, y1: h4, r: max(4, halfW - 6), band: 'crown' },
      { y0: h4, y1: height, r: 2, band: 'spire' },
    ]
  }
  if (role === 'super') {
    const h1 = Math.round((height * 0.44) / CELL) * CELL
    const h2 = Math.round((height * 0.78) / CELL) * CELL
    return [
      { y0: 0, y1: 16, r: halfW, band: 'plinth' },
      { y0: 16, y1: h1, r: halfW, band: 'lower' },
      { y0: h1, y1: h2, r: max(6, halfW - 2), band: 'mid' },
      { y0: h2, y1: height, r: max(4, halfW - 4), band: 'upper' },
    ]
  }
  const h1 = Math.round((height * 0.58) / CELL) * CELL
  return [
    { y0: 0, y1: 14, r: halfW, band: 'plinth' },
    { y0: 14, y1: h1, r: halfW, band: 'lower' },
    { y0: h1, y1: height, r: max(4, halfW - 2), band: 'upper' },
  ]
}
export {SPIRES,ROSTER,profileOf}
