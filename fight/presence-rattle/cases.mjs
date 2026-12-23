// The independent answer for a hardened fist on a guard. Written before the rule, and never read from it.
// `guard` is how many ticks ago the guard went up, 255 for no guard. `hard` is the fist's pressure over the pressure
// of a guard that has settled, in thirty-seconds: 32 is equal. 255 is that or more.
export const FRESH=12,EQUAL=32,TIMES=3.5 // a fresh guard braces fourteen to a settled guard's four
export const cases=Object.freeze({
  pierce(guard,hard){
    if(guard===255)return 0 // there is nothing to break
    const needs=guard<=FRESH?EQUAL*TIMES:EQUAL
    return hard/needs>1?1:0 // a tie holds
  }
})
