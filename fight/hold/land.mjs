// Two in one hold come down and meet stone. This says when that is, and what they brought.
//
// Rule: stone is what stops you. Where your middle is does not matter: the edge of a quay with water beside it is as hard as a street.
// Rule: the landing is said when one of the two is stopped, not when the arm tears. A tear needs a great speed, a landing does not.
// Rule: what the ground gives back is what whoever holds carried on the way in and what the one who is held still carries. The fight counts it
//       (landing in dive.mjs), nothing here makes it stronger, and what the held one already gave to the stone is not counted again. So it
//       is the same blow whichever of the two is stopped an instant earlier.
// No clock and no dice: the same steps give the same landing.
export const STOP=.25,KEEP=.8,RECENT=6 // stopped: less than this part of the way down is left; how much of a speed is remembered a step later; steps a touch counts
const {max}=Math
export const touched=(b,s,n=1)=>s.tick-(b.rub??-99)<=n||s.time-(b.lastBreak??-9)<n/120+1e-6||!!b.onFoot // it slid along stone, broke it or stands on it
// After the arm has pulled, once a step: how fast each one goes down, and what whoever holds carries.
export function mark(h,f,o,energy){const w=h.way;h.way={f:max(-f.v[1],(w?.f??0)*KEEP),o:max(-o.v[1],(w?.o??0)*KEEP),energy:max(energy,(w?.energy??0)*KEEP*KEEP)}}
// Before the arm pulls again: has stone stopped them? open: is there only water under the one who is held.
export function landed(h,f,o,s,soft,open){
  const w=h.way;if(!w||o.sea?.wet>0)return false
  const stopped=(b,v)=>v>soft&&-b.v[1]<v*STOP&&touched(b,s)
  return stopped(o,w.o)||stopped(f,w.f)&&(!open||touched(o,s,RECENT))
}
