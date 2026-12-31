// Who sees the city in its new skin, and in which air.
// Everybody does: every camera and the player. `?rooms=0` in the address gives the old picture back, for a comparison.
// Rule: the blocks, the paint they are listed with, the light of the town and the lens never change, for anybody.
import {SOFT as WALLS} from '../../soft-wall.mjs'
export const asked=(search='')=>!/[?&]rooms=0\b/.test(String(search))
const ON=asked(globalThis.location?.search)
export const wearsCity=grid=>ON&&!!grid?.district&&grid.quarters===1&&!!grid.town // the old town (quarters 0) keeps its old picture
export const CLEAR=.45 // a district has clearer air than the open sky towns, so its colours carry down a street
// Its walls are softened the way the walls of the first-person camera are (soft-wall.mjs), and stone is painted `paint` as light as it is.
export const SOFT=Object.freeze({...WALLS,paint:.85})
