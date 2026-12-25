// Pure Super Atom laws for snappy targeting lock and the one-button zoomed looking glass.

export {
  DEFAULT_RATE,
  MAX_CANDIDATES,
  MAX_SNAP_RANGE,
  MAX_TRACK_RANGE,
  SNAP_BAND_METERS,
  makeTargetLock,
} from './target.mjs'

export {
  BASE_FOV_DEG,
  GLASS_BAND_METERS,
  HOTSPOT_RADIUS,
  MAX_ENTITIES,
  MAX_ZOOM,
  MIN_ZOOM,
  makeLookingGlass,
} from './glass.mjs'

export {
  cone_score,
  glass_detail,
  lock_hold,
  sourceId,
} from './rattle/laws.mjs'
