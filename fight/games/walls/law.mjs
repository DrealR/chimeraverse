// Who goes through a wall in a match of many: whoever has no say over where they fly. Nobody runs through houses here, that stays with the open world.
//
// Rule: knocked off your feet and faster than FLUNG.from, or pushed back by a beam that has you: the wall is asked, not you (through.mjs, knock.mjs).
// Rule: the wall answers with its own weight and strength. Stone gives way to anybody who flies, steel only to somebody fast.
// Rule: what a wall takes is gone from your way. So a small push ends in the first house, a great one behind the third.
export const FLUNG=Object.freeze({from:24,inside:6}) // m/s: slower than a car on a country road you still bounce; and what carries you on once you are in
export const flungBy=(f,inside=false)=>!f.out&&(!!f.seam||f.down>0&&Math.hypot(...f.v)>=(inside?FLUNG.inside:FLUNG.from))
