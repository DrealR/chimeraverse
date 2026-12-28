// The same bounded speed threshold as a machine banking. The user and the
// tournament use one rule. A hit, the floor or a locked limb owns the pose.
import {can_carve} from './curve-rule/laws.mjs'
export function freeInFlight(f,busy){
 if(!(f.guard>=0||f.gather))return false
 const lock=!!(busy||f.out||f.onFoot||f.swim||f.down>0||f.knock||f.within>=0||f.grip||
    f.heldBy?.length||f.hold||f.act||f.step||f.upFrozen||f.draw||f.seam||f.charging||
    f.fist?.move||f.fist?.rush||f.fist?.dodge||f.fist?.reel>0)
 const speed=Math.hypot(...f.v)
 return Number.isFinite(speed)&&!!can_carve(Math.min(255,Math.floor(speed)),+lock)
}
