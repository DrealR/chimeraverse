import {scanLocalPrivacy,scanTrickCard,visualText} from './square-text.mjs'
import {ACTIONS,checkBeaconCost,createBeaconEngine} from './beacon-core.mjs'
const engine=createBeaconEngine({scanLocalPrivacy,scanTrickCard,visualText})
export const {createBeaconWorld,feedBeaconLine}=engine
export {ACTIONS,checkBeaconCost}
