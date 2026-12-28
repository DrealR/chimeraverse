import {sea_behind} from './water-rule/laws.mjs'
// During the opening few seconds the city can be waiting for its air
// textures. Underwater, keep the sky behind the live mesh even then.
// Depth tests for buildings, weapons, bodies and the ground stay on.
export function seaDepth(near,offset,airy,field,inside,show,apart){
 const mode=(airy?1:0)|(field&&inside&&show&&!apart?2:0)
 return sea_behind(+(offset>0),mode)?0:near
}
