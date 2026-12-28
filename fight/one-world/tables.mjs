// The tables of the game that a rule keeps a hold of while it runs, and later asks "is this still the same one?". They were there before the
// world, so nothing in the world leads to them at the beginning. Named here, a copy calls them by name. world.test.mjs finds the missing ones.
import {ROWS} from '../gears.mjs'
import {STYLES} from '../pour.law.mjs'
import {cuts,heavy} from '../games/mind.mjs'
import {last,swings} from '../games/contact/stay.mjs'
import {cut} from '../games/ringside/pilots.mjs'
import {still} from '../arena.mjs'
// One list for the house of two and for the shared field: STYLES is the kind of beam a fighter poured last, the others are how somebody swings and stands.
export const TABLES=Object.freeze([ROWS,STYLES,cuts,last,swings,heavy,cut,still])
