// Law of the weight of speed. A blow carries what you really bring: the faster the two of you close, the more of them comes off.
// The world has its own speed of light (C in clash.mjs, 1200 m/s), and whoever nears it grows heavier without end. So speed is
// asked for as weight times speed: 500 m/s counts as 550, 800 as 1073, 1000 (the top of a body) as 1809. No clock, no page, no dice.
export const WEIGHT=Object.freeze({
  from:220,      // up to here a blow is a blow, so a close fight stays what it was
  whole:1800,    // from here (1000 m/s, as fast as a body goes) one clean blow is enough
  most:.7,bend:2,
  guard:.2,      // a raised guard lets this much through
  back:.5,       // answered in the instant it lands, half of it goes back to the one who brought it
  aim:.35,reach:3,ahead:1.6, // a blow asked for on the way: this far off the line at most, it lands at this distance, asked at most this many seconds ahead
  throws:.4,far:520, // m/s they are sent off with, for each m/s above `from`, and no more than that
  loud:2e8,      // J: no more than this goes into the houses around, however fast
  coming:600,soon:1.6,again:3 // from this speed they are told, this many seconds ahead, once in so many seconds
})
const {max,min,log,sqrt}=Math
const W=WEIGHT
// How hard two bodies meet: a towards the other, b the other towards you, m/s. Two fast ones never add up to more than light.
export function rushOf(a,b,C){const w=max(0,(a+b)/(1+a*b/(C*C))),k=min(w/C,.99999);return k*C/sqrt(1-k*k)}
export const share=closing=>closing>W.from?W.most*Math.pow(min(1,log(closing/W.from)/log(W.whole/W.from)),W.bend):0
export const lands=(type,closing)=>{const s=share(closing);return type==='hit'?{them:s,you:0}:type==='soak'?{them:s*W.guard,you:0}:type==='spring'?{them:0,you:s*W.back}:{them:0,you:0}}
// How far back in this step the two were first within reach. d: from you to them now. v: how you close, m/s. 0 when it was not in this step.
export function met(d,v,reach,dt){
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],m=v.map(q=>q*dt),a=dot(m,m),b=dot(d,m),c=dot(d,d)-reach*reach;if(!(a>1e-9))return c<=0?0:null
  const k=b*b-a*c;if(k<0)return null
  const t0=(-b-sqrt(k))/a,t1=(-b+sqrt(k))/a;return t1<0||t0>1?null:min(1,max(0,t1)) // earliest touch within the step
}
// Seconds until somebody this fast is there, or null when they are not coming at you.
export function due(d,v){const l=Math.hypot(...d),to=(d[0]*v[0]+d[1]*v[1]+d[2]*v[2])/max(l,1e-6),off=sqrt(max(0,Math.pow(v[0],2)+Math.pow(v[1],2)+Math.pow(v[2],2)-to*to));return to>=W.coming&&off<to*.12&&l/to<W.soon?l/to:null}
// Take `part` of a whole armour off. It asks the same plates as every other blow (chip), one after the other. full: plates when whole.
export function crush(f,part,full,chip,from,by,way,sore){
  const was=f.sore,goal=full*part;let n=0;for(let k=0;k<90&&n<goal;k++){f.sore=0;const b=chip(f,3e5,from,by,way);if(!b)break;n+=b}
  f.sore=max(was,min(sore,was+n));return n
}
// A blow asked for on the way waits until you are there: true when you race at them, on a line that meets them soon.
export function races(d,v){const l=Math.hypot(...d),to=(d[0]*v[0]+d[1]*v[1]+d[2]*v[2])/max(l,1e-6),off=sqrt(max(0,Math.pow(v[0],2)+Math.pow(v[1],2)+Math.pow(v[2],2)-to*to));return to>=W.from&&off<=to*W.aim&&l/to<W.ahead&&l>W.reach}
// How fast they leave: like every blow up to `from`, then more with every m/s.
export const sends=apart=>apart<=W.from?min(130,max(0,apart)):min(W.far,130+(apart-W.from)*W.throws)
