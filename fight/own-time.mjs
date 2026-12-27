// A picture full of videos. The whole view is one picture, and every thing in it, the sky too, is a small video that runs at its own speed.
//
// Rule: nobody picks the speeds. A thing four times as big sways, rolls and turns half as fast, because gravity is the same for both:
//       time goes with the square root of the size.
// Rule: every speed stands on one ladder of beats (a half, two thirds of the way to the next, and so on), so however many things there are, they all meet again.
// Rule: what is far away is seen late. Light here takes 1 s for 1200 m.
// Rule: a clock never adds up small steps. Where a thing is in its video follows from the time alone, so two people see the same picture.
const {sqrt,log2,floor,max,min,abs}=Math
export const BODY=1.8,SPEED=1200 // m: something as big as you runs at 1. m/s: how fast a sight travels
export const LOW=-10,HIGH=8 // rungs of the ladder: from 1/32 to 16
// Two rungs make an octave: 1, 3/2, 2, 3, 4 ... Each is written as a whole number of 64ths, so nothing is ever rounded.
export const PARTS=64
export const rung=k=>{k=max(LOW,min(HIGH,k|0));const o=floor(k/2);return (k-2*o?3:2)*Math.pow(2,(o+5))} // in 64ths
const fall=size=>sqrt(BODY/max(1e-3,size))
// The rung a thing of this size, m, stands on.
export function beat(size){
  if(!(size>0)||!Number.isFinite(size))return 0
  const want=log2(fall(size));let best=0,off=1/0;for(let k=LOW;k<=HIGH;k++){const d=abs(log2(rung(k)/PARTS)-want);if(d<off){off=d;best=k}}return best
}
export const rate=size=>rung(beat(size))/PARTS
// The time in its own video, s, for somebody who stands dist m away.
export const own=(time,size,dist=0)=>(time-max(0,dist)/SPEED)*rate(size)
// After how many seconds do all of these stand together again, when each turns once in `round` s of its own time?
export function meet(sizes,round=1){const gcd=(a,b)=>b?gcd(b,a%b):a,g=sizes.map(s=>rung(beat(s))).reduce(gcd,0);return g?PARTS/g*round:0}
