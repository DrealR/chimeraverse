// The one place a blow is decided. The rule itself is written in Rattle. This
// file only turns a guard's age into the byte that the rule reads.
import {blow} from './rattle/laws.mjs'
export const ends=Object.freeze(['none','clash','hit','spring','soak'])
// 255 is kept for "no guard", so an old guard stops counting at 254.
export function age8(age){
  if(typeof age!=='number'||!Number.isFinite(age))throw new RangeError('a guard age is a number of seconds')
  return age<0?255:Math.min(254,Math.max(0,Math.ceil(age*120-1e-6)))
}
export const ending=(age,strikes)=>ends[blow(age8(age),strikes)]
export const text=`pub fn blow(guard: u8, strikes: u8) -> u8
    ensures still { strikes ≡ 0 → result ≡ 0 }
    ensures unknown { 3 < strikes → result ≡ 0 }
    ensures clash { strikes ≡ 3 → result ≡ 1 }
    ensures open { guard ≡ 255 → 0 < strikes → strikes < 3 → result ≡ 2 }
    ensures spring { guard < 13 → 0 < strikes → strikes < 3 → result ≡ 3 }
    ensures soak { 12 < guard → guard < 255 → 0 < strikes → strikes < 3 → result ≡ 4 }
    ensures bound { result ≤ 4 }
{
    if strikes == 0 { 0 } else {
        if strikes > 3 { 0 } else {
            if strikes == 3 { 1 } else {
                if guard == 255 { 2 } else {
                    if guard < 13 { 3 } else { 4 }
                }
            }
        }
    }
}`
export {blow}
