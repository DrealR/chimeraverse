// Reuse table for two-homes: joins what already lives in game/fight/ without duplicating physics.
// Rule: every export here is actively called by two-homes/; every constant comes from the game's own laws.
export {worlds,height,voyage} from '../voyage.mjs'
export {LAYER} from '../layers.mjs'
export {mediumOf,stepWayCost} from '../games/tour.law.mjs'
export {tick as crackTick,WHITE as CRACK_WHITE,APART as CRACK_APART} from '../planet/crack.mjs'
export {WORLD as PLANET_WORLD_J,bodyTakes} from '../planet/last.law.mjs'
export {TOLL,thin as tollThin,speedOf as tollSpeed} from '../planet/toll.mjs'
export {makeGrid,materialOf} from '../law.mjs'
export {X as GRID_X,Y as GRID_Y,Z as GRID_Z,CELL as GRID_CELL,paints} from '../city.mjs'
export {dice} from '../build.mjs'
export {STEP,FULL,MASS,CRUISE,BOOST,price} from '../arena.mjs'
export {C,body as relBody,velocity as relVelocity,energyOf,collide,laws as clashLaws} from '../clash.mjs'
export {INTAKE,MOVING as CHARGE_MOVING,WAKE as CHARGE_WAKE,SHUT as CHARGE_SHUT} from '../charge.mjs'
export {knocked,FALL as DOWNED_FALL,REST as DOWNED_REST} from '../downed.mjs'
export {LINK,TOUCH,laws as shareLaws} from '../share.mjs'
export {STREAM} from '../friends.mjs'
export {cast as dealCast} from '../games/cast.mjs'
export {lots} from '../games/dice.mjs'
export {OUT as ARMOUR_OUT} from '../games/ways.mjs'

// Explicit map of what each existing Chimeraverse file does in two-homes.
// Note: fight/race/craft.mjs and pieces-in/* are not present in this checkout; ship flight joins
// voyage.mjs + games/tour.law.mjs (stepWayCost, mediumOf) + clash.mjs (collide, energyOf, velocity).
export const REUSE_MAP=Object.freeze({
  'fight/voyage.mjs':'Round worlds (Spark City, Lantern Reach), height(), and the 3D arch voyage() between planets.',
  'fight/layers.mjs':'Atmosphere boundary (LAYER) for planetary flight ceiling and space entry.',
  'fight/games/tour.law.mjs':'Per-planet mediumOf() (gravity, air, water) and exact SI stepWayCost() for climbing and crossing.',
  'fight/planet/crack.mjs':'Planet cracking clock (crackTick, WHITE, APART) driving fracture state.',
  'fight/planet/last.law.mjs':'Planet-breaking energy reference (WORLD) and beam body absorption cap (bodyTakes).',
  'fight/planet/toll.mjs':'Shockwave attenuation (thin), guard factor (TOLL.guard), and knockback speed (speedOf) when a planet breaks.',
  'fight/law.mjs':'Real voxel grids (makeGrid) and SI material densities (materials, materialOf).',
  'fight/city.mjs':'Shared 144x80x144 voxel grid dimensions (X, Y, Z, CELL) and paint palette rendered natively by view.mjs.',
  'fight/build.mjs':'Seeded deterministic dice() for zero-drift replay and scar regrowth.',
  'fight/arena.mjs':'Single simulation step STEP=1/120 s, FULL=4e7 J reserve, MASS=400 kg body, CRUISE/BOOST speeds, and beam price.',
  'fight/clash.mjs':'Relativistic momentum/energy collision (body, velocity, energyOf, collide, clashLaws.spring, C=1200 m/s).',
  'fight/charge.mjs':'Door-opening gathering constants (INTAKE, MOVING, WAKE, SHUT) for ambient light draw.',
  'fight/downed.mjs':'Knockdown duration law (knocked), gravity (FALL), and settle timing (REST).',
  'fight/share.mjs':'Voluntary light transfer arrival curve (laws.arrive), blow spill (laws.knock), LINK and TOUCH distances.',
  'fight/friends.mjs':'Voluntary teammate light stream rate (STREAM = 14 MJ/s).',
  'fight/games/{cast,dice,ways}.mjs':'Deterministic fighter cast, RNG (lots), and armour OUT=0.34 threshold.',
  'fight/games/{far,signs,sparks,borrow}.mjs':'Instanced posed Chimeras (makeFar, FEET), light marks (inks), joule-scaled burst reach (sparks.reach), and lean-in door (choice, crossed, pauseSquare).',
  'fight/callpad.mjs':'Dual-function D-pad Right hold-to-leave helper (arrows).'
})
