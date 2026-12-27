// Pure Super Atom laws for conserved-matter grow and shrink.

export {
  DEFAULT_BASE,
  DEFAULT_TRANSITION_RATE,
  MAX_FORCE_INPUT,
  MAX_SCALE,
  MAX_SCALE_BYTE,
  MIN_SCALE,
  MIN_SCALE_BYTE,
  NATURAL_SCALE,
  NATURAL_SCALE_BYTE,
  SCALE_STEP,
  bodyProfile,
  byteToScale,
  clearanceToByte,
  makeBodyScale,
  scaleToByte,
} from './scale.mjs'

export {
  scale_clearance_cap,
  scale_light_cost,
  scale_strike_factor,
  sourceId,
} from './rattle/laws.mjs'
