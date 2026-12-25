// The tables of the game that a rule keeps a hold of while it runs, and later asks "is this still the same one?". They were there before the
// world, so nothing in the world leads to them at the beginning. Named here, a copy calls them by name. world.test.mjs finds the missing ones.
import {ROWS} from '../gears.mjs'
export const TABLES=Object.freeze([ROWS])
